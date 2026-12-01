const express = require('express');
const { query } = require('../config/db');
const { authenticate } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();
router.use(authenticate);

router.get(
  '/dashboard',
  asyncHandler(async (req, res) => {
    const isCustomer = req.user.roleSlug === 'customer' && req.user.customerId;
    const custFilter = isCustomer ? `WHERE customer_id = ${Number(req.user.customerId)}` : '';
    const custJoinFilter = isCustomer ? `WHERE so.customer_id = ${Number(req.user.customerId)}` : '';

    const [
      orderStats,
      stageProgress,
      machineStats,
      qcStats,
      invStats,
      financeStats,
      recentOrders,
      monthlyRevenue,
    ] = await Promise.all([
      query(`
        SELECT
          COUNT(*)::int AS total_orders,
          COUNT(*) FILTER (WHERE status IN ('confirmed','engineering','in_production'))::int AS orders_in_production,
          COUNT(*) FILTER (WHERE status IN ('completed','ready_for_dispatch','dispatched','delivered'))::int AS completed_orders,
          COUNT(*) FILTER (WHERE status IN ('confirmed','engineering'))::int AS pending_orders,
          COALESCE(
            ROUND(
              100.0 * COUNT(*) FILTER (WHERE actual_delivery_date IS NOT NULL AND actual_delivery_date <= promised_delivery_date)::numeric
              / NULLIF(COUNT(*) FILTER (WHERE actual_delivery_date IS NOT NULL), 0),
              1
            ),
            100.0
          )::numeric(5,1) AS on_time_delivery_pct,
          COALESCE(SUM(quantity), 0)::int AS total_pcb_units
        FROM sales_orders ${custFilter}
      `),
      query(`
        SELECT ps.stage_name,
               COUNT(*) FILTER (WHERE ps.status = 'completed')::int AS completed,
               COUNT(*) FILTER (WHERE ps.status = 'in_progress')::int AS active,
               COUNT(*) FILTER (WHERE ps.status = 'pending')::int AS pending,
               COALESCE(AVG(ps.rejection_rate), 0)::numeric(5,2) AS avg_rejection_rate
        FROM production_stages ps
        JOIN production_jobs pj ON pj.id = ps.production_job_id
        JOIN sales_orders so ON so.id = pj.sales_order_id
        ${custJoinFilter}
        GROUP BY ps.stage_name, ps.stage_category, ps.stage_order
        ORDER BY CASE WHEN ps.stage_category = 'fabrication' THEN 0 ELSE 1 END, ps.stage_order ASC
        LIMIT 14
      `),
      query(`
        SELECT
          COUNT(*)::int AS total_machines,
          COUNT(*) FILTER (WHERE status = 'running')::int AS running_machines,
          COALESCE(ROUND(AVG(utilization_pct), 1), 0)::numeric(5,1) AS avg_utilization_pct
        FROM machines
      `),
      query(`
        SELECT
          COALESCE(SUM(passed_qty), 0)::int AS total_passed,
          COALESCE(SUM(failed_qty), 0)::int AS total_failed,
          COALESCE(ROUND(100.0 * SUM(failed_qty)::numeric / NULLIF(SUM(passed_qty + failed_qty), 0), 2), 0)::numeric(5,2) AS rejection_rate_pct
        FROM qc_inspections
      `),
      query(`
        SELECT
          COUNT(*)::int AS total_skus,
          COUNT(*) FILTER (WHERE (current_stock - reserved_stock) <= minimum_stock)::int AS low_stock_alerts,
          COALESCE(SUM(current_stock * unit_cost), 0)::numeric(14,2) AS inventory_valuation
        FROM inventory_items WHERE is_active = TRUE
      `),
      query(`
        SELECT
          COALESCE(SUM(total_amount), 0)::numeric(14,2) AS total_revenue,
          COALESCE(SUM(paid_amount), 0)::numeric(14,2) AS collected_amount,
          COALESCE(SUM(balance_due), 0)::numeric(14,2) AS outstanding_receivables
        FROM invoices ${custFilter}
      `),
      query(`
        SELECT so.id, so.order_number, so.status, so.quantity, so.total_amount, so.promised_delivery_date,
               c.company_name AS customer_name,
               (SELECT pj.current_stage FROM production_jobs pj WHERE pj.sales_order_id = so.id LIMIT 1) AS current_stage
        FROM sales_orders so
        JOIN customers c ON c.id = so.customer_id
        ${custJoinFilter}
        ORDER BY so.created_at DESC LIMIT 8
      `),
      query(`
        SELECT TO_CHAR(DATE_TRUNC('month', issued_at), 'Mon YYYY') AS month,
               COALESCE(SUM(total_amount), 0)::numeric(14,2) AS revenue,
               COALESCE(SUM(paid_amount), 0)::numeric(14,2) AS collected
        FROM invoices
        ${custFilter}
        GROUP BY DATE_TRUNC('month', issued_at)
        ORDER BY DATE_TRUNC('month', issued_at) ASC
        LIMIT 12
      `),
    ]);

    res.json({
      success: true,
      data: {
        roleSlug: req.user.roleSlug,
        kpis: {
          ...orderStats.rows[0],
          ...machineStats.rows[0],
          ...qcStats.rows[0],
          ...invStats.rows[0],
          ...financeStats.rows[0],
        },
        stageBreakdown: stageProgress.rows,
        recentOrders: recentOrders.rows,
        revenueSeries: monthlyRevenue.rows,
      },
    });
  })
);

router.get(
  '/analytics',
  asyncHandler(async (req, res) => {
    const { startDate, endDate } = req.query;
    const dateFilter =
      startDate && endDate
        ? `WHERE created_at BETWEEN '${String(startDate).replace(/[^0-9-]/g, '')}' AND '${String(endDate).replace(/[^0-9-]/g, '')}'`
        : '';

    const [prodOutput, empProductivity, defectBreakdown, expenseBreakdown] = await Promise.all([
      query(`
        SELECT pj.job_number, pj.planned_qty, pj.completed_qty, pj.rejected_qty, pj.status,
               EXTRACT(DAY FROM COALESCE(pj.actual_completion, NOW()) - pj.created_at)::int AS lead_time_days
        FROM production_jobs pj
        ${dateFilter}
        ORDER BY pj.created_at DESC LIMIT 20
      `),
      query(`SELECT employee_code, full_name, department, shift, productivity_score FROM employees ORDER BY productivity_score DESC`),
      query(`
        SELECT defect_category, severity, SUM(quantity)::int AS total_defects
        FROM qc_defects
        GROUP BY defect_category, severity
        ORDER BY total_defects DESC
      `),
      query(`
        SELECT category, SUM(amount)::numeric(14,2) AS total_amount
        FROM expenses
        GROUP BY category
        ORDER BY total_amount DESC
      `),
    ]);

    res.json({
      success: true,
      data: {
        productionOutput: prodOutput.rows,
        employeeProductivity: empProductivity.rows,
        defectBreakdown: defectBreakdown.rows,
        expenseBreakdown: expenseBreakdown.rows,
      },
    });
  })
);

module.exports = router;
