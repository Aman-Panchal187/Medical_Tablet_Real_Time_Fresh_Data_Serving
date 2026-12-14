# TabletInfo – fresh tablet information

React + Node/Express app. Users sign in (JWT), enter a tablet name, and the backend asks
Tavily to fetch pages from **trusted medical sites only**, then has Gemini extract structured
details from those pages alone, with source links. Results are cached in memory. Postgres stores users only.

## Setup

1. Start Docker Desktop, then start Postgres:
   ```
   docker compose up -d
   ```
2. Get two free keys and put them in `server/.env` (copy `server/.env.example` if missing):
   - Gemini: https://aistudio.google.com/apikey -> `GEMINI_API_KEY=...`
   - Tavily (web search, ~1000 free searches/month): https://app.tavily.com -> `TAVILY_API_KEY=...`
3. Run the backend:
   ```
   cd server
   npm run dev
   ```
4. Run the frontend (new terminal):
   ```
   cd client
   npm run dev
   ```
5. Open http://localhost:5173, create an account, search a tablet.

## How it works

- **Auth:** 15-minute access JWT (kept in memory) + 7-day rotating refresh JWT in an httpOnly
  cookie; refresh tokens are stored hashed in Postgres.
- **Cache:** `node-cache`, 6 h TTL, concurrent identical requests share one upstream call,
  "Refresh live" bypasses the cache.
- **Trusted sources:** Tavily searches only the allow-listed domains
  (`server/src/tablets/trustedDomains.js`), the server re-checks every result's domain, and
  Gemini is told to use only the fetched page text (no outside knowledge). If no trusted page is
  found, no details are shown.

## Limits worth knowing
- Gemini's built-in Google Search grounding was not usable on the free tier for our key (quota
  errors), hence the Tavily + Gemini design.
- The model's wording can still be imperfect, which is why every result shows its source links.
- Informational only; not medical advice.
