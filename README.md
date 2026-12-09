# CareerAI Frontend

Standalone React 19 + TypeScript + Vite 8 + Tailwind CSS v4 web application for the CareerAI Career Intelligence Platform, designed to connect over session-cookie REST calls to the Django backend API.

## Architecture

```text
src/
├── App.tsx                     # Root ToastProvider + AppProvider + view shell
├── main.tsx                    # ReactDOM entry point
├── index.css                   # Tailwind v4 @theme palette & Google Fonts tokens
├── types/api.ts                # Shared REST request/response TypeScript contracts
├── lib/
│   ├── api.ts                  # Fetch API client (AbortSignal + DRF error flattening)
│   ├── googleAuth.ts           # Conditional Google Identity Services sign-in helper
│   ├── i18n.ts                 # EN / HI translation dictionaries
│   ├── useDebouncedSearch.ts   # Debounced input + instant submit hook
│   └── utils.ts                # URL sanitization, pagination, structured entry & feedback formatting
├── contexts/
│   ├── AppContext.tsx          # Session hydration, resume upload state, bookmarks, language
│   └── ToastContext.tsx        # Transient notification queue
├── components/                 # Reusable modals, navbar, PDF canvas viewer, opportunity tabs
├── pages/DashboardPage.tsx     # 8-module responsive workspace (desktop sidebar + mobile bar)
├── views/                      # Landing, Profile, CareerPaths, SkillGaps, Courses, Jobs, Resume, Interview, Govt
└── __tests__/                  # Unit and integration tests (Node test runner + Vite SSR bundle)
```

## Local Development

1. Install dependencies:
   ```bash
   pnpm install
   ```
2. Copy environment configuration:
   ```bash
   cp .env.example .env
   ```
   Leave `VITE_API_BASE_URL` blank locally so Vite proxies `/api/*` and `/media/*` to `http://127.0.0.1:8000` (configured in `vite.config.ts`).
3. Start the dev server:
   ```bash
   pnpm run dev
   ```

## Verification

```bash
pnpm run typecheck
pnpm run test
pnpm run build
```

## Deployment (Vercel & Render)

- **Vercel**: Pre-configured in `vercel.json` with SPA rewrites, immutable `/assets/*` caching, and security headers. Set `VITE_API_BASE_URL` (e.g., `https://careerai-api.onrender.com`) and optional `VITE_GOOGLE_CLIENT_ID` in Project Settings.
- **Render Static Site**: Pre-configured in `render.yaml` (`pnpm install --frozen-lockfile && pnpm run build`, publish `dist`, SPA `/* -> /index.html` rewrite).
- **Backend CORS/CSRF**: Ensure the Django backend's `CORS_ALLOWED_ORIGINS` and `CSRF_TRUSTED_ORIGINS` include your deployed frontend origin with `credentials: 'include'` session cookie support (`SESSION_COOKIE_SAMESITE='None'`, `SESSION_COOKIE_SECURE=True` across domains).
