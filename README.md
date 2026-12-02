# AetherChat AI - Professional Full-Stack AI Chatbot Platform

AetherChat is a professional, full-stack, AI-powered chatbot application built with React, Node.js, Express, TypeScript, SQLite, and a resilient Multi-Provider AI Engine (Gemini Primary, Gemini Fallback, and Groq).

## Project Overview

AetherChat provides a secure, scalable, and responsive conversational AI experience with user authentication, conversation history persistence, customizable system prompts, and a robust multi-provider AI backend that automatically mitigates HTTP 503/429 unavailability errors through exponential backoff retries and graceful fallback provider switching.

## Technology Stack

- **Frontend:** React, TypeScript, Tailwind CSS, Lucide React, Motion
- **Backend:** Node.js, Express.js, TypeScript
- **Database & ORM:** SQLite (`better-sqlite3`), Drizzle ORM with automatic migrations
- **AI Integration:** Multi-Provider AI Engine supporting Google Gemini (`@google/genai`) and Groq OpenAI-compatible endpoints with SSE streaming
- **Authentication:** Secure session tokens with HTTP-only cookies and bcryptjs password hashing
- **Validation:** Zod request schema validation

## Multi-Provider AI Engine Architecture (`server/src/services/ai/`)

- **`aiProvider.types.ts`**: Shared interfaces for providers, options, and streaming results.
- **`modelAvailability.service.ts`**: Verifies active provider configurations and status.
- **`gemini.provider.ts`**: Primary and secondary Gemini integration featuring automatic exponential backoff & jitter retries for transient 503/429 errors.
- **`groq.provider.ts`**: Optional Groq OpenAI-compatible provider (`https://api.groq.com/openai/v1`).
- **`aiProvider.manager.ts`**: Orchestrates failover from Primary Gemini -> Fallback Gemini -> Groq.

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
   GEMINI_MODEL="gemini-3.8-flash"
   GEMINI_FALLBACK_MODEL="gemini-1.5-flash"
   GROQ_API_KEY=""
   GROQ_MODEL="llama-3.3-70b-versatile"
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
