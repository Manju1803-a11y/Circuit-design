const express = require('express');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { z } = require('zod');
const env = require('../config/env');
const { query, withTransaction } = require('../config/db');
const { authenticate } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const { recordAuditLog } = require('../middleware/audit');

const router = express.Router();

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

const refreshSchema = z.object({
  refreshToken: z.string().min(10),
});

const forgotSchema = z.object({
  email: z.string().email(),
});

const resetSchema = z.object({
  email: z.string().email(),
  resetToken: z.string().min(6),
  newPassword: z.string().min(8),
});

function signTokens(user) {
  const accessToken = jwt.sign(
    { sub: user.id, role: user.role_slug, email: user.email },
    env.jwtAccessSecret,
    { expiresIn: env.jwtAccessExpiresIn }
  );
  const refreshToken = jwt.sign(
    { sub: user.id, type: 'refresh' },
    env.jwtRefreshSecret,
    { expiresIn: env.jwtRefreshExpiresIn }
  );
  return { accessToken, refreshToken };
}

function sha256(val) {
  return crypto.createHash('sha256').update(val).digest('hex');
}

router.post(
  '/login',
  validateBody(loginSchema),
  asyncHandler(async (req, res) => {
    const { email, password } = req.body;
    const userRes = await query(
      `SELECT u.*, r.name AS role_name, r.slug AS role_slug
       FROM users u
       JOIN roles r ON r.id = u.role_id
       WHERE LOWER(u.email) = LOWER($1)`,
      [email]
    );

    if (userRes.rows.length === 0) {
      throw new AppError(401, 'Invalid email or password');
    }

    const user = userRes.rows[0];
    if (!user.is_active) {
      throw new AppError(403, 'Account is deactivated. Please contact your administrator.');
    }

    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) {
      throw new AppError(401, 'Invalid email or password');
    }

    const { accessToken, refreshToken } = signTokens(user);
    const refreshHash = sha256(refreshToken);

    await withTransaction(async (client) => {
      await client.query(
        `UPDATE users SET refresh_token_hash = $1, last_login_at = NOW(), updated_at = NOW() WHERE id = $2`,
        [refreshHash, user.id]
      );
      await client.query(
        `INSERT INTO user_sessions (user_id, refresh_token_hash, user_agent, ip_address, expires_at)
         VALUES ($1, $2, $3, $4, NOW() + INTERVAL '7 days')`,
        [user.id, refreshHash, req.headers['user-agent'] || null, req.ip]
      );
      await recordAuditLog(
        { userId: user.id, action: 'USER_LOGIN', entityType: 'user', entityId: user.id, ipAddress: req.ip },
        client
      );
    });

    const permRes = await query(
      `SELECT p.code FROM role_permissions rp JOIN permissions p ON p.id = rp.permission_id WHERE rp.role_id = $1`,
      [user.role_id]
    );

    res.json({
      success: true,
      data: {
        accessToken,
        refreshToken,
        user: {
          id: user.id,
          fullName: user.full_name,
          email: user.email,
          roleId: user.role_id,
          roleName: user.role_name,
          roleSlug: user.role_slug,
          customerId: user.customer_id,
          department: user.department,
          permissions: permRes.rows.map((p) => p.code),
        },
      },
    });
  })
);

router.post(
  '/refresh',
  validateBody(refreshSchema),
  asyncHandler(async (req, res) => {
    const { refreshToken } = req.body;
    let payload;
    try {
      payload = jwt.verify(refreshToken, env.jwtRefreshSecret);
    } catch {
      throw new AppError(401, 'Invalid or expired refresh token');
    }

    const tokenHash = sha256(refreshToken);
    const sessionRes = await query(
      `SELECT us.*, u.email, u.is_active, r.slug AS role_slug
       FROM user_sessions us
       JOIN users u ON u.id = us.user_id
       JOIN roles r ON r.id = u.role_id
       WHERE us.user_id = $1 AND us.refresh_token_hash = $2 AND us.is_revoked = FALSE AND us.expires_at > NOW()`,
      [payload.sub, tokenHash]
    );

    if (sessionRes.rows.length === 0) {
      throw new AppError(401, 'Session expired or revoked');
    }

    const session = sessionRes.rows[0];
    if (!session.is_active) {
      throw new AppError(403, 'Account is deactivated');
    }

    const tokens = signTokens({ id: session.user_id, email: session.email, role_slug: session.role_slug });
    const newHash = sha256(tokens.refreshToken);

    await query(
      `UPDATE user_sessions SET refresh_token_hash = $1, expires_at = NOW() + INTERVAL '7 days' WHERE id = $2`,
      [newHash, session.id]
    );

    res.json({ success: true, data: tokens });
  })
);

