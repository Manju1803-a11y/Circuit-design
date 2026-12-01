const express = require('express');
const { z } = require('zod');
const { query } = require('../config/db');
const { authenticate } = require('../middleware/auth');
const { requirePermissions } = require('../middleware/rbac');
const { validateBody } = require('../middleware/validate');
const { updateProductionStage } = require('../services/workflowService');
const { asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();
router.use(authenticate);

const stageUpdateSchema = z.object({
  status: z.enum(['pending', 'in_progress', 'completed', 'on_hold', 'failed']),
  operatorId: z.coerce.number().int().positive().optional().nullable(),
  machineId: z.coerce.number().int().positive().optional().nullable(),
  inputQty: z.coerce.number().int().nonnegative().optional().nullable(),
  outputQty: z.coerce.number().int().nonnegative().optional().nullable(),
  rejectedQty: z.coerce.number().int().nonnegative().optional().nullable(),
  notes: z.string().optional().nullable(),
});

router.get(
  '/stages',
  requirePermissions('production.read'),
  asyncHandler(async (req, res) => {
    const params = [];
    let where = `WHERE ps.stage_category = 'fabrication'`;
    if (req.query.jobId) {
      params.push(Number(req.query.jobId));
      where += ` AND ps.production_job_id = $${params.length}`;
    }
    const stages = await query(
      `SELECT ps.*, pj.job_number, pj.batch_number, pj.planned_qty, so.order_number,
              m.name AS machine_name, emp.full_name AS operator_name
       FROM production_stages ps
       JOIN production_jobs pj ON pj.id = ps.production_job_id
       JOIN sales_orders so ON so.id = pj.sales_order_id
       LEFT JOIN machines m ON m.id = ps.machine_id
       LEFT JOIN employees emp ON emp.id = ps.operator_id
       ${where}
       ORDER BY pj.id DESC, ps.stage_order ASC`,
      params
    );
    res.json({ success: true, data: stages.rows });
  })
);

router.patch(
  '/stages/:stageId',
  requirePermissions('production.write'),
  validateBody(stageUpdateSchema),
  asyncHandler(async (req, res) => {
    const updated = await updateProductionStage({
      stageId: Number(req.params.stageId),
      ...req.body,
      userId: req.user.id,
      ipAddress: req.ip,
    });
    res.json({ success: true, data: updated });
  })
);

module.exports = router;
