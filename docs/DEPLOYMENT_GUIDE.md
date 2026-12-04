# Deployment Guide - AetherChat AI

## 1. Environment Variables
Configure the following variables in production:
- `PORT=3000`
- `NODE_ENV=production`
- `SQLITE_DATABASE_PATH="./data/aetherchat.sqlite"`
- `GEMINI_API_KEY="..."`
- `GEMINI_MODEL="gemini-3.8-flash"`
- `GEMINI_FALLBACK_MODEL="gemini-3.5-flash-lite"`
- `GROQ_API_KEY="..."`
- `GROQ_MODEL="openai/gpt-oss-120b"`
- `NVIDIA_API_KEY="..."`
- `NVIDIA_MODEL="nvidia/nemotron-3.5-lightning-30b-a3b"`

## 2. Building & Starting
```bash
npm install
npm run build
npm start
```
Ensure persistent disk storage is mounted to `./data` to preserve SQLite database records across deployments.
