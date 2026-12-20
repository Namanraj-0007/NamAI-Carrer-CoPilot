# NamAI security review

**Local verification passed. Production rollout remains conditional.** This review used synthetic data on Windows, Node 24.18.0, temporary SQLite and a disposable local MongoDB 8.3.4 replica set. External AI was simulated. No production operations, credential changes, billing changes or deployment were performed. This report supersedes older startup instructions where they omit AUTH_PEPPER.

## Threat model

Protect passwords, cookies, resumes, career records, consent and provider spend. The browser, uploaded PDFs, stored workspace fields and model output are untrusted. A remote caller may attempt credential guessing or resource exhaustion. A signed-in user may attempt another account's operations. A third-party site may initiate browser writes. A document or model may inject instructions. Database, log and browser-cache readers are separate exposure risks. Express authorizes each operation before provider access. The model has no database, command or tool privileges.

## Verified findings and changes

Severity is an engineering assessment of impact. Findings reflect source review and controlled tests. No exploitation of real systems was attempted.

| Level | Finding | Change and evidence |
|---|---|---|
| CRITICAL | No confirmed critical finding in this review | Coverage is limited to the checks below |
| HIGH | Legacy password cost and missing account-wide throttling left guessing protections dependent on IP | Async scrypt N=131072 r=8 p=1 with 192 MiB maxmem, 16 random salt bytes and 64 output bytes. One active hash and four waiting. Constant-time comparison, dummy work, persistent atomic reservations and successful login migration tested |
| HIGH | Long-lived sessions lacked individual device management and idle bounds | 32-byte opaque tokens stored as hashes, separate public IDs, limited device summaries, rotation, revocation and expiry. Settings exposes these controls and activity |
| HIGH | PDF parsing shared the application process. One repeat Chrome test exited with Windows 0xC0000005 after upload | Moved parsing to a child with an empty application environment, ignored output, 96 MiB V8 old-space limit and 10-second deadline. The crash's precise cause was not established |
| MEDIUM | Mutation source, input size and allowed fields needed tighter enforcement | Exact trusted origin or parsed Referer fallback required even for login. Restricted credentialed CORS, JSON allowlists, unsafe key and repeated query rejection, no-store, Helmet, CSP and transport checks |
| MEDIUM | Candidate content mixed with instructions and structured responses needed additional validation | Separate data messages, contact and secret masking, bounded context and completion sizes, type checks, evidence checks on rewritten bullets and escaped React text |
| MEDIUM | Late writes could outlive deletion. Mongo conversation deletion expected the wrong ID format | Parent write within Mongo transactions, SQLite existence checks and support for native Mongo IDs. Local Mongo deletion and delayed write rejection passed |
| LOW | Limited account visibility and diagnostics | Structured security events with request ID, keyed IP digest, available user ID, time and outcome. Account activity retains the most recent 50 events until displaced or account deletion. Host stdout retention is separate |

## Authorization and validation inventory

All paths below start with /api. Except where marked public, a verified session is required. All private records are keyed by the session owner. Nested profile fields never set account credentials, identity or privileges. Default general limit is 1,200 per IP per 15 minutes except GET /health. **Auth** adds 20 per IP per 15 minutes. **Verify** adds six reservations per normalized identifier bucket in a fixed 900-second window. Blocked attempts do not extend it. **AI** adds 40 per user per 15 minutes and 300 per day, four concurrent operations per process, in-flight duplicate suppression and consent whenever Groq is configured. Other routes require no AI consent.

