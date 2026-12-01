const express = require('express');
const { z } = require('zod');
const { query, withTransaction } = require('../config/db');
const { authenticate } = require('../middleware/auth');
const { requirePermissions } = require('../middleware/rbac');
const { validateBody, parsePagination } = require('../middleware/validate');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const { recordAuditLog } = require('../middleware/audit');

const router = express.Router();
router.use(authenticate);

const createLeadSchema = z.object({
  companyName: z.string().min(2).max(200), contactPerson: z.string().min(2).max(120),
  email: z.string().email().optional().or(z.literal('')).nullable(), phone: z.string().min(5).max(40),
  industry: z.string().max(100).optional().nullable(), productInterest: z.string().min(2).max(120),
  application: z.string().max(5000).optional().nullable(), estimatedValue: z.coerce.number().min(0).default(0),
  probability: z.coerce.number().int().min(0).max(100).default(20),
  stage: z.enum(['new','contacted','qualified','proposal','negotiation','won','lost']).default('new'),
  priority: z.enum(['low','normal','high','urgent']).default('normal'), source: z.string().max(80).optional().nullable(),
  nextFollowUpDate: z.string().optional().nullable(), expectedCloseDate: z.string().optional().nullable(),
  notes: z.string().max(5000).optional().nullable(),
});
const updateLeadSchema = createLeadSchema.partial();
const canSeeAll = (user) => ['super_admin', 'company_admin'].includes(user.roleSlug);
const leadScope = (user, params) => {
  if (canSeeAll(user)) return '1=1';
  params.push(user.id);
  return `owner_id = $${params.length}`;
};

router.get('/summary', requirePermissions('sales.read'), asyncHandler(async (req, res) => {
  const params = [];
  const scope = leadScope(req.user, params);
  const result = await query(
    `SELECT
      COUNT(*) FILTER (WHERE stage NOT IN ('won','lost'))::int AS total_leads,
      COALESCE(SUM(estimated_value) FILTER (WHERE stage NOT IN ('won','lost')),0)::numeric AS open_pipeline,
      COALESCE(SUM(estimated_value * probability / 100.0) FILTER (WHERE stage NOT IN ('won','lost')),0)::numeric AS weighted_pipeline,
      COUNT(*) FILTER (WHERE next_follow_up_date <= CURRENT_DATE AND stage NOT IN ('won','lost'))::int AS followups_due,
      COUNT(*) FILTER (WHERE stage='won' AND date_trunc('month', updated_at)=date_trunc('month', CURRENT_DATE))::int AS won_this_month
     FROM sales_leads WHERE ${scope}`,
    params
  );
  res.json({ success: true, data: result.rows[0] });
}));

router.get('/', requirePermissions('sales.read'), asyncHandler(async (req, res) => {
  const { limit, offset, search } = parsePagination(req.query);
  const params = [];
  const conditions = [leadScope(req.user, params)];
  if (req.query.stage) { params.push(String(req.query.stage)); conditions.push(`sl.stage = $${params.length}`); }
  if (search) { params.push(`%${search}%`); conditions.push(`(sl.company_name ILIKE $${params.length} OR sl.contact_person ILIKE $${params.length} OR sl.lead_number ILIKE $${params.length} OR sl.product_interest ILIKE $${params.length})`); }
  params.push(limit, offset);
  const result = await query(
    `SELECT sl.*, u.full_name AS owner_name FROM sales_leads sl
     JOIN users u ON u.id = sl.owner_id
     WHERE ${conditions.map((condition) => condition.replace(/\bowner_id\b/g, 'sl.owner_id')).join(' AND ')}
     ORDER BY sl.updated_at DESC, sl.id DESC LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params
  );
  res.json({ success: true, data: result.rows });
}));

router.post('/', requirePermissions('sales.write'), validateBody(createLeadSchema), asyncHandler(async (req, res) => {
  const b = req.body;
  const created = await withTransaction(async (client) => {
    const inserted = await client.query(
      `INSERT INTO sales_leads (company_name,contact_person,email,phone,industry,product_interest,application,estimated_value,probability,stage,priority,source,next_follow_up_date,expected_close_date,owner_id,notes)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16) RETURNING *`,
      [b.companyName,b.contactPerson,b.email || null,b.phone,b.industry || null,b.productInterest,b.application || null,b.estimatedValue,b.probability,b.stage,b.priority,b.source || null,b.nextFollowUpDate || null,b.expectedCloseDate || null,req.user.id,b.notes || null]
    );
    const id = inserted.rows[0].id;
    const leadNumber = `TVS-${String(id).padStart(6,'0')}`;
    const updated = await client.query('UPDATE sales_leads SET lead_number=$1 WHERE id=$2 RETURNING *', [leadNumber,id]);
    return updated.rows[0];
  });
  await recordAuditLog({ userId:req.user.id, action:'SALES_LEAD_CREATED', entityType:'sales_lead', entityId:created.id, newValues:{ companyName:b.companyName, productInterest:b.productInterest }, ipAddress:req.ip });
  res.status(201).json({ success:true, data:created });
}));

router.patch('/:id', requirePermissions('sales.write'), validateBody(updateLeadSchema), asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const current = await query('SELECT * FROM sales_leads WHERE id=$1', [id]);
  if (!current.rows.length) throw new AppError(404, 'Sales lead not found');
  if (!canSeeAll(req.user) && current.rows[0].owner_id !== req.user.id) throw new AppError(403, 'You can only update leads assigned to you');
  const map = {
    companyName:'company_name', contactPerson:'contact_person', email:'email', phone:'phone', industry:'industry',
    productInterest:'product_interest', application:'application', estimatedValue:'estimated_value', probability:'probability',
    stage:'stage', priority:'priority', source:'source', nextFollowUpDate:'next_follow_up_date', expectedCloseDate:'expected_close_date', notes:'notes',
  };
  const updates = Object.entries(map).filter(([key]) => Object.prototype.hasOwnProperty.call(req.body,key));
  if (!updates.length) throw new AppError(400, 'No editable lead fields were supplied');
  const values = updates.map(([key]) => req.body[key] === '' ? null : req.body[key]);
  const setClause = updates.map(([,column], index) => `${column}=$${index+1}`).concat('updated_at=NOW()').join(', ');
  values.push(id);
  const updated = await query(`UPDATE sales_leads SET ${setClause} WHERE id=$${values.length} RETURNING *`, values);
  await recordAuditLog({ userId:req.user.id, action:'SALES_LEAD_UPDATED', entityType:'sales_lead', entityId:id, newValues:req.body, ipAddress:req.ip });
  res.json({ success:true, data:updated.rows[0] });
}));

module.exports = router;
