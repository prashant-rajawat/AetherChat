# Database Documentation - AetherChat AI

## 1. Database Engine
- **Engine:** SQLite (`better-sqlite3`)
- **ORM:** Drizzle ORM
- **Location:** `./data/aetherchat.sqlite` (configurable via `SQLITE_DATABASE_PATH`)

## 2. Tables & Schema
- **`users`**: id, name, email, password_hash, role ('user' | 'admin'), status ('active' | 'suspended'), created_at, updated_at.
- **`sessions`**: id, user_id, token_hash, expires_at, created_at.
- **`conversations`**: id, user_id, title, ai_model, system_prompt, is_pinned, is_archived, created_at, updated_at.
- **`messages`**: id, conversation_id, role ('user' | 'model' | 'system'), content, attachment_url, attachment_name, attachment_type, created_at.
- **`user_preferences`**: id, user_id, theme, chatbot_name, default_provider, default_model, system_instructions, created_at, updated_at.
- **`feedback`**: id, user_id, message_id, rating, comment, created_at.
- **`usage_logs`**: id, user_id, event_type, metadata, created_at.
