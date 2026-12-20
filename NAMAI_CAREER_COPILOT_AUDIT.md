> Historical snapshot. See README.md and NAMAI_RELEASE_REPORT.md for current behavior and verification.

# NamAI Career Copilot — End-to-End Audit

**Audit date:** 2026-12-20  
**Scope:** Current working tree in this repository  
**Phase:** Audit only. No application source code was edited for this audit. The only file created was this report. Temporary upload fixtures were removed after testing.

## 1. Executive summary

The repository contains a runnable React/Vite frontend and an Express API with resume parsing, heuristic analysis, local role matching, and AI-oriented career tools. The backend test suite passes and the frontend production build completes. The application is a prototype rather than a production SaaS product.

The reported authentication failure has a clear root cause. Authentication is not implemented in this checkout. There are no login, signup, or logout routes or screens, no user model or database, no token or session handling, and no protected routes. The dashboard and all API endpoints can be accessed without signing in. User profile and product state are kept in browser `localStorage`.

The strongest verified restoration blockers are:

- **P1 — Authentication, authorization, and user-specific persistence are absent.** User records and cross-device persistence cannot exist without a backend data store.
- **P1 — The live services do not form a verified matching frontend/backend pair.** The frontend at port 5174 proxies API traffic to port 5000. That server identifies itself as “Gemini 1.5 Flash.” This checkout’s backend was run separately on port 5001 and identifies itself as “Smart Heuristic Engine” with no API key. The backend health response shapes also differ.
- **P1 — The fallback bullet rewriter invents quantified accomplishments.** It can suggest percentages, user counts, and uptime numbers that were not present in the resume.
- **P1 — The privacy claim is inconsistent with the AI integration.** The landing page says data is private local storage, while the configured Groq path sends resume text to an external AI service when a key is present.
- **P2 — Frontend lint fails.** There are two `no-undef` errors for `Blob` and `URL`, plus 77 warnings.
- **P2 — Resume upload returned 500 for a synthetic PDF that the installed PDF parser accepted when called directly.** The upload-path cause remains undetermined and requires a known-good fixture before repair.
- **P2 — Invalid request field types produce 500 responses.** Two tested endpoints throw when values that should be strings are numbers.
- **P2 — Dependency audits report 23 frontend and 9 backend vulnerabilities, including critical advisories.**

No P0 finding was confirmed during this audit. **Production readiness score: 2/10.** The UI and prototype flows are substantial, but authentication, isolation, durable user data, reliable upload validation, live AI configuration, and frontend lint cleanliness are not production-ready.

## 2. Current architecture and data flow

### Frontend

- React 18 with Vite and React Router. The public routes are `/` and `/upload`. `/dashboard` renders the workspace directly. See `frontend/src/App.jsx:25-39`.
- A React context/reducer stores analysis, profile, saved resumes, cover letters, applications, roadmap progress, and interview history. State is restored from and written to `localStorage` under `namai_career_copilot_state_v2`. See `frontend/src/store/AnalysisContext.jsx:5,140-171,362`.
- The app has ten dashboard views, selected through local state and a `tab` query parameter. The main dashboard components live under `frontend/src/components/dashboard/`.
- API calls use Axios with `/api` as the base URL. The Vite development proxy forwards `/api` to `http://localhost:5000`. See `frontend/src/services/api.js:3-5` and `frontend/vite.config.js:16-22`.

### Backend

- Express mounts resume, chat, and copilot routes under `/api`. It has a health route and one general in-memory rate limiter. See `backend/server.js:28-42`.
- Resume uploads are accepted through Multer, capped at 5 MB, parsed with `pdf-parse`, truncated to 16,000 characters, then deleted after processing. See `backend/routes/resume.js:25-70`.
- Resume analysis and copilot services call Groq through the OpenAI SDK when `GROQ_API_KEY` is configured. Otherwise they return deterministic heuristic/template results from `backend/services/mockFallback.js`. The API client and fallback decision are in `backend/services/groqService.js:6-8,84-125,133-194,197-415`.
- Job role definitions are read from local JSON (`backend/data/jobs.json`) and matched by skill overlap in `backend/services/jobMatcher.js`. No live job listing provider is present.

### Database and persistence

