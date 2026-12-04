# Security Documentation - AetherChat AI

## 1. Authentication & Sessions
- Passwords hashed with `bcryptjs` (salt rounds = 10).
- Session tokens stored in secure HTTP-only cookies (`secure: true`, `sameSite: 'none'`).
- Cryptographic session validation against SQLite `sessions` table.

## 2. API Security
- Input validation using Zod schema validators.
- Rate limiting middleware per authenticated user.
- Strict resource ownership checks on all chat and preference endpoints.
- Server-side API key isolation (never exposed to client browser).
