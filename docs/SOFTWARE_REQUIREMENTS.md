# Software Requirements Document - AetherChat AI

## 1. Functional Requirements
- **FR-1:** System shall authenticate users via secure session tokens stored in HTTP-only cookies.
- **FR-2:** System shall stream AI responses progressively using Server-Sent Events (SSE).
- **FR-3:** System shall automatically failover from Primary Gemini to Secondary Gemini, Groq, or NVIDIA NIM upon encountering transient 503/429 errors before the first response chunk.
- **FR-4:** System shall persist all user conversations, messages, and preferences in SQLite using Drizzle ORM.

## 2. Performance Requirements
- **PR-1:** API response time for non-AI queries under 100ms.
- **PR-2:** Initial token latency for AI streaming under 1.5 seconds.
- **PR-3:** Support concurrent active chat sessions with optimized SQLite WAL mode.

## 3. Security Requirements
- **SR-1:** Passwords must be hashed using `bcryptjs` with a cost factor of 10.
- **SR-2:** All API keys (`GEMINI_API_KEY`, `GROQ_API_KEY`, `NVIDIA_API_KEY`) must remain strictly server-side.
- **SR-3:** Strict ownership verification on all conversation and message queries.

## 4. Compatibility Requirements
- **CR-1:** Modern web browsers supporting ES modules, Fetch API, and EventSource (Chrome, Firefox, Safari, Edge).
- **CR-2:** Node.js v20+ runtime environment.