router.post(
  '/logout',
  authenticate,
  asyncHandler(async (req, res) => {
    const { refreshToken } = req.body || {};
    if (refreshToken) {
      await query(
        `UPDATE user_sessions SET is_revoked = TRUE WHERE user_id = $1 AND refresh_token_hash = $2`,
        [req.user.id, sha256(refreshToken)]
      );
    } else {
      await query(`UPDATE user_sessions SET is_revoked = TRUE WHERE user_id = $1`, [req.user.id]);
    }
    await recordAuditLog({
      userId: req.user.id,
      action: 'USER_LOGOUT',
      entityType: 'user',
      entityId: req.user.id,
      ipAddress: req.ip,
    });
    res.json({ success: true, message: 'Logged out successfully' });
  })
);

router.post(
  '/forgot-password',
  validateBody(forgotSchema),
  asyncHandler(async (req, res) => {
    const { email } = req.body;
    const userRes = await query(`SELECT id, email FROM users WHERE LOWER(email) = LOWER($1)`, [email]);
    if (userRes.rows.length === 0) {
      return res.json({
        success: true,
        message: 'If that email exists, password reset instructions have been issued.',
      });
    }

    const rawToken = crypto.randomBytes(16).toString('hex');
    const tokenHash = sha256(rawToken);
    await query(
      `UPDATE users SET reset_token_hash = $1, reset_token_expires_at = NOW() + INTERVAL '30 minutes' WHERE id = $2`,
      [tokenHash, userRes.rows[0].id]
    );

    await recordAuditLog({
      userId: userRes.rows[0].id,
      action: 'PASSWORD_RESET_REQUESTED',
      entityType: 'user',
      entityId: userRes.rows[0].id,
      ipAddress: req.ip,
    });

    res.json({
      success: true,
      message: 'Password reset token generated (valid for 30 minutes).',
      ...(env.nodeEnv !== 'production' ? { devResetToken: rawToken } : {}),
    });
  })
);

router.post(
  '/reset-password',
  validateBody(resetSchema),
  asyncHandler(async (req, res) => {
    const { email, resetToken, newPassword } = req.body;
    const tokenHash = sha256(resetToken);
    const userRes = await query(
      `SELECT id FROM users
       WHERE LOWER(email) = LOWER($1)
         AND reset_token_hash = $2
         AND reset_token_expires_at > NOW()`,
      [email, tokenHash]
    );

    if (userRes.rows.length === 0) {
      throw new AppError(400, 'Invalid or expired reset token');
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await query(
      `UPDATE users
       SET password_hash = $1, reset_token_hash = NULL, reset_token_expires_at = NULL, updated_at = NOW()
       WHERE id = $2`,
      [passwordHash, userRes.rows[0].id]
    );
    await query(`UPDATE user_sessions SET is_revoked = TRUE WHERE user_id = $1`, [userRes.rows[0].id]);

    await recordAuditLog({
      userId: userRes.rows[0].id,
      action: 'PASSWORD_RESET_COMPLETED',
      entityType: 'user',
      entityId: userRes.rows[0].id,
      ipAddress: req.ip,
    });

    res.json({ success: true, message: 'Password reset successful. Please log in.' });
  })
);

router.get(
  '/me',
  authenticate,
  asyncHandler(async (req, res) => {
    res.json({ success: true, data: req.user });
  })
);

router.get(
  '/sessions',
  authenticate,
  asyncHandler(async (req, res) => {
    const sess = await query(
      `SELECT id, user_agent, ip_address, is_revoked, expires_at, created_at
       FROM user_sessions
       WHERE user_id = $1
       ORDER BY created_at DESC LIMIT 20`,
      [req.user.id]
    );
    res.json({ success: true, data: sess.rows });
  })
);

module.exports = router;
