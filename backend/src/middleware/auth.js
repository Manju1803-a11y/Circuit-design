const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { query } = require('../config/db');
const { AppError } = require('./errorHandler');

async function authenticate(req, _res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;

    if (!token) {
      throw new AppError(401, 'Authentication token is required');
    }

    let payload;
    try {
      payload = jwt.verify(token, env.jwtAccessSecret);
    } catch {
      throw new AppError(401, 'Invalid or expired access token');
    }

    const userRes = await query(
      `SELECT u.id, u.full_name, u.email, u.phone, u.role_id, u.customer_id, u.department, u.is_active,
              r.name AS role_name, r.slug AS role_slug
       FROM users u
       JOIN roles r ON r.id = u.role_id
       WHERE u.id = $1`,
      [payload.sub]
    );

    if (userRes.rows.length === 0) {
      throw new AppError(401, 'User account not found');
    }

    const user = userRes.rows[0];
    if (!user.is_active) {
      throw new AppError(403, 'User account is deactivated. Contact administrator.');
    }

    const permRes = await query(
      `SELECT p.code
       FROM role_permissions rp
       JOIN permissions p ON p.id = rp.permission_id
       WHERE rp.role_id = $1`,
      [user.role_id]
    );

    req.user = {
      id: user.id,
      fullName: user.full_name,
      email: user.email,
      phone: user.phone,
      roleId: user.role_id,
      roleName: user.role_name,
      roleSlug: user.role_slug,
      customerId: user.customer_id,
      department: user.department,
      permissions: permRes.rows.map((p) => p.code),
    };

    next();
  } catch (err) {
    next(err);
  }
}

module.exports = { authenticate };