No database client, schema, model, or persistence service was found. Resume analysis and application data are not stored by the server. `backend/uploads/` is used as a temporary upload directory and was empty before and after the upload checks. The frontend stores its application state locally in each browser profile.

### Repository state

The working tree was already dirty when this audit started, including modified backend/frontend files and untracked dashboard components. The report describes the current working tree and does not claim those existing changes were made during the audit.

## 3. Technology stack and dependency health

| Area | Observed implementation | Audit result |
|---|---|---|
| Frontend | React 18, Vite 5, React Router, Axios, Tailwind, Recharts, GSAP | Production build succeeds. Bundle warning below. |
| Backend | Node.js, Express 4, Multer, `pdf-parse`, OpenAI SDK | Backend tests pass in fallback mode. |
| AI provider in source | Groq-compatible OpenAI API endpoint | No key was loaded by the audit backend, so live LLM calls were not tested. |
| Database | None found | User accounts and server-side history are not implemented. |
| Authentication | None found | Login/signup/logout and route/API protection are not implemented. |
| Tests | Backend `node test.js`; no frontend test script | Eight backend tests pass. No browser/e2e test suite is configured. |

Dependency audit results from the installed lockfiles and current npm advisory data:

- Frontend `npm audit`: **23 total**, 2 critical, 12 high, 8 moderate, 1 low.
- Backend `npm audit`: **9 total**, 1 critical, 4 high, 4 moderate.
- Frontend production-only audit: **7 total**, 4 high, 3 moderate.
- `npm audit` reported available fixes. No audit fix was applied.
- Frontend build output is approximately **979 kB minified JavaScript** and **285.5 kB gzip**. Vite warns that the main chunk exceeds 500 kB. Browserslist data is reported as nine months old by the build.
- `framer-motion` and `react-use-gesture` appear in `frontend/package.json` but have no source imports. The older `DashboardCard.jsx`, `JobMatchList.jsx`, `SkillChart.jsx`, `Roadmap.jsx`, and `Chatbot.jsx` files also have no callers in the current route tree. These are cleanup candidates, not removed during this audit.

## 4. Feature status matrix

“Working” means a concrete implementation was exercised or returned the expected kind of response. A passing API response does not establish production quality, live AI behavior, or browser usability.

| Feature / journey step | Status | Evidence and limits |
|---|---|---|
| Landing page | Partially working | `/` returns the Vite app shell with HTTP 200. Browser rendering and console were unavailable. Contains a demo resume and product claims. |
| Signup | Not implemented | No signup page or API route. |
| Login | Not implemented | No login page or API route. This is the root cause of the reported authentication issue. |
| Password validation | Not implemented | No account/password code exists. |
| JWT/session persistence | Not implemented | No JWT, session middleware, cookie handling, or token storage found. |
| Protected routes / logout | Not implemented | `/dashboard` is directly routable and no logout flow exists. |
| Dashboard navigation | Partially working | Dashboard route and view switcher exist. Direct route returned HTTP 200. Browser interaction and mobile layout were not observed. |
| Profile/settings | Partially working | Settings update local context and `localStorage`; no user record is persisted server-side. |
| Resume upload | Partially working | Wrong MIME/type and oversize synthetic files returned 400. A minimal synthetic PDF returned 500 through the upload route even though direct `pdf-parse` accepted it. |
| PDF text extraction | Partially working | Text extraction service is implemented. No OCR exists for scanned/image-only PDFs. Synthetic upload-path discrepancy remains unresolved. |
| Resume analysis | Partially working | Valid synthetic text returned a populated analysis and score through the heuristic engine. Real LLM response unavailable because the audit backend had no key. |
| ATS score/report | Partially working | Fallback score is calculated from heuristic keyword, impact, formatting, and action-verb components. It is an estimate and is not an employer ATS result. |
| Skill analysis | Partially working | Regex/keyword extraction and domain checklists exist. Semantic/context accuracy was not evaluated against a representative corpus. |
| Job recommendations | Partially working | Skill matching against local static role data works. No live vacancy feed, freshness, or application destination verification exists. |
| Job-description match | Partially working | Valid API request returned 200. Invalid field types returned 500. The scoring is a local overlap heuristic when no key exists. |
| Career roadmap | Partially working | Generated from fixed week templates and a skill checklist. Not a sourced or validated learning plan. |
| AI Copilot chat | Partially working | API returned an assistant response in fallback mode. Live model and conversation quality were not testable. |
| Interview simulator | Partially working | Question and evaluation endpoints returned 200 from fallback mode. No live model check. |
| Resume builder | Partially working | Editor, local save, and browser print flow exist in source. UI interaction and exported PDF output were not visually verified. |
| Cover-letter generator/export | Partially working | API and text download code exist. Browser download was not exercised. Lint reports undefined `Blob` and `URL` globals. |
| Data export | Partially working | Settings contains a JSON export handler. No authenticated account export exists. |
| Logout | Not implemented | No session/token to revoke and no logout control or route. |
| Browser console/network inspection | Not testable | Computer-use browser host was unavailable. HTTP checks and direct API requests were used instead. |
| Mobile/responsive/accessibility interaction | Not testable | Tailwind responsive classes and some ARIA labels are present, but no viewport or keyboard/screen-reader test could be run. |

