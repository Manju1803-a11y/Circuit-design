const { withTransaction } = require('../config/db');
const { FABRICATION_STAGES, ASSEMBLY_STAGES } = require('../db/constants');
const { generateDocNumber } = require('./sequenceService');
const { createNotification } = require('./notificationService');
const { recordAuditLog } = require('../middleware/audit');
const { AppError } = require('../middleware/errorHandler');

async function approveQuotationAndCreateOrder({
  quotationId,
  userId,
  customerPoNumber = null,
  priority = 'normal',
  ipAddress = null,
}) {
  return withTransaction(async (client) => {
    const qRes = await client.query('SELECT * FROM quotations WHERE id = $1 FOR UPDATE', [quotationId]);
    if (qRes.rows.length === 0) {
      throw new AppError(404, 'Quotation not found');
    }
    const q = qRes.rows[0];
    if (q.status === 'converted' || q.status === 'approved') {
      const existingOrder = await client.query(
        'SELECT * FROM sales_orders WHERE quotation_id = $1 LIMIT 1',
        [quotationId]
      );
      if (existingOrder.rows.length > 0) {
        throw new AppError(409, `Quotation is already approved and linked to order ${existingOrder.rows[0].order_number}`);
      }
    }

    await client.query(
      `UPDATE quotations
       SET status = 'approved', approved_by = $1, approved_at = NOW(), updated_at = NOW()
       WHERE id = $2`,
      [userId, quotationId]
    );

    const orderNumber = await generateDocNumber('sales_orders', 'order_number', 'SO', client);
    const promisedDate = new Date();
    promisedDate.setDate(promisedDate.getDate() + (q.lead_time_days || 10));

    const orderType = q.assembly_required ? 'fabrication_and_assembly' : 'fabrication_only';
    const soRes = await client.query(
      `INSERT INTO sales_orders (
        order_number, quotation_id, customer_id, customer_po_number, created_by,
        revision, priority, order_type, quantity, subtotal, gst_amount, total_amount,
        promised_delivery_date, status, notes
      ) VALUES ($1,$2,$3,$4,$5,1,$6,$7,$8,$9,$10,$11,$12,'confirmed',$13)
      RETURNING *`,
      [
        orderNumber,
        q.id,
        q.customer_id,
        customerPoNumber || `CPO-${orderNumber}`,
        userId,
        priority,
        orderType,
        q.quantity,
        q.subtotal,
        q.gst_amount,
        q.total_amount,
        promisedDate.toISOString().slice(0, 10),
        `Auto-generated from approved quotation ${q.quotation_number}`,
      ]
    );
    const salesOrder = soRes.rows[0];

    const unitPrice = q.quantity > 0 ? Number(q.subtotal) / Number(q.quantity) : Number(q.subtotal);
    const oiRes = await client.query(
      `INSERT INTO order_items (
        sales_order_id, part_number, description, layer_count, board_length_mm, board_width_mm,
        material, surface_finish, assembly_required, quantity, unit_price, line_total
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
      RETURNING *`,
      [
        salesOrder.id,
        `PCB-${q.layer_count}L-${q.quotation_number}`,
        `${q.layer_count}-Layer ${q.material} PCB (${q.board_length_mm}x${q.board_width_mm}mm, ${q.surface_finish})`,
        q.layer_count,
        q.board_length_mm,
        q.board_width_mm,
        q.material,
        q.surface_finish,
        q.assembly_required,
        q.quantity,
        unitPrice.toFixed(2),
        q.subtotal,
      ]
    );

    await client.query(
      `INSERT INTO order_revisions (sales_order_id, revision_number, changed_by, change_summary)
       VALUES ($1, 1, $2, 'Initial sales order generated from approved quotation')`,
      [salesOrder.id, userId]
    );

    // Create Production Job & Stages automatically
    const jobNumber = await generateDocNumber('production_jobs', 'job_number', 'JOB', client);
    const batchNumber = `BATCH-${new Date().getFullYear()}-${String(salesOrder.id).padStart(4, '0')}`;
    const jobRes = await client.query(
      `INSERT INTO production_jobs (
        job_number, sales_order_id, order_item_id, batch_number, priority,
        planned_qty, assembly_required, current_stage, scheduled_start, estimated_completion, status
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,NOW(),$9,'planned')
      RETURNING *`,
      [
        jobNumber,
        salesOrder.id,
        oiRes.rows[0].id,
        batchNumber,
        priority,
        q.quantity,
        q.assembly_required,
        FABRICATION_STAGES[0],
        promisedDate.toISOString(),
      ]
    );
    const job = jobRes.rows[0];

    for (let i = 0; i < FABRICATION_STAGES.length; i += 1) {
      await client.query(
        `INSERT INTO production_stages (
          production_job_id, stage_category, stage_order, stage_name, status, input_qty
        ) VALUES ($1, 'fabrication', $2, $3, 'pending', $4)`,
        [job.id, i + 1, FABRICATION_STAGES[i], i === 0 ? q.quantity : 0]
      );
    }

    if (q.assembly_required) {
      for (let i = 0; i < ASSEMBLY_STAGES.length; i += 1) {
        await client.query(
          `INSERT INTO production_stages (
            production_job_id, stage_category, stage_order, stage_name, status, input_qty
          ) VALUES ($1, 'assembly', $2, $3, 'pending', 0)`,
          [job.id, i + 1, ASSEMBLY_STAGES[i]]
        );
      }
    }

    // Reserve base laminate stock proportionally if matching laminate exists
    const boardAreaSqM = (Number(q.board_length_mm) * Number(q.board_width_mm)) / 1_000_000;
    const panelsNeeded = Math.max(1, Math.ceil((boardAreaSqM * q.quantity) / 0.25));
    const laminateRes = await client.query(
      `SELECT id, current_stock, reserved_stock, unit_cost, minimum_stock, name
       FROM inventory_items
       WHERE category IN ('laminate', 'copper_sheet') AND current_stock > reserved_stock
       ORDER BY current_stock DESC LIMIT 1`
    );

    if (laminateRes.rows.length > 0) {
      const item = laminateRes.rows[0];
      const reserveQty = Math.min(panelsNeeded, Number(item.current_stock) - Number(item.reserved_stock));
      if (reserveQty > 0) {
        await client.query(
          `UPDATE inventory_items
           SET reserved_stock = reserved_stock + $1, updated_at = NOW()
           WHERE id = $2`,
          [reserveQty, item.id]
        );
        await client.query(
          `INSERT INTO inventory_transactions (
            inventory_item_id, transaction_type, quantity, unit_cost, reference_type, reference_id, performed_by, notes
          ) VALUES ($1, 'reserve', $2, $3, 'sales_order', $4, $5, $6)`,
          [item.id, reserveQty, item.unit_cost, salesOrder.id, userId, `Reserved for ${orderNumber} (${jobNumber})`]
        );
      }
    }

    await client.query(
      `UPDATE quotations SET status = 'converted', updated_at = NOW() WHERE id = $1`,
      [quotationId]
    );

    await createNotification(
      {
        roleTarget: 'production_manager',
        title: `New Production Job ${jobNumber}`,
        message: `Order ${orderNumber} confirmed from ${q.quotation_number} (${q.quantity} boards). Job card ${jobNumber} ready for scheduling.`,
        type: 'success',
        entityType: 'production_job',
        entityId: job.id,
      },
      client
    );

    await recordAuditLog(
      {
        userId,
        action: 'QUOTATION_APPROVED_AND_ORDER_CREATED',
        entityType: 'sales_order',
        entityId: salesOrder.id,
        newValues: { quotationNumber: q.quotation_number, orderNumber, jobNumber },
        ipAddress,
      },
      client
    );

    return { salesOrder, productionJob: job };
  });
}

