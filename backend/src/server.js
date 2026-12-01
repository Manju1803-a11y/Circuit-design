const env = require('./config/env');
const app = require('./app');

app.listen(env.port, () => {
  console.log(`triVector Solutions API running on port ${env.port} (${env.nodeEnv})`);
  console.log(`Swagger Docs available at http://localhost:${env.port}/api/docs`);
});
