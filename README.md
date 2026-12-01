# triVector Solutions — Website + Sales Portal

This project combines the supplied triVector Solutions website with the PBCFlowpro React/Express application, adapted into a sales-focused portal for industrial automation.

## What is included

- `website/` — the triVector Solutions public Bootstrap 5 website and its original local SVG assets.
- `frontend/` — React + TypeScript + Bootstrap 5 role-based portal, branded with the triVector navy/blue/cyan visual system.
- `backend/` — Express + PostgreSQL API, original PBCFlowpro modules retained, plus a dedicated industrial-automation sales-leads API and database migration.

## Sales-specific changes

- The public site includes a **Sales Portal** link to `/sales/login`.
- Sales Executives sign in to a focused Sales Workspace and see only the sales workspace, customers, dashboard entry and profile/settings navigation.
- The Sales Workspace captures company/contact details, industry, product interest (AC/VFD drives, servo, PLC, HMI, motion control, robotics, CNC, panels, integration, AMC/service), application, estimated opportunity value, probability, pipeline stage, priority, source and follow-up dates.
- Sales leads are stored in PostgreSQL in `sales_leads`; Sales Executives can see and update only their own leads. Super Admin and Company Admin can view all leads.
- The PBCFlowpro Super Admin user-access form is adapted into **Sales Team Access**: admins can create Sales Executive accounts with contact details and a territory, and activate/deactivate sales accounts.
- Existing PBCFlowpro backend/frontend modules remain in the source for future expansion. The production/PCB-specific modules were not rewritten as industrial automation features. The separate Expo mobile client from the source ZIP is not included in this web-focused merge.

## Requirements

- Node.js 20 or newer
- PostgreSQL 15 or newer

## Local setup

1. Create a PostgreSQL database named `trivector_sales`.
2. Copy `.env.example` to `.env` and set `DATABASE_URL`, `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET`.
3. Install dependencies: `npm run install:all`.
4. Run schema migrations: `npm run db:migrate`.
5. Seed demo roles, users and sample sales leads: `npm run db:seed`.
6. Build the portal: `npm run build`.
7. Start the integrated server: `npm start`.
8. Open `http://localhost:5000/` for the public website and `http://localhost:5000/sales/login` for the portal.

For frontend hot reload during development, run `npm run dev:frontend` in a second terminal. Vite serves the portal under `/sales/` and proxies `/api` calls to the backend on port 5000. For the public site while developing, run `python -m http.server 8000 --directory website`.

## Development demo accounts

The seed script currently creates these development accounts with password `Trivector@2026`:

- Super Admin: `superadmin@trivectorsolutions.com`
- Company Admin: `admin@trivectorsolutions.com`
- Sales Executive: `sales@trivectorsolutions.com`

**Security:** these are development-only credentials. Change them immediately, replace JWT secrets, restrict CORS, and configure HTTPS before production. Do not use the sample credentials on a public deployment.

## Deployment

Build the React portal (`npm run build`) and deploy the Node backend with the `website/` directory and `frontend/dist/` directory present. Express serves the public website at `/` and the portal build at `/sales/`. Configure persistent PostgreSQL storage and set `DATABASE_URL`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `CORS_ORIGIN` and `NODE_ENV=production` in the host environment.

## Important scope note

This is an integration of the two supplied ZIP projects, not the original triVector source repository. The public site is the supplied starter site. The sales workspace and sales-team access form are added as working application code. Other legacy PCB manufacturing pages and APIs from PBCFlowpro are retained but are not yet adapted to triVector's industrial automation catalogue.
