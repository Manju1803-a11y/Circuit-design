const express = require('express');
const { z } = require('zod');
const { query, withTransaction } = require('../config/db');
const { authenticate } = require('../middleware/auth');
const { requirePermissions } = require('../middleware/rbac');
const { validateBody } = require('../middleware/validate');
const { FABRICATION_STAGES, ASSEMBLY_STAGES } = require('../db/constants');
const { generateDocNumber } = require('../services/sequenceService');
const { AppError, asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();
router.use(authenticate);

const scheduleSchema = z.object({
  machineId: z.coerce.number().int().positive(),
  productionJobId: z.coerce.number().int().positive(),
  employeeId: z.coerce.number().int().positive().optional().nullable(),
  shiftName: z.string().default('Shift A (06:00-14:00)'),
  scheduledStart: z.string(),
  scheduledEnd: z.string(),
});

router.get(
  '/jobs',
  requirePermissions('production.read'),
  asyncHandler(async (req, res) => {
    const params = [];
    let where = 'WHERE 1=1';
    if (req.user.roleSlug === 'customer' && req.user.customerId) {
      params.push(req.user.customerId);
      where += ` AND so.customer_id = $${params.length}`;
    }
    if (req.query.status) {
      params.push(req.query.status);
      where += ` AND pj.status = $${params.length}`;
    }

    const jobs = await query(
      `SELECT pj.*, so.order_number, so.promised_delivery_date, c.company_name AS customer_name,
        e.full_name AS supervisor_name,
        (SELECT COUNT(*)::int FROM production_stages ps WHERE ps.production_job_id = pj.id AND ps.status = 'completed') AS completed_stages_count,
        (SELECT COUNT(*)::int FROM production_stages ps WHERE ps.production_job_id = pj.id) AS total_stages_count
       FROM production_jobs pj
       JOIN sales_orders so ON so.id = pj.sales_order_id
       JOIN customers c ON c.id = so.customer_id
       LEFT JOIN employees e ON e.id = pj.assigned_supervisor_id
       ${where}
       ORDER BY pj.created_at DESC`,
      params
    );
    res.json({ success: true, data: jobs.rows });
  })
);

router.get(
  '/jobs/:id',
  requirePermissions('production.read'),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const jobRes = await query(
      `SELECT pj.*, so.order_number, c.company_name AS customer_name, so.customer_id
       FROM production_jobs pj
       JOIN sales_orders so ON so.id = pj.sales_order_id
       JOIN customers c ON c.id = so.customer_id
       WHERE pj.id = $1`,
      [id]
    );
    if (jobRes.rows.length === 0) throw new AppError(404, 'Production job not found');
    const job = jobRes.rows[0];
    if (req.user.roleSlug === 'customer' && job.customer_id !== req.user.customerId) {
      throw new AppError(403, 'Access denied');
    }

    const [stages, schedules, qc, tests] = await Promise.all([
      query(
        `SELECT ps.*, m.name AS machine_name, m.machine_code, emp.full_name AS operator_name
         FROM production_stages ps
         LEFT JOIN machines m ON m.id = ps.machine_id
         LEFT JOIN employees emp ON emp.id = ps.operator_id
         WHERE ps.production_job_id = $1
         ORDER BY CASE WHEN ps.stage_category = 'fabrication' THEN 0 ELSE 1 END, ps.stage_order ASC`,
        [id]
      ),
      query(
        `SELECT ms.*, m.name AS machine_name, emp.full_name AS employee_name
         FROM machine_schedules ms
         JOIN machines m ON m.id = ms.machine_id
         LEFT JOIN employees emp ON emp.id = ms.employee_id
         WHERE ms.production_job_id = $1`,
        [id]
      ),
      query('SELECT * FROM qc_inspections WHERE production_job_id = $1 ORDER BY inspected_at DESC', [id]),
      query('SELECT * FROM test_results WHERE production_job_id = $1 ORDER BY tested_at DESC', [id]),
    ]);

    res.json({
      success: true,
      data: {
        ...job,
        stages: stages.rows,
        schedules: schedules.rows,
        qcInspections: qc.rows,
        testResults: tests.rows,
      },
    });
  })
);

