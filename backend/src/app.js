const express = require('express');
const path = require('path');
const fs = require('fs');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const swaggerUi = require('swagger-ui-express');

const env = require('./config/env');
const { query } = require('./config/db');
const swaggerSpec = require('./config/swagger');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

const authRoutes = require('./routes/auth.routes');
const usersRoutes = require('./routes/users.routes');
const customersRoutes = require('./routes/customers.routes');
const enquiriesRoutes = require('./routes/enquiries.routes');
const quotationsRoutes = require('./routes/quotations.routes');
const ordersRoutes = require('./routes/orders.routes');
const engineeringRoutes = require('./routes/engineering.routes');
const productionRoutes = require('./routes/production.routes');
const fabricationRoutes = require('./routes/fabrication.routes');
const assemblyRoutes = require('./routes/assembly.routes');
const inventoryRoutes = require('./routes/inventory.routes');
const qualityRoutes = require('./routes/quality.routes');
const testingRoutes = require('./routes/testing.routes');
const dispatchRoutes = require('./routes/dispatch.routes');
const financeRoutes = require('./routes/finance.routes');
const reportsRoutes = require('./routes/reports.routes');
const aiRoutes = require('./routes/ai.routes');
const notificationsRoutes = require('./routes/notifications.routes');
const salesLeadsRoutes = require('./routes/sales-leads.routes');

const app = express();

app.use(helmet({
  contentSecurityPolicy: { directives: {
    defaultSrc: ["'self'"], scriptSrc: ["'self'", "'unsafe-inline'", 'https://cdn.jsdelivr.net'],
    styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com', 'https://cdn.jsdelivr.net'],
    fontSrc: ["'self'", 'https://fonts.gstatic.com', 'https://cdn.jsdelivr.net', 'data:'],
    imgSrc: ["'self'", 'data:', 'https:'], connectSrc: ["'self'"],
  } }
}));
app.use(
  cors({
    origin: env.corsOrigin,
    credentials: true,
  })
);
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true }));
if (env.nodeEnv !== 'test') {
  app.use(morgan('dev'));
}

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 600,
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api', apiLimiter);

app.get('/api/health', async (_req, res) => {
  try {
    await query('SELECT 1');
    res.json({ success: true, status: 'healthy', database: 'connected', timestamp: new Date().toISOString() });
  } catch (err) {
    res.status(503).json({ success: false, status: 'unhealthy', database: 'disconnected', error: err.message });
  }
});

app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.get('/api/docs.json', (_req, res) => res.json(swaggerSpec));

app.use('/api/auth', authRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/customers', customersRoutes);
app.use('/api/enquiries', enquiriesRoutes);
app.use('/api/quotations', quotationsRoutes);
app.use('/api/orders', ordersRoutes);
app.use('/api/engineering', engineeringRoutes);
app.use('/api/production', productionRoutes);
app.use('/api/fabrication', fabricationRoutes);
app.use('/api/assembly', assemblyRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/quality', qualityRoutes);
app.use('/api/testing', testingRoutes);
app.use('/api/dispatch', dispatchRoutes);
app.use('/api/finance', financeRoutes);
app.use('/api/reports', reportsRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/notifications', notificationsRoutes);
app.use('/api/sales-leads', salesLeadsRoutes);

// Integrated deployment: public triVector site at / and protected React sales portal at /sales.
const frontendDist = path.resolve(__dirname, '../../frontend/dist');
const websiteDir = path.resolve(__dirname, '../../website');
app.use('/sales', express.static(frontendDist));
app.get('/sales', (_req, res) => res.redirect('/sales/'));
app.get('/sales/*', (_req, res, next) => {
  const portalIndex = path.join(frontendDist, 'index.html');
  if (!fs.existsSync(portalIndex)) return res.status(503).type('text/plain').send('Sales portal assets are not built yet. Run npm run build from the project root.');
  res.sendFile(portalIndex, (err) => { if (err) next(err); });
});
app.use(express.static(websiteDir));
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api/')) return next();
  res.sendFile(path.join(websiteDir, 'index.html'), (err) => { if (err) next(err); });
});

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
