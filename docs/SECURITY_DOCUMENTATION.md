# Security Documentation - AetherChat AI

## 1. Authentication & Session Security
- **Password Hashing:** User passwords are hashed with `bcryptjs` (salt rounds = `10`). Password hashes are stripped from user API payloads.
- **Session Storage & Cookies:** Cryptographic `32`-byte random session tokens are stored in SQLite (`sessions` table) with expiry timestamps and delivered in `HttpOnly` cookies. Over HTTPS / TLS-terminating proxies, cookies use `Secure; SameSite=None; Partitioned`; over plain HTTP local development, cookies use `SameSite=Lax` without `Secure` so local browsers retain sessions reliably.
- **Account Suspension Enforcement:** Both `POST /api/auth/login` and the session authentication middleware reject `suspended` accounts with HTTP `403`. Suspending a user via `/api/admin/users/:id/status` immediately deletes their active session records from SQLite, and admins are prevented from suspending their own active admin account.

## 2. Origin Protection & API Hardening
- **Dynamic Origin & Cross-Origin Mutation Guard:** CORS validates incoming `Origin` headers against the active request `Host` / `X-Forwarded-Host`, configured `APP_URL`, `ALLOWED_ORIGINS`, or local development loopback hosts (`localhost` / `127.0.0.1`), and rejects cross-origin mutating requests (`POST`, `PUT`, `PATCH`, `DELETE`) with HTTP `403`.
- **Schema Validation & Bounds Checking:** Request bodies are validated with Zod schemas; numeric route IDs (`/api/chat/:id`, `/api/chat/messages/:messageId/feedback`, `/api/admin/users/:id/status`) are strictly checked as positive integers, feedback ratings are restricted to `1` or `-1`, and comment fields are trimmed and length-bounded.
- **Resource Ownership & Role Checks:** Every conversation, message, regenerate, stop, clear-messages, and feedback endpoint verifies conversation ownership (`userId === req.user.id`). Administrative telemetry and account status routes strictly enforce `role === 'admin'`.
- **Rate Limiting:** Authenticated AI chat and auth routes are guarded by per-IP / per-user rate limiters.

## 3. Data & Secret Isolation
- **Parameterized Queries:** All database operations use Drizzle ORM query builders (`eq`, `and`, `desc`, `asc`) over `better-sqlite3` with foreign-key enforcement (`PRAGMA foreign_keys = ON`) and `WAL` journaling.
- **Provider Key Isolation:** `GEMINI_API_KEY`, `GROQ_API_KEY`, and `NVIDIA_API_KEY` remain strictly server-side in `process.env`. Provider error diagnostics pass through `sanitizeErrorMessage()` so upstream secrets/tokens are redacted before logs or SSE payloads.
- **Safe Attachment Handling:** Composer attachments accept plain UTF-8 text/code/Markdown files (`<= 200 KB`), reject binary files containing null bytes, and are sent as chat message content rather than executed or stored as raw public uploads.
- **Safe Markdown Rendering:** Assistant Markdown responses render via React JSX elements without raw HTML injection, and external links are restricted to `http:` / `https:` with `rel="noopener noreferrer"`.