## 5. Verified findings

### P1 — Authentication and account management are absent

**Affected files:** `frontend/src/App.jsx:25-39`, `backend/server.js:34-42`, `frontend/src/store/AnalysisContext.jsx:140-171,362`.

**Root cause:** The app has no authentication implementation in this checkout. There are no login/signup routes, user table/model, password hashing, JWT/session creation or verification, auth middleware, protected routes, or logout flow. A repository search found no authentication library or route. The only stored profile is local frontend state.

**Reproduction:** Open `/dashboard` directly or send `POST /api/analyzeResume` without an Authorization header. The route is available and the synthetic analysis request returned 200. There is no unauthenticated rejection path.

**Expected:** Users can create accounts and sign in, and private routes/API data are scoped to the authenticated user.

**Actual:** Dashboard and API are public. User records and server-side user data do not exist.

**Recommended fix:** Implement account lifecycle, password hashing, secure session/token creation and revocation, protected frontend routes, backend authentication middleware, and per-user database records before describing the product as a multi-user SaaS. Add tests for bad passwords, expiration, logout, unauthorized access, and cross-user isolation.

**Dependencies:** A database and migration/schema layer are required. Candidate packages include `pg` or Prisma with PostgreSQL, `argon2` for password hashing, and `jose` for signed tokens if JWT is selected. Cookie-based sessions also need CSRF protection and secure cookie configuration. These are recommendations, not existing dependencies.

### P1 — API CORS accepts every origin

**Affected file:** `backend/server.js:14-22`.

**Root cause:** The CORS callback returns `callback(null, true)` for origins outside the intended local/`FRONTEND_URL` allowlist. The configuration also sets `credentials: true`.

**Reproduction:** Send an OPTIONS or API request with an arbitrary `Origin`. The source callback allows it. Browser automation was unavailable, so a browser cross-origin read was not exercised.

**Expected:** Only configured trusted origins receive CORS permission.

**Actual:** The fallback branch allows all origins. With the unauthenticated AI endpoints, this can expose the service to third-party sites and untrusted clients, and can consume the configured AI quota if a key is enabled.

**Recommended fix:** Reject origins not on an explicit allowlist and keep CORS credentials disabled unless a secure cookie-based flow requires them. Add per-user and per-route AI quotas after auth.

**Dependencies:** Existing `cors` and `express-rate-limit` can implement the correction. `helmet` is recommended for baseline HTTP security headers.

### P1 — Fallback resume rewrites fabricate measurable accomplishments

**Affected file:** `backend/services/mockFallback.js:294-315`; single-bullet fallback at `:592-604`.

**Root cause:** The fallback inserts examples such as a 35% performance gain, 25,000 monthly users, 42% latency reduction, and 99.9% uptime without deriving those facts from user evidence.

**Reproduction:** Submit a synthetic resume with no such metrics to `/api/analyzeResume` while the backend has no API key. The fallback implementation emits these values in `bullet_rewrites`.

**Expected:** Suggested resume text preserves only facts supplied by the user or clearly marks unknown metrics as placeholders.

**Actual:** The output can present invented metrics as candidate achievements and could be copied into an application.

**Recommended fix:** Replace generated metrics with explicit placeholders or require user-provided evidence. Add regression tests asserting that the fallback never introduces unsupported numbers. Clearly label deterministic fallback output.

