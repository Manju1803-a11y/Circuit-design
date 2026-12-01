const bcrypt = require('bcryptjs');
const { pool, withTransaction } = require('../config/db');
const {
  ROLES,
  PERMISSIONS,
  ROLE_PERMISSION_MAP,
  FABRICATION_STAGES,
  ASSEMBLY_STAGES,
} = require('./constants');
const { calculateQuotationPricing } = require('../services/quotationCalcService');

async function seedDatabase() {
  await withTransaction(async (client) => {
    console.log('Seeding roles and permissions...');
    const roleIds = {};
    for (const r of ROLES) {
      const res = await client.query(
        `INSERT INTO roles (name, slug, description)
         VALUES ($1, $2, $3)
         ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description
         RETURNING id`,
        [r.name, r.slug, r.description]
      );
      roleIds[r.slug] = res.rows[0].id;
    }

    const permIds = {};
    for (const p of PERMISSIONS) {
      const res = await client.query(
        `INSERT INTO permissions (code, module, description)
         VALUES ($1, $2, $3)
         ON CONFLICT (code) DO UPDATE SET module = EXCLUDED.module, description = EXCLUDED.description
         RETURNING id`,
        [p.code, p.module, p.description]
      );
      permIds[p.code] = res.rows[0].id;
    }

    for (const [roleSlug, codes] of Object.entries(ROLE_PERMISSION_MAP)) {
      const rId = roleIds[roleSlug];
      if (rId) await client.query('DELETE FROM role_permissions WHERE role_id = $1', [rId]);
      for (const code of codes) {
        const pId = permIds[code];
        if (rId && pId) {
          await client.query(
            `INSERT INTO role_permissions (role_id, permission_id)
             VALUES ($1, $2) ON CONFLICT DO NOTHING`,
            [rId, pId]
          );
        }
      }
    }

    // Customers
    console.log('Seeding customers and suppliers...');
    const customersData = [
      ['CUST-001', 'Apex Embedded Systems Pvt Ltd', 'Vikram Mehta', 'vikram@apexembedded.in', '+91-9845011223', '29AABCA1234D1Z5', 'Plot 14, Peenya Industrial Area, Bengaluru', 'Bengaluru', 'Karnataka', 1200000, 145000, 'Industrial Automation'],
      ['CUST-002', 'VoltDrive EV Powertrain Ltd', 'Ananya Rao', 'ananya@voltdrive.io', '+91-9886022334', '29AABCV5678E1Z2', 'Sector 5, Hosur Electronics Park', 'Hosur', 'Tamil Nadu', 2500000, 320000, 'Electric Vehicles'],
      ['CUST-003', 'MedPulse Diagnostics Pvt Ltd', 'Dr. Rohan Nair', 'procurement@medpulse.in', '+91-9900133445', '27AABCM9012F1Z8', 'MIDC Chakan Phase II, Pune', 'Pune', 'Maharashtra', 1500000, 0, 'Medical Devices'],
    ];

    const customerIds = [];
    for (const c of customersData) {
      const res = await client.query(
        `INSERT INTO customers (
          customer_code, company_name, contact_person, email, phone, gstin, billing_address,
          shipping_address, city, state, credit_limit, outstanding_balance, industry
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$7,$8,$9,$10,$11,$12)
        ON CONFLICT (customer_code) DO UPDATE SET company_name = EXCLUDED.company_name
        RETURNING id`,
        c
      );
      customerIds.push(res.rows[0].id);
    }

    const suppliersData = [
      ['SUP-001', 'Isola Laminates India', 'Suresh Kulkarni', 'sales@isolaindia.com', '+91-9820011220', '27AAACI4421H1Z1', 'FR-4 & High-Tg Laminates', 5, 4.8],
      ['SUP-002', 'Mouser Components Distribution', 'Priya Iyer', 'orders@mouser-dist.in', '+91-8041234567', '29AABCM7722K1Z3', 'ICs & Passive Components', 7, 4.9],
      ['SUP-003', 'Atotech Surface Chemistry', 'Rakesh Verma', 'supply@atotech-chem.in', '+91-9811099887', '07AAACA8821L1Z9', 'Etching & Plating Chemicals', 4, 4.6],
    ];

    const supplierIds = [];
    for (const s of suppliersData) {
      const res = await client.query(
        `INSERT INTO suppliers (
          supplier_code, company_name, contact_person, email, phone, gstin, category, lead_time_days, rating
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
        ON CONFLICT (supplier_code) DO UPDATE SET company_name = EXCLUDED.company_name
        RETURNING id`,
        s
      );
      supplierIds.push(res.rows[0].id);
    }

    // Users across all 11 roles
    console.log('Seeding users for all 11 roles...');
    const passwordHash = await bcrypt.hash('Trivector@2026', 10);
    const usersSeed = [
      ['Arjun Sharma', 'superadmin@trivectorsolutions.com', 'super_admin', 'Executive', null],
      ['Neha Kapoor', 'admin@trivectorsolutions.com', 'company_admin', 'Administration', null],
      ['Rajesh Menon', 'production@trivectorsolutions.com', 'production_manager', 'Production', null],
      ['Kavita Deshmukh', 'engineering@trivectorsolutions.com', 'engineering_manager', 'Engineering', null],
      ['Siddharth Joshi', 'qc@trivectorsolutions.com', 'qc_manager', 'Quality Control', null],
      ['Deepak Patil', 'inventory@trivectorsolutions.com', 'inventory_manager', 'Inventory', null],
      ['Meera Krishnan', 'sales@trivectorsolutions.com', 'sales_executive', 'Sales & CRM', null],
      ['Anil Gupta', 'finance@trivectorsolutions.com', 'finance_manager', 'Finance', null],
      ['Karan Malhotra', 'dispatch@trivectorsolutions.com', 'dispatch_manager', 'Logistics', null],
      ['Manoj Kumar', 'operator@trivectorsolutions.com', 'production_operator', 'Shop Floor', null],
      ['Vikram Mehta', 'customer@apexembedded.in', 'customer', 'Customer Portal', customerIds[0]],
    ];

    const userIds = {};
    for (const [fullName, email, roleSlug, dept, custId] of usersSeed) {
      const res = await client.query(
        `INSERT INTO users (full_name, email, password_hash, role_id, customer_id, department, is_active)
         VALUES ($1,$2,$3,$4,$5,$6,TRUE)
         ON CONFLICT (email) DO UPDATE SET role_id = EXCLUDED.role_id, customer_id = EXCLUDED.customer_id
         RETURNING id`,
        [fullName, email, passwordHash, roleIds[roleSlug], custId, dept]
      );
      userIds[roleSlug] = res.rows[0].id;
    }

    // Seed triVector industrial-automation sales opportunities (safe to rerun).
    const salesLeadSeeds = [
      ['TVS-SEED-001','Apex Packaging Systems','Ravi Shetty','ravi@apexpackaging.example','+91 98450 11223','Packaging','AC / VFD Drives','Conveyor line motor speed control',485000,65,'proposal','high','Website',userIds.sales_executive],
      ['TVS-SEED-002','Nandi Precision Components','Sneha Rao','sneha@nandi-precision.example','+91 99001 33445','Automotive','Servo Drives & Motors','Precision indexing and pick-and-place',920000,40,'qualified','normal','Referral',userIds.sales_executive],
      ['TVS-SEED-003','GreenField Foods','Manoj Nair','manoj@greenfieldfoods.example','+91 98860 22334','Food & Beverage','PLC Systems','Packaging machine control upgrade',310000,20,'contacted','normal','Trade show',userIds.sales_executive],
      ['TVS-SEED-004','Vega Machine Builders','Priya Kulkarni','priya@vegamachines.example','+91 90352 50481','Machine Building','Industrial Robotics','Robotic case-packing cell feasibility',1650000,10,'new','urgent','Website',userIds.sales_executive]
    ];
    for (const lead of salesLeadSeeds) {
      await client.query(
        `INSERT INTO sales_leads (lead_number,company_name,contact_person,email,phone,industry,product_interest,application,estimated_value,probability,stage,priority,source,owner_id)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14) ON CONFLICT (lead_number) DO NOTHING`,
        lead
      );
    }

    // Machines & Employees
    const machinesSeed = [
      ['MCH-01', 'Orbotech LDI Laser Direct Imager', 'fabrication', 'Inner/Outer-layer imaging', 45, 84.5, 'running'],
      ['MCH-02', 'Schmoll 6-Spindle CNC Driller', 'fabrication', 'Drilling', 60, 78.0, 'running'],
      ['MCH-03', 'Penta Vacuum Multilayer Press', 'fabrication', 'Lamination', 25, 68.0, 'idle'],
      ['MCH-04', 'Yamaha YSM20R High-Speed Pick & Place', 'assembly', 'SMT pick-and-place', 120, 88.2, 'running'],
      ['MCH-05', 'Heller 1809MKIII Reflow Oven', 'assembly', 'Reflow soldering', 110, 74.0, 'running'],
      ['MCH-06', 'Koh Young 3D AOI System', 'testing', 'AOI inspection', 95, 65.5, 'idle'],
      ['MCH-07', 'ATG Flying Probe E-Tester', 'testing', 'Electrical testing', 80, 72.0, 'running'],
    ];

    const machineIds = [];
    for (const m of machinesSeed) {
      const res = await client.query(
        `INSERT INTO machines (machine_code, name, department, stage_capability, capacity_per_hour, utilization_pct, status)
         VALUES ($1,$2,$3,$4,$5,$6,$7)
         ON CONFLICT (machine_code) DO UPDATE SET status = EXCLUDED.status
         RETURNING id`,
        m
      );
      machineIds.push(res.rows[0].id);
    }

    const empRes = await client.query(
      `INSERT INTO employees (user_id, employee_code, full_name, department, designation, shift, hourly_rate, productivity_score)
       VALUES
         ($1, 'EMP-101', 'Manoj Kumar', 'Fabrication', 'Senior CNC & Plating Operator', 'Shift A (06:00-14:00)', 320, 94.5),
         ($2, 'EMP-102', 'Rajesh Menon', 'Production', 'Production Manager', 'Day Shift', 650, 96.0),
         (NULL, 'EMP-103', 'Sunita Verma', 'Assembly', 'SMT Line Specialist', 'Shift A (06:00-14:00)', 340, 93.2)
       ON CONFLICT (employee_code) DO UPDATE SET productivity_score = EXCLUDED.productivity_score
       RETURNING id`,
      [userIds.production_operator, userIds.production_manager]
    );
    const operatorId = empRes.rows[0].id;

    // Inventory Items & Batches
    const inventorySeed = [
      ['RM-FR4-16', 'FR-4 Tg150 Core Laminate (1.6mm, 1oz)', 'laminate', 'sheets', 180, 20, 40, 100, 1450, 'Rack A-01', supplierIds[0]],
      ['RM-CU-1OZ', 'Electrolytic Copper Foil Sheet 1oz', 'copper_sheet', 'sheets', 95, 10, 30, 80, 980, 'Rack A-04', supplierIds[0]],
      ['CH-ETCH-01', 'Alkaline Cupric Chloride Etchant', 'chemical', 'liters', 28, 0, 35, 100, 420, 'Chem Bay 2', supplierIds[2]],
      ['CMP-STM32', 'STM32F407VGT6 ARM Cortex-M4 MCU', 'electronic_component', 'pcs', 420, 50, 100, 300, 485, 'ESD Vault B-12', supplierIds[1]],
      ['CMP-0603R', '0603 SMD Resistor Kit 10k Ohm 1%', 'electronic_component', 'pcs', 12000, 1200, 2000, 5000, 0.45, 'ESD Vault B-02', supplierIds[1]],
      ['CON-SAC305', 'SAC305 Lead-Free Solder Paste (500g Jar)', 'solder_paste', 'jars', 14, 2, 18, 30, 3200, 'Cold Storage C-01', supplierIds[2]],
    ];

    const invIds = [];
    for (const inv of inventorySeed) {
      const res = await client.query(
        `INSERT INTO inventory_items (
          sku, name, category, unit, current_stock, reserved_stock, minimum_stock,
          reorder_quantity, unit_cost, warehouse_location, supplier_id
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
        ON CONFLICT (sku) DO UPDATE SET current_stock = EXCLUDED.current_stock
        RETURNING id`,
        inv
      );
      invIds.push(res.rows[0].id);
    }

    await client.query(
      `INSERT INTO material_batches (batch_number, lot_number, inventory_item_id, supplier_id, received_qty, remaining_qty, unit_cost, qc_status)
       VALUES
         ('MB-2026-001', 'LOT-ISO-881', $1, $3, 200, 180, 1450, 'approved'),
         ('MB-2026-002', 'LOT-MOU-442', $2, $4, 500, 420, 485, 'approved')
       ON CONFLICT (batch_number) DO NOTHING`,
      [invIds[0], invIds[3], supplierIds[0], supplierIds[1]]
    );

    // Check if core transactional demo data already seeded
    const existingOrders = await client.query('SELECT COUNT(*)::int AS cnt FROM sales_orders');
    if (existingOrders.rows[0].cnt === 0) {
      console.log('Seeding enquiries, quotations, orders, jobs, stages, QC, dispatch, and finance...');

      // Enquiries
      const enq1 = await client.query(
        `INSERT INTO enquiries (
          enquiry_number, customer_id, assigned_to, project_name, pcb_type, layer_count,
          board_length_mm, board_width_mm, quantity, material, surface_finish,
          assembly_required, assembly_type, component_count, testing_required, order_tier,
          target_delivery_date, follow_up_date, status, notes
        ) VALUES
          ('ENQ-2026-0001', $1, $4, 'Industrial PLC Controller Rev 3', 'Multilayer', 4, 120, 90, 100, 'FR-4', 'ENIG', TRUE, 'SMT+THT', 68, 'AOI + E-Test + FCT', 'small_batch', CURRENT_DATE + 12, CURRENT_DATE + 2, 'quoted', '4-layer impedance controlled industrial board'),
          ('ENQ-2026-0002', $2, $4, 'BMS Master Control Board v2.1', 'High-Tg Multilayer', 6, 160, 110, 250, 'High-Tg FR-4', 'ENIG', TRUE, 'SMT', 112, 'ICT + FCT', 'mass_production', CURRENT_DATE + 18, CURRENT_DATE + 1, 'new', 'EV battery management high-copper 2oz board'),
          ('ENQ-2026-0003', $3, $4, 'Patient Telemetry Sensor Proto', 'Rigid-Flex', 4, 65, 45, 25, 'FR-4', 'Lead-Free HASL', FALSE, 'None', 0, 'E-Test', 'prototype', CURRENT_DATE + 7, CURRENT_DATE + 3, 'quoted', 'Medical grade prototype')
        RETURNING *`,
        [customerIds[0], customerIds[1], customerIds[2], userIds.sales_executive]
      );

      // Quotations
      const calc1 = calculateQuotationPricing({
        layerCount: 4, boardLengthMm: 120, boardWidthMm: 90, quantity: 100,
        material: 'FR-4', surfaceFinish: 'ENIG', assemblyRequired: true, componentCount: 68, testingRequired: 'FCT', discountPercent: 5,
      });
      const calc2 = calculateQuotationPricing({
        layerCount: 6, boardLengthMm: 160, boardWidthMm: 110, quantity: 250,
        material: 'High-Tg FR-4', surfaceFinish: 'ENIG', assemblyRequired: true, componentCount: 112, testingRequired: 'ICT+FCT', discountPercent: 8,
      });

      const qtRes = await client.query(
        `INSERT INTO quotations (
          quotation_number, enquiry_id, customer_id, created_by, approved_by, valid_until,
          layer_count, board_length_mm, board_width_mm, quantity, material, surface_finish, assembly_required,
          fabrication_cost, assembly_cost, testing_charges, tooling_nre_cost, discount_percent, discount_amount,
          subtotal, gst_rate, gst_amount, total_amount, lead_time_days, status, approved_at
        ) VALUES
          ('QT-2026-0001', $1, $3, $5, $6, CURRENT_DATE + 30, 4, 120, 90, 100, 'FR-4', 'ENIG', TRUE,
           $7, $8, $9, $10, $11, $12, $13, 18, $14, $15, $16, 'converted', NOW()),
          ('QT-2026-0002', $2, $4, $5, NULL, CURRENT_DATE + 30, 6, 160, 110, 250, 'High-Tg FR-4', 'ENIG', TRUE,
           $17, $18, $19, $20, $21, $22, $23, 18, $24, $25, $26, 'sent', NULL)
        RETURNING *`,
        [
          enq1.rows[0].id, enq1.rows[1].id, customerIds[0], customerIds[1],
          userIds.sales_executive, userIds.company_admin,
          calc1.fabricationCost, calc1.assemblyCost, calc1.testingCharges, calc1.toolingNreCost,
          calc1.discountPercent, calc1.discountAmount, calc1.subtotal, calc1.gstAmount, calc1.totalAmount, calc1.leadTimeDays,
          calc2.fabricationCost, calc2.assemblyCost, calc2.testingCharges, calc2.toolingNreCost,
          calc2.discountPercent, calc2.discountAmount, calc2.subtotal, calc2.gstAmount, calc2.totalAmount, calc2.leadTimeDays,
        ]
      );

      // Sales Orders (1 in production, 1 completed/dispatched)
      const soRes = await client.query(
        `INSERT INTO sales_orders (
          order_number, quotation_id, customer_id, customer_po_number, created_by, revision, priority,
          order_type, quantity, subtotal, gst_amount, total_amount, order_date, promised_delivery_date, status, notes
        ) VALUES
          ('SO-2026-0001', $1, $2, 'APEX-PO-8841', $4, 1, 'high', 'fabrication_and_assembly', 100, $5, $6, $7, CURRENT_DATE - 5, CURRENT_DATE + 7, 'in_production', 'Priority PLC batch'),
          ('SO-2026-0002', NULL, $3, 'MED-PO-2091', $4, 1, 'normal', 'fabrication_only', 50, 48000, 8640, 56640, CURRENT_DATE - 14, CURRENT_DATE - 1, 'dispatched', 'Medical telemetry prototype batch')
        RETURNING *`,
        [qtRes.rows[0].id, customerIds[0], customerIds[2], userIds.sales_executive, calc1.subtotal, calc1.gstAmount, calc1.totalAmount]
      );
      const so1 = soRes.rows[0];
      const so2 = soRes.rows[1];

      await client.query(
        `INSERT INTO order_items (sales_order_id, part_number, description, layer_count, board_length_mm, board_width_mm, material, surface_finish, assembly_required, quantity, unit_price, line_total)
         VALUES
           ($1, 'PLC-CTRL-R3', '4-Layer Industrial PLC Controller PCBA', 4, 120, 90, 'FR-4', 'ENIG', TRUE, 100, $3, $4),
           ($2, 'MED-TEL-V1', '4-Layer Medical Telemetry PCB', 4, 65, 45, 'FR-4', 'Lead-Free HASL', FALSE, 50, 960, 48000)`,
        [so1.id, so2.id, (calc1.subtotal / 100).toFixed(2), calc1.subtotal]
      );

      // Engineering Files & BOM
      const efRes = await client.query(
        `INSERT INTO engineering_files (
          sales_order_id, uploaded_by, approved_by, file_category, file_name, original_name, file_path,
          mime_type, file_size_bytes, version, pcb_specs, approval_status, engineering_notes, approved_at
        ) VALUES
          ($1, $2, $2, 'gerber', 'plc_ctrl_r3_gerbers.zip', 'PLC_CTRL_R3_Gerbers_v1.zip', 'uploads/sample_plc_gerbers.zip', 'application/zip', 482310, 1, '{"layers":4,"minTrace":"5mil","impedance":"50ohm"}', 'approved', 'DFM verified; 0.3mm vias confirmed.', NOW()),
          ($1, $2, $2, 'bom', 'plc_ctrl_r3_bom.csv', 'PLC_CTRL_R3_BOM_v1.csv', 'uploads/sample_plc_bom.csv', 'text/csv', 14200, 1, '{"uniqueParts":24,"placements":68}', 'approved', 'All footprints matched IPC-7351.', NOW())
        RETURNING *`,
        [so1.id, userIds.engineering_manager]
      );

      await client.query(
        `INSERT INTO bom_items (sales_order_id, engineering_file_id, inventory_item_id, designator, part_number, manufacturer, package_type, description, quantity_per_board, placement_side, mount_type)
         VALUES
           ($1, $2, $3, 'U1', 'STM32F407VGT6', 'STMicroelectronics', 'LQFP-100', '32-bit ARM Cortex-M4 MCU', 1, 'TOP', 'SMT'),
           ($1, $2, $4, 'R1-R12', 'RC0603FR-0710KL', 'Yageo', '0603', '10k Ohm 1% Thick Film Resistor', 12, 'TOP', 'SMT')`,
        [so1.id, efRes.rows[0].id, invIds[3], invIds[4]]
      );

      // Production Jobs
      const jobRes = await client.query(
        `INSERT INTO production_jobs (
          job_number, sales_order_id, batch_number, priority, planned_qty, completed_qty, rejected_qty,
          assembly_required, current_stage, assigned_supervisor_id, scheduled_start, estimated_completion, status, bottleneck_flag, bottleneck_reason
        ) VALUES
          ('JOB-2026-0001', $1, 'BATCH-2026-0001', 'high', 100, 0, 2, TRUE, 'Drilling', $3, NOW() - INTERVAL '3 days', NOW() + INTERVAL '5 days', 'in_progress', TRUE, 'CNC Drill Spindle #3 calibration check (2.0% micro-via burr)'),
          ('JOB-2026-0002', $2, 'BATCH-2026-0002', 'normal', 50, 49, 1, FALSE, 'Completed', $3, NOW() - INTERVAL '12 days', NOW() - INTERVAL '2 days', 'completed', FALSE, NULL)
        RETURNING *`,
        [so1.id, so2.id, operatorId]
      );
      const job1 = jobRes.rows[0];
      const job2 = jobRes.rows[1];

      // Populate all 14 fabrication stages + 10 assembly stages for JOB-2026-0001 (first 5 completed, stage 6 in_progress)
      for (let i = 0; i < FABRICATION_STAGES.length; i += 1) {
        const stageStatus = i < 5 ? 'completed' : i === 5 ? 'in_progress' : 'pending';
        const inQty = i <= 5 ? 100 : 0;
        const rejQty = i === 3 ? 1 : i === 5 ? 1 : 0;
        const outQty = i < 5 ? 100 - (i >= 3 ? 1 : 0) : 0;
        await client.query(
          `INSERT INTO production_stages (
            production_job_id, stage_category, stage_order, stage_name, status, operator_id, machine_id,
            started_at, completed_at, input_qty, output_qty, rejected_qty, rejection_rate
          ) VALUES ($1,'fabrication',$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
          [
            job1.id, i + 1, FABRICATION_STAGES[i], stageStatus, operatorId, machineIds[i % 3],
            i <= 5 ? new Date(Date.now() - (6 - i) * 3600000 * 6) : null,
            i < 5 ? new Date(Date.now() - (5 - i) * 3600000 * 6) : null,
            inQty, outQty, rejQty, inQty > 0 ? Number(((rejQty / inQty) * 100).toFixed(2)) : 0,
          ]
        );
      }

      for (let i = 0; i < ASSEMBLY_STAGES.length; i += 1) {
        await client.query(
          `INSERT INTO production_stages (
            production_job_id, stage_category, stage_order, stage_name, status, input_qty
          ) VALUES ($1,'assembly',$2,$3,'pending',0)`,
          [job1.id, i + 1, ASSEMBLY_STAGES[i]]
        );
      }

      // Populate completed 14 stages for JOB-2026-0002
      for (let i = 0; i < FABRICATION_STAGES.length; i += 1) {
        await client.query(
          `INSERT INTO production_stages (
            production_job_id, stage_category, stage_order, stage_name, status, operator_id, machine_id,
            started_at, completed_at, input_qty, output_qty, rejected_qty, rejection_rate
          ) VALUES ($1,'fabrication',$2,$3,'completed',$4,$5,NOW()-INTERVAL '10 days',NOW()-INTERVAL '3 days',50,49,1,2.0)`,
          [job2.id, i + 1, FABRICATION_STAGES[i], operatorId, machineIds[i % 3]]
        );
      }

      // QC Inspections, Defects & Test Results
      const qcRes = await client.query(
        `INSERT INTO qc_inspections (
          inspection_number, inspection_type, production_job_id, inspector_id, sample_size, passed_qty, failed_qty, status, root_cause, capa_action
        ) VALUES
          ('QC-2026-0001', 'IPQC', $1, $3, 25, 23, 2, 'rework', 'Inner layer etching undercut on trace #14', 'Recalibrated etchant spray pressure and conveyor speed'),
          ('QC-2026-0002', 'FQC', $2, $3, 50, 49, 1, 'passed', 'Minor solder mask bridge on 1 panel', 'Final inspection cleared 49 boards for dispatch')
        RETURNING *`,
        [job1.id, job2.id, userIds.qc_manager]
      );

      await client.query(
        `INSERT INTO qc_defects (qc_inspection_id, defect_code, defect_category, severity, quantity, root_cause, rework_required, rework_status, capa_notes)
         VALUES ($1, 'DEF-ETCH-04', 'Over-etching / Trace Width Deviation', 'major', 2, 'Spray nozzle pressure variance', TRUE, 'completed', 'Nozzle #4 replaced; IPQC verified next lot.')`,
        [qcRes.rows[0].id]
      );

      await client.query(
        `INSERT INTO test_results (test_number, production_job_id, test_type, tested_by, total_boards, passed_boards, failed_boards, pass_rate, measurements, status)
         VALUES ('TST-2026-0001', $1, 'E-Test', $2, 50, 49, 1, 98.00, '{"continuity":"PASS","isolation_Mohm":150,"net_count":312}', 'passed')`,
        [job2.id, userIds.qc_manager]
      );

      // Dispatch, Invoices, Payments, Expenses
      await client.query(
        `INSERT INTO dispatches (
          dispatch_number, challan_number, sales_order_id, production_job_id, packed_by, approved_by,
          box_count, total_weight_kg, packing_list, barcode_value, qr_code_data, courier_name, tracking_number,
          status, dispatched_at
        ) VALUES (
          'DSP-2026-0001', 'CHL-2026-0001', $1, $2, $3, $3, 2, 4.80,
          '[{"part":"MED-TEL-V1","qty":49,"batch":"BATCH-2026-0002"}]',
          'PCBFP-DSP-2026-0001',
          '{"dispatch":"DSP-2026-0001","order":"SO-2026-0002","batch":"BATCH-2026-0002","qty":49}',
          'BlueDart Priority Air', 'BD789123456IN', 'in_transit', NOW() - INTERVAL '1 day'
        )`,
        [so2.id, job2.id, userIds.dispatch_manager]
      );

      const invRes = await client.query(
        `INSERT INTO invoices (
          invoice_number, invoice_type, sales_order_id, customer_id, created_by,
          subtotal, gst_rate, cgst_amount, sgst_amount, igst_amount, total_amount, paid_amount, balance_due, due_date, status
        ) VALUES
          ('INV-2026-0001', 'Proforma', $1, $3, $5, $6, 18, $7, $8, 0, $9, 50000, $10, CURRENT_DATE + 15, 'partial'),
          ('INV-2026-0002', 'GST', $2, $4, $5, 48000, 18, 0, 0, 8640, 56640, 56640, 0, CURRENT_DATE + 30, 'paid')
        RETURNING *`,
        [
          so1.id, so2.id, customerIds[0], customerIds[2], userIds.finance_manager,
          calc1.subtotal, (calc1.gstAmount / 2).toFixed(2), (calc1.gstAmount / 2).toFixed(2),
          calc1.totalAmount, (calc1.totalAmount - 50000).toFixed(2),
        ]
      );

      await client.query(
        `INSERT INTO payments (payment_number, payment_direction, invoice_id, customer_id, amount, payment_method, reference_number, recorded_by)
         VALUES
           ('PAY-2026-0001', 'incoming', $1, $3, 50000, 'NEFT/RTGS', 'UTR9918273645', $5),
           ('PAY-2026-0002', 'incoming', $2, $4, 56640, 'NEFT/RTGS', 'UTR8847561920', $5)`,
        [invRes.rows[0].id, invRes.rows[1].id, customerIds[0], customerIds[2], userIds.finance_manager]
      );

      await client.query(
        `INSERT INTO expenses (expense_number, category, description, amount, vendor_name, recorded_by)
         VALUES
           ('EXP-2026-0001', 'Raw Materials', 'Monthly copper-clad laminate restock', 185000, 'Isola Laminates India', $1),
           ('EXP-2026-0002', 'Utilities & Cleanroom', 'Cleanroom HVAC & plating power load', 42500, 'BESCOM Industrial', $1)`,
        [userIds.finance_manager]
      );

      await client.query(
        `INSERT INTO purchase_requests (pr_number, inventory_item_id, supplier_id, requested_qty, estimated_cost, needed_by, status, requested_by)
         VALUES
           ('PR-2026-0001', $1, $3, 100, 42000, CURRENT_DATE + 4, 'pending', $4),
           ('PR-2026-0002', $2, $3, 25, 80000, CURRENT_DATE + 5, 'approved', $4)`,
        [invIds[2], invIds[5], supplierIds[2], userIds.inventory_manager]
      );

      await client.query(
        `INSERT INTO notifications (role_target, title, message, type, entity_type, entity_id)
         VALUES
           ('inventory_manager', 'Low Stock Alert: Etchant & Solder Paste', 'Alkaline Cupric Chloride Etchant (28L) and SAC305 Solder Paste (14 jars) are below minimum threshold.', 'warning', 'inventory', $1),
           ('production_manager', 'Bottleneck Detected on JOB-2026-0001', 'Drilling stage reported 2% micro-via burr. Spindle #3 calibration scheduled.', 'alert', 'production_job', $2)`,
        [invIds[2], job1.id]
      );
    }

    console.log('triVector Solutions database seeding completed successfully.');
  });
}

if (require.main === module) {
  seedDatabase()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Seeding failed:', err);
      process.exit(1);
    });
}

module.exports = { seedDatabase };
