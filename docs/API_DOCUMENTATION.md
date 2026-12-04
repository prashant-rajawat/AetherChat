# API Documentation - AetherChat AI

## 1. Authentication Endpoints
- `POST /api/auth/signup`: Register a new user account.
- `POST /api/auth/login`: Authenticate and establish an HTTP-only session cookie.
- `POST /api/auth/logout`: Revoke session and clear cookie.
- `GET /api/auth/me`: Verify session and return current user profile.

## 2. Chat & AI Endpoints
- `GET /api/chat`: List conversations with search and sort support.
- `POST /api/chat`: Create a new conversation session.
- `PATCH /api/chat/:id`: Update conversation (title, pin, archive).
- `DELETE /api/chat/:id`: Delete conversation.
- `DELETE /api/chat/:id/messages`: Clear message history.
- `GET /api/chat/conversations/:id/messages`: Get messages for a conversation.
- `POST /api/chat/send`: Stream AI response via Server-Sent Events (SSE).
- `POST /api/chat/stop`: Abort ongoing AI generation.
- `POST /api/chat/messages/:id/feedback`: Submit thumbs up/down feedback.

## 3. User & Admin Endpoints
- `GET /api/users/profile`: Get profile and preferences.
- `PUT /api/users/profile`: Update profile / password.
- `PUT /api/users/preferences`: Update preferences.
- `GET /api/admin/stats`: Get system analytics and usage logs.
- `GET /api/admin/users`: List all platform users.
- `PATCH /api/admin/users/:id/status`: Suspend or reactivate user account.