**Dependencies:** No additional package is needed. A schema validator such as `zod` may help validate model output, but it cannot by itself establish factual grounding.

### P1 — Privacy copy conflicts with the configured data flow

**Affected files:** `frontend/src/pages/Landing.jsx:75,163-169`, `frontend/src/services/api.js:18-20`, `backend/services/groqService.js:84-121`.

**Root cause:** The landing page promises that resume data is “100% Private Local Storage” and says resumes are not stored or sold. The frontend posts resume text to the backend. When `GROQ_API_KEY` is configured, the backend sends that text to Groq for analysis. The audit backend had no key, so an external AI call was not made during testing.

**Reproduction:** Enable a valid Groq key and submit a resume. The configured source path sends the resume content in the AI request. Do not use real personal data for this reproduction without an appropriate data notice.

**Expected:** The product accurately discloses where resume data is processed and provides an appropriate user choice before external AI processing.

**Actual:** Current wording implies local-only processing even when the Groq path is enabled.

**Recommended fix:** Update privacy language and consent flow to match actual retention and third-party processing. Document provider retention terms and avoid sending more resume data than needed.

**Dependencies:** No package required. Provider terms and privacy policy need review before production.

### P1 — Frontend proxy points at a different live backend

**Affected files:** `frontend/vite.config.js:16-22`, `backend/server.js:10-12,40-48`.

**Root cause:** The Vite proxy is hardcoded to port 5000. The live service there reported `{"status":"OK","ai":"Gemini 1.5 Flash"}` and did not return the `hasApiKey` field implemented by this repository’s health endpoint. The repository backend was started on port 5001 because port 5000 was occupied. It returned `{"status":"OK","ai":"Smart Heuristic Engine","hasApiKey":false}`. Thus requests from the frontend at 5174 go to a service that is not verifiably this checkout’s backend.

**Reproduction:** Compare `GET http://localhost:5000/health` with `GET http://localhost:5001/health`. Both respond 200 with different providers and response schemas. Check the Vite proxy target at `frontend/vite.config.js:19`.

**Expected:** Frontend API requests reach the backend instance built from this repository and its configured provider.

**Actual:** The default frontend proxy targets the occupied port-5000 server, while this checkout’s API was running on port 5001. Browser request compatibility with the other server was not tested.

**Recommended fix:** Resolve the port owner and run one known backend instance. Make the API target configurable and validate backend identity/version at startup. Avoid silently treating unrelated health responses as compatible.

**Dependencies:** No package required. Add a Vite environment variable such as `VITE_API_URL` or a single root-level development script that assigns distinct ports and matching proxy configuration.

### P2 — Upload endpoint fails on a synthetic PDF accepted by the parser

**Affected files:** `backend/routes/resume.js:38-70`, `backend/services/pdfService.js:4-15`.

**Root cause:** Not determined. A minimal synthetic PDF was successfully extracted by calling the installed `pdf-parse` library directly, but posting the same bytes as `application/pdf` to `/api/uploadResume` returned 500 with `PDF extraction failed: bad XRef entry`. The upload directory returned to its original empty state after the request. This could be an upload-path or fixture compatibility issue and needs a known-good production-style PDF fixture before code changes.

**Reproduction:** Start this repository’s backend and POST a standards-structured synthetic PDF as multipart field `resume` to `/api/uploadResume`. Compare against calling `pdf-parse` on the same buffer directly. The API returned 500 while direct parsing extracted text.

**Expected:** A supported text-based PDF returns extracted text and a clear success response.

**Actual:** The tested PDF failed through the route; malformed PDF content also returns 500 rather than a client error. Error details are returned to the caller.

**Recommended fix:** First reproduce with a known-good, independently generated text PDF and capture byte lengths at the upload boundary. Then isolate Multer storage, file reading, and parser versions. Return a generic client-safe error while retaining server logs. Keep the existing 5 MB limit and cleanup behavior.

**Dependencies:** Existing Multer and `pdf-parse` are sufficient for diagnosis. If confirmed as a parser defect, evaluate a maintained PDF.js-based parser such as `pdfjs-dist` before replacing the dependency.

### P2 — Invalid request types become server errors

**Affected files:** `backend/routes/copilot.js:14-31,68-78` and the other route handlers in `:36-105`.

