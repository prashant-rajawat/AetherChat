# Testing and QA - AetherChat

## 1. Feature & Verification Matrix

### Implemented
- **Professional SaaS UI/UX & Brand Identity (`BrandLogo.tsx`, `public/favicon.svg`, `src/index.css`, `NotFoundPage.tsx`):**
  - Warm off-white Light Mode default (`#F7F7F4` canvas, `#FFFFFF` cards, `#EFEFEA` sidebar, `#0F766E` teal accent) alongside balanced charcoal Dark Mode (`#161719` / `#1E2023` / `#121315`) and reactive System Mode (`useTheme.ts`, synced to SQLite `/api/users/preferences`).
  - Original custom AetherChat geometric SVG logo and browser favicon.
  - Balanced two-column Authentication experience (`AuthPage.tsx`) with Sign In / Create Account tabs, accessible labels, inline validation feedback, theme toggle, and password visibility toggle (`Show password` / `Hide password`).
  - Minimal chat workspace header (`ChatWorkspace.tsx`) displaying thread title and an understated status trigger with an interactive Model & Connection diagnostics popover (`Ready`, `Connecting`, `Switching`, `Generating`, `Fallback`, `Connection issue`).
  - Refined mobile navigation drawer (`MobileNavigation.tsx`, `Sidebar.tsx`) with consistent horizontal/safe-area padding, `Close navigation menu` button, Escape dismissal, backdrop fade, and GPU-composited slide transitions honoring `prefers-reduced-motion`.
  - Drag-and-drop & multi-file attachment system (`ChatWorkspace.tsx`, `MessageComposer.tsx`, `MessageBubble.tsx`, `useAttachments.ts`, `attachmentService.ts`) supporting `.pdf`, `.doc`, `.docx`, `.xls`, `.xlsx`, `.csv`, `.ppt`, `.pptx`, `.txt`, `.md`, `.png`, `.jpg`, `.jpeg`, `.webp` with live upload progress, retry, removal, vision capability warnings, and persisted user message thumbnails/cards.
  - Settings & Preferences modal (`SettingsDialog.tsx`), BYOK provider modal (`ProviderSettingsModal.tsx`), and Admin dashboard (`AdminDashboard.tsx`).
  - Thread management (`Sidebar.tsx`, `MobileNavigation.tsx`) with "New Chat" actions, Search, empty states, Filter views (`All`, `Pinned`, `Archived`), Pin/Unpin, Rename, Archive/Restore, Clear messages (with inline confirmation), and Delete (with inline confirmation).
- **Multi-Provider AI Engine (`server/src/services/ai/`):** Gemini Primary (`gemini-3.8-flash`), Gemini Fallback (`gemini-3.5-flash-lite`), Groq (`openai/gpt-oss-120b`), NVIDIA NIM (`nvidia/nemotron-3.5-lightning-30b-a3b`), plus encrypted user BYOK providers with capability-aware multimodal routing, `AbortSignal` timeouts, SSE `: keepalive` heartbeats, and real-time `event: status` reporting.
- **SQLite Persistence & Security (`server/src/db/`, `server/src/controllers/`, `server/src/services/`):**
  - Drizzle ORM + `better-sqlite3` (`WAL` mode, foreign keys enabled, `attachments` table).
  - Proxy-aware `HttpOnly` cookies, origin validation with `403` cross-origin mutation rejection, suspended-user session revocation & login blocking (`403`), per-user attachment ownership checks, magic-byte & OOXML structural inspection, path-traversal confinement, prompt-injection delimiter neutralization, and abandoned/deleted file disk cleanup.

### Automated-Tested (`npx vitest run` — 6 files, 49 tests passed)
- **`tests/frontend/app.test.ts` (9 tests):** Model catalog verification, circular event payload sanitization, Markdown/code clipboard formatting, SSE split-chunk parsing, `: keepalive` comment tolerance, and empty non-stopped stream rejection.
- **`tests/frontend/ui.test.tsx` (14 tests, `jsdom` + `@testing-library/react`):**
  - "New Chat" buttons (expanded/collapsed/mobile) without passing synthetic events.
  - Refined `MobileNavigation` full-width `Sidebar`, slide transition classes, `Escape` dismissal, and `Close navigation menu` button.
  - Drag-and-drop `"Drop files to attach"` overlay, multi-file upload, executable/size rejection alerts, failed upload Retry recovery, individual file removal, vision capability notice on text-only models, sending with attachments, and persisted user `MessageBubble` attachment rendering.
  - Three-dot Pin/Unpin, Rename, Archive/Restore, Clear messages confirmation, and confirmed Delete actions.
  - Copy response + clipboard error fallback, Enter/Shift+Enter/Send/Stop controls, Retry without duplicate user prompts.
  - Understated provider status indicator + diagnostics popover, preserved `selectedModel` during failover, unboxed `provider · model` attribution, mid-stream conversation switching isolation, theme persistence, `AuthPage`, `SettingsDialog`, and `MarkdownRenderer`.
- **`tests/backend/health.test.ts` (10 tests):** Provider configuration defaults, `classifyProviderError`, API key redaction, multi-provider failover matrix, and no mid-stream failover after first chunk.
- **`tests/integration/api.test.ts` (7 tests):** SQLite persistence, ownership checks, HTTP CRUD + feedback validation + `DELETE /api/chat/:id/messages`, SSE streaming without user duplication, `event: status` failover persistence, cross-origin `403` guard, user profile/password change + preferences persistence, and admin RBAC + user suspension session revocation.
- **`tests/integration/byok.test.ts`:** AES-256-GCM BYOK key encryption, SSRF validation, provider catalog, and cross-user isolation.
- **`tests/integration/attachments.test.ts` (5 tests):**
  - Auth enforcement (`401`) on upload, content retrieval, and delete routes.
  - Rejection of `.exe` executables, disguised MZ binaries, `.svg` / unsupported formats, and `>10 MB` files.
  - Path-traversal key rejection in `resolveSafeStoragePath`.
  - Real upload and extraction across `.txt`, `.pdf`, `.docx`, `.xlsx`, `.pptx`, `.png`, prompt-injection delimiter neutralization (`[document-marker]`), honest `unsupported` status for legacy binary `.doc`, and strict `403` cross-user isolation + `nosniff` headers.
  - Message-attachment linking in SQLite, attachment hydration on `GET /messages`, rejection of empty unsupported-only sends (`400`), AI provider multimodal/document payload forwarding, physical disk cleanup on conversation delete, and abandoned attachment retention cleanup.

### Manual Browser Verification Note
- Headless Chromium/Playwright binaries are not installed in this container environment (`NO_BROWSER_BINARY`). Visual verification of live drag-and-drop hover states, mobile drawer slide animations, and responsive breakpoints (`360px`–`1920px`) should be performed interactively in your browser preview.

## 2. Build & Typecheck Status
- **TypeScript Check:** `npm run lint` (`tsc --noEmit`) passed with `0` errors.
- **Production Build:** `npm run build` (`vite build`) succeeded.
