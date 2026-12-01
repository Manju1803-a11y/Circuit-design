const express = require('express');
const { z } = require('zod');
const { query } = require('../config/db');
const { authenticate } = require('../middleware/auth');
const { requirePermissions } = require('../middleware/rbac');
const { validateBody } = require('../middleware/validate');
const { analyzeWithAi, collectLiveErpSnapshot } = require('../services/aiService');
const { asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();
router.use(authenticate);

const aiQuerySchema = z.object({
  prompt: z.string().min(3).max(2000),
  insightType: z
    .enum([
      'general_query',
      'production_performance',
      'material_forecast',
      'bottleneck_detection',
      'completion_forecast',
      'quality_defects',
      'schedule_recommendation',
      'wastage_analysis',
      'profit_margin',
      'executive_summary',
    ])
    .default('general_query'),
});

router.get(
  '/snapshot',
  requirePermissions('ai.use'),
  asyncHandler(async (_req, res) => {
    const snapshot = await collectLiveErpSnapshot();
    res.json({ success: true, data: snapshot });
  })
);

router.get(
  '/insights',
  requirePermissions('ai.use'),
  asyncHandler(async (_req, res) => {
    const list = await query(
      `SELECT ai.*, u.full_name AS generated_by_name
       FROM ai_insights ai
       LEFT JOIN users u ON u.id = ai.generated_by
       ORDER BY ai.created_at DESC LIMIT 30`
    );
    res.json({ success: true, data: list.rows });
  })
);

router.post(
  '/query',
  requirePermissions('ai.use'),
  validateBody(aiQuerySchema),
  asyncHandler(async (req, res) => {
    const result = await analyzeWithAi({
      prompt: req.body.prompt,
      insightType: req.body.insightType,
      userId: req.user.id,
    });
    res.json({ success: true, data: result });
  })
);

module.exports = router;
