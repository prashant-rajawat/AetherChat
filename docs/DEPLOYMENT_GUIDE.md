# Deployment Guide - AetherChat AI

## 1. Environment Variables
Configure the following variables in your production environment (never commit real secrets to version control):

- `PORT=3000`
- `NODE_ENV=production`
- `SQLITE_DATABASE_PATH="/data/aetherchat.sqlite"` (point to a persistent mounted volume; defaults to `./data/aetherchat.sqlite`)
- `UPLOAD_STORAGE_DIR="/data/uploads"` (non-public persistent directory for uploaded attachments; defaults to `./data/uploads`)
- `MAX_ATTACHMENT_SIZE_MB="10"` (per-file attachment limit in MB; default `10`)
- `ATTACHMENT_RETENTION_HOURS="24"` (retention window in hours before abandoned unlinked uploads are cleaned from disk; default `24`)
- `SESSION_COOKIE_SECRET="<strong-random-hex-secret>"` (recommended for persistent multi-restart session signing; if omitted, a cryptographically random secret is generated per boot)
- `ENCRYPTION_MASTER_KEY="<32-byte-hex-or-passphrase>"` (Required for server-side AES-256-GCM encryption of user BYOK provider keys)
- `APP_URL="https://your-domain.example"`
- `ALLOWED_ORIGINS="https://your-domain.example"` (comma-separated allowlist for cross-origin browser requests if hosted behind an alternate origin)
- `GEMINI_API_KEY="<your-gemini-key>"`
- `GEMINI_MODEL="gemini-3.8-flash"`
- `GEMINI_FALLBACK_MODEL="gemini-3.5-flash-lite"`
- `GROQ_API_KEY="<optional-groq-key>"`
- `GROQ_MODEL="openai/gpt-oss-120b"`
- `NVIDIA_API_KEY="<optional-nvidia-key>"`
- `NVIDIA_MODEL="nvidia/nemotron-3.5-lightning-30b-a3b"`

## 2. Building & Starting Production Server
```bash
npm ci
npm run build
NODE_ENV=production npm start
```
`npm run build` outputs the compiled Vite SPA into `dist/`. `npm start` launches `server.ts`, mounts `/api/*` routes, initializes SQLite + Drizzle migrations (`users`, `sessions`, `conversations`, `messages`, `attachments`, etc.) automatically, starts hourly abandoned-attachment cleanup, and serves `dist/` for all frontend routes.

## 3. Persistent Storage & Render Persistent Disk Configuration
- **Critical:** AetherChat stores structured metadata (users, sessions, conversations, messages, attachment records, preferences, feedback, usage logs) in SQLite (`better-sqlite3` WAL mode) AND stores uploaded file binaries on local disk in `UPLOAD_STORAGE_DIR`.
- **Single-Disk Mount (Recommended for Render / Docker / VPS):**
  Mount one Persistent Disk at `/data` and configure:
  - `SQLITE_DATABASE_PATH="/data/aetherchat.sqlite"`
  - `UPLOAD_STORAGE_DIR="/data/uploads"`
  Because the Express server automatically creates missing subdirectories cleanly (`mkdirSync` with `0o700`), both the SQLite database (`aetherchat.sqlite`, `-wal`, `-shm`) and uploaded attachment files live durably on `/data`.
- **Separate-Disk Mount (Optional):** If hosting database and uploads on separate volumes, point `SQLITE_DATABASE_PATH` to the DB volume and `UPLOAD_STORAGE_DIR` to the attachment volume.
- **Warning:** Ephemeral container filesystems wipe `./data/` on redeploy or cold restart. Always attach a Persistent Disk before enabling production traffic.

## 4. Backup & Restore (SQLite WAL-Safe + Attachment Disk)
Because AetherChat runs SQLite in `WAL` mode and links messages to files in `UPLOAD_STORAGE_DIR`, back up **both** together:
```bash
# 1. Create an atomic consistent SQLite backup while running
sqlite3 /data/aetherchat.sqlite ".backup './backups/aetherchat-$(date +%F-%H%M).sqlite'"

# 2. Archive the matching attachment storage directory
tar -czf "./backups/uploads-$(date +%F-%H%M).tar.gz" -C /data uploads

# Restore (stop application process first)
cp ./backups/aetherchat-YYYY-MM-DD-HHMM.sqlite /data/aetherchat.sqlite
rm -f /data/aetherchat.sqlite-wal /data/aetherchat.sqlite-shm
tar -xzf ./backups/uploads-YYYY-MM-DD-HHMM.tar.gz -C /data
```

## 5. Reverse Proxy, TLS & Security Operations
- Run behind an HTTPS-terminating reverse proxy (Render TLS, Nginx, Caddy, Cloud Run, Cloudflare). `server.ts` configures `trust proxy = 1` so `req.secure` and `X-Forwarded-Proto` accurately detect HTTPS and emit `HttpOnly; Secure; SameSite=None; Partitioned` cookies (and `SameSite=Lax` over plain HTTP local development).
- **SSE Streaming & Large File Uploads:** Ensure proxy buffering is disabled for `/api/chat/*` (`X-Accel-Buffering: no` is sent by the backend) and allow at least `15 MB` multipart request bodies (`client_max_body_size` on Nginx) so `10 MB` attachments upload cleanly.
- **Secret Rotation:** Rotate `GEMINI_API_KEY`, `GROQ_API_KEY`, `NVIDIA_API_KEY`, and `SESSION_COOKIE_SECRET` directly in your secret manager and restart the service.
- **Health Monitoring:** Point readiness/liveness probes to `GET /api/health`, which checks SQLite connectivity (`200 OK` with `"database": "connected"`).
