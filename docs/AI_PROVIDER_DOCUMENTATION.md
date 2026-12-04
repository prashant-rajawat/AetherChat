# AI Provider Documentation - AetherChat AI

## 1. Multi-Provider Engine Overview
AetherChat features an automated failover engine that coordinates across 4 model targets:
1. **Gemini Primary:** `gemini-3.8-flash`
2. **Gemini Fallback:** `gemini-3.5-flash-lite`
3. **Groq Fallback:** `openai/gpt-oss-120b` (OpenAI-compatible endpoint)
4. **NVIDIA NIM Fallback:** `nvidia/nemotron-3.5-lightning-30b-a3b` (OpenAI-compatible endpoint)

## 2. Failover & Retry Logic
- Transient errors (`503`, `429`, `502`, `504`) trigger exponential backoff with jitter on Gemini.
- If primary and secondary Gemini fail before the first chunk is streamed, the manager automatically fails over to Groq, then NVIDIA NIM.
- Once streaming begins, provider switching is locked to prevent duplication.
