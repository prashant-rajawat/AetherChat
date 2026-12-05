# AetherChat - Multi-Provider AI Workspace

AetherChat is a full-stack AI workspace built with React, Node.js, Express, TypeScript, SQLite, and a resilient Multi-Provider AI Engine (Google Gemini, Groq, NVIDIA NIM, plus user BYOK providers).

## Project Overview

AetherChat pairs a calm, warm-light and balanced-charcoal SaaS workspace with persistent SQLite conversation history, drag-and-drop and multi-file document/image attachments, profile & password management, custom system instructions, Markdown rendering (code blocks, tables, blockquotes, links), thread organization (New Chat, pin, rename, archive, clear messages, search, delete confirmation), admin analytics, and real-time Server-Sent Events (SSE) streaming with automatic multi-provider failover.

## Visual & Design System

- **Light Mode Default:** Warm off-white canvas (`#F7F7F4`), crisp white cards (`#FFFFFF`), warm stone sidebar (`#EFEFEA`), deep charcoal typography (`#1C1D1F`), and high-contrast teal accent (`#0F766E`).
- **Dark Mode & System Theme:** Balanced charcoal surfaces (`#161719` canvas, `#1E2023` cards, `#121315` sidebar) with `#2DD4BF` accents, persisted across `localStorage` and `/api/users/preferences`.
- **Responsive Navigation:** Collapsible desktop rail sidebar and smooth animated mobile drawer (`MobileNavigation.tsx`) with consistent padding across all screen sizes.
- **Drag-and-Drop Attachments:** Workspace-wide drop target and multi-file picker supporting `.pdf`, `.doc`, `.docx`, `.xls`, `.xlsx`, `.csv`, `.ppt`, `.pptx`, `.txt`, `.md`, `.png`, `.jpg`, `.jpeg`, and `.webp` (up to 10 MB per file, max 5 files per message) with live upload progress, retry, removal, and capability-aware model routing.
- **Brand Identity:** Original geometric AetherChat SVG emblem (`BrandLogo.tsx` & `public/favicon.svg`) uniting an architectural chat frame with an open `A` apex and synthesis node.
- **Calm Header & Diagnostics:** Simple chat title in the workspace header with an understated status indicator (`Ready`, `Connecting`, `Switching`, `Generating`, `Fallback`, `Connection issue`) and click-to-open model/provider diagnostics popover.

## Technology Stack

- **Frontend:** React, TypeScript, Tailwind CSS v4, Lucide React
- **Backend:** Node.js, Express.js, TypeScript, Multer, `unpdf`, `jszip`
- **Database & ORM:** SQLite (`better-sqlite3`), Drizzle ORM with automatic migrations
- **AI Integration:** Multi-Provider AI Engine supporting Google Gemini (`@google/genai`), Groq (`openai/gpt-oss-120b`), NVIDIA NIM (`nvidia/nemotron-3.5-lightning-30b-a3b`), and encrypted user BYOK providers with SSE streaming
- **Authentication:** Secure session tokens with HTTP-only cookies and bcryptjs password hashing
- **Validation:** Zod request schema validation & server-side magic-byte attachment security

## Multi-Provider AI Engine Architecture (`server/src/services/ai/`)

- **`aiProvider.types.ts`**: Shared interfaces for providers, options, multimodal/document attachment payloads (`modelSupportsImages`), real-time `AIProviderStatusEvent` updates, and streaming results.
- **`attachmentMessageBuilder.ts`**: Formats extracted document context inside explicit untrusted delimiters and encodes image parts (`inlineData` / `image_url`) only for vision-capable models.
- **`providerError.ts`**: Deterministic error classification (`rate_limit`, `server_error`, `timeout`, `auth_error`, `invalid_model`, `network_error`, `aborted`) and secret sanitization.
- **`modelAvailability.service.ts`**: Verifies active provider configurations and status.
- **`gemini.provider.ts`**: Primary (`gemini-3.8-flash`) and secondary (`gemini-3.5-flash-lite`) Gemini integration featuring multimodal input, `AbortSignal`-wired first-chunk timeout, and bounded transient retry.
- **`groq.provider.ts` & `nvidia.provider.ts`**: OpenAI-compatible runtime integrations for Groq and NVIDIA NIM.
- **`aiProvider.manager.ts`**: Honors user-selected model first, checks multimodal capability before dispatching images, emits `connecting`/`switching` status events, and orchestrates pre-first-chunk failover while preserving the user's original selected model preference.

## Setup & Development

Start the development server:
```bash
npm run dev
```

Run automated tests and checks:
```bash
npx vitest run
npm run lint
npm run build
```

Run in production:
```bash
npm run build
npm start
```
