# Say It Right - Messenger Coach MVP

This is a minimal Vercel serverless webhook for a Facebook Messenger Page bot. It rewrites draft messages to be calmer and less escalatory, and adds a short coaching note. It never provides legal advice.

## Setup

1) Copy env vars:

```
copy .env.example .env.local
```

2) Fill in:

- FB_PAGE_ACCESS_TOKEN
- FB_APP_SECRET
- FB_VERIFY_TOKEN
- OPENAI_API_KEY
- OPENAI_MODEL (optional)

3) Install and run locally:

```
npm install
npm run dev
```

## Messenger Webhook

- Callback URL: https://<your-ngrok-or-host>/api/webhook
- Verify token: must match FB_VERIFY_TOKEN
- Subscribe to: messages, messaging_postbacks

## Notes

- This is an MVP with in-memory sessions only.
- If a draft includes threats or insults, the bot warns instead of rewriting.
- OpenAI is required in this version.
