const express = require('express');
const { z } = require('zod');
const { query } = require('../config/db');
const { authenticate } = require('../middleware/auth');
const { requirePermissions } = require('../middleware/rbac');
const { validateBody } = require('../middleware/validate');
const { generateDocNumber } = require('../services/sequenceService');
const { asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();
router.use(authenticate);

const testSchema = z.object({
  productionJobId: z.coerce.number().int().positive(),
  testType: z.enum(['E-Test', 'ICT', 'FCT', 'AOI']),
  totalBoards: z.coerce.number().int().positive(),
  passedBoards: z.coerce.number().int().nonnegative(),
  failedBoards: z.coerce.number().int().nonnegative(),
  measurements: z.record(z.any()).optional().default({}),
  status: z.enum(['passed', 'failed', 'conditional']),
  notes: z.string().optional().nullable(),
});

router.get(
  '/',
  requirePermissions('quality.read'),
  asyncHandler(async (req, res) => {
    const params = [];
    let where = 'WHERE 1=1';
    if (req.query.testType) {
      params.push(req.query.testType);
      where += ` AND tr.test_type = $${params.length}`;
    }
    const list = await query(
      `SELECT tr.*, pj.job_number, pj.batch_number, so.order_number, u.full_name AS tested_by_name
       FROM test_results tr
       JOIN production_jobs pj ON pj.id = tr.production_job_id
       JOIN sales_orders so ON so.id = pj.sales_order_id
       LEFT JOIN users u ON u.id = tr.tested_by
       ${where}
       ORDER BY tr.tested_at DESC`,
      params
    );
    res.json({ success: true, data: list.rows });
  })
);

router.post(
  '/',
  requirePermissions('quality.write'),
  validateBody(testSchema),
  asyncHandler(async (req, res) => {
    const b = req.body;
    const testNumber = await generateDocNumber('test_results', 'test_number', 'TST');
    const passRate = b.totalBoards > 0 ? Number(((b.passedBoards / b.totalBoards) * 100).toFixed(2)) : 0;
    const ins = await query(
      `INSERT INTO test_results (
        test_number, production_job_id, test_type, tested_by, total_boards,
        passed_boards, failed_boards, pass_rate, measurements, status, notes
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *`,
      [
        testNumber, b.productionJobId, b.testType, req.user.id, b.totalBoards,
        b.passedBoards, b.failedBoards, passRate, JSON.stringify(b.measurements), b.status, b.notes || null,
      ]
    );
    res.status(201).json({ success: true, data: ins.rows[0] });
  })
);

module.exports = router;
