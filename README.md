# AetherChat AI - Professional Full-Stack AI Chatbot Platform

AetherChat is a professional, full-stack, AI-powered chatbot application built with React, Node.js, Express, TypeScript, SQLite, and the Google Gemini API.

## Project Overview

AetherChat provides a secure, scalable, and responsive conversational AI experience with user authentication, conversation history persistence, customizable system prompts, and robust server-side architecture.

## Technology Stack

- **Frontend:** React, TypeScript, Tailwind CSS, Lucide React, Motion
- **Backend:** Node.js, Express.js, TypeScript
- **Database & ORM:** SQLite (`better-sqlite3`), Drizzle ORM with automatic migrations
- **AI Integration:** Google Gemini API (`@google/genai`) via secure server-side proxy routes and SSE streaming
- **Authentication:** Secure session tokens with HTTP-only cookies and bcryptjs password hashing
- **Validation:** Zod request schema validation

## Architecture & Components (Phase 3)

- **Gemini Service (`server/src/services/gemini.service.ts`):** Official `@google/genai` SDK integration supporting streaming generation with abort controller cancellation.
- **Chat Service & Controller (`server/src/services/chat.service.ts`, `server/src/controllers/chat.controller.ts`):** Manages user conversation ownership, historical context loading from SQLite, rate limiting, and SSE event streaming (`start`, `chunk`, `complete`, `error`).
- **Frontend Chat (`src/services/chatService.ts`, `src/hooks/useChatUI.ts`, `ChatWorkspace.tsx`):** Real message submission, progressive text rendering, copy response, and generation stop controls.

## Setup Instructions

1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure environment variables in `.env`:
   ```env
   PORT=3000
   NODE_ENV=development
   SQLITE_DATABASE_PATH="./data/aetherchat.sqlite"
   GEMINI_API_KEY="your_gemini_api_key"
   ```

## Development Instructions

Start the development server:
```bash
npm run dev
```

Build for production:
```bash
npm run build
npm start
```
