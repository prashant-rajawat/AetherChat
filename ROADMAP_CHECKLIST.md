# AetherChat AI - Roadmap & Checklist

Status key:
- **Implemented** — Feature code is complete in the repository
- **Automated Tested** — Covered by Vitest unit/component/integration suites
- **Live Verified** — Verified end-to-end against live port `3000` Express + SQLite server
- **Manual Check Recommended** — Ready in build; visual responsive browser inspection recommended in preview

---

### Phase 0: Foundation
- [x] Establish modular project architecture (`src/`, `server/src/`, `tests/`, `docs/`)
- [x] Configure TypeScript, Express server entry point (`server.ts`), and Vite middleware + production static serving
- [x] Set up SQLite (`better-sqlite3`) + Drizzle ORM connection with automatic schema initialization and WAL mode
- [x] Implement session authentication (`HttpOnly` cookies), account status checks, and `bcryptjs` password hashing
- [x] Create Zod request validation schemas and numeric ID / input guards
- [x] Implement backend health-check endpoint (`/api/health`)
- [x] Maintain project documentation (`README.md`, `ROADMAP_CHECKLIST.md`, `docs/*`)
- **Status:** Automated Tested & Live Verified

### Phase 1: UI/UX and Application Shell
- [x] Responsive navigation and dashboard shell (`AppLayout`, `Sidebar`, `MobileNavigation`, `ChatWorkspace`)
- [x] Warm Light Mode default (`#F7F7F4`) + Dark Mode (`#161719`) + System Theme persistence (`ThemeToggle`, `useTheme`, SQLite sync)
- [x] Custom geometric AetherChat SVG emblem & favicon (`BrandLogo.tsx`, `public/favicon.svg`)
- [x] Conversation management (New Thread buttons in expanded/collapsed/mobile nav, search, filter views, confirmation prompts)
- [x] Message composer with prompt suggestions, Search/Research mode, and UTF-8 text file attachment validation
- [x] Settings dialog (`SettingsDialog`) and user profile menu (`UserProfileMenu`)
- **Status:** Automated Tested & Live Verified (visual viewport responsiveness ready for manual browser check)

### Phase 2: Database and Authentication
- [x] SQLite database schema (`users`, `sessions`, `conversations`, `messages`, `user_preferences`, `feedback`, `usage_logs`)
- [x] Secure backend authentication (`signup`, `login`, `logout`, `me`) with suspended-account blocking (`403`)
- [x] Two-column `AuthPage` with password visibility toggle and client/server validation
- **Status:** Automated Tested & Live Verified

### Phase 3: Core AI Chatbot & Multi-Provider Engine
- [x] Multi-Provider AI Engine (`server/src/services/ai/`)
- [x] Primary Gemini model (`gemini-3.8-flash`) with `AbortSignal` first-chunk timeout and bounded transient retry
- [x] Secondary Gemini fallback (`gemini-3.5-flash-lite`), Groq (`openai/gpt-oss-120b`), and NVIDIA NIM (`nvidia/nemotron-3.5-lightning-30b-a3b`)
- [x] SSE streaming with `: keepalive` heartbeats, `event: status` failover reporting, and per-message `provider · model` attribution
- **Status:** Automated Tested & Live Verified

### Phase 4: Advanced Conversation Management
- [x] Rename conversations (`PATCH /api/chat/:id`)
- [x] Delete conversations with inline confirmation (`DELETE /api/chat/:id`)
- [x] Archive & restore conversations (`isArchived`)
- [x] Pin & unpin conversations (`isPinned`)
- [x] Search conversations by title (`GET /api/chat?search=...`) and sort options
- [x] Clear conversation messages (`DELETE /api/chat/:id/messages`) exposed in thread menu
- **Status:** Automated Tested & Live Verified

### Phase 5: Personalization and User Preferences
- [x] Profile editing: display name update & optional verified password change (`PUT /api/users/profile`)
- [x] Chatbot preferences: theme, default model initialization & live apply, custom system instructions (`PUT /api/users/preferences`)
- [x] Persistent SQLite storage (`user_preferences` table, Light Mode default)
- **Status:** Automated Tested

### Phase 6: Advanced Chat Experience
- [x] Safe Markdown rendering (`Copy code`, GFM tables, blockquotes, links) and full response `Copy response` with clipboard fallback
- [x] Thumbs-up (`1`) / thumbs-down (`-1`) feedback persistence (`POST /api/chat/messages/:messageId/feedback`)
- [x] Stop generation controls (`POST /api/chat/stop`) & retry/regenerate without duplicating user prompts
- **Status:** Automated Tested & Live Verified

### Phase 7: Admin Dashboard and Analytics
- [x] Admin-only route protection (`role === 'admin'`)
- [x] Live usage telemetry (users, conversations, messages) + live provider configuration checks (`/api/chat/providers`)
- [x] User account management (suspend/reactivate with immediate session revocation and self-suspension protection)
- [x] Audit log feed (`usage_logs`)
- **Status:** Automated Tested

### Phase 8: Security and Performance Hardening
- [x] Origin & cross-origin mutation validation (`403`)
- [x] `HttpOnly` proxy-aware cookies (`Secure; SameSite=None; Partitioned` on HTTPS, `SameSite=Lax` on local HTTP)
- [x] Parameterized Drizzle queries, rate limiting, WAL mode, and foreign key enforcement
- **Status:** Automated Tested & Live Verified

### Phase 9: Final Quality Assurance and Deployment
- [x] Automated frontend, backend, and HTTP integration test suites (`tests/`)
- [x] Production build & serve verification (`npm run build` + `NODE_ENV=production node --import tsx/esm server.ts`)
- [x] Deployment, backup, and security documentation (`docs/DEPLOYMENT_GUIDE.md`, `docs/SECURITY_DOCUMENTATION.md`)
- **Status:** Automated Tested & Live Verified