router.post(
  '/jobs',
  requirePermissions('production.write'),
  asyncHandler(async (req, res) => {
    const { salesOrderId, priority = 'normal', plannedQty, assemblyRequired = false, estimatedCompletion = null, notes = null } = req.body;
    const job = await withTransaction(async (client) => {
      const jobNumber = await generateDocNumber('production_jobs', 'job_number', 'JOB', client);
      const batchNumber = `BATCH-${new Date().getFullYear()}-${Date.now().toString().slice(-4)}`;
      const ins = await client.query(
        `INSERT INTO production_jobs (
          job_number, sales_order_id, batch_number, priority, planned_qty, assembly_required,
          current_stage, scheduled_start, estimated_completion, status, notes
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,NOW(),$8,'planned',$9) RETURNING *`,
        [jobNumber, Number(salesOrderId), batchNumber, priority, Number(plannedQty), Boolean(assemblyRequired), FABRICATION_STAGES[0], estimatedCompletion, notes]
      );
      const createdJob = ins.rows[0];
      for (let i = 0; i < FABRICATION_STAGES.length; i += 1) {
        await client.query(
          `INSERT INTO production_stages (production_job_id, stage_category, stage_order, stage_name, input_qty)
           VALUES ($1,'fabrication',$2,$3,$4)`,
          [createdJob.id, i + 1, FABRICATION_STAGES[i], i === 0 ? Number(plannedQty) : 0]
        );
      }
      if (assemblyRequired) {
        for (let i = 0; i < ASSEMBLY_STAGES.length; i += 1) {
          await client.query(
            `INSERT INTO production_stages (production_job_id, stage_category, stage_order, stage_name)
             VALUES ($1,'assembly',$2,$3)`,
            [createdJob.id, i + 1, ASSEMBLY_STAGES[i]]
          );
        }
      }
      return createdJob;
    });
    res.status(201).json({ success: true, data: job });
  })
);

router.get(
  '/machines',
  requirePermissions('production.read'),
  asyncHandler(async (_req, res) => {
    const list = await query('SELECT * FROM machines ORDER BY machine_code ASC');
    res.json({ success: true, data: list.rows });
  })
);

router.get(
  '/employees',
  requirePermissions('production.read'),
  asyncHandler(async (_req, res) => {
    const list = await query('SELECT * FROM employees WHERE is_active = TRUE ORDER BY employee_code ASC');
    res.json({ success: true, data: list.rows });
  })
);

router.get(
  '/schedules',
  requirePermissions('production.read'),
  asyncHandler(async (_req, res) => {
    const list = await query(
      `SELECT ms.*, m.name AS machine_name, m.machine_code, pj.job_number, emp.full_name AS employee_name
       FROM machine_schedules ms
       JOIN machines m ON m.id = ms.machine_id
       JOIN production_jobs pj ON pj.id = ms.production_job_id
       LEFT JOIN employees emp ON emp.id = ms.employee_id
       ORDER BY ms.scheduled_start DESC`
    );
    res.json({ success: true, data: list.rows });
  })
);

router.post(
  '/schedules',
  requirePermissions('production.write'),
  validateBody(scheduleSchema),
  asyncHandler(async (req, res) => {
    const { machineId, productionJobId, employeeId, shiftName, scheduledStart, scheduledEnd } = req.body;
    const ins = await query(
      `INSERT INTO machine_schedules (machine_id, production_job_id, employee_id, shift_name, scheduled_start, scheduled_end)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [machineId, productionJobId, employeeId || null, shiftName, scheduledStart, scheduledEnd]
    );
    res.status(201).json({ success: true, data: ins.rows[0] });
  })
);

router.get(
  '/bottlenecks',
  requirePermissions('production.read'),
  asyncHandler(async (_req, res) => {
    const [flaggedJobs, slowStages] = await Promise.all([
      query(
        `SELECT pj.*, so.order_number
         FROM production_jobs pj
         JOIN sales_orders so ON so.id = pj.sales_order_id
         WHERE pj.bottleneck_flag = TRUE OR pj.status IN ('qc_hold', 'delayed')`
      ),
      query(
        `SELECT stage_name, stage_category,
                COUNT(*)::int AS active_or_blocked,
                COALESCE(AVG(rejection_rate), 0)::numeric(5,2) AS avg_rejection_rate
         FROM production_stages
         WHERE status IN ('in_progress', 'on_hold', 'failed') OR rejection_rate > 2
         GROUP BY stage_name, stage_category
         ORDER BY avg_rejection_rate DESC`
      ),
    ]);
    res.json({
      success: true,
      data: { flaggedJobs: flaggedJobs.rows, stageBottlenecks: slowStages.rows },
    });
  })
);

module.exports = router;