**Root cause:** Some handlers check for a missing string and then call `.trim()` without verifying the type. For example, numeric `jobDescription` and `answer` values throw and are caught as 500 errors.

**Reproduction:** POST `{"jobDescription":12}` to `/api/matchJobDescription` and `{"answer":9}` to `/api/evaluateInterviewAnswer`. Both returned 500. Empty string cases return 400 as intended.

**Expected:** Invalid client input returns a consistent 400 response with field-specific validation details.

**Actual:** Invalid types return 500, making client errors appear as server faults.

**Recommended fix:** Validate request bodies and limits at the route boundary, normalize schemas, and add valid/invalid route tests for each endpoint.

**Dependencies:** No package is required. `zod` or `joi` are suitable optional schema validators.

### P2 — Frontend lint command fails

**Affected file:** `frontend/src/components/dashboard/CoverLetterView.jsx:64-65`.

**Root cause:** ESLint reports `Blob` and `URL` as undefined browser globals in the text-download handler. The full run reported **2 errors and 77 warnings** across the frontend.

**Reproduction:** Run `npm run lint` in `frontend/`. The process exits 1.

**Expected:** Lint exits successfully and browser globals are configured or referenced consistently.

**Actual:** Lint fails on `no-undef`. Warnings include unused imports/variables, a missing effect dependency in `Dashboard.jsx:78`, and Fast Refresh export warnings.

**Recommended fix:** Configure ESLint browser globals in `frontend/eslint.config.js` and address warnings, especially the stale dashboard effect dependency. Then add lint to CI.

**Dependencies:** Existing ESLint configuration is sufficient. The `globals` package may be needed if not already available transitively.

### P2 — Dependency vulnerability backlog

**Affected files:** `frontend/package-lock.json`, `backend/package-lock.json`.

**Root cause:** Current locked transitive dependency trees include advisories reported by `npm audit`. Backend report includes a critical `proxy-addr` advisory, plus high-severity issues in `body-parser`, `brace-expansion`, `path-to-regexp`, and `picomatch`. Frontend includes high-severity Axios and related dependency advisories, plus React Router-related moderate advisories.

**Reproduction:** Run `npm audit` in each package directory. Results were 23 frontend and 9 backend findings. `npm audit --omit=dev` still reports 7 frontend findings.

**Expected:** Dependencies are patched and lockfiles contain no known high/critical vulnerabilities, or exceptions are documented with impact analysis.

**Actual:** Both dependency trees contain known vulnerabilities. No remediation was applied during this audit.

**Recommended fix:** Review `npm audit` advisories and update within supported semver ranges first. Re-run build, lint, and backend tests after each update. Avoid a blind `--force` upgrade.

**Dependencies:** Updates to existing packages and lockfiles. Potentially update Axios, React Router, Express transitive dependencies, and Multer after compatibility review.

### P2 — Static sample data appears like a real user workspace

**Affected files:** `frontend/src/store/AnalysisContext.jsx:7-65,73,166-171`; `frontend/src/components/dashboard/OverviewView.jsx:41`; `frontend/src/components/dashboard/Sidebar.jsx:40`; `frontend/src/components/dashboard/ResumeAnalyzerView.jsx:302`.

**Root cause:** The initial workspace contains five named application records and an Alex Chen profile. Several views also use scores such as 82 or 75 when no analysis exists.

**Reproduction:** Open the dashboard with empty local storage. The reducer initializes a sample profile, application pipeline, and score placeholders.

**Expected:** Empty accounts show an empty state or clearly marked demo data.

**Actual:** The workspace can look populated before any user has added data, which can be mistaken for real analysis or user history.

**Recommended fix:** Use explicit demo mode or empty-state onboarding. Label sample values and prevent sample activity from being presented as user data.

**Dependencies:** No package required.

### P2 — ATS estimate and recommendations need clearer limits

**Affected files:** `backend/services/mockFallback.js:174-246,336-350`, `backend/services/jobMatcher.js:30-72`, `backend/data/jobs.json`.

**Root cause:** The fallback score is a custom weighted heuristic using regex-extracted skills, detected sections, bullet metrics, and verb patterns. Job matches use static local role requirements and skill overlap. Neither represents the score produced by a specific employer ATS or live job inventory.

