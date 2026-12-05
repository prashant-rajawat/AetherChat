# Testing and QA - AetherChat

## 1. Feature & Verification Matrix

### Implemented
- **Professional SaaS UI/UX & Brand Identity (`BrandLogo.tsx`, `public/favicon.svg`, `src/index.css`):**
  - Warm off-white Light Mode default (`#F7F7F4` canvas, `#FFFFFF` cards, `#EFEFEA` sidebar, `#0F766E` teal accent) alongside balanced charcoal Dark Mode (`#161719` / `#1E2023` / `#121315`) and reactive System Mode (`useTheme.ts`, synced to SQLite `/api/users/preferences`).
  - Original custom AetherChat geometric SVG logo and browser favicon.
  - Balanced two-column Authentication experience (`AuthPage.tsx`) with Sign In / Create Account tabs, accessible labels, inline validation feedback, theme toggle, and password visibility toggle (`Show password` / `Hide password`).
  - Minimal chat workspace header (`ChatWorkspace.tsx`) displaying thread title and an understated status trigger with an interactive Model & Connection diagnostics popover (`Ready`, `Connecting`, `Switching`, `Generating`, `Fallback`, `Connection issue`).
  - Settings & Preferences modal (`SettingsDialog.tsx`) with display name update, optional verified password change, theme toggle, default model initialization & live apply, custom system instructions, and real HTTP error reporting.
  - Admin dashboard (`AdminDashboard.tsx`) with live SQLite telemetry, real provider configuration status (`/api/chat/providers`), audit logs, and user suspend/reactivate controls.
  - Thread management (`Sidebar.tsx`, `MobileNavigation.tsx`) with New Thread actions, Search, Filter views (`All`, `Pinned`, `Archived`), Pin/Unpin, Rename, Archive/Restore, Clear messages (with inline confirmation), and Delete (with inline confirmation).
- **Multi-Provider AI Engine (`server/src/services/ai/`):** Gemini Primary (`gemini-3.8-flash`), Gemini Fallback (`gemini-3.5-flash-lite`), Groq (`openai/gpt-oss-120b`), and NVIDIA NIM (`nvidia/nemotron-3.5-lightning-30b-a3b`) with deterministic error classification, `AbortSignal` timeouts, SSE `: keepalive` heartbeats, and real-time `event: status` reporting.
- **SQLite Persistence & Security (`server/src/db/`, `server/src/controllers/`, `server/src/index.ts`):**
  - Drizzle ORM + `better-sqlite3` (`WAL` mode, foreign keys enabled).
  - Proxy-aware `HttpOnly` cookies, origin validation with `403` cross-origin mutation rejection, suspended-user session revocation & login blocking (`403`), positive integer route ID validation, strict `1`/`-1` feedback validation, and UTF-8 binary rejection for composer text attachments.

### Automated-Tested (`npx vitest run` — 4 files, 38 tests passed)
- **`tests/frontend/app.test.ts` (9 tests):** Model catalog verification, circular event payload sanitization, Markdown/code clipboard formatting, SSE split-chunk parsing, `: keepalive` comment tolerance, and empty non-stopped stream rejection.
- **`tests/frontend/ui.test.tsx` (12 tests, `jsdom` + `@testing-library/react`):**
  - New Thread buttons (expanded/collapsed/mobile) without passing synthetic events.
  - Three-dot Pin/Unpin, Rename, Archive/Restore, Clear messages confirmation, and confirmed Delete actions.
  - Copy response + clipboard error fallback, Enter/Shift+Enter/Send/Stop controls, Retry without duplicate user prompts.
  - Understated top-right provider status indicator + click-to-open diagnostics popover across all 6 states, preserved `selectedModel` during failover, unboxed `provider · model` attribution, and mid-stream conversation switching isolation.
  - Default Light Mode initialization + Dark/Light theme switching, `AuthPage` password visibility toggle & validation, `SettingsDialog` password validation + preference save callback, and `MarkdownRenderer` table/link/blockquote rendering.
- **`tests/backend/health.test.ts` (10 tests):** Provider configuration defaults, `classifyProviderError`, API key redaction, multi-provider failover matrix, and no mid-stream failover after first chunk.
- **`tests/integration/api.test.ts` (7 tests):** SQLite persistence, ownership checks, HTTP CRUD + feedback validation + `DELETE /api/chat/:id/messages`, SSE streaming without user duplication, `event: status` failover persistence, cross-origin `403` guard, user profile/password change + preferences persistence, and admin RBAC + user suspension session revocation.

### Live-Verified (Executed against live port `3000` dev server, SQLite & ephemeral production serve port `3199`)
- **Server, HTML, Favicon & Security:** `GET /api/health` (`200`), `GET /` (`200`, Light Mode body default + `/favicon.svg` reference), `GET /favicon.svg` (`200`, `image/svg+xml`), and cross-origin mutating request rejection (`403`) verified live.
- **Auth & Live Multi-Provider SSE Streaming:**
  - `POST /api/auth/signup` (`201`) & `GET /api/chat/providers` (`200`) verified live.
  - `POST /api/chat/send` SSE verified live for `gemini-3.8-flash` (automatic pre-first-chunk failover to `Gemini (Fallback) · gemini-3.5-flash-lite` in `1.68s`), `openai/gpt-oss-120b` (`Groq` in `458ms`), and `nvidia/nemotron-3.5-lightning-30b-a3b` (`NVIDIA NIM` in `1.65s`).
- **Production Build & Serve:** `npm run build` + `NODE_ENV=production node --import tsx/esm server.ts` verified serving `GET /` (`dist/index.html`) and `GET /api/health` (`200`).

### Manual Browser Verification Note
- Headless Chromium/Playwright binaries are not installed in this container environment (`NO_BROWSER_BINARY`). Interactive visual verification in desktop (`1920px`, `1440px`, `1366px`), tablet (`768px`), and mobile (`390px`, `360px`) browsers should be checked directly in the preview/browser window.

## 2. Build & Typecheck Status
- **TypeScript Check:** `npm run lint` (`tsc --noEmit`) passed with `0` errors.
- **Production Build:** `npm run build` (`vite build`) succeeded.
