-- Performance Indexes for PCBFlowPro ERP

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_role_id ON users(role_id);
CREATE INDEX IF NOT EXISTS idx_users_customer_id ON users(customer_id);

CREATE INDEX IF NOT EXISTS idx_enquiries_customer_status ON enquiries(customer_id, status);
CREATE INDEX IF NOT EXISTS idx_quotations_customer_status ON quotations(customer_id, status);
CREATE INDEX IF NOT EXISTS idx_sales_orders_customer_status ON sales_orders(customer_id, status);
CREATE INDEX IF NOT EXISTS idx_sales_orders_promised_date ON sales_orders(promised_delivery_date);

CREATE INDEX IF NOT EXISTS idx_engineering_files_order ON engineering_files(sales_order_id, file_category);
CREATE INDEX IF NOT EXISTS idx_bom_items_order ON bom_items(sales_order_id);

CREATE INDEX IF NOT EXISTS idx_production_jobs_order_status ON production_jobs(sales_order_id, status);
CREATE INDEX IF NOT EXISTS idx_production_jobs_batch ON production_jobs(batch_number);
CREATE INDEX IF NOT EXISTS idx_production_stages_job_cat ON production_stages(production_job_id, stage_category, stage_order);
CREATE INDEX IF NOT EXISTS idx_machine_schedules_machine_time ON machine_schedules(machine_id, scheduled_start, scheduled_end);

CREATE INDEX IF NOT EXISTS idx_inventory_items_category ON inventory_items(category);
CREATE INDEX IF NOT EXISTS idx_inventory_tx_item_date ON inventory_transactions(inventory_item_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_material_batches_item ON material_batches(inventory_item_id, remaining_qty);

CREATE INDEX IF NOT EXISTS idx_qc_inspections_job_type ON qc_inspections(production_job_id, inspection_type);
CREATE INDEX IF NOT EXISTS idx_test_results_job_type ON test_results(production_job_id, test_type);
CREATE INDEX IF NOT EXISTS idx_dispatches_order_status ON dispatches(sales_order_id, status);

CREATE INDEX IF NOT EXISTS idx_invoices_customer_status ON invoices(customer_id, status);
CREATE INDEX IF NOT EXISTS idx_payments_invoice ON payments(invoice_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user_read ON notifications(user_id, is_read, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_entity ON audit_logs(entity_type, entity_id, created_at DESC);
