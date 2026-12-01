const { query } = require('../config/db');

async function generateDocNumber(tableName, columnName, prefix, dbClient = null) {
  const runner = dbClient ? dbClient.query.bind(dbClient) : query;
  const year = new Date().getFullYear();
  const likePattern = `${prefix}-${year}-%`;
  const res = await runner(
    `SELECT ${columnName} AS doc_num FROM ${tableName}
     WHERE ${columnName} LIKE $1
     ORDER BY id DESC LIMIT 1`,
    [likePattern]
  );

  let nextSeq = 1;
  if (res.rows.length > 0 && res.rows[0].doc_num) {
    const parts = String(res.rows[0].doc_num).split('-');
    const lastNum = parseInt(parts[parts.length - 1], 10);
    if (!Number.isNaN(lastNum)) {
      nextSeq = lastNum + 1;
    }
  }
  return `${prefix}-${year}-${String(nextSeq).padStart(4, '0')}`;
}

module.exports = { generateDocNumber };
