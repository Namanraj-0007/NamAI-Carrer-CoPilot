# NamAI pre-deployment review

> Superseded by NAMAI_SECURITY_REPORT.md for authentication. AUTH_PEPPER is now mandatory and production sessions use a new cookie name.

20 December 2026 · **Conditional go for a free portfolio preview. Public deployment pending.**

Local production checks passed. No push, deployment, plan change or purchase occurred. Render settings, its network path to Atlas, Linux container startup and hosted TLS remain unverified. The repository changed during verification. Local HEAD was 85dd110 at final inspection. backend/server.js, PROGRESS.md and this report still had working-tree changes. Remote state was not checked.

## Exact Render configuration

| Setting | Value |
|---|---|
| Blueprint | Repository root, render.yaml, single web service named namai |
| Runtime | Docker, ./Dockerfile, context . |
| Compute | free, no disk or managed database provisioned |
| Automatic deploys | autoDeployTrigger set to off. Initial Blueprint creation still deploys. |
| Runtime image | node:24-bookworm-slim, non-root node user |
| Build | Dockerfile runs npm run build then prunes backend development dependencies |
| Start | Docker CMD runs node backend/server.js directly. Leave Docker command override empty. |
| Network | 0.0.0.0 on Render-provided PORT, fallback 5001. One trusted proxy. |
| Health | GET /api/health, HTTP 200 when Atlas responds, 503 when disconnected |
| Region | Unspecified in Blueprint. Confirm a free region with a route to Atlas. |

