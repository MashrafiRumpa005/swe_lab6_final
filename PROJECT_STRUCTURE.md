# Smart Campus Project Structure

This project is arranged as three runnable surfaces:

- `backend/` - Express and Prisma API. Runs on port `4000`.
- `frontend/src/apps/user/` - Student/user panel. Runs on port `5173`.
- `frontend/src/apps/admin/` - Admin panel. Runs on port `5174`.

Shared frontend code stays in these folders:

- `frontend/src/components/` - Shared layout, route guards, and reusable UI.
- `frontend/src/pages/` - Shared page modules used by one or both panels.
- `frontend/src/lib/` - Shared API helpers.
- `frontend/src/styles/` - Feature stylesheets.

Development commands from the project root:

```bash
npm run dev:api
npm run dev:user
npm run dev:admin
```

Direct frontend commands:

```bash
cd frontend
npm run dev:user
npm run dev:admin
```

Production builds:

```bash
npm run build:user
npm run build:admin
```

Build outputs are separated into:

- `frontend/dist/user/`
- `frontend/dist/admin/`
