# Claude AI Instructions for arr-matrix

This file provides context and guidelines for Claude and other AI assistants working on this codebase.

## What is arr-matrix?

A unified web dashboard for managing ARR services:
- **Prowlarr/Jackett**: Search indexers, find releases
- **Radarr**: Movie library and queue management
- **Sonarr**: TV series library and queue management

## Architecture

```
Frontend (React) → Backend (Fastify) → ARR Services
```

The frontend NEVER talks directly to ARR services. The backend acts as a proxy and handles:
- API key management (kept server-side)
- Response normalization
- Authentication
- Error handling

## Tech Stack (Fixed - Do Not Change)

| Layer | Technology |
|-------|------------|
| Frontend Build | Vite |
| Frontend Framework | React 18 |
| UI Components | shadcn/ui |
| Styling | Tailwind CSS |
| Data Fetching | TanStack Query |
| Backend | Fastify |
| Language | TypeScript (strict) |
| Package Manager | npm (workspaces) |

## Key Principles

### 1. Runtime Agnostic
Code must work on both Node.js and Bun. Avoid:
- `Bun.env` → use `process.env`
- `Bun.file` → use `fs` module
- Bun-specific imports

### 2. Type Safety
- Strict TypeScript throughout
- Shared types in `packages/shared`
- Explicit types for all function parameters/returns
- No `any` without justification

### 3. LLM-Friendly Code
- Explicit imports (no `*` or barrel re-exports)
- Self-documenting function/variable names
- Comments explain "why", not "what"
- Consistent file structure

### 4. Simple Over Clever
- Prefer readable code over clever code
- No premature abstractions
- Straightforward data flow
- Minimal dependencies

## Directory Map

```
apps/api/src/
├── config/env.ts        # Environment variables (Zod validated)
├── middleware/          # Auth, error handling
├── routes/              # API endpoints by feature
├── services/            # ARR API clients
├── server.ts            # Fastify setup
└── index.ts             # Entry point

apps/web/src/
├── api/                 # API client & TanStack Query hooks
├── components/ui/       # shadcn/ui components
├── components/          # App components (Layout, Sidebar)
├── hooks/               # Custom hooks (useAuth, useToast)
├── lib/utils.ts         # Utility functions
├── pages/               # Route components
└── App.tsx              # Router & providers

packages/shared/src/types/
├── prowlarr.ts          # Prowlarr API types
├── jackett.ts           # Jackett API types
├── radarr.ts            # Radarr API types
├── sonarr.ts            # Sonarr API types
├── api.ts               # Normalized/shared API types
└── common.ts            # Common types (pagination, etc.)
```

## Common Tasks

### Adding a new API endpoint

1. Add types to `packages/shared/src/types/`
2. Create/update service in `apps/api/src/services/`
3. Add route in `apps/api/src/routes/`
4. Add TanStack Query hook in `apps/web/src/api/hooks.ts`
5. Use hook in page component

### Adding a new page

1. Create page in `apps/web/src/pages/`
2. Add route in `apps/web/src/App.tsx`
3. Add navigation link in `apps/web/src/components/Sidebar.tsx`

### Adding a shadcn/ui component

Components are already set up in `apps/web/src/components/ui/`. To add new ones, follow the shadcn/ui pattern with Radix primitives.

## Code Style

```typescript
// ✅ Good
export async function fetchRadarrQueue(params: QueueParams): Promise<QueueResponse> {
  const response = await apiClient.get<QueueResponse>('/api/radarr/queue', { params });
  return response;
}

// ❌ Bad
export async function getQ(p: any) {
  return await api.get('/api/radarr/queue', { params: p });
}
```

## Environment Variables

All configuration comes from environment variables. See `env.example`:

```bash
# Required
AUTH_USERNAME=admin
AUTH_PASSWORD=changeme

# ARR Services (configure those you use)
PROWLARR_URL=http://localhost:9696
PROWLARR_API_KEY=your_key
RADARR_URL=http://localhost:7878
RADARR_API_KEY=your_key
SONARR_URL=http://localhost:8989
SONARR_API_KEY=your_key
```

## Testing Changes

```bash
# Install dependencies
npm install

# Run development servers (both frontend and backend)
npm run dev

# Or run individually
npm run dev:api   # Backend on :3000
npm run dev:web   # Frontend on :5173 (proxies to :3000)
```

## Questions to Ask

If you're unsure about something:
1. Is there an existing pattern in the codebase?
2. Does this follow the established architecture?
3. Is this the simplest solution that works?
4. Will another developer (human or AI) understand this?

