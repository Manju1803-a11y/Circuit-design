const OpenAI = require('openai');
const env = require('../config/env');
const { query } = require('../config/db');

async function collectLiveErpSnapshot() {
  const [
    ordersSummary,
    jobsBottlenecks,
    stageMetrics,
    lowStock,
    qcSummary,
    financeSummary,
    materialConsumption,
  ] = await Promise.all([
    query(`
      SELECT
        COUNT(*)::int AS total_orders,
        COUNT(*) FILTER (WHERE status IN ('confirmed', 'engineering', 'in_production'))::int AS active_orders,
        COUNT(*) FILTER (WHERE status IN ('completed', 'dispatched', 'delivered'))::int AS completed_orders,
        COUNT(*) FILTER (WHERE promised_delivery_date < CURRENT_DATE AND status NOT IN ('completed', 'dispatched', 'delivered'))::int AS overdue_orders,
        COALESCE(SUM(total_amount), 0)::numeric(14,2) AS total_order_value
      FROM sales_orders
    `),
    query(`
      SELECT job_number, batch_number, current_stage, status, priority, planned_qty, completed_qty, rejected_qty,
             bottleneck_flag, bottleneck_reason, estimated_completion
      FROM production_jobs
      WHERE status != 'completed'
      ORDER BY bottleneck_flag DESC, estimated_completion ASC NULLS LAST
      LIMIT 15
    `),
    query(`
      SELECT stage_name, stage_category,
             COUNT(*)::int AS total_runs,
             COUNT(*) FILTER (WHERE status = 'in_progress')::int AS active_runs,
             COUNT(*) FILTER (WHERE status IN ('on_hold', 'failed'))::int AS blocked_runs,
             COALESCE(AVG(rejection_rate), 0)::numeric(5,2) AS avg_rejection_rate
      FROM production_stages
      GROUP BY stage_name, stage_category
      ORDER BY avg_rejection_rate DESC, blocked_runs DESC
      LIMIT 12
    `),
    query(`
      SELECT sku, name, category, current_stock, reserved_stock, minimum_stock, unit_cost
      FROM inventory_items
      WHERE (current_stock - reserved_stock) <= minimum_stock
      ORDER BY (current_stock - minimum_stock) ASC
      LIMIT 15
    `),
    query(`
      SELECT inspection_type,
             COUNT(*)::int AS total_inspections,
             COALESCE(SUM(passed_qty), 0)::int AS total_passed,
             COALESCE(SUM(failed_qty), 0)::int AS total_failed
      FROM qc_inspections
      GROUP BY inspection_type
    `),
    query(`
      SELECT
        COALESCE((SELECT SUM(total_amount) FROM invoices WHERE status != 'cancelled'), 0)::numeric(14,2) AS total_invoiced,
        COALESCE((SELECT SUM(paid_amount) FROM invoices WHERE status != 'cancelled'), 0)::numeric(14,2) AS total_collected,
        COALESCE((SELECT SUM(balance_due) FROM invoices WHERE status != 'cancelled'), 0)::numeric(14,2) AS total_receivables,
        COALESCE((SELECT SUM(amount) FROM expenses), 0)::numeric(14,2) AS total_expenses
    `),
    query(`
      SELECT ii.sku, ii.name,
             COALESCE(SUM(CASE WHEN it.transaction_type = 'wastage' THEN it.quantity ELSE 0 END), 0)::numeric(14,2) AS wastage_qty,
             COALESCE(SUM(CASE WHEN it.transaction_type = 'stock_out' THEN it.quantity ELSE 0 END), 0)::numeric(14,2) AS consumed_qty
      FROM inventory_items ii
      LEFT JOIN inventory_transactions it ON it.inventory_item_id = ii.id
      GROUP BY ii.id, ii.sku, ii.name
      HAVING COALESCE(SUM(it.quantity), 0) > 0
      ORDER BY wastage_qty DESC, consumed_qty DESC
      LIMIT 10
    `),
  ]);

  return {
    capturedAt: new Date().toISOString(),
    orders: ordersSummary.rows[0],
    activeProductionJobs: jobsBottlenecks.rows,
    stagePerformance: stageMetrics.rows,
    lowStockAlerts: lowStock.rows,
    qualityControl: qcSummary.rows,
    finance: financeSummary.rows[0],
    materialConsumption: materialConsumption.rows,
  };
}

async function analyzeWithAi({ prompt, insightType = 'general_query', userId = null }) {
  const snapshot = await collectLiveErpSnapshot();

  if (!env.openAiApiKey) {
    return {
      aiConfigured: false,
      modelUsed: null,
      insightType,
      title: 'OpenAI API Key Not Configured (Live Database Metrics Snapshot)',
      summary:
        'OPENAI_API_KEY is not configured in the backend environment, so generative AI synthesis is disabled. Below are verified real-time operational metrics directly queried from PostgreSQL.',
      recommendations: [],
      metricsSnapshot: snapshot,
    };
  }

  const client = new OpenAI({ apiKey: env.openAiApiKey });
  const systemPrompt = `You are triVector Solutions' operations analyst. Analyze only the supplied PostgreSQL snapshot. The database may contain inherited ERP records from the source application; never imply that legacy PCB/manufacturing metrics represent triVector's live industrial automation operations unless the supplied records explicitly establish that.
CRITICAL RULES:
1. Base EVERY number, job ID, SKU, order count, and defect metric strictly on the provided JSON snapshot from the PostgreSQL ERP database.
2. Never fabricate order numbers, batch numbers, financial figures, or predictions presented as fact. Label forecasts explicitly as estimates based on current backlog/rates.
3. Return valid JSON with keys: "title" (string), "summary" (string), "recommendations" (array of concise actionable strings), "riskLevel" ("low"|"medium"|"high").`;

  const response = await client.chat.completions.create({
    model: env.openAiModel,
    temperature: 0.2,
    response_format: { type: 'json_object' },
    messages: [
      { role: 'system', content: systemPrompt },
      {
        role: 'user',
        content: `Analysis Type: ${insightType}\nUser Question: ${prompt}\n\nAuthorized Live ERP Database Snapshot:\n${JSON.stringify(snapshot)}`,
      },
    ],
  });

  const rawContent = response.choices?.[0]?.message?.content || '{}';
  let parsed;
  try {
    parsed = JSON.parse(rawContent);
  } catch {
    parsed = {
      title: 'ERP Operational Analysis',
      summary: rawContent,
      recommendations: [],
    };
  }

  const saved = await query(
    `INSERT INTO ai_insights (insight_type, title, summary, recommendations, metrics_snapshot, generated_by, model_used)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING *`,
    [
      insightType,
      parsed.title || 'ERP Analysis',
      parsed.summary || 'No summary generated.',
      JSON.stringify(parsed.recommendations || []),
      JSON.stringify(snapshot),
      userId,
      env.openAiModel,
    ]
  );

  return {
    aiConfigured: true,
    id: saved.rows[0].id,
    modelUsed: env.openAiModel,
    insightType,
    title: saved.rows[0].title,
    summary: saved.rows[0].summary,
    recommendations: parsed.recommendations || [],
    riskLevel: parsed.riskLevel || 'low',
    metricsSnapshot: snapshot,
    createdAt: saved.rows[0].created_at,
  };
}

module.exports = {
  collectLiveErpSnapshot,
  analyzeWithAi,
};
