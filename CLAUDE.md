# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**Proxmox Manager Portal** is a web-based management interface for Proxmox VE servers with built-in authentication, user management, and white-label branding support.

## Development Commands

### Docker Development (Primary Method)

```bash
# Start all services locally
docker compose -f docker-compose.local.yml up -d --build

# Rebuild specific service after code changes
docker compose -f docker-compose.local.yml up -d --build backend
docker compose -f docker-compose.local.yml up -d --build frontend

# View logs
docker logs proxmox-backend-local
docker logs proxmox-frontend-local

# Check database
docker exec proxmox-db-local psql -U proxmox -d proxmox_manager -c "SELECT * FROM users;"

# Access app at http://127.0.0.1:8080 (use IP, not localhost - see Known Issues)
```

### Local Development (Without Docker)

```bash
# Frontend
npm install
npm run dev          # Dev server on port 8081

# Backend (separate terminal)
cd backend
npm install
npm run dev          # Backend on port 3002

# Proxy server (separate terminal)
cd proxy-server
npm install
npm start            # Proxy on port 3001
```

### Testing

```bash
# Unit tests
npm test             # Watch mode
npm run test:run     # Single run
npm run test:coverage

# E2E tests
npm run test:e2e
npm run test:e2e:ui  # With Playwright UI
```

### Backend Database

```bash
cd backend
npx prisma migrate deploy    # Apply migrations
npx prisma migrate reset     # Reset database (dev only)
npx prisma generate          # Generate client
npx prisma studio            # Database GUI
```

## Architecture

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│  React Frontend │────▶│  Nginx (8080)   │────▶│  Backend (3002) │
│                 │     │  /api/* proxy   │     │  Express + Prisma│
└─────────────────┘     └─────────────────┘     └─────────────────┘
                                │
                                ▼
                        ┌─────────────────┐     ┌─────────────────┐
                        │  Proxy (3001)   │────▶│  Proxmox (8006) │
                        │  /proxy/*       │     │                 │
                        └─────────────────┘     └─────────────────┘
```

### Key Directories

- `src/` - React frontend (Vite + TypeScript + Tailwind + Shadcn UI)
- `backend/` - Express API server with Prisma ORM
- `proxy-server/` - CORS proxy for Proxmox API calls
- `e2e/` - Playwright E2E tests

### Important Files

| File | Purpose |
|------|---------|
| `src/App.tsx` | Routes and provider hierarchy (order matters!) |
| `src/context/AuthContext.tsx` | Auth state + user management functions |
| `src/lib/api.ts` | Axios client - ALL API calls must use this |
| `backend/src/types/schemas.ts` | Zod schemas for API validation |
| `backend/prisma/schema.prisma` | Database schema |
| `docker-compose.local.yml` | Local Docker development |

## Critical Patterns

### API Calls - NEVER Hardcode URLs

```typescript
// CORRECT - uses relative URL, nginx proxies to backend
import { api } from "@/lib/api";
await api.post(`/users/${id}/reset-password`, data);

// WRONG - breaks in Docker, CORS issues
await fetch(`http://localhost:3002/api/users/${id}/reset-password`);
```

### Form Validation Must Match Backend Schemas

Frontend validation in components must match `backend/src/types/schemas.ts`:

```typescript
// Backend schema (schemas.ts)
export const CreateUserSchema = z.object({
  email: z.string().email(),
  username: z.string().min(2).max(50),
  password: z.string().min(8),
  name: z.string().min(2).max(100),
  role: UserRoleSchema.default('user')
});
```

### Password Requirements (Used App-Wide)

- At least 12 characters
- One uppercase letter (A-Z)
- One lowercase letter (a-z)
- One number (0-9)
- One special character (!@#$%^&*...)

### Provider Hierarchy (Do Not Reorder)

```typescript
QueryClientProvider
└─ ThemeProvider
   └─ WhiteLabelProvider
      └─ BrowserRouter
         └─ AuthProvider
            └─ TooltipProvider
```

### Adding Functions to AuthContext

When adding user management functions:
1. Add type to `src/types/auth.ts` (AuthContextType interface)
2. Implement in `src/context/AuthContext.tsx`
3. Add to provider value object
4. Ensure backend route exists in `backend/src/routes/`

## Known Issues & Gotchas

### HSTS Redirect to HTTPS
Browsers may redirect `http://localhost:8080` to `https://localhost/` due to cached HSTS.
**Fix**: Use `http://127.0.0.1:8080` instead.

### Rate Limiting
Rate limiting is effectively disabled via env vars (10000 req/sec). Configured in `docker-compose*.yml`:
```yaml
RATE_LIMIT_WINDOW_MS: 1000
RATE_LIMIT_MAX_REQUESTS: 10000
```

### Database Reset on Container Recreate
If Prisma runs migrations that already exist, the database volume may have been deleted. Check `docker volume ls | grep proxmox`.

### Proxmox Connection Errors
"No response from server" usually means:
1. Docker container can't reach Proxmox IP (network/firewall)
2. API token lacks permissions (needs `VM.Audit` on `/vms`)
3. Wrong credentials stored in database

## Backend API Structure

Routes are in `backend/src/routes/`:
- `/api/auth/*` - Login, register, password change
- `/api/users/*` - User CRUD, profile, password reset (admin)
- `/api/servers/*` - Proxmox server management
- `/api/proxmox/*` - VM operations, node info
- `/api/setup/*` - First-run setup check

All routes except `/api/setup/status` and `/api/auth/login` require JWT auth.

## Git Conventions

```bash
# Branch naming
feature/description
fix/description

# Commit messages (conventional commits, no AI signatures)
feat: Add user role management
fix: Resolve CORS issue with proxy server
```

## Quick Debugging

```bash
# Check if backend is running
curl http://localhost:8080/api/setup/status

# Check backend logs for errors
docker logs proxmox-backend-local 2>&1 | tail -50

# Verify database connection
docker exec proxmox-db-local psql -U proxmox -d proxmox_manager -c "\dt"

# Check what's in a table
docker exec proxmox-db-local psql -U proxmox -d proxmox_manager -c "SELECT id, email, role FROM users;"
```
