const { query } = require('../config/db');

async function createNotification({
  userId = null,
  roleTarget = null,
  title,
  message,
  type = 'info',
  entityType = null,
  entityId = null,
}, dbClient = null) {
  const runner = dbClient ? dbClient.query.bind(dbClient) : query;
  const res = await runner(
    `INSERT INTO notifications (user_id, role_target, title, message, type, entity_type, entity_id)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING *`,
    [userId, roleTarget, title, message, type, entityType, entityId]
  );
  return res.rows[0];
}

module.exports = { createNotification };