| Method and path | Scope and checks | Additional limit |
|---|---|---|
| GET /health | Public readiness and mode only | Exempt |
| POST /auth/register | Public, normalized unique email, name and password policy | Auth |
| POST /auth/login | Public, bounded credentials, rotates presented session | Auth + Verify |
| GET /auth/me | Current public account fields | General |
| PUT /auth/ai-consent | Own boolean choice | General |
| GET, PUT /auth/data | Own workspace only. Allowed top-level keys cover profile, analyses, roadmap, builder, saved resumes, letters, interviews, applications, chat, jobs and navigation | 1 MiB workspace |
| GET /auth/activity | Own recent events | General |
| GET /auth/sessions | Own active sessions without token hashes | General |
| DELETE /auth/sessions/:id | Public session ID plus owner, missing or inaccessible returns 404 | General |
| POST /auth/logout, /auth/logout-all | Presented token or all sessions of current user | General |
| POST /auth/change-password | Current password and policy-compliant replacement, revoke old sessions | Auth + Verify |
| DELETE /auth/account | Current password and conditional owner deletion including active records | Auth + Verify |
| POST /uploadResume | One in-memory PDF, MIME and signature, no filename-based disk writes | 5 MiB and one active upload |
| GET /resumeAnalyses | Own recent summaries and analysis records | General |
| GET /jobMatches | Local catalog, domain and bounded comma-separated skills | General |
| GET, POST /copilot/conversations | Own history, bounded message array, user and assistant roles only | General |
| DELETE /copilot/conversations/:id | ID and owner, 404 when inaccessible | General |
| POST /chat | Own conversation and workspace, 4,000-character message, bounded job and resume context | AI |
| POST /analyzeResume | Up to 16,000 characters, owner-scoped cache and persistence | AI |
| POST /matchJobDescription | Bounded resume skills, text, employer and job description | AI |
| POST /generateCoverLetter | Bounded fields and own saved evidence | AI |
| POST /generateInterviewQuestion | Role, category and integer index | AI |
| POST /evaluateInterviewAnswer | Bounded question, role, category and required answer | AI |
| POST /improveBullet | Required bullet up to 2,000 characters and optional role | AI |
| POST /generateSummary | Bounded skills, experience, domain and target role | AI |

Credential JSON uses a 10 KiB limit. AI and conversation JSON use 128 KiB. Workspace sync retains its separate limit. Multipart parsing is isolated from JSON. Browser access to /dashboard and /upload requires sign-in. Landing, legal pages, login and signup remain public. Redirects use known app destinations. The frontend stores workspace data locally, with session credentials confined to HttpOnly cookies.

## Verification evidence

- **Backend** — npm --prefix backend test runs node test.js, node integration-test.js and node tests/security.js. All passed. Synthetic signup, login, logout, policy rejection, legacy upgrade, capped sessions, idle and absolute expiry, password recheck, revocation, logout-all and account deletion were exercised. Wrong-password and unknown-account responses matched, including HTTP 401. A local sample measured 344 and 342 ms respectively. Single samples cannot demonstrate timing equivalence.
- **Authorization and privacy** — separate accounts could not view each other's workspace or stored analyses, revoke each other's sessions, or supply another account's conversation to chat. Unexpected owner fields, invalid types, operator keys, missing and untrusted origins, oversized bodies and incorrect media types were rejected. Tests checked no-store and searched captured informational logs for synthetic credentials, email, resume and token values.
- **AI** — simulated SDK verified consent before dispatch, separation of synthetic embedded instructions from system messages, masking, rejection of malformed structured replies and inert HTML-like chat content. Rate limiting and error mapping for timeout, invalid credentials and unavailable model passed offline. The SDK has a 30-second timeout and one retry with SDK backoff. Live model behavior, provider retry timing, accuracy and free quota were not measured.
- **PDF** — text, blank, empty, oversized, malformed, invalid signature, mismatched MIME, unauthenticated upload and visible 16,000-character truncation metadata were covered. Text-free files produce a scanned-document warning. Encrypted-file handling was reviewed, with prior release evidence only. The new process deadline and memory exhaustion were not stress-tested.
- **Browser** — after frontend build, node backend/tests/browser.js with Chrome and playwright-core available on NODE_PATH passed three consecutive runs after process isolation. Registration, logout, login, PDF, blocked analysis, consent, analysis, chat, Settings, second-session revocation, password change, logout, new login and account deletion used synthetic data. Run separately from the SQLite suite because both bind loopback port 5188.
- **MongoDB** — node backend/tests/mongo.js starts its own local replica set with mongod on PATH. Production middleware rejected plain HTTP outside health, accepted simulated forwarded HTTPS, emitted HSTS and set and cleared host-only __Host-namai_session with Secure, HttpOnly, SameSite=Lax and Path=/. Session and account transactions, workspace, analysis, conversation deletion and late write rejection passed. Startup rejected a missing production pepper.
- **Quality** — frontend npm run lint and npm run build passed. Root npm run build passed from a fresh copy excluding private configuration and build artifacts. Both npm audit runs reported zero known vulnerabilities including development dependencies. Lockfile installs passed. Multer 2.5.0 and pdf-parse 2.4.5 retained. npm warned about deprecated transitive prebuild-install and the optional better-sqlite3 install script. Review that native build before allowing scripts in stricter environments. No forced upgrades. Build, tooling and runtime dependencies were retained. No exhaustive dead-code proof.
- **Secrets** — scoped tracked-file and history searches found example placeholders and no confirmed secret disclosure. No configured secret values matched the 33 built files checked. Ignore probes covered environment files, SQLite, uploads and logs. Only public configuration belongs in Vite. Scanning cannot rule out earlier disclosure or encoded secrets.

