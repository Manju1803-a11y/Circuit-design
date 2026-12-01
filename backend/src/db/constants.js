const ROLES = [
  { name: 'Super Admin', slug: 'super_admin', description: 'Full platform, security, and tenant administration' },
  { name: 'Company Admin', slug: 'company_admin', description: 'Plant operations and executive administration' },
  { name: 'Production Manager', slug: 'production_manager', description: 'Production planning, scheduling, fabrication, and assembly oversight' },
  { name: 'Engineering Manager', slug: 'engineering_manager', description: 'Gerber, BOM, DFM checklist, and engineering revisions' },
  { name: 'Quality Control Manager', slug: 'qc_manager', description: 'IQC, IPQC, FQC, AOI, E-Test/ICT/FCT, defects, and CAPA' },
  { name: 'Inventory Manager', slug: 'inventory_manager', description: 'Raw materials, components, batches, suppliers, and purchase requests' },
  { name: 'Sales Executive', slug: 'sales_executive', description: 'Industrial automation leads, customer CRM, pipeline and follow-up management' },
  { name: 'Finance Manager', slug: 'finance_manager', description: 'GST/Proforma invoices, payments, expenses, and P&L' },
  { name: 'Dispatch Manager', slug: 'dispatch_manager', description: 'Packing, QR/barcode labels, challans, courier tracking, and POD' },
  { name: 'Production Operator', slug: 'production_operator', description: 'Shop-floor fabrication and assembly stage updates' },
  { name: 'Customer', slug: 'customer', description: 'Customer portal to view quotations, approve orders, track production, and download invoices' },
];

const PERMISSIONS = [
  { code: 'users.manage', module: 'users', description: 'Create, edit, activate/deactivate users and assign roles' },
  { code: 'sales.read', module: 'sales', description: 'View industrial automation sales leads and pipeline' },
  { code: 'sales.write', module: 'sales', description: 'Create and update industrial automation sales leads' },
  { code: 'audit.view', module: 'users', description: 'View system audit logs' },
  { code: 'customers.read', module: 'customers', description: 'View customers and communication history' },
  { code: 'customers.write', module: 'customers', description: 'Create and update customers' },
  { code: 'enquiries.read', module: 'enquiries', description: 'View customer enquiries and RFQs' },
  { code: 'enquiries.write', module: 'enquiries', description: 'Create and manage enquiries' },
  { code: 'quotations.read', module: 'quotations', description: 'View quotations' },
  { code: 'quotations.write', module: 'quotations', description: 'Create and edit quotations' },
  { code: 'quotations.approve', module: 'quotations', description: 'Approve or reject quotations' },
  { code: 'orders.read', module: 'orders', description: 'View sales and purchase orders' },
  { code: 'orders.write', module: 'orders', description: 'Create and revise orders' },
  { code: 'engineering.read', module: 'engineering', description: 'View Gerber, BOM, and DFM files' },
  { code: 'engineering.write', module: 'engineering', description: 'Upload and approve engineering designs' },
  { code: 'production.read', module: 'production', description: 'View production jobs, schedules, and stages' },
  { code: 'production.write', module: 'production', description: 'Plan jobs, allocate machines, and update fabrication/assembly stages' },
  { code: 'inventory.read', module: 'inventory', description: 'View stock, batches, and suppliers' },
  { code: 'inventory.write', module: 'inventory', description: 'Adjust stock and manage purchase requests' },
  { code: 'quality.read', module: 'quality', description: 'View QC inspections, defects, and test results' },
  { code: 'quality.write', module: 'quality', description: 'Record QC inspections, CAPA, and E-Test/ICT/FCT results' },
  { code: 'dispatch.read', module: 'dispatch', description: 'View shipments, packing, and POD' },
  { code: 'dispatch.write', module: 'dispatch', description: 'Create dispatches, approve shipments, and record POD' },
  { code: 'finance.read', module: 'finance', description: 'View invoices, payments, expenses, and P&L' },
  { code: 'finance.write', module: 'finance', description: 'Create invoices, record payments, and log expenses' },
  { code: 'reports.read', module: 'reports', description: 'Access operational and executive reports' },
  { code: 'ai.use', module: 'ai', description: 'Query AI assistant and generate business insights' },
];

const ROLE_PERMISSION_MAP = {
  super_admin: PERMISSIONS.map((p) => p.code),
  company_admin: PERMISSIONS.map((p) => p.code),
  production_manager: [
    'orders.read', 'engineering.read', 'production.read', 'production.write',
    'inventory.read', 'quality.read', 'dispatch.read', 'reports.read', 'ai.use',
  ],
  engineering_manager: [
    'enquiries.read', 'quotations.read', 'orders.read',
    'engineering.read', 'engineering.write', 'production.read', 'quality.read', 'reports.read', 'ai.use',
  ],
  qc_manager: [
    'orders.read', 'engineering.read', 'production.read', 'inventory.read',
    'quality.read', 'quality.write', 'dispatch.read', 'reports.read', 'ai.use',
  ],
  inventory_manager: [
    'orders.read', 'production.read', 'inventory.read', 'inventory.write',
    'quality.read', 'reports.read', 'ai.use',
  ],
  sales_executive: [
    'sales.read', 'sales.write', 'customers.read', 'customers.write', 'reports.read', 'ai.use',
  ],
  finance_manager: [
    'customers.read', 'quotations.read', 'orders.read', 'inventory.read',
    'dispatch.read', 'finance.read', 'finance.write', 'reports.read', 'ai.use',
  ],
  dispatch_manager: [
    'customers.read', 'orders.read', 'production.read', 'quality.read',
    'dispatch.read', 'dispatch.write', 'finance.read', 'reports.read',
  ],
  production_operator: [
    'orders.read', 'engineering.read', 'production.read', 'production.write',
    'inventory.read', 'quality.read',
  ],
  customer: [
    'enquiries.read', 'enquiries.write', 'quotations.read', 'quotations.approve',
    'orders.read', 'engineering.read', 'engineering.write', 'production.read',
    'dispatch.read', 'finance.read',
  ],
};

const FABRICATION_STAGES = [
  'Design and Gerber verification',
  'Material preparation',
  'Inner-layer imaging',
  'Etching',
  'Lamination',
  'Drilling',
  'Copper plating',
  'Outer-layer imaging',
  'Solder mask',
  'Silkscreen',
  'Surface finishing',
  'Routing and profiling',
  'Electrical testing',
  'Final inspection',
];

const ASSEMBLY_STAGES = [
  'Component kitting',
  'Solder paste printing',
  'SPI (Solder Paste Inspection)',
  'SMT pick-and-place',
  'Reflow soldering',
  'AOI inspection',
  'THT insertion',
  'Wave soldering',
  'Rework & touch-up',
  'Final PCBA inspection',
];

module.exports = {
  ROLES,
  PERMISSIONS,
  ROLE_PERMISSION_MAP,
  FABRICATION_STAGES,
  ASSEMBLY_STAGES,
};