**Reproduction:** Run analysis without a Groq key. The response contains a numeric resume score and role match percentages from the local fallback/matcher.

**Expected:** Users understand the result is a local estimate and role fit score, with the underlying method and data freshness made clear.

**Actual:** Product labels may be interpreted as verified ATS compatibility or live vacancies. No employer ATS integration or live job feed exists.

**Recommended fix:** Label scores as estimates, explain scoring inputs, identify the local/static role catalog and date, and avoid promising interview callback outcomes.

**Dependencies:** No package required. A live jobs provider would require an explicitly selected API and its credentials.

### P2 — Upload file validation trusts MIME or filename extension

**Affected file:** `backend/routes/resume.js:25-35`.

**Root cause:** The filter accepts a file if either the supplied MIME type is `application/pdf` or the filename ends in `.pdf`. Both values are client-controlled metadata. The parser later rejects invalid contents, but this allows non-PDF bytes into the PDF parser and returns parser detail to the caller.

**Reproduction:** POST non-PDF bytes with a `.pdf` filename or `application/pdf` MIME. The upload is accepted by Multer and fails later during extraction.

**Expected:** Uploaded content is verified as a PDF before parsing and parser errors are safely mapped to client responses.

**Actual:** Only metadata is checked before parser invocation.

**Recommended fix:** Verify file signatures and parser validity, keep temporary files isolated and reliably deleted, and return generic errors. Add tests for MIME spoofing, extension spoofing, empty PDFs, encrypted PDFs, and oversized input.

**Dependencies:** Existing `pdf-parse` can perform further validation. `file-type` is an optional signature-detection dependency.

### P3 — Unused animation dependencies and legacy components add maintenance weight

**Affected files:** `frontend/package.json:18,25`; unreferenced candidates include `frontend/src/components/DashboardCard.jsx`, `JobMatchList.jsx`, `SkillChart.jsx`, `Roadmap.jsx`, and `Chatbot.jsx`.

**Root cause:** `framer-motion` and `react-use-gesture` have no source imports. The listed older components have no callers from the current routed application. GSAP is now used by the current page-motion hook.

**Reproduction:** Search source imports for these packages and components.

**Expected:** Dependencies and components correspond to active code paths, or are clearly documented as retained alternatives.

**Actual:** The repository contains unused packages and parallel legacy UI components.

**Recommended fix:** Confirm with the product owner which implementation is canonical, then remove only verified unused code in a separate cleanup phase.

**Dependencies:** No additional dependency required.

### P3 — Frontend main bundle is not split by route

**Affected files:** `frontend/src/App.jsx:1-39`, `frontend/package.json` build configuration.

**Root cause:** Public pages and the full dashboard are statically imported into the main route module. Vite reports a 979 kB minified JavaScript chunk.

**Reproduction:** Run `npm run build` in `frontend/` and inspect the emitted chunk size and Vite warning.

**Expected:** Route-heavy views load on demand, especially the dashboard and charting/editor modules.

**Actual:** The main JavaScript chunk exceeds Vite’s 500 kB warning threshold.

**Recommended fix:** Use React lazy loading for route-level screens and review manual chunks for charting and animation libraries. Measure actual Web Vitals after a browser is available.

**Dependencies:** No new package required; React and Vite support code splitting.

## 6. Backend endpoint results

The repository backend was run on port 5001 because another process occupied port 5000. It started in heuristic mode with no Groq key.

| Endpoint | Test | Result |
|---|---|---|
| `GET /health` | Health check | 200, `Smart Heuristic Engine`, `hasApiKey: false` |
| `POST /api/analyzeResume` | Synthetic resume text | 200, score 58, four extracted skills |
| `POST /api/analyzeResume` | Empty/whitespace text | 400 |
| `GET /api/jobMatches` | Synthetic skills/domain | 200, five matches |
| `POST /api/chat` | Short synthetic prompt | 200 assistant response, fallback mode |
| `POST /api/matchJobDescription` | Valid synthetic request | 200 |
| `POST /api/matchJobDescription` | Empty job description | 400 |
| `POST /api/matchJobDescription` | Numeric job description | 500 |
| `POST /api/generateCoverLetter` | Synthetic candidate/request | 200 |
| `POST /api/generateInterviewQuestion` | Synthetic role/category | 200 |
| `POST /api/evaluateInterviewAnswer` | Synthetic answer | 200 |
| `POST /api/evaluateInterviewAnswer` | Numeric answer | 500 |
| `POST /api/improveBullet` | Synthetic bullet | 200 |
| `POST /api/generateSummary` | Synthetic skills/role | 200 |
| `POST /api/uploadResume` | Wrong file type | 400 |
| `POST /api/uploadResume` | File larger than 5 MB | 400 |
| `POST /api/uploadResume` | Malformed PDF bytes with PDF MIME | 500; parser error returned |
| `POST /api/uploadResume` | Minimal synthetic PDF accepted by direct parser | 500 through upload route; root cause unresolved |

