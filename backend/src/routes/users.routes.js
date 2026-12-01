const express = require('express');
const bcrypt = require('bcryptjs');
const { z } = require('zod');
const { query } = require('../config/db');
const { authenticate } = require('../middleware/auth');
const { requirePermissions } = require('../middleware/rbac');
const { validateBody, parsePagination } = require('../middleware/validate');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const { recordAuditLog } = require('../middleware/audit');

const router = express.Router();
router.use(authenticate);

const createUserSchema = z.object({
  fullName: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(8),
  phone: z.string().optional().nullable(),
  roleId: z.coerce.number().int().positive(),
  customerId: z.coerce.number().int().positive().optional().nullable(),
  department: z.string().optional().nullable(),
});

const updateUserSchema = z.object({
  fullName: z.string().min(2).optional(),
  phone: z.string().optional().nullable(),
  roleId: z.coerce.number().int().positive().optional(),
  customerId: z.coerce.number().int().positive().optional().nullable(),
  department: z.string().optional().nullable(),
  isActive: z.boolean().optional(),
});

router.get(
  '/roles',
  asyncHandler(async (_req, res) => {
    const rolesRes = await query(`
      SELECT r.*,
        COALESCE(json_agg(p.code) FILTER (WHERE p.code IS NOT NULL), '[]'::json) AS permissions
      FROM roles r
      LEFT JOIN role_permissions rp ON rp.role_id = r.id
      LEFT JOIN permissions p ON p.id = rp.permission_id
      GROUP BY r.id
      ORDER BY r.id ASC
    `);
    res.json({ success: true, data: rolesRes.rows });
  })
);

router.get(
  '/permissions',
  requirePermissions('users.manage'),
  asyncHandler(async (_req, res) => {
    const resPerms = await query('SELECT * FROM permissions ORDER BY module, code');
    res.json({ success: true, data: resPerms.rows });
  })
);

router.put(
  '/roles/:roleId/permissions',
  requirePermissions('users.manage'),
  asyncHandler(async (req, res) => {
    const { permissionIds } = req.body;
    if (!Array.isArray(permissionIds)) {
      throw new AppError(400, 'permissionIds must be an array');
    }
    const roleId = Number(req.params.roleId);
    await query('DELETE FROM role_permissions WHERE role_id = $1', [roleId]);
    for (const pId of permissionIds) {
      await query(
        'INSERT INTO role_permissions (role_id, permission_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
        [roleId, Number(pId)]
      );
    }
    await recordAuditLog({
      userId: req.user.id,
      action: 'ROLE_PERMISSIONS_UPDATED',
      entityType: 'role',
      entityId: roleId,
      newValues: { permissionIds },
      ipAddress: req.ip,
    });
    res.json({ success: true, message: 'Role permissions updated' });
  })
);

router.get(
  '/audit-logs',
  requirePermissions('audit.view'),
  asyncHandler(async (req, res) => {
    const { limit, offset } = parsePagination(req.query);
    const logs = await query(
      `SELECT al.*, u.full_name AS actor_name, u.email AS actor_email
       FROM audit_logs al
       LEFT JOIN users u ON u.id = al.user_id
       ORDER BY al.created_at DESC
       LIMIT $1 OFFSET $2`,
      [limit, offset]
    );
    const total = await query('SELECT COUNT(*)::int AS count FROM audit_logs');
    res.json({ success: true, data: logs.rows, total: total.rows[0].count });
  })
);

router.get(
  '/',
  requirePermissions('users.manage'),
  asyncHandler(async (req, res) => {
    const { limit, offset, search } = parsePagination(req.query);
    const params = [];
    let where = 'WHERE 1=1';
    if (search) {
      params.push(`%${search}%`);
      where += ` AND (u.full_name ILIKE $${params.length} OR u.email ILIKE $${params.length} OR r.name ILIKE $${params.length})`;
    }
    params.push(limit, offset);
    const usersRes = await query(
      `SELECT u.id, u.full_name, u.email, u.phone, u.role_id, u.customer_id, u.department,
              u.is_active, u.last_login_at, u.created_at, r.name AS role_name, r.slug AS role_slug
       FROM users u
       JOIN roles r ON r.id = u.role_id
       ${where}
       ORDER BY u.id ASC
       LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params
    );
    res.json({ success: true, data: usersRes.rows });
  })
);

router.post(
  '/',
  requirePermissions('users.manage'),
  validateBody(createUserSchema),
  asyncHandler(async (req, res) => {
    const { fullName, email, password, phone, roleId, customerId, department } = req.body;
    const hash = await bcrypt.hash(password, 10);
    const created = await query(
      `INSERT INTO users (full_name, email, password_hash, phone, role_id, customer_id, department)
       VALUES ($1,$2,$3,$4,$5,$6,$7)
       RETURNING id, full_name, email, phone, role_id, customer_id, department, is_active, created_at`,
      [fullName, email, hash, phone || null, roleId, customerId || null, department || null]
    );
    await recordAuditLog({
      userId: req.user.id,
      action: 'USER_CREATED',
      entityType: 'user',
      entityId: created.rows[0].id,
      newValues: { email, roleId },
      ipAddress: req.ip,
    });
    res.status(201).json({ success: true, data: created.rows[0] });
  })
);

router.patch(
  '/:id',
  requirePermissions('users.manage'),
  validateBody(updateUserSchema),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const { fullName, phone, roleId, customerId, department, isActive } = req.body;
    const upd = await query(
      `UPDATE users
       SET full_name = COALESCE($1, full_name),
           phone = COALESCE($2, phone),
           role_id = COALESCE($3, role_id),
           customer_id = COALESCE($4, customer_id),
           department = COALESCE($5, department),
           is_active = COALESCE($6, is_active),
           updated_at = NOW()
       WHERE id = $7
       RETURNING id, full_name, email, phone, role_id, customer_id, department, is_active`,
      [fullName, phone, roleId, customerId, department, isActive, id]
    );
    if (upd.rows.length === 0) throw new AppError(404, 'User not found');
    await recordAuditLog({
      userId: req.user.id,
      action: 'USER_UPDATED',
      entityType: 'user',
      entityId: id,
      newValues: req.body,
      ipAddress: req.ip,
    });
    res.json({ success: true, data: upd.rows[0] });
  })
);

module.exports = router;
