# NamAI release verification

Local production verification passed on Windows with Node 24.18.0, MongoDB Atlas, real Groq inference and headless Chrome. No public deployment was performed.

## Changes and verification

- Single Express service serves Vite assets, SPA deep links and JSON API routes. Root npm run build passed from a clean copy using both lockfiles. Root npm start connected to Atlas on port 5091 because development occupied 5002. The temporary server was stopped.
- GET / and /dashboard returned HTML 200 with no-store. /api/health returned JSON 200. /api/unknown returned JSON 404. /assets/missing.js returned text 404. The disconnected SQLite readiness test returned 503.
- Backend npm test passed all nine named unit checks, additional scoring assertions and SQLite integration tests. Coverage includes isolation, consent, protected routes, rate limits, disallowed origins, deletion, invalid files, empty and textless PDFs and truncation. Fixed undefined category counters on resumes without a title.
- npm --prefix backend run verify:services passed Atlas synthetic write/read and both configured Groq probes. node backend/scripts/production-smoke.js --live --browser passed with real services and synthetic data. Earlier invalid interview JSON led to JSON mode and larger token budgets. Live coverage included analysis, matching, letters, interviews, rewriting, summary, two contextual chat turns and persistence.
- Chrome verified signup, Secure HttpOnly SameSite=Lax cookie, consent, synthetic upload, analysis, saved comparison, chat, roadmap navigation, logout, cleared local storage, login and server restore. Test account deletion returned 200. Overview, analyzer, matcher, tracker, development, settings, builder, cover letter and interview had zero workspace horizontal overflow at 360, 390, 768, 1024, 1440 and 1920 px. This measures layout width only. Fine-grained visual alignment and keyboard journeys still need review. Muted text on workspace measured 5.63 to 1.
- Frontend lint, build and git diff --check passed. Existing lazy routes retained. Main JS grew from 257.62 kB (86.80 gzip) to 259.42 kB (87.49 gzip). Analyzer loads on demand, including for the empty Overview. Removed unused components and duplicate TypeScript variants. Added a real dropzone, unified growth navigation, contextual Copilot controls, account deletion, tracker drag and drop, reminders, privacy and terms.
- Both npm audits reported zero vulnerabilities. npm still warns about Multer 1.x and deprecated prebuild-install. Plan a separately tested Multer major upgrade and review the legacy PDF parser. Uploads are bounded to 5 MB but parsing runs in process. Encrypted PDF handling lacks an encrypted fixture. Limits are process-local.
- Tracked file and history pattern checks for Groq keys and MongoDB credentials identified a placeholder in backend/.env.example at 8ede587. No credential requiring rotation identified within that scan. It cannot rule out every secret type.

## Compatibility and deployment

GET /health was retired. GET /api/health now exposes status, mode and aiConfigured only. The frontend normalizes old and new AI flags. External clients reading auth, database, models, ai or hasApiKey must migrate. Authentication remains enforced by actual protected routes. Upload metadata is additive. Production requires MongoDB and the exact browser origin. The Vite default moved to 5001 and follows backend PORT.

Set MONGODB_URI, FRONTEND_URL and GROQ_API_KEY privately. Allow the service egress IPs in Atlas. Use HTTPS behind one trusted proxy. Run from the root with a free PORT.

```sh
npm run build
npm start
```

Alternatively use the Render Blueprint or Docker commands in README.md. Docker was unavailable. Hosted Render, proxy TLS, CI on Node 20/22 and signal shutdown remain unverified. Chrome and live checks used the local installation. The clean lockfile build and offline checks ran separately. Add the deployed URL and synthetic screenshots to README.md.

## Working tree inventory

Includes earlier uncommitted changes. This report is also new.

```
 M .github/workflows/node.js.yml
 M .gitignore
 M NAMAI_CAREER_COPILOT_AUDIT.md
 M NAMAI_FINAL_QUALITY_REPORT.md
 M NAMAI_INTEGRATION_REPORT.md
 M NAMAI_UI_TRANSFORMATION_REPORT.md
 M README.md
 M backend/.env.example
 M backend/README.md
 M backend/db.js
 M backend/integration-test.js
 M backend/middleware/auth.js
 M backend/package-lock.json
 M backend/package.json
 M backend/routes/auth.js
 M backend/routes/chat.js
 M backend/routes/copilot.js
 M backend/routes/resume.js
 M backend/scripts/real-e2e.js
 M backend/server.js
 M backend/services/groqService.js
 M backend/services/mockFallback.js
 M backend/services/pdfService.js
 M backend/test.js
 M frontend/index.html
 M frontend/package-lock.json
 M frontend/package.json
 M frontend/src/App.jsx
 D frontend/src/components/Chatbot.jsx
 D frontend/src/components/DashboardCard.jsx
 M frontend/src/components/Footer.jsx
 D frontend/src/components/JobMatchList.jsx
 D frontend/src/components/Roadmap.jsx
 D frontend/src/components/SkillChart.jsx
 M frontend/src/components/auth/AIConsentNotice.jsx
 M frontend/src/components/dashboard/ApplicationTrackerView.jsx
 M frontend/src/components/dashboard/AskAIView.jsx
 M frontend/src/components/dashboard/CareerDevelopmentView.jsx
 M frontend/src/components/dashboard/CoverLetterView.jsx
 M frontend/src/components/dashboard/InterviewSimulatorView.jsx
 M frontend/src/components/dashboard/JobMatcherView.jsx
 M frontend/src/components/dashboard/OverviewView.jsx
 M frontend/src/components/dashboard/ResumeAnalyzerView.jsx
 M frontend/src/components/dashboard/ResumeBuilderView.jsx
 M frontend/src/components/dashboard/SettingsView.jsx
 M frontend/src/components/dashboard/Sidebar.jsx
 D frontend/src/components/ui/button.tsx
 D frontend/src/lib/utils.ts
 M frontend/src/main.jsx
 M frontend/src/pages/Dashboard.jsx
 M frontend/src/pages/Landing.jsx
 D frontend/src/pages/Upload.jsx
 M frontend/src/services/api.js
 M frontend/src/store/AnalysisContext.jsx
 M frontend/vite.config.js
?? .dockerignore
?? Dockerfile
?? PROGRESS.md
?? backend/middleware/access.js
?? backend/scripts/browser-check.js
?? backend/scripts/production-smoke.js
?? frontend/public/namai.svg
?? frontend/src/styles/overview.css
?? package.json
?? render.yaml
```