The eight existing backend tests all passed. They directly test service functions, not HTTP middleware or multipart upload. `backend/test.js` does not load `.env`, and the current server also reported no API key, so the tests exercised fallback behavior rather than real LLM calls.

## 7. Authentication and database assessment

The auth feature set is not partially broken; it is absent in this checkout. There is no authentication root cause inside a JWT/password implementation to repair. The product flow stops before signup because no signup UI or API exists. Login, logout, password rules, JWT verification/expiration, session persistence, protected routes, user records, and cross-user authorization are all **Not implemented**.

Database connectivity, schema, relationships, user registration persistence, analysis history persistence, and cross-user data access tests are **Not applicable / Not implemented** because no database is configured. Local browser storage is not a substitute for account-scoped server persistence. The backend does not receive user identity and cannot isolate data by user.

## 8. AI and resume-analysis assessment

- Source provider is Groq through an OpenAI-compatible SDK endpoint at `https://api.groq.com/openai/v1` (`backend/services/groqService.js:84-95`).
- Model environment names are `GROQ_MODEL` and `GROQ_CHAT_MODEL`. If absent, the source uses `llama-3.3-70b-versatile` and `llama-3.1-8b-instant` defaults.
- The current audit backend loaded no usable `GROQ_API_KEY`, as shown by its startup log and health response. Real AI requests and quality could not be tested.
- Resume fallback scoring is calculated, but it is a custom heuristic and must be disclosed as an estimate.
- Fallback cover letters, interview questions, chat, resume summaries, and bullet rewrites are deterministic templates/rules. A passing test confirms a response shape, not model quality.
- The fallback bullet generator can invent factual metrics. This is a verified trust and safety issue.
- Resume upload extracts text only. No OCR path for scanned PDFs was found. Text is truncated to 16,000 characters before analysis.
- Prompts and outputs are not validated against a strict schema at every endpoint. Several routes accept incomplete data, and invalid types can become 500 responses.

## 9. Security and privacy assessment

Confirmed risks:

- No auth or authorization on the workspace or API. There is no user-level data boundary.
- CORS permits all origins despite an apparent intended allowlist and `credentials: true`.
- A configured Groq key causes resume text to be sent to an external provider, while user-facing privacy text implies local-only storage.
- Upload acceptance trusts client-provided MIME or filename metadata. A 5 MB limit and cleanup path exist, which are positive controls.
- AI endpoints share a general in-memory limit of 100 requests per 15 minutes per rate-limit key. There are no account-aware quotas, and the test backend was unauthenticated.
- Several route errors return `error.message` to API callers, including parser and upstream failures. These should be reviewed for information leakage.
- No committed backend `.env` file was found. `backend/.env` exists locally but is ignored/untracked. Its contents were not printed or included in this report. Required variable names are listed below. The audit server reported no usable Groq key.
- No database exists, so cross-user database isolation could not be tested.
- npm audit found the vulnerabilities listed in the dependency section. Advisory status is time-sensitive and should be refreshed during restoration.

No evidence of SQL injection was found because there is no SQL/database layer. React’s normal text rendering is used in the inspected views. No `dangerouslySetInnerHTML` usage was found in source search. Browser-based XSS, CORS, and CSP verification could not be performed.

## 10. Performance, UI/UX, and product quality

