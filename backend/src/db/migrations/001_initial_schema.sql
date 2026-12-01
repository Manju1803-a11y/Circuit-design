-- PCBFlowPro Initial Normalized PostgreSQL Schema
-- Supports full lifecycle: Enquiry -> RFQ -> Quotation -> PO/SO -> Engineering -> Planning -> Fabrication (14 stages) -> Assembly -> QC/Testing -> Dispatch -> Invoicing -> Payment

CREATE TABLE IF NOT EXISTS schema_migrations (
  id SERIAL PRIMARY KEY,
  filename VARCHAR(255) UNIQUE NOT NULL,
  applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 1. Roles & Permissions
CREATE TABLE IF NOT EXISTS roles (
  id SERIAL PRIMARY KEY,
  name VARCHAR(64) UNIQUE NOT NULL,
  slug VARCHAR(64) UNIQUE NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS permissions (
  id SERIAL PRIMARY KEY,
  code VARCHAR(100) UNIQUE NOT NULL,
  module VARCHAR(64) NOT NULL,
  description TEXT
);

CREATE TABLE IF NOT EXISTS role_permissions (
  role_id INTEGER NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  permission_id INTEGER NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
  PRIMARY KEY (role_id, permission_id)
);

-- 2. Customers & Suppliers (defined before users so customer portal users can link to customer_id)
CREATE TABLE IF NOT EXISTS customers (
  id SERIAL PRIMARY KEY,
  customer_code VARCHAR(32) UNIQUE NOT NULL,
  company_name VARCHAR(200) NOT NULL,
  contact_person VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL,
  phone VARCHAR(40),
  gstin VARCHAR(32),
  billing_address TEXT,
  shipping_address TEXT,
  city VARCHAR(80),
  state VARCHAR(80),
  country VARCHAR(80) DEFAULT 'India',
  credit_limit NUMERIC(14,2) NOT NULL DEFAULT 500000.00,
  outstanding_balance NUMERIC(14,2) NOT NULL DEFAULT 0.00,
  payment_terms VARCHAR(64) DEFAULT 'Net 30',
  industry VARCHAR(100),
  contacts_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  status VARCHAR(32) NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS suppliers (
  id SERIAL PRIMARY KEY,
  supplier_code VARCHAR(32) UNIQUE NOT NULL,
  company_name VARCHAR(200) NOT NULL,
  contact_person VARCHAR(120) NOT NULL,
  email VARCHAR(160),
  phone VARCHAR(40),
  gstin VARCHAR(32),
  address TEXT,
  category VARCHAR(100),
  lead_time_days INTEGER NOT NULL DEFAULT 7,
  rating NUMERIC(3,2) DEFAULT 4.50,
  outstanding_payable NUMERIC(14,2) NOT NULL DEFAULT 0.00,
  status VARCHAR(32) NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Users & Sessions
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(160) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  phone VARCHAR(40),
  role_id INTEGER NOT NULL REFERENCES roles(id),
  customer_id INTEGER REFERENCES customers(id) ON DELETE SET NULL,
  department VARCHAR(80),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  refresh_token_hash TEXT,
  reset_token_hash TEXT,
  reset_token_expires_at TIMESTAMPTZ,
  last_login_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS user_sessions (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  refresh_token_hash TEXT NOT NULL,
  user_agent TEXT,
  ip_address VARCHAR(64),
  is_revoked BOOLEAN NOT NULL DEFAULT FALSE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS customer_communications (
  id SERIAL PRIMARY KEY,
  customer_id INTEGER NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  channel VARCHAR(32) NOT NULL DEFAULT 'email',
  subject VARCHAR(200) NOT NULL,
  notes TEXT NOT NULL,
  follow_up_date DATE,
  follow_up_status VARCHAR(32) DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Enquiries & Quotations
CREATE TABLE IF NOT EXISTS enquiries (
  id SERIAL PRIMARY KEY,
  enquiry_number VARCHAR(32) UNIQUE NOT NULL,
  customer_id INTEGER NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
  assigned_to INTEGER REFERENCES users(id) ON DELETE SET NULL,
  project_name VARCHAR(200) NOT NULL,
  pcb_type VARCHAR(64) NOT NULL DEFAULT 'Multilayer',
  layer_count INTEGER NOT NULL DEFAULT 2 CHECK (layer_count BETWEEN 1 AND 32),
  board_length_mm NUMERIC(10,2) NOT NULL DEFAULT 100,
  board_width_mm NUMERIC(10,2) NOT NULL DEFAULT 100,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  material VARCHAR(64) NOT NULL DEFAULT 'FR-4',
  surface_finish VARCHAR(64) NOT NULL DEFAULT 'HASL',
  solder_mask_color VARCHAR(32) NOT NULL DEFAULT 'Green',
  silkscreen_color VARCHAR(32) NOT NULL DEFAULT 'White',
  board_thickness_mm NUMERIC(5,2) NOT NULL DEFAULT 1.6,
  copper_weight_oz NUMERIC(4,2) NOT NULL DEFAULT 1.0,
  assembly_required BOOLEAN NOT NULL DEFAULT FALSE,
  assembly_type VARCHAR(32) DEFAULT 'None',
  component_count INTEGER NOT NULL DEFAULT 0,
  testing_required VARCHAR(100) DEFAULT 'E-Test',
  order_tier VARCHAR(32) NOT NULL DEFAULT 'prototype',
  target_delivery_date DATE,
  follow_up_date DATE,
  status VARCHAR(32) NOT NULL DEFAULT 'new',
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS quotations (
  id SERIAL PRIMARY KEY,
  quotation_number VARCHAR(32) UNIQUE NOT NULL,
  enquiry_id INTEGER REFERENCES enquiries(id) ON DELETE SET NULL,
  customer_id INTEGER NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
  created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  approved_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  valid_until DATE NOT NULL,
  layer_count INTEGER NOT NULL DEFAULT 2,
  board_length_mm NUMERIC(10,2) NOT NULL DEFAULT 100,
  board_width_mm NUMERIC(10,2) NOT NULL DEFAULT 100,
  quantity INTEGER NOT NULL DEFAULT 10,
  material VARCHAR(64) NOT NULL DEFAULT 'FR-4',
  surface_finish VARCHAR(64) NOT NULL DEFAULT 'HASL',
  assembly_required BOOLEAN NOT NULL DEFAULT FALSE,
  fabrication_cost NUMERIC(14,2) NOT NULL DEFAULT 0,
  assembly_cost NUMERIC(14,2) NOT NULL DEFAULT 0,
  testing_charges NUMERIC(14,2) NOT NULL DEFAULT 0,
  tooling_nre_cost NUMERIC(14,2) NOT NULL DEFAULT 0,
  discount_percent NUMERIC(5,2) NOT NULL DEFAULT 0,
  discount_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
  subtotal NUMERIC(14,2) NOT NULL DEFAULT 0,
  gst_rate NUMERIC(5,2) NOT NULL DEFAULT 18.00,
  gst_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
  total_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
  lead_time_days INTEGER NOT NULL DEFAULT 10,
  status VARCHAR(32) NOT NULL DEFAULT 'draft',
  terms_and_conditions TEXT,
  notes TEXT,
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS quotation_items (
  id SERIAL PRIMARY KEY,
  quotation_id INTEGER NOT NULL REFERENCES quotations(id) ON DELETE CASCADE,
  item_name VARCHAR(200) NOT NULL,
  description TEXT,
  quantity INTEGER NOT NULL DEFAULT 1,
  unit_price NUMERIC(14,2) NOT NULL DEFAULT 0,
  line_total NUMERIC(14,2) NOT NULL DEFAULT 0
);

-- 5. Sales Orders & Purchase Orders
CREATE TABLE IF NOT EXISTS sales_orders (
  id SERIAL PRIMARY KEY,
  order_number VARCHAR(32) UNIQUE NOT NULL,
  quotation_id INTEGER REFERENCES quotations(id) ON DELETE SET NULL,
  customer_id INTEGER NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
  customer_po_number VARCHAR(80),
  created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  revision INTEGER NOT NULL DEFAULT 1,
  priority VARCHAR(24) NOT NULL DEFAULT 'normal',
  order_type VARCHAR(32) NOT NULL DEFAULT 'fabrication_and_assembly',
  quantity INTEGER NOT NULL,
  subtotal NUMERIC(14,2) NOT NULL DEFAULT 0,
  gst_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
  total_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
  order_date DATE NOT NULL DEFAULT CURRENT_DATE,
  promised_delivery_date DATE,
  actual_delivery_date DATE,
  status VARCHAR(32) NOT NULL DEFAULT 'confirmed',
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS order_items (
  id SERIAL PRIMARY KEY,
  sales_order_id INTEGER NOT NULL REFERENCES sales_orders(id) ON DELETE CASCADE,
  part_number VARCHAR(100) NOT NULL,
  description TEXT,
  layer_count INTEGER NOT NULL DEFAULT 2,
  board_length_mm NUMERIC(10,2) NOT NULL DEFAULT 100,
  board_width_mm NUMERIC(10,2) NOT NULL DEFAULT 100,
  material VARCHAR(64) NOT NULL DEFAULT 'FR-4',
  surface_finish VARCHAR(64) NOT NULL DEFAULT 'HASL',
  assembly_required BOOLEAN NOT NULL DEFAULT FALSE,
  quantity INTEGER NOT NULL,
  unit_price NUMERIC(14,2) NOT NULL DEFAULT 0,
  line_total NUMERIC(14,2) NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS order_revisions (
  id SERIAL PRIMARY KEY,
  sales_order_id INTEGER NOT NULL REFERENCES sales_orders(id) ON DELETE CASCADE,
  revision_number INTEGER NOT NULL,
  changed_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  change_summary TEXT NOT NULL,
  previous_snapshot JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS purchase_orders (
  id SERIAL PRIMARY KEY,
  po_number VARCHAR(32) UNIQUE NOT NULL,
  po_type VARCHAR(24) NOT NULL DEFAULT 'vendor', -- customer | vendor
  customer_id INTEGER REFERENCES customers(id) ON DELETE SET NULL,
  supplier_id INTEGER REFERENCES suppliers(id) ON DELETE SET NULL,
  sales_order_id INTEGER REFERENCES sales_orders(id) ON DELETE SET NULL,
  total_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
  expected_date DATE,
  status VARCHAR(32) NOT NULL DEFAULT 'issued',
  document_path TEXT,
  notes TEXT,
  created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Engineering & Design
CREATE TABLE IF NOT EXISTS engineering_files (
  id SERIAL PRIMARY KEY,
  sales_order_id INTEGER REFERENCES sales_orders(id) ON DELETE CASCADE,
  enquiry_id INTEGER REFERENCES enquiries(id) ON DELETE SET NULL,
  uploaded_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  approved_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  file_category VARCHAR(32) NOT NULL, -- gerber | bom | drill | zip | pick_and_place | drawing
  file_name VARCHAR(255) NOT NULL,
  original_name VARCHAR(255) NOT NULL,
  file_path TEXT NOT NULL,
  mime_type VARCHAR(120),
  file_size_bytes BIGINT NOT NULL DEFAULT 0,
  version INTEGER NOT NULL DEFAULT 1,
  pcb_specs JSONB NOT NULL DEFAULT '{}'::jsonb,
  dfm_checklist JSONB NOT NULL DEFAULT '{"trace_width_ok":true,"annular_ring_ok":true,"solder_mask_clearance_ok":true,"drill_aspect_ratio_ok":true,"bom_footprint_verified":true}'::jsonb,
  approval_status VARCHAR(32) NOT NULL DEFAULT 'pending', -- pending | approved | revision_required
  engineering_notes TEXT,
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS gerber_files (
  id SERIAL PRIMARY KEY,
  engineering_file_id INTEGER NOT NULL REFERENCES engineering_files(id) ON DELETE CASCADE,
  sales_order_id INTEGER REFERENCES sales_orders(id) ON DELETE CASCADE,
  layer_type VARCHAR(64) NOT NULL, -- top_copper | bottom_copper | inner_1 | solder_mask | silkscreen | drill | archive
  format VARCHAR(32) NOT NULL DEFAULT 'RS-274X',
  min_trace_mil NUMERIC(6,2) DEFAULT 5.0,
  min_space_mil NUMERIC(6,2) DEFAULT 5.0,
  min_drill_mm NUMERIC(6,3) DEFAULT 0.300,
  verified BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS inventory_items (
  id SERIAL PRIMARY KEY,
  sku VARCHAR(64) UNIQUE NOT NULL,
  name VARCHAR(200) NOT NULL,
  category VARCHAR(64) NOT NULL, -- laminate | copper_sheet | chemical | electronic_component | solder_paste | consumable | wip | finished_good
  unit VARCHAR(32) NOT NULL DEFAULT 'pcs',
  current_stock NUMERIC(14,3) NOT NULL DEFAULT 0,
  reserved_stock NUMERIC(14,3) NOT NULL DEFAULT 0,
  minimum_stock NUMERIC(14,3) NOT NULL DEFAULT 10,
  reorder_quantity NUMERIC(14,3) NOT NULL DEFAULT 50,
  unit_cost NUMERIC(14,2) NOT NULL DEFAULT 0,
  warehouse_location VARCHAR(80) DEFAULT 'Main Store - Rack A',
  supplier_id INTEGER REFERENCES suppliers(id) ON DELETE SET NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS bom_items (
  id SERIAL PRIMARY KEY,
  sales_order_id INTEGER NOT NULL REFERENCES sales_orders(id) ON DELETE CASCADE,
  engineering_file_id INTEGER REFERENCES engineering_files(id) ON DELETE SET NULL,
  inventory_item_id INTEGER REFERENCES inventory_items(id) ON DELETE SET NULL,
  designator VARCHAR(120) NOT NULL,
  part_number VARCHAR(120) NOT NULL,
  manufacturer VARCHAR(120),
  package_type VARCHAR(64),
  description TEXT,
  quantity_per_board INTEGER NOT NULL DEFAULT 1,
  placement_side VARCHAR(16) NOT NULL DEFAULT 'TOP',
  mount_type VARCHAR(16) NOT NULL DEFAULT 'SMT', -- SMT | THT
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Machines, Employees & Production Planning
CREATE TABLE IF NOT EXISTS machines (
  id SERIAL PRIMARY KEY,
  machine_code VARCHAR(32) UNIQUE NOT NULL,
  name VARCHAR(160) NOT NULL,
  department VARCHAR(48) NOT NULL, -- fabrication | assembly | testing
  stage_capability VARCHAR(80),
  capacity_per_hour NUMERIC(10,2) NOT NULL DEFAULT 50,
  utilization_pct NUMERIC(5,2) NOT NULL DEFAULT 0,
  status VARCHAR(32) NOT NULL DEFAULT 'idle', -- idle | running | maintenance | offline
  last_maintenance_date DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS employees (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  employee_code VARCHAR(32) UNIQUE NOT NULL,
  full_name VARCHAR(120) NOT NULL,
  department VARCHAR(64) NOT NULL,
  designation VARCHAR(80),
  shift VARCHAR(32) NOT NULL DEFAULT 'Day',
  hourly_rate NUMERIC(10,2) NOT NULL DEFAULT 250,
  productivity_score NUMERIC(5,2) NOT NULL DEFAULT 92.00,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS production_jobs (
  id SERIAL PRIMARY KEY,
  job_number VARCHAR(32) UNIQUE NOT NULL,
  sales_order_id INTEGER NOT NULL REFERENCES sales_orders(id) ON DELETE CASCADE,
  order_item_id INTEGER REFERENCES order_items(id) ON DELETE SET NULL,
  batch_number VARCHAR(64) UNIQUE NOT NULL,
  priority VARCHAR(24) NOT NULL DEFAULT 'normal', -- low | normal | high | urgent
  planned_qty INTEGER NOT NULL,
  completed_qty INTEGER NOT NULL DEFAULT 0,
  rejected_qty INTEGER NOT NULL DEFAULT 0,
  assembly_required BOOLEAN NOT NULL DEFAULT FALSE,
  current_stage VARCHAR(100) DEFAULT 'Design and Gerber verification',
  assigned_supervisor_id INTEGER REFERENCES employees(id) ON DELETE SET NULL,
  scheduled_start TIMESTAMPTZ,
  estimated_completion TIMESTAMPTZ,
  actual_completion TIMESTAMPTZ,
  status VARCHAR(32) NOT NULL DEFAULT 'planned', -- planned | in_progress | qc_hold | completed | delayed
  bottleneck_flag BOOLEAN NOT NULL DEFAULT FALSE,
  bottleneck_reason TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS production_stages (
  id SERIAL PRIMARY KEY,
  production_job_id INTEGER NOT NULL REFERENCES production_jobs(id) ON DELETE CASCADE,
  stage_category VARCHAR(24) NOT NULL DEFAULT 'fabrication', -- fabrication | assembly
  stage_order INTEGER NOT NULL,
  stage_name VARCHAR(100) NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'pending', -- pending | in_progress | completed | on_hold | failed
  operator_id INTEGER REFERENCES employees(id) ON DELETE SET NULL,
  machine_id INTEGER REFERENCES machines(id) ON DELETE SET NULL,
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  input_qty INTEGER NOT NULL DEFAULT 0,
  output_qty INTEGER NOT NULL DEFAULT 0,
  rejected_qty INTEGER NOT NULL DEFAULT 0,
  rejection_rate NUMERIC(5,2) NOT NULL DEFAULT 0,
  notes TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (production_job_id, stage_category, stage_order)
);

CREATE TABLE IF NOT EXISTS machine_schedules (
  id SERIAL PRIMARY KEY,
  machine_id INTEGER NOT NULL REFERENCES machines(id) ON DELETE CASCADE,
  production_job_id INTEGER NOT NULL REFERENCES production_jobs(id) ON DELETE CASCADE,
  employee_id INTEGER REFERENCES employees(id) ON DELETE SET NULL,
  shift_name VARCHAR(32) NOT NULL DEFAULT 'Shift A (06:00-14:00)',
  scheduled_start TIMESTAMPTZ NOT NULL,
  scheduled_end TIMESTAMPTZ NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'scheduled',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Inventory Traceability & Purchasing
CREATE TABLE IF NOT EXISTS material_batches (
  id SERIAL PRIMARY KEY,
  batch_number VARCHAR(64) UNIQUE NOT NULL,
  lot_number VARCHAR(64) NOT NULL,
  inventory_item_id INTEGER NOT NULL REFERENCES inventory_items(id) ON DELETE CASCADE,
  supplier_id INTEGER REFERENCES suppliers(id) ON DELETE SET NULL,
  received_qty NUMERIC(14,3) NOT NULL,
  remaining_qty NUMERIC(14,3) NOT NULL,
  unit_cost NUMERIC(14,2) NOT NULL DEFAULT 0,
  expiry_date DATE,
  qc_status VARCHAR(32) NOT NULL DEFAULT 'approved',
  received_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS inventory_transactions (
  id SERIAL PRIMARY KEY,
  inventory_item_id INTEGER NOT NULL REFERENCES inventory_items(id) ON DELETE CASCADE,
  batch_id INTEGER REFERENCES material_batches(id) ON DELETE SET NULL,
  transaction_type VARCHAR(32) NOT NULL, -- stock_in | stock_out | reserve | release | adjustment | wastage
  quantity NUMERIC(14,3) NOT NULL,
  unit_cost NUMERIC(14,2) NOT NULL DEFAULT 0,
  reference_type VARCHAR(48),
  reference_id INTEGER,
  performed_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS purchase_requests (
  id SERIAL PRIMARY KEY,
  pr_number VARCHAR(32) UNIQUE NOT NULL,
  inventory_item_id INTEGER NOT NULL REFERENCES inventory_items(id) ON DELETE CASCADE,
  supplier_id INTEGER REFERENCES suppliers(id) ON DELETE SET NULL,
  requested_qty NUMERIC(14,3) NOT NULL,
  estimated_cost NUMERIC(14,2) NOT NULL DEFAULT 0,
  needed_by DATE,
  status VARCHAR(32) NOT NULL DEFAULT 'pending', -- pending | approved | ordered | received | rejected
  requested_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  approved_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Quality Control & Testing
CREATE TABLE IF NOT EXISTS qc_inspections (
  id SERIAL PRIMARY KEY,
  inspection_number VARCHAR(32) UNIQUE NOT NULL,
  inspection_type VARCHAR(24) NOT NULL, -- IQC | IPQC | FQC | AOI
  production_job_id INTEGER REFERENCES production_jobs(id) ON DELETE CASCADE,
  material_batch_id INTEGER REFERENCES material_batches(id) ON DELETE SET NULL,
  inspector_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  sample_size INTEGER NOT NULL DEFAULT 1,
  passed_qty INTEGER NOT NULL DEFAULT 0,
  failed_qty INTEGER NOT NULL DEFAULT 0,
  status VARCHAR(32) NOT NULL DEFAULT 'pending', -- pending | passed | failed | rework
  root_cause TEXT,
  capa_action TEXT,
  notes TEXT,
  inspected_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS qc_defects (
  id SERIAL PRIMARY KEY,
  qc_inspection_id INTEGER NOT NULL REFERENCES qc_inspections(id) ON DELETE CASCADE,
  production_stage_id INTEGER REFERENCES production_stages(id) ON DELETE SET NULL,
  defect_code VARCHAR(48) NOT NULL,
  defect_category VARCHAR(80) NOT NULL,
  severity VARCHAR(24) NOT NULL DEFAULT 'minor', -- minor | major | critical
  quantity INTEGER NOT NULL DEFAULT 1,
  root_cause TEXT,
  rework_required BOOLEAN NOT NULL DEFAULT FALSE,
  rework_status VARCHAR(32) DEFAULT 'pending',
  capa_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS test_results (
  id SERIAL PRIMARY KEY,
  test_number VARCHAR(32) UNIQUE NOT NULL,
  production_job_id INTEGER NOT NULL REFERENCES production_jobs(id) ON DELETE CASCADE,
  test_type VARCHAR(32) NOT NULL, -- E-Test | ICT | FCT | AOI
  tested_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  total_boards INTEGER NOT NULL DEFAULT 0,
  passed_boards INTEGER NOT NULL DEFAULT 0,
  failed_boards INTEGER NOT NULL DEFAULT 0,
  pass_rate NUMERIC(5,2) NOT NULL DEFAULT 100,
  measurements JSONB NOT NULL DEFAULT '{}'::jsonb,
  status VARCHAR(32) NOT NULL DEFAULT 'passed', -- passed | failed | conditional
  notes TEXT,
  tested_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. Dispatch & Logistics
CREATE TABLE IF NOT EXISTS dispatches (
  id SERIAL PRIMARY KEY,
  dispatch_number VARCHAR(32) UNIQUE NOT NULL,
  challan_number VARCHAR(32) UNIQUE NOT NULL,
  sales_order_id INTEGER NOT NULL REFERENCES sales_orders(id) ON DELETE CASCADE,
  production_job_id INTEGER REFERENCES production_jobs(id) ON DELETE SET NULL,
  packed_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  approved_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  box_count INTEGER NOT NULL DEFAULT 1,
  total_weight_kg NUMERIC(10,2) NOT NULL DEFAULT 1.0,
  packing_list JSONB NOT NULL DEFAULT '[]'::jsonb,
  barcode_value VARCHAR(120) UNIQUE NOT NULL,
  qr_code_data TEXT NOT NULL,
  courier_name VARCHAR(120),
  tracking_number VARCHAR(120),
  status VARCHAR(32) NOT NULL DEFAULT 'packing', -- packing | approved | dispatched | in_transit | delivered
  dispatched_at TIMESTAMPTZ,
  delivered_at TIMESTAMPTZ,
  pod_file_path TEXT,
  pod_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. Finance & Accounting
CREATE TABLE IF NOT EXISTS invoices (
  id SERIAL PRIMARY KEY,
  invoice_number VARCHAR(32) UNIQUE NOT NULL,
  invoice_type VARCHAR(24) NOT NULL DEFAULT 'GST', -- GST | Proforma
  sales_order_id INTEGER REFERENCES sales_orders(id) ON DELETE SET NULL,
  customer_id INTEGER NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
  created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  subtotal NUMERIC(14,2) NOT NULL DEFAULT 0,
  gst_rate NUMERIC(5,2) NOT NULL DEFAULT 18.00,
  cgst_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
  sgst_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
  igst_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
  total_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
  paid_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
  balance_due NUMERIC(14,2) NOT NULL DEFAULT 0,
  due_date DATE NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'unpaid', -- unpaid | partial | paid | overdue | cancelled
  notes TEXT,
  issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS payments (
  id SERIAL PRIMARY KEY,
  payment_number VARCHAR(32) UNIQUE NOT NULL,
  payment_direction VARCHAR(24) NOT NULL DEFAULT 'incoming', -- incoming | outgoing
  invoice_id INTEGER REFERENCES invoices(id) ON DELETE SET NULL,
  customer_id INTEGER REFERENCES customers(id) ON DELETE SET NULL,
  supplier_id INTEGER REFERENCES suppliers(id) ON DELETE SET NULL,
  amount NUMERIC(14,2) NOT NULL CHECK (amount > 0),
  payment_method VARCHAR(48) NOT NULL DEFAULT 'NEFT/RTGS',
  reference_number VARCHAR(120),
  payment_date DATE NOT NULL DEFAULT CURRENT_DATE,
  notes TEXT,
  recorded_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS expenses (
  id SERIAL PRIMARY KEY,
  expense_number VARCHAR(32) UNIQUE NOT NULL,
  category VARCHAR(80) NOT NULL,
  description TEXT NOT NULL,
  amount NUMERIC(14,2) NOT NULL CHECK (amount > 0),
  vendor_name VARCHAR(160),
  expense_date DATE NOT NULL DEFAULT CURRENT_DATE,
  status VARCHAR(32) NOT NULL DEFAULT 'approved',
  recorded_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. Notifications, Audit Logs & AI Insights
CREATE TABLE IF NOT EXISTS notifications (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  role_target VARCHAR(64),
  title VARCHAR(200) NOT NULL,
  message TEXT NOT NULL,
  type VARCHAR(32) NOT NULL DEFAULT 'info', -- info | warning | alert | success
  entity_type VARCHAR(64),
  entity_id INTEGER,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  action VARCHAR(100) NOT NULL,
  entity_type VARCHAR(64) NOT NULL,
  entity_id INTEGER,
  old_values JSONB,
  new_values JSONB,
  ip_address VARCHAR(64),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ai_insights (
  id SERIAL PRIMARY KEY,
  insight_type VARCHAR(64) NOT NULL,
  title VARCHAR(200) NOT NULL,
  summary TEXT NOT NULL,
  recommendations JSONB NOT NULL DEFAULT '[]'::jsonb,
  metrics_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
  generated_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  model_used VARCHAR(64),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