async function updateProductionStage({
  stageId,
  status,
  operatorId = null,
  machineId = null,
  inputQty = null,
  outputQty = null,
  rejectedQty = null,
  notes = null,
  userId,
  ipAddress = null,
}) {
  return withTransaction(async (client) => {
    const stRes = await client.query('SELECT * FROM production_stages WHERE id = $1 FOR UPDATE', [stageId]);
    if (stRes.rows.length === 0) {
      throw new AppError(404, 'Production stage not found');
    }
    const stage = stRes.rows[0];

    const jobRes = await client.query('SELECT * FROM production_jobs WHERE id = $1 FOR UPDATE', [stage.production_job_id]);
    const job = jobRes.rows[0];

    const nextInput = inputQty !== null ? Number(inputQty) : (stage.input_qty || job.planned_qty);
    const nextRejected = rejectedQty !== null ? Number(rejectedQty) : stage.rejected_qty;
    const nextOutput =
      outputQty !== null
        ? Number(outputQty)
        : status === 'completed'
        ? Math.max(0, nextInput - nextRejected)
        : stage.output_qty;

    const rejectionRate = nextInput > 0 ? Number(((nextRejected / nextInput) * 100).toFixed(2)) : 0;
    const startedAt =
      status === 'in_progress' && !stage.started_at
        ? new Date().toISOString()
        : stage.started_at || (status === 'completed' ? new Date().toISOString() : null);
    const completedAt = status === 'completed' ? new Date().toISOString() : stage.completed_at;

    const updRes = await client.query(
      `UPDATE production_stages
       SET status = $1,
           operator_id = COALESCE($2, operator_id),
           machine_id = COALESCE($3, machine_id),
           input_qty = $4,
           output_qty = $5,
           rejected_qty = $6,
           rejection_rate = $7,
           started_at = $8,
           completed_at = $9,
           notes = COALESCE($10, notes),
           updated_at = NOW()
       WHERE id = $11
       RETURNING *`,
      [
        status,
        operatorId,
        machineId,
        nextInput,
        nextOutput,
        nextRejected,
        rejectionRate,
        startedAt,
        completedAt,
        notes,
        stageId,
      ]
    );
    const updatedStage = updRes.rows[0];

    if (machineId) {
      await client.query(
        `UPDATE machines SET status = $1 WHERE id = $2`,
        [status === 'in_progress' ? 'running' : 'idle', machineId]
      );
    }

    // Check remaining stages for job progress
    const allStagesRes = await client.query(
      `SELECT * FROM production_stages
       WHERE production_job_id = $1
       ORDER BY CASE WHEN stage_category = 'fabrication' THEN 0 ELSE 1 END, stage_order ASC`,
      [job.id]
    );
    const allStages = allStagesRes.rows;
    const totalRejected = allStages.reduce((acc, s) => acc + Number(s.rejected_qty || 0), 0);
    const nextPending = allStages.find((s) => s.status !== 'completed');

    let jobStatus = job.status;
    let currentStageName = updatedStage.stage_name;
    let actualCompletion = job.actual_completion;
    let completedQty = job.completed_qty;

    if (!nextPending) {
      jobStatus = 'completed';
      currentStageName = 'Completed';
      actualCompletion = new Date().toISOString();
      completedQty = nextOutput || Math.max(0, job.planned_qty - totalRejected);
    } else {
      jobStatus = status === 'on_hold' || status === 'failed' ? 'qc_hold' : 'in_progress';
      currentStageName =
        allStages.find((s) => s.status === 'in_progress')?.stage_name || nextPending.stage_name;

      // Seed next stage input_qty automatically when current completes
      if (status === 'completed' && nextPending.input_qty === 0) {
        await client.query(
          `UPDATE production_stages SET input_qty = $1 WHERE id = $2`,
          [nextOutput, nextPending.id]
        );
      }
    }

    const bottleneckFlag = rejectionRate > 5 || status === 'on_hold' || status === 'failed';
    const bottleneckReason = bottleneckFlag
      ? `Stage "${updatedStage.stage_name}" ${status} (Rejection: ${rejectionRate}%)`
      : null;

    await client.query(
      `UPDATE production_jobs
       SET status = $1,
           current_stage = $2,
           completed_qty = $3,
           rejected_qty = $4,
           actual_completion = $5,
           bottleneck_flag = $6,
           bottleneck_reason = COALESCE($7, bottleneck_reason),
           updated_at = NOW()
       WHERE id = $8`,
      [
        jobStatus,
        currentStageName,
        completedQty,
        totalRejected,
        actualCompletion,
        bottleneckFlag,
        bottleneckReason,
        job.id,
      ]
    );

    if (jobStatus === 'completed') {
      await client.query(
        `UPDATE sales_orders SET status = 'ready_for_dispatch', updated_at = NOW() WHERE id = $1`,
        [job.sales_order_id]
      );
      await createNotification(
        {
          roleTarget: 'dispatch_manager',
          title: `Job ${job.job_number} Production Complete`,
          message: `Batch ${job.batch_number} (${completedQty} units) completed all manufacturing stages and is ready for dispatch.`,
          type: 'success',
          entityType: 'production_job',
          entityId: job.id,
        },
        client
      );
    } else {
      await client.query(
        `UPDATE sales_orders SET status = 'in_production', updated_at = NOW()
         WHERE id = $1 AND status IN ('confirmed', 'engineering')`,
        [job.sales_order_id]
      );
    }

    if (bottleneckFlag) {
      await createNotification(
        {
          roleTarget: 'production_manager',
          title: `Production Bottleneck Alert: ${job.job_number}`,
          message: bottleneckReason,
          type: 'alert',
          entityType: 'production_job',
          entityId: job.id,
        },
        client
      );
    }

    await recordAuditLog(
      {
        userId,
        action: 'PRODUCTION_STAGE_UPDATED',
        entityType: 'production_stage',
        entityId: stageId,
        oldValues: { status: stage.status, outputQty: stage.output_qty },
        newValues: { status: updatedStage.status, outputQty: updatedStage.output_qty, rejectedQty: updatedStage.rejected_qty },
        ipAddress,
      },
      client
    );

    return updatedStage;
  });
}

module.exports = {
  approveQuotationAndCreateOrder,
  updateProductionStage,
};
