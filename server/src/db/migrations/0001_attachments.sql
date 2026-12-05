-- Migration: Add attachments table for secure file attachment persistence
CREATE TABLE IF NOT EXISTS `attachments` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `user_id` integer NOT NULL,
  `conversation_id` integer,
  `message_id` integer,
  `original_filename` text NOT NULL,
  `storage_key` text NOT NULL UNIQUE,
  `mime_type` text NOT NULL,
  `file_extension` text NOT NULL,
  `file_size` integer NOT NULL,
  `sha256` text NOT NULL,
  `processing_status` text DEFAULT 'pending' NOT NULL,
  `extracted_text` text,
  `extraction_error` text,
  `created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
  FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
  FOREIGN KEY (`conversation_id`) REFERENCES `conversations`(`id`) ON UPDATE no action ON DELETE cascade,
  FOREIGN KEY (`message_id`) REFERENCES `messages`(`id`) ON UPDATE no action ON DELETE cascade
);

CREATE INDEX IF NOT EXISTS `idx_attachments_user` ON `attachments` (`user_id`, `created_at`);
CREATE INDEX IF NOT EXISTS `idx_attachments_conv` ON `attachments` (`conversation_id`);
CREATE INDEX IF NOT EXISTS `idx_attachments_msg` ON `attachments` (`message_id`);
