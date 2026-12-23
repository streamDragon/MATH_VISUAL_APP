# Turning on questions, the book bank and class mode

Lessons work without a server. `api/vizy.js` needs one small store and one secret in the Vercel project:

1. Vercel project > Storage > Create > **Upstash for Redis** (free plan) > connect to the project, all environments. This adds `KV_REST_API_URL` and `KV_REST_API_TOKEN` (the `UPSTASH_REDIS_REST_*` names work too).
2. Settings > Environment Variables: add `VIZY_ADMIN_KEY`, a long secret only Haggai knows. It opens `learn.html#inbox`.
3. Optional e-mail alerts for new questions: `RESEND_API_KEY` and `VIZY_TEACHER_EMAIL`.
4. Redeploy. Check: `POST /api/vizy {"action":"bank"}` returns `{"items":[]}`; `not_ready` means step 1 is missing.

Local development uses an in-memory store (`vite.config.ts`), admin key `local-teacher`. Limits: 12 questions a day per phone, questions kept 180 days, classes 400 days.