The Blueprint passed local validation against [Render's JSON schema](https://render.com/schema/render.yaml.json). Check the [Blueprint reference](https://render.com/docs/blueprint-spec) and [free service limits](https://render.com/docs/free). Free services can sleep after 15 idle minutes and share 750 instance hours per workspace per month. Confirm available hours, build and bandwidth allowances before creation. Stop if Render requests a paid tier.

## Environment

Enter these four values in Render at initial setup. Never upload the local environment file.

| Name | Requirement |
|---|---|
| AUTH_PEPPER | Stable 32 random bytes encoded as 64 hex characters. Read the migration notes before rollout. |
| MONGODB_URI | Private Atlas connection string with explicit application database, TLS, and a database user restricted to that database. Use a transaction-capable cluster for account deletion. |
| FRONTEND_URL | Exact public HTTPS origin, without a path or trailing slash. Local configuration uses localhost and must be replaced. Confirm the actual assigned hostname before testing sign-in. |
| GROQ_API_KEY | Private key for a free Groq organization. Required for Copilot and external inference. |

The Blueprint sets NODE_ENV=production, DATABASE_DRIVER=mongodb, GROQ_MODEL=openai/gpt-oss-120b and GROQ_CHAT_MODEL=openai/gpt-oss-20b. Leave PORT to Render. Leave VITE_API_URL unset for same-origin /api. Production forces Secure cookies irrespective of COOKIE_SECURE. No JWT secret is consumed. DATABASE_PATH is for SQLite only. AI_MODE=local enables limited server heuristics only in the absence of a key. MONGODB_DNS_SERVERS optionally overrides fallback DNS resolvers.

Optional positive integer limits are API_LIMIT (1200 per IP in 15 minutes), AUTH_LIMIT (20 per IP in 15 minutes), AI_LIMIT (40 per account in 15 minutes) and AI_DAILY_LIMIT (300 per account per day). These in-memory counters reset on restart. They cannot enforce an organization-wide provider budget.

## Verification and fixes

- Node 24.18.0 on Windows passed a clean root build with both lockfiles, backend tests before pruning, and production HTTP checks after pruning. Root npm start also passed on an isolated port. Docker moved off [end-of-life Node 20](https://nodejs.org/en/about/previous-releases). CI now targets Node 22 and 24. Hosted CI and Docker were unavailable here.
- Frontend lint, Vite build, git diff --check, backend unit and SQLite integration tests passed. Both npm audits reported zero known vulnerabilities. The optional SQLite installation still uses deprecated prebuild-install.
- Express served / and /dashboard as HTML with no-store, hashed JavaScript with immutable caching, unknown API endpoints as JSON 404 and missing assets and /.env as 404. Health returned 200 with Atlas and 503 before offline DB connection. GET health bypasses the general quota. Render expects a [response within five seconds](https://render.com/docs/health-checks).
- Both SIGTERM and SIGINT handlers were invoked through Node events on Windows. Each closed the listener and MongoDB. Shutdown has a 25-second deadline. Native Linux signal delivery and draining a long inference still need a container test.
- Production cookie flags passed checks for Secure, HttpOnly and SameSite=Lax. Cross-origin logout returned 403. Anonymous workspace, analyses and conversation requests returned 401. Verify proxy trust and HTTPS cookie round trips on Render.
- Live Atlas ping passed locally. Render needs its own outbound IP ranges on the [Atlas IP access list](https://www.mongodb.com/docs/atlas/connect-to-database-deployment/), DNS SRV resolution and outbound TCP 27015–27017. Local access does not establish Render access.
- Groq's authenticated model listing returned 200 and included both active configured models. Prior release checks verified inference. This review used the listing only. The [published Groq free limits](https://console.groq.com/docs/rate-limits) for each configured model were 10 requests/minute, 100 requests/day, 8,000 tokens/minute and 200,000 tokens/day at review time. Check the [organization limits](https://console.groq.com/settings/organization/limits) before launch. Billing status and account-specific limits were not visible. Long inputs and retries can reach 429 before app quotas.
- Upgraded Multer from 1.x to 2.5.0 following [upstream advisory](https://github.com/expressjs/multer/security/advisories/GHSA-5528-5vmv-3xc2). Replaced the bundled legacy parser with pdf-parse 2.4.5 and PDF.js 5.4.296, disabled evaluation and added parser cleanup. Valid, empty, textless, spoofed and long PDF checks passed. An encrypted fixture produced the intended unlock error. The 5 MB limit still permits CPU or memory intensive documents. Parsing runs in process without a hard execution timeout. Monitor memory on the free instance.
- Removed the landing sample that could save synthetic analysis. Chrome checked landing, signup, login and anonymous dashboard redirection. No prefilled accounts or QA markers were visible. The built frontend scan also passed. One reserved test-domain account exists in the configured Atlas database. No public exposure was found. It was left untouched. Use a clean production database or privately review that record before launch.
- Git ignored local env, database, upload, log and private-key probes. The current Atlas URI and Groq key were absent from the 90 checked tracked and nonignored files. No tracked private filename or common token pattern was detected. Docker excludes test scripts, private files and local data. Review historical screenshots and video manually before making the repository public. Scans cannot certify every binary or historical revision.

## Manual launch after authorization

1. Review the working-tree changes, including untracked deployment files. Only after authorization, publish the reviewed revision to the intended repository. Confirm the selected revision contains both lockfiles, root package, Dockerfile, .dockerignore, render.yaml, middleware, styles and public assets.
2. On a Docker-enabled machine, build and test the image with a private env file outside the repository. Set PORT=5001 for this local run. Verify health and run docker stop --time 30 namai-check from a second terminal. Check shutdown logs and exit status.

   ```sh
   docker build -t namai .
   docker run --name namai-check --env-file ../namai.production.env -p 127.0.0.1:5001:5001 namai
   ```

   Equivalent root commands for a non-container host with production variables supplied are

   ```sh
   npm run build
   npm start
   ```

3. Confirm existing Atlas and Groq accounts have free capacity. In Render choose New Blueprint, select the reviewed revision and inspect the proposed resources. Supply the four values above. Approve creation only for one free web service and only with deployment authorization.
4. Add the service's outbound ranges to Atlas. Avoid blanket public access. If the hostname was assigned during creation, correct FRONTEND_URL and manually deploy the approved revision again. Inspect startup logs for readiness. Keep automatic deployment disabled.

## Post-deployment checklist

- [ ] Confirm the free instance, intended revision, HTTPS redirect, security headers and absence of credentials in logs.
- [ ] Check /api/health, /, /dashboard, a hashed asset, a missing asset and /api/unknown. Repeat after idle wake-up.
- [ ] Confirm login cookies, consent denial, logout invalidation, user isolation and rejected foreign origins.
- [ ] Use an authorized disposable account to test PDF upload, analysis, matcher, chat and saved data after signing in again. Remove only that account.
- [ ] Verify quota feedback, request IDs, memory use, Atlas access, graceful restart and recovery. Roll back to a previously verified revision if health or authentication fails.
