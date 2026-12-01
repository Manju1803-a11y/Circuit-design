const test = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const app = require('../../src/app');
const { query, pool } = require('../../src/config/db');

let dbAvailable = false;

test.before(async () => {
  try {
    await query('SELECT 1');
    const roleCheck = await query("SELECT COUNT(*)::int AS cnt FROM information_schema.tables WHERE table_name = 'users'");
    dbAvailable = roleCheck.rows[0].cnt > 0;
  } catch {
    dbAvailable = false;
  }
});

test.after(async () => {
  await pool.end();
});

test('Unauthenticated requests to protected routes return 401', async () => {
  const res = await request(app).get('/api/orders');
  assert.equal(res.status, 401);
  assert.equal(res.body.success, false);
});

test('Sales pipeline API is protected by authentication', async () => {
  const res = await request(app).get('/api/sales-leads');
  assert.equal(res.status, 401);
  assert.equal(res.body.success, false);
});

test('Public triVector website is served at the root path', async () => {
  const res = await request(app).get('/');
  assert.equal(res.status, 200);
  assert.match(res.text, /triVector Solutions/);
});

test('Unknown routes return 404 JSON response', async () => {
  const res = await request(app).get('/api/non-existent-endpoint');
  assert.equal(res.status, 404);
  assert.equal(res.body.success, false);
});

test('Swagger OpenAPI documentation JSON is accessible', async () => {
  const res = await request(app).get('/api/docs.json');
  assert.equal(res.status, 200);
  assert.equal(res.body.info.title, 'triVector Solutions Sales API');
});

test('Full E2E ERP API workflow (when PostgreSQL schema is migrated & seeded)', async (t) => {
  if (!dbAvailable) {
    t.skip('PostgreSQL database not migrated/connected in current environment');
    return;
  }

  const loginRes = await request(app)
    .post('/api/auth/login')
    .send({ email: 'superadmin@trivectorsolutions.com', password: 'Trivector@2026' });

  assert.equal(loginRes.status, 200);
  assert.ok(loginRes.body.data.accessToken);
  const token = loginRes.body.data.accessToken;

  const dashRes = await request(app)
    .get('/api/reports/dashboard')
    .set('Authorization', `Bearer ${token}`);
  assert.equal(dashRes.status, 200);
  assert.ok(dashRes.body.data.kpis);

  const calcRes = await request(app)
    .post('/api/quotations/calculate')
    .set('Authorization', `Bearer ${token}`)
    .send({ layerCount: 4, quantity: 50, boardLengthMm: 100, boardWidthMm: 100 });
  assert.equal(calcRes.status, 200);
  assert.ok(calcRes.body.data.totalAmount > 0);
});
