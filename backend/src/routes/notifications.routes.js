const express = require('express');
const { query } = require('../config/db');
const { authenticate } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();
router.use(authenticate);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const list = await query(
      `SELECT * FROM notifications
       WHERE user_id = $1 OR role_target = $2 OR (user_id IS NULL AND role_target IS NULL)
       ORDER BY created_at DESC LIMIT 50`,
      [req.user.id, req.user.roleSlug]
    );
    const unreadCount = list.rows.filter((n) => !n.is_read).length;
    res.json({ success: true, data: list.rows, unreadCount });
  })
);

router.patch(
  '/:id/read',
  asyncHandler(async (req, res) => {
    const upd = await query(
      `UPDATE notifications SET is_read = TRUE WHERE id = $1 RETURNING *`,
      [Number(req.params.id)]
    );
    res.json({ success: true, data: upd.rows[0] || null });
  })
);

router.post(
  '/read-all',
  asyncHandler(async (req, res) => {
    await query(
      `UPDATE notifications SET is_read = TRUE
       WHERE user_id = $1 OR role_target = $2`,
      [req.user.id, req.user.roleSlug]
    );
    res.json({ success: true, message: 'All notifications marked as read' });
  })
);

module.exports = router;
