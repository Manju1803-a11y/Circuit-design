# triVector Solutions — Production Deployment Checklist (Render + PostgreSQL)

1. **GitHub Integration**
   - Push this combined project to GitHub (`main` branch).
   - In Render Dashboard, create a Blueprint and connect `render.yaml`.
2. **PostgreSQL Hosted Database**
   - Confirm the `trivector-sales-db` database is provisioned and `DATABASE_URL` is linked to the `trivector-sales-platform` web service.
   - The start command applies migrations before starting the API. Run `npm --prefix backend run seed` once after the first deploy to create development roles, permissions and sample data; replace demo credentials before real use.
3. **Security & Environment Secrets**
   - Confirm Render generated strong `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` values.
   - Add `OPENAI_API_KEY` only when the AI feature is required.
   - Set `CORS_ORIGIN` to the exact public origin if cross-origin access is enabled.
   - Enable HTTPS and review the production CORS, rate-limit, upload and session settings.
4. **Verification**
   - Check `GET https://<your-service>/api/health` returns a healthy status with the database connected.
   - Check `GET https://<your-service>/api/docs` loads Swagger UI.
   - Verify `/` serves the triVector public website and `/sales/login` serves the sales portal.
   - Verify Super Admin can create/deactivate Sales Executive accounts and sales representatives can only access their own leads.
5. **Backups & Monitoring**
   - Enable automated PostgreSQL backups.
   - Monitor API health, application logs, database capacity and disk usage for uploaded files. Use persistent storage or object storage for long-term file retention.

## triVector sales integration checks
- [ ] Confirm `003_sales_leads.sql` is applied through the migration runner.
- [ ] Verify `sales.read` and `sales.write` permissions are seeded for the Sales Executive role.
- [ ] Verify `/` serves the public triVector website.
- [ ] Verify `/sales/login` serves the React portal.
- [ ] Verify Super Admin can create a Sales Executive from Settings → Sales Team Access.
- [ ] Verify Sales Executives can create and update their own leads and cannot access other representatives' leads.
- [ ] Replace all development demo credentials and JWT secrets before production.
