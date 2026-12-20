# NamAI API

Run npm ci in backend, copy .env.example to .env and supply your own credentials. Run npm run dev for development. Use the root build and start commands for production.

## Environment

| Variables | Meaning |
|---|---|
| NODE_ENV, PORT | production enables Secure cookies, one trusted proxy and required MongoDB. Default port 5001 |
| FRONTEND_URL | Exact browser origin allowed for CORS and mutations |
| MONGODB_URI, MONGODB_DNS_SERVERS | Atlas URI and optional comma-separated SRV fallback DNS servers |
| DATABASE_DRIVER, DATABASE_PATH | mongodb by default, or sqlite and optional test file path outside production |
| COOKIE_SECURE | Set true for HTTPS development |
| GROQ_API_KEY, GROQ_MODEL, GROQ_CHAT_MODEL | Private provider key and model IDs |
| AI_MODE | local enables heuristic routines when no key is configured |
| API_LIMIT, AUTH_LIMIT | Requests per IP in 15 minutes, default 1200 and 20 |
| AI_LIMIT, AI_DAILY_LIMIT | Requests per account in 15 minutes and 24 hours, default 40 and 300 |
| AUTH_PEPPER | Required production secret. See migration below |
| AUTH_ATTEMPTS, AUTH_LOCK_SECONDS | Six attempts per fixed 900-second window by default |
| SESSION_MAX, SESSION_SECONDS, SESSION_IDLE_SECONDS | Five sessions, seven days absolute, one day idle by default |

## Routes

Every path below starts with /api. All except GET /health count toward the general limit. AI routes require consent whenever Groq is configured.

| Method | Path | Session | Consent | Additional limit |
|---|---|---|---|---|
| GET | /health | Public | No | — |
| POST | /auth/register, /auth/login | Public | No | Auth |
| GET | /auth/me, /auth/data | Required | No | — |
| PUT | /auth/data, /auth/ai-consent | Required | No | — |
| POST | /auth/logout, /auth/logout-all | Required | No | — |
| POST | /auth/change-password | Required + password | No | Auth |
| GET | /auth/activity, /auth/sessions | Required | No | — |
| DELETE | /auth/sessions/:id | Required | No | — |
| DELETE | /auth/account | Required + password | No | Auth |
| POST | /uploadResume (multipart resume) | Required | No | — |
| GET | /resumeAnalyses, /jobMatches | Required | No | — |
| GET, POST | /copilot/conversations | Required | No | — |
| DELETE | /copilot/conversations/:id | Required | No | — |
| POST | /chat, /analyzeResume, /matchJobDescription | Required | Conditional | AI |
| POST | /generateCoverLetter, /generateInterviewQuestion, /evaluateInterviewAnswer, /improveBullet, /generateSummary | Required | Conditional | AI |

Errors use JSON with an error string, optional AI code and requestId for server failures. Use X-Request-Id for support and Retry-After on 429. Readiness uses status, mode and aiConfigured. A configured key does not guarantee provider availability.

## Security and testing

Passwords use scrypt. Session tokens are opaque, stored as hashes, expire after seven days and use HttpOnly SameSite=Lax cookies. Production requires HTTPS. Supply Origin or Referer from the configured site for browser writes. Request logs omit bodies and query strings.

npm test runs offline unit and SQLite integration checks. npm run verify:services probes Atlas and Groq. npm run test:e2e:real expects a running service on PORT and creates a synthetic account. Run npm run migrate:sqlite-to-mongo only for a planned migration after reviewing the script and backing up data.

## Password migration
Before enabling this release, provision AUTH_PEPPER as 32 cryptographically random bytes encoded in 64 hex characters. Store it outside the DB and source tree in the service secret store and protected recovery storage. Keep the same value on every replica and restore. Legacy salt:hash and unpeppered v2 records upgrade on successful sign-in. With a lost pepper, peppered hashes cannot be verified. Do not replace it in place. For planned changes implement a versioned old-key migration first or arrange verified password resets. On compromise revoke sessions and require password resets under a fresh key. No automatic rotation.
