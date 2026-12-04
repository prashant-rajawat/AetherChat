# System Architecture - AetherChat AI

## 1. Overview
AetherChat follows a modern full-stack single-page application (SPA) architecture combined with an Express.js backend API and a high-performance SQLite database.

## 2. Architecture Diagram (Mermaid)

```mermaid
graph TD
    Client[React SPA Frontend] -->|HTTP / SSE Events| Server[Express.js Backend API]
    Server -->|Session Auth & Zod| DB[(SQLite Database via Drizzle ORM)]
    Server -->|Multi-Provider Manager| Gemini[Google Gemini API]
    Server -->|Multi-Provider Manager| Groq[Groq API]
    Server -->|Multi-Provider Manager| Nvidia[NVIDIA NIM API]
```

## 3. Frontend Architecture (`/src`)
- **Components:** Modular React components (`Sidebar`, `ChatWorkspace`, `MessageBubble`, `SettingsDialog`, `AdminDashboard`).
- **Context & Hooks:** `AuthContext` for session state, `useChatUI` for chat flow and streaming.

## 4. Backend Architecture (`/server/src`)
- **API Routing:** Express routers for `/api/auth`, `/api/chat`, `/api/users`, `/api/admin`.
- **AI Engine:** Centralized provider manager handling failover and retries.
