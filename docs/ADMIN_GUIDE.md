# Admin Guide - AetherChat AI

## 1. Accessing the Admin Dashboard
- Users with the `admin` role can access the Admin Dashboard via the profile dropdown menu in the sidebar.
- All admin endpoints (`/api/admin/*`) enforce strict server-side authorization (`role === 'admin'`).

## 2. Managing Users & Analytics
- **System Overview:** View total registered users, conversation sessions, and message counts.
- **User Management:** Suspend or reactivate user accounts instantly.
- **Audit Logs:** Monitor administrative actions and system events.
