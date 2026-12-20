# NamAI Career Copilot

NamAI lets you review a resume, compare a job description, ask follow-up questions and track a career roadmap. The same Express service hosts the React app and its API.

**Live demo** — [add deployed URL]

**Screenshots** — [add Overview, resume comparison and Copilot captures using synthetic data]

## Architecture

```mermaid
flowchart LR
  Browser[React 18 · Vite · Tailwind · GSAP] -->|HTTPS and session cookie| API[Node · Express 4]
  API -->|static files| Dist[frontend/dist]
  API -->|Mongoose 9| Atlas[(MongoDB Atlas)]
  API -->|PDF in memory| Parser[pdf-parse]
  API --> Local[Local scoring]
  API -->|consented context via OpenAI SDK| Groq
```

## Development

Use Node 24 LTS with npm, or Node 22.13+. Run these from the repository root.

```sh
npm ci --prefix backend
npm ci --prefix frontend
cp backend/.env.example backend/.env
npm --prefix backend run dev
```

Set the database URI in backend/.env before starting the server. For offline development set DATABASE_DRIVER=sqlite and leave GROQ_API_KEY empty with AI_MODE=local. SQLite requires the optional native module. In a second terminal run `npm --prefix frontend run dev` and open http://localhost:5173. Vite proxies /api to the backend PORT (default 5001). For a custom backend port set NAMAI_BACKEND_URL in the Vite process. Leave VITE_API_URL unset for same-origin requests.

See [backend settings and routes](backend/README.md). With a key configured, external AI requires account consent. Prompts and resume context go to Groq. Local heuristics run on the server. Copilot requires Groq.

## Production

Provision AUTH_PEPPER as documented in backend/README.md. Configure MONGODB_URI, FRONTEND_URL (exact public HTTPS origin) and GROQ_API_KEY in the service environment. Allow the host's outbound IPs in Atlas Network Access and grant the database user access to the application database. Use a transaction-capable MongoDB deployment and terminate HTTPS at one trusted proxy. Set PORT if required by the host.

```sh
npm run build
npm start
```

The root build installs both lockfiles and builds the SPA. Express serves the assets and API together. GET /api/health returns 200 when the database responds and 503 when unavailable. No separate frontend host is needed.

On Render, import render.yaml as a Blueprint and supply the four private settings above. For Docker, create a private production env file outside the build context with PORT=5001 and the settings above.

```sh
docker build -t namai .
docker run --rm --env-file ../namai.production.env -p 5001:5001 namai
```

## Verification

```sh
npm --prefix frontend run lint
npm --prefix frontend run build
npm --prefix backend test
npm --prefix backend run verify:services
node backend/scripts/production-smoke.js --live
```

The last two checks contact Atlas and Groq with synthetic data and use provider quota. For the Chrome journey install playwright-core with `npm install --no-save --prefix backend playwright-core` and run `node backend/scripts/production-smoke.js --browser` with Chrome installed. Leave port 5089 free.

## Known limitations

- Scores are heuristic estimates. Job comparisons depend on supplied text. Review generated suggestions for accuracy.
- PDFs require selectable text and must fit 5 MB. Analysis uses the first 16,000 characters. No OCR.
- Autosave uses a 1 MB request limit. Concurrent edits use the last saved state. Browser caches can remain on other devices after deletion.
- Quotas use per-process memory. Restarting resets them and multiple instances require shared counters.
- Local verification does not cover hosted TLS, Docker runtime or Render configuration.
