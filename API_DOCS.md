# triVector Solutions REST API Documentation

Base URL: `/api` (Interactive Swagger UI served at `GET /api/docs` and OpenAPI JSON at `GET /api/docs.json`).

All protected routes require `Authorization: Bearer <accessToken>`. The industrial-automation sales endpoints below are the newly added triVector workflow; other legacy ERP endpoint groups are retained from the supplied PBCFlowpro project and are not yet fully adapted to triVector product operations.

## Endpoint Groups

### Auth (`/api/auth`)
- `POST /auth/login` — Authenticate and receive JWT access + refresh tokens and RBAC permissions.
- `POST /auth/refresh` — Rotate refresh token and issue a new access token.
- `POST /auth/logout` — Revoke session refresh token.
- `POST /auth/forgot-password` — Generate 30-minute reset token.
- `POST /auth/reset-password` — Reset password and revoke existing sessions.
- `GET /auth/me` — Current authenticated profile.
- `GET /auth/sessions` — List active/recent user sessions.

### Users, RBAC & Audit (`/api/users`)
- `GET /users`, `POST /users`, `PATCH /users/:id` — Manage ERP accounts and activation state.
- `GET /users/roles`, `GET /users/permissions`, `PUT /users/roles/:roleId/permissions` — Manage 11 roles and permissions.
- `GET /users/audit-logs` — Paginated audit history.

### Industrial Automation Sales (`/api/sales-leads`)
- `GET /sales-leads/summary` — Sales KPIs for the signed-in user's permitted scope (active leads, pipeline value, weighted pipeline, follow-ups and wins).
- `GET /sales-leads` — List sales leads; Sales Executives are scoped to their own leads, while Super Admin and Company Admin can view all.
- `POST /sales-leads` — Create a lead with company/contact, industry, automation product interest, opportunity value, probability, stage, priority and follow-up dates.
- `PATCH /sales-leads/:id` — Update an authorized lead, including pipeline stage and follow-up details.

### CRM & Enquiries (`/api/customers`, `/api/enquiries`)
- `GET/POST/PUT/DELETE /customers`, `GET /customers/:id`, `POST /customers/:id/communications`.
- `GET/POST/PUT /enquiries`, `POST /enquiries/:id/convert-to-quotation`.

### Quotations & Orders (`/api/quotations`, `/api/orders`)
- `POST /quotations/calculate` — Live PCB fabrication + assembly + testing + GST calculation.
- `GET/POST /quotations`, `POST /quotations/:id/approve` (auto-creates Sales Order, Production Job, 14/24 Stages, and Material Reservations), `POST /quotations/:id/reject`, `GET /quotations/:id/pdf`.
- `GET /orders`, `GET /orders/:id`, `POST /orders/:id/revise`, `GET/POST /orders/purchase-orders`.

### Engineering (`/api/engineering`)
- `GET /engineering/files`, `POST /engineering/files` (multipart upload for Gerber/BOM/Drill/ZIP), `PATCH /engineering/files/:id/approve`, `GET /engineering/files/:id/download`.
- `GET/POST /engineering/bom`.

### Production, Fabrication & Assembly (`/api/production`, `/api/fabrication`, `/api/assembly`)
- `GET/POST /production/jobs`, `GET /production/jobs/:id`, `GET /production/machines`, `GET /production/employees`, `GET/POST /production/schedules`, `GET /production/bottlenecks`.
- `GET /fabrication/stages`, `PATCH /fabrication/stages/:stageId` (14-stage workflow updates).
- `GET /assembly/stages`, `PATCH /assembly/stages/:stageId` (10-stage PCBA SMT/THT updates).

### Inventory, Quality & Testing (`/api/inventory`, `/api/quality`, `/api/testing`)
- `GET/POST /inventory/items`, `GET/POST /inventory/transactions`, `GET /inventory/batches`, `GET/POST /inventory/suppliers`, `GET/POST /inventory/purchase-requests`, `PATCH /inventory/purchase-requests/:id/status`.
- `GET/POST /quality/inspections`, `GET/POST /quality/defects`, `PATCH /quality/defects/:id/rework`.
- `GET/POST /testing` (E-Test, ICT, FCT, AOI).

### Dispatch, Finance, Reports & AI (`/api/dispatch`, `/api/finance`, `/api/reports`, `/api/ai`, `/api/notifications`)
- `GET/POST /dispatch`, `GET /dispatch/:id/qrcode`, `PATCH /dispatch/:id/status` (supports POD upload).
- `GET/POST /finance/invoices`, `GET /finance/invoices/:id/pdf`, `GET/POST /finance/payments`, `GET/POST /finance/expenses`, `GET /finance/summary`.
- `GET /reports/dashboard`, `GET /reports/analytics`.
- `GET /ai/snapshot`, `GET /ai/insights`, `POST /ai/query`.
- `GET /notifications`, `PATCH /notifications/:id/read`, `POST /notifications/read-all`.