## Changed files

- Root and CI — README.md, PROGRESS.md, NAMAI_SECURITY_REPORT.md, render.yaml, .gitignore, .dockerignore, .github/workflows/node.js.yml.
- Under backend — README.md, .env.example, package.json, server.js, db.js, models.js, integration-test.js, middleware/{access,auth}.js, routes/{auth,chat,resume}.js, services/{groqService,pdfService}.js, security/{password,throttle,sessions,events,requests,ai,uploads,pdfWorker}.js, security/denied.json, tests/{isolated,security,browser,mongo}.js, scripts/{browser-check,real-e2e,production-smoke}.js.
- Under frontend/src — auth/AuthContext.jsx, pages/AuthPage.jsx, store/AnalysisContext.jsx and components/dashboard/{AskAIView,SecuritySettings,SettingsView}.jsx.

## Remaining risks and unverified controls

- **HIGH, conditional** — losing the pepper prevents verification of peppered accounts. Exposure of provider or database secrets could compromise data or spend. No confirmed exposure requires automatic rotation. If exposure is suspected, revoke and replace affected provider or database keys, review logs and revoke sessions. For pepper compromise require verified password resets under a fresh key. For planned rotation implement versioned dual-key migration first. Never silently swap the only pepper.
- **MEDIUM, observed limitations** — duplicate registration can still be distinguished by status. The local password denylist is small and manually maintained. Refresh it during security releases. Throttle buckets can collide, and repeated guesses can temporarily block a legitimate account. Per-process IP and AI quotas reset on restart and do not coordinate across instances. Host monitoring and alerts remain external.
- **MEDIUM, residual risks** — PDF child processes share OS permissions. Heap limits do not cap native memory or guarantee sandboxing. Benchmark simultaneous hashing, AI and parsing under the host memory ceiling. AI redaction is best effort. Names, career history and other identifying text can still reach Groq with consent. Models may follow misleading input or invent facts. Review generated material before use.
- **MEDIUM, retention** — active account deletion excludes backups, provider records, host logs and offline browser copies. Document separate retention and erase caches on shared devices. Current-browser sign-out clears the account cache, so confirm synchronization before signing out. Sensitive browser data remains accessible to same-origin code while cached.
- **LOW, operational** — old session records without public IDs require sign-in again. Session activity timestamps are approximate. Security activity updates after responses are best effort. No hosted Actions, Docker, Render, Atlas permission review, external AI calls or real container shutdown test in this pass.

## Manual production checklist

1. [ ] On a Docker-enabled host build the existing Dockerfile from the repo root. Verify the final node user, PDF child startup, memory use and real SIGTERM shutdown against disposable staging data. CI covers Node 22 and 24, backend suites, lint, build and high-severity audit gates.
2. [ ] Back up the database and test restore. Check normalized email uniqueness and indexes. Use a transaction-capable Atlas replica set with TLS, restricted egress allowlist and an application-only database user with required read, write and index permissions. Verify the actual grants.
3. [ ] Generate AUTH_PEPPER once as 32 random bytes encoded in 64 hex characters in a secret manager. Back it up separately. Preserve it across restarts, restores and replicas. Legacy salt:hash and unpeppered v2 upgrade to v2p on successful sign-in. Roll back only to software capable of reading upgraded hashes.
4. [ ] Review render.yaml for one free Docker web service, automatic deployment off, health path /api/health and one trusted proxy. Set NODE_ENV=production, DATABASE_DRIVER=mongodb, MONGODB_URI, AUTH_PEPPER and exact HTTPS FRONTEND_URL. Configure GROQ_API_KEY privately only for authorized AI use, verify GROQ_MODEL and GROQ_CHAT_MODEL availability and free limits, or omit the key and explicitly select AI_MODE=local. Leave VITE_API_URL unset. Review limits in backend/.env.example. Keep paid billing disabled.
5. [ ] Only after approval deploy the reviewed revision. Root commands are npm run build and npm start for a native run. Docker uses node backend/server.js. Verify proxy header replacement, HTTPS, HSTS, cookie attributes, restricted origins, no-store, health readiness and frontend deep links.
6. [ ] In isolated staging repeat the synthetic browser flow, check account isolation, consent withdrawal and cleanup. Set log retention, restrict log readers and alert on lockouts, spikes in denied requests, parser failures and provider throttling. Review backups and provider deletion policies before onboarding real users.
