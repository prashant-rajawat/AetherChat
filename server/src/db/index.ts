/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import fs from 'fs';
import path from 'path';
import * as schema from './schema.js';

const dbPath = process.env.SQLITE_DATABASE_PATH || './data/aetherchat.sqlite';
const dir = path.dirname(dbPath);

if (!fs.existsSync(dir)) {
  fs.mkdirSync(dir, { recursive: true });
}

const sqlite = new Database(dbPath);
sqlite.pragma('journal_mode = WAL');
sqlite.pragma('foreign_keys = ON');

export const db = drizzle(sqlite, { schema });

// Initialize database tables if not already present and run migrations
export function initializeDatabase() {
  try {
    sqlite.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'user',
        status TEXT NOT NULL DEFAULT 'active',
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS sessions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        token_hash TEXT NOT NULL UNIQUE,
        expires_at TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS conversations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        title TEXT NOT NULL,
        ai_model TEXT NOT NULL DEFAULT 'gemini-3.8-flash',
        system_prompt TEXT,
        is_pinned INTEGER NOT NULL DEFAULT 0,
        is_archived INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS messages (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        conversation_id INTEGER NOT NULL,
        role TEXT NOT NULL,
        content TEXT NOT NULL,
        provider TEXT,
        model TEXT,
        attachment_url TEXT,
        attachment_name TEXT,
        attachment_type TEXT,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS user_preferences (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL UNIQUE,
        theme TEXT NOT NULL DEFAULT 'light',
        chatbot_name TEXT NOT NULL DEFAULT 'AetherChat',
        default_provider TEXT NOT NULL DEFAULT 'Gemini',
        default_model TEXT NOT NULL DEFAULT 'gemini-3.8-flash',
        system_instructions TEXT,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS feedback (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        message_id INTEGER NOT NULL,
        rating INTEGER NOT NULL,
        comment TEXT,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (message_id) REFERENCES messages(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS usage_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        event_type TEXT NOT NULL,
        metadata TEXT,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
      );

      CREATE INDEX IF NOT EXISTS idx_sessions_token ON sessions(token_hash);
      CREATE INDEX IF NOT EXISTS idx_conversations_user ON conversations(user_id, updated_at);
      CREATE INDEX IF NOT EXISTS idx_messages_conv ON messages(conversation_id, created_at);

      -- Safe column migrations if tables existed previously
      -- (SQLite ignores ALTER TABLE ADD COLUMN if column already exists or we catch errors)
    `);

    // Safe column additions for existing databases
    try { sqlite.exec("ALTER TABLE users ADD COLUMN status TEXT NOT NULL DEFAULT 'active';"); } catch {}
    try { sqlite.exec("ALTER TABLE conversations ADD COLUMN is_archived INTEGER NOT NULL DEFAULT 0;"); } catch {}
    try { sqlite.exec("ALTER TABLE messages ADD COLUMN provider TEXT;"); } catch {}
    try { sqlite.exec("ALTER TABLE messages ADD COLUMN model TEXT;"); } catch {}
    try { sqlite.exec("ALTER TABLE messages ADD COLUMN attachment_url TEXT;"); } catch {}
    try { sqlite.exec("ALTER TABLE messages ADD COLUMN attachment_name TEXT;"); } catch {}
    try { sqlite.exec("ALTER TABLE messages ADD COLUMN attachment_type TEXT;"); } catch {}
    try { sqlite.exec("ALTER TABLE user_preferences ADD COLUMN default_provider TEXT NOT NULL DEFAULT 'Gemini';"); } catch {}
    try { sqlite.exec("ALTER TABLE user_preferences ADD COLUMN default_model TEXT NOT NULL DEFAULT 'gemini-3.8-flash';"); } catch {}
    try { sqlite.exec("ALTER TABLE user_preferences ADD COLUMN system_instructions TEXT;"); } catch {}

    console.log(`✅ SQLite Database initialized successfully at ${dbPath}`);
  } catch (error) {
    console.error('❌ Failed to initialize SQLite database:', error);
    throw error;
  }
}

export function getDatabaseStatus(): boolean {
  try {
    const result = sqlite.prepare('SELECT 1').get();
    return !!result;
  } catch {
    return false;
  }
}
