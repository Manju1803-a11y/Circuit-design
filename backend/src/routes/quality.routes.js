const express = require('express');
const { z } = require('zod');
const { query, withTransaction } = require('../config/db');
const { authenticate } = require('../middleware/auth');
const { requirePermissions } = require('../middleware/rbac');
const { validateBody } = require('../middleware/validate');
const { generateDocNumber } = require('../services/sequenceService');
const { createNotification } = require('../services/notificationService');
const { AppError, asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();
router.use(authenticate);

const qcSchema = z.object({
  inspectionType: z.enum(['IQC', 'IPQC', 'FQC', 'AOI']),
  productionJobId: z.coerce.number().int().positive().optional().nullable(),
  materialBatchId: z.coerce.number().int().positive().optional().nullable(),
  sampleSize: z.coerce.number().int().positive(),
  passedQty: z.coerce.number().int().nonnegative(),
  failedQty: z.coerce.number().int().nonnegative(),
  status: z.enum(['pending', 'passed', 'failed', 'rework']),
  rootCause: z.string().optional().nullable(),
  capaAction: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
});

router.get(
  '/inspections',
  requirePermissions('quality.read'),
  asyncHandler(async (req, res) => {
    const params = [];
    let where = 'WHERE 1=1';
    if (req.query.type) {
      params.push(req.query.type);
      where += ` AND qi.inspection_type = $${params.length}`;
    }
    const list = await query(
      `SELECT qi.*, pj.job_number, pj.batch_number, u.full_name AS inspector_name,
        (SELECT json_agg(qd.*) FROM qc_defects qd WHERE qd.qc_inspection_id = qi.id) AS defects
       FROM qc_inspections qi
       LEFT JOIN production_jobs pj ON pj.id = qi.production_job_id
       LEFT JOIN users u ON u.id = qi.inspector_id
       ${where}
       ORDER BY qi.inspected_at DESC`,
      params
    );
    res.json({ success: true, data: list.rows });
  })
);

router.post(
  '/inspections',
  requirePermissions('quality.write'),
  validateBody(qcSchema),
  asyncHandler(async (req, res) => {
    const b = req.body;
    const created = await withTransaction(async (client) => {
      const inspectionNumber = await generateDocNumber('qc_inspections', 'inspection_number', 'QC', client);
      const ins = await client.query(
        `INSERT INTO qc_inspections (
          inspection_number, inspection_type, production_job_id, material_batch_id,
          inspector_id, sample_size, passed_qty, failed_qty, status, root_cause, capa_action, notes
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING *`,
        [
          inspectionNumber, b.inspectionType, b.productionJobId || null, b.materialBatchId || null,
          req.user.id, b.sampleSize, b.passedQty, b.failedQty, b.status,
          b.rootCause || null, b.capaAction || null, b.notes || null,
        ]
      );

      if (b.productionJobId && (b.status === 'failed' || b.status === 'rework')) {
        await client.query(
          `UPDATE production_jobs SET status = 'qc_hold', bottleneck_flag = TRUE, bottleneck_reason = $1 WHERE id = $2`,
          [`QC ${b.inspectionType} marked ${b.status}`, b.productionJobId]
        );
        await createNotification(
          {
            roleTarget: 'production_manager',
            title: `QC Hold Alert (${inspectionNumber})`,
            message: `${b.inspectionType} flagged ${b.failedQty} failed units on job #${b.productionJobId}.`,
            type: 'alert',
            entityType: 'qc_inspection',
            entityId: ins.rows[0].id,
          },
          client
        );
      }
      return ins.rows[0];
    });
    res.status(201).json({ success: true, data: created });
  })
);

router.get(
  '/defects',
  requirePermissions('quality.read'),
  asyncHandler(async (_req, res) => {
    const defects = await query(
      `SELECT qd.*, qi.inspection_number, qi.inspection_type, pj.job_number
       FROM qc_defects qd
       JOIN qc_inspections qi ON qi.id = qd.qc_inspection_id
       LEFT JOIN production_jobs pj ON pj.id = qi.production_job_id
       ORDER BY qd.created_at DESC`
    );
    res.json({ success: true, data: defects.rows });
  })
);

router.post(
  '/defects',
  requirePermissions('quality.write'),
  asyncHandler(async (req, res) => {
    const {
      qcInspectionId, productionStageId = null, defectCode, defectCategory,
      severity = 'minor', quantity = 1, rootCause = '', reworkRequired = false, capaNotes = '',
    } = req.body;
    const ins = await query(
      `INSERT INTO qc_defects (
        qc_inspection_id, production_stage_id, defect_code, defect_category, severity,
        quantity, root_cause, rework_required, capa_notes
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
      [qcInspectionId, productionStageId, defectCode, defectCategory, severity, quantity, rootCause, reworkRequired, capaNotes]
    );
    res.status(201).json({ success: true, data: ins.rows[0] });
  })
);

router.patch(
  '/defects/:id/rework',
  requirePermissions('quality.write'),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const { reworkStatus = 'completed', capaNotes } = req.body;
    const upd = await query(
      `UPDATE qc_defects SET rework_status = $1, capa_notes = COALESCE($2, capa_notes) WHERE id = $3 RETURNING *`,
      [reworkStatus, capaNotes, id]
    );
    if (upd.rows.length === 0) throw new AppError(404, 'Defect not found');
    res.json({ success: true, data: upd.rows[0] });
  })
);

module.exports = router;