- Production build succeeds, with the main JavaScript chunk at 979 kB minified and 285.5 kB gzip. Route-level code splitting is absent.
- No browser performance trace, Web Vitals, memory profile, or component profiler could be collected.
- Some React state and localStorage updates are centralized in one context, causing all context consumers to be eligible to rerender on state changes. Actual rerender cost was not measured.
- The dashboard has a broad feature surface and many static defaults. It can look populated before a real user analysis exists.
- Several product labels imply live AI, private local-only processing, live job matches, or ATS confidence that are not consistently supported by the current runtime/fallback implementation.
- Tailwind responsive classes are present, but mobile layout and touch targets were not visually checked.
- Some form labels exist, and a few controls have `aria-label`. A full keyboard, screen-reader, focus, contrast, and responsive audit was not possible without a working browser automation host.
- GSAP scroll/text effects are present in the working tree and honor `prefers-reduced-motion` at mount. Runtime scroll-trigger behavior and route/tab cleanup were not browser-verified.

## 11. Required environment variables

Names only, from `backend/.env.example` and source references:

- `GROQ_API_KEY`
- `GROQ_MODEL`
- `GROQ_CHAT_MODEL`
- `PORT`
- `FRONTEND_URL`

No variable values or secrets are included in this report. The frontend’s development API proxy is currently hardcoded rather than environment-configurable.

## 12. Test results and evidence

Commands and results:

- `backend/npm test` — **passed**, all 8 service-level tests.
- `frontend/npm run lint` — **failed**, 2 errors and 77 warnings.
- `frontend/npm run build` — **passed**, with an oversized main chunk warning and stale Browserslist notice.
- `npm audit` in `frontend/` — **23 findings**.
- `npm audit` in `backend/` — **9 findings**.
- HTTP checks — frontend `/`, `/upload`, `/dashboard` each returned 200 from port 5174.
- Backend API smoke checks — synthetic valid/invalid analysis, chat, job matching, interview, cover-letter, summary, and bullet routes returned the statuses listed above on port 5001.
- Upload checks — wrong type and oversize requests returned 400. Malformed PDF returned 500. The minimal synthetic PDF was accepted by direct `pdf-parse` invocation but failed through `/api/uploadResume` with 500. Temporary upload directory contained zero files before and after.
- Port check — port 5000 health returned a Gemini provider name and a different health response; this repo’s backend on port 5001 returned heuristic mode and `hasApiKey: false`.
- Browser console/network checks — **not run** because the computer-use browser host was unavailable. No UI interaction or screenshots were claimed as verified.

## 13. Prioritized restoration roadmap

1. **P1 — Establish the intended runtime and configuration.** Identify the port-5000 process, set a single documented frontend/backend pair, make API target configurable, and verify backend health identity before UI tests.
2. **P1 — Decide product privacy and authentication requirements.** Implement account creation/login/logout, secure password storage, session/token lifecycle, protected routes, API auth middleware, and user-scoped data access. Add a database schema and migrations.
3. **P1 — Remove fabricated user achievements.** Make every rewrite evidence-preserving or use visible placeholders. Add regression tests for unsupported numbers.
4. **P1 — Align privacy statements with AI data processing.** Add explicit disclosure/consent for third-party inference, document retention, and verify data minimization.
5. **P2 — Repair and validate PDF upload.** Reproduce with known-good fixtures through the HTTP path, verify file signatures, test empty/scanned/encrypted/large files, and keep cleanup/error handling safe.
6. **P2 — Add request schemas and stable API errors.** Return 400 for malformed types and enforce route-specific body sizes, input lengths, and response schemas.
7. **P2 — Resolve dependency vulnerabilities carefully.** Update compatible packages and lockfiles, then rerun tests/build/lint and re-audit.
8. **P2 — Restore a clean frontend quality gate.** Fix lint errors, resolve hook warnings, add browser/e2e tests, and measure real responsive behavior/accessibility.
9. **P2 — Clarify product labels and demo data.** Distinguish sample data, local heuristics, estimated ATS scores, static role catalogs, and live AI output.
10. **P3 — Improve load performance and remove confirmed dead code.** Add route-level lazy loading, analyze bundle composition, and remove unused dependencies/components only after selecting the canonical UI implementation.

---

**Audit conclusion:** The project is runnable as a local prototype, and its fallback service tests pass. Authentication is absent rather than malfunctioning. The immediate restoration work should start with runtime alignment, security/data ownership foundations, fabricated analysis output, privacy disclosure, and the upload-path discrepancy. No Phase 2 changes were made.
