# Deployment Guide - AetherChat AI

## 1. Environment Variables
Configure the following variables in your production environment (never commit real secrets to version control):

- `PORT=3000`
- `NODE_ENV=production`
- `SQLITE_DATABASE_PATH="/data/aetherchat.sqlite"` (point to a persistent mounted volume; defaults to `./data/aetherchat.sqlite`)
- `SESSION_COOKIE_SECRET="<strong-random-hex-secret>"` (recommended for persistent multi-restart session signing; if omitted, a cryptographically random secret is generated per boot)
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
`npm run build` outputs the compiled Vite SPA into `dist/`. `npm start` launches `server.ts`, mounts `/api/*` routes, initializes SQLite + Drizzle migrations automatically, and serves `dist/` for all frontend routes.

## 3. Persistent Storage & Container Disk Warning
- **Critical:** AetherChat stores all users, sessions, conversations, messages, preferences, feedback, and usage logs in SQLite (`better-sqlite3` with WAL mode).
- Mount a **persistent disk/volume** at `/data` (matching `SQLITE_DATABASE_PATH`).
- **Warning:** Ephemeral container disks (including preview sandboxes or unmounted stateless containers) reset local files on rebuild or cold redeploy. Never run production traffic without a persistent volume attached to the directory holding `aetherchat.sqlite`, `.sqlite-wal`, and `.sqlite-shm`.

## 4. Backup & Restore (SQLite WAL-Safe)
Because AetherChat runs SQLite in `WAL` mode, always use SQLite's online backup command rather than raw `cp` while the server is running:
```bash
# Create an atomic consistent backup
sqlite3 ./data/aetherchat.sqlite ".backup './backups/aetherchat-$(date +%F-%H%M).sqlite'"

# Restore (stop application process first)
cp ./backups/aetherchat-YYYY-MM-DD-HHMM.sqlite ./data/aetherchat.sqlite
rm -f ./data/aetherchat.sqlite-wal ./data/aetherchat.sqlite-shm
```

## 5. Reverse Proxy, TLS & Security Operations
- Run behind an HTTPS-terminating reverse proxy (Nginx, Caddy, Cloud Run, Cloudflare). `server.ts` configures `trust proxy = 1` so `req.secure` and `X-Forwarded-Proto` accurately detect HTTPS and emit `HttpOnly; Secure; SameSite=None; Partitioned` cookies (and `SameSite=Lax` over plain HTTP local development).
- **SSE Streaming:** Ensure proxy buffering is disabled for `/api/chat/*` (`X-Accel-Buffering: no` is sent by the backend; disable Nginx `proxy_buffering` or set long read timeouts so SSE responses stream incrementally).
- **Secret Rotation:** Rotate `GEMINI_API_KEY`, `GROQ_API_KEY`, `NVIDIA_API_KEY`, and `SESSION_COOKIE_SECRET` directly in your secret manager and restart the service.
- **Health Monitoring:** Point readiness/liveness probes to `GET /api/health`, which checks SQLite connectivity (`200 OK` with `"database": "connected"`).
