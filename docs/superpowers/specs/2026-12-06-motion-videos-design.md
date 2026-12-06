# Huntworks motion & how-to videos — approved design (2026-12-06)

Four designs, each individually approved by the user.

## Design 1 — animated signal web (platform background) — APPROVED
Canvas background behind every page (all 13 HTML pages):
- ~70 drifting nodes, links forming/dissolving as distance changes (`LINK = 170` px)
- signal pulses traveling edges every 0.8–2.2 s
- red attack/alert dots: node flashes red (`rgba(248,81,73)`) + expanding ripple every 1–2.5 s
- **hunter field**: cursor repulsion (`FIELD = 150` px, max push 90 px, ease `dt*8`); the web
  parts around the cursor and heals when it leaves
- color: **always the user's chosen accent** (`--accent`: cyan/violet/green/amber) in every theme
  (user update 2026-12-06: "always in the color theme i chose not grey"; supersedes dark-cyan/light-graphite)
- respects `prefers-reduced-motion` (static render)
- reference mockup: `_mockup-signal-web.html` (throwaway)

## Design 2 — animated login page — APPROVED
- Same signal web full-screen behind the existing login card (card layout/logic unchanged)
- ~80 nodes (`LINK = 175`), slightly denser
- No narrative, no looping sound: one faint sonar ping (WebAudio sine 880→440 Hz,
  gain 0.03, ~0.6 s) on first click, never again in that page load
- reference mockup: `_mockup-login.html` (throwaway)

## Design 3 — how-to video system — APPROVED (full 12-video catalog)
- Short (60–120 s) narrated MP4 walkthroughs, served from the app at `videos/`
  (copied into the Docker image; no external hosting)
- New **Guides page** (`guides.html`) in the topbar nav for every role; videos grouped by role
- **▶ help button in the topbar of every page** jumps to that page's video
- Production: Playwright captures of the real app pages + FFmpeg + edge-tts narration
- Catalog (12):
  | Role | Videos |
  |---|---|
  | admin | Users & roles · Plugins & tenants · Backup & password reset |
  | manager | KPI dashboard · Reviewing & scoring hunts |
  | analyst | Creating a hunt · Working the backlog · Attack mapping |
  | sdm | SDM workflow · References library |
  | sales | Sales pipeline · Calculator |

## Design 4 — voice & sound — APPROVED
- Narration: **edge-tts** (free Microsoft neural voice; pip install into a throwaway
  venv — user approved), calm professional style (en-US-JennyNeural default)
- Login: one-time faint sonar ping (WebAudio, no assets)
- Background web: silent
- Audio is mixed into the MP4s at production time; nothing but videos ships

## Global constraints
- Stdlib-only runtime: no new server-side dependencies; videos are static files
- Never modify `../th-magma-public`; this repo is the deliverable
- Bump asset cache-busters (`app.css?v=`, `app.js?v=`) in **all** pages when those change
- Version: this is a major feature add → bump **1st digit** (1.4.1 → 2.0.0) per
  workspace rule; release flow per README (bump `APP_VERSION`, tag, push, `gh release create`)
- Dockerfile: add `COPY videos/ videos/` (and any new static files)
- Container recreate: `MSYS_NO_PATHCONV=1 docker run -d --name huntworks -p 8080:8080
  -v huntworks-data:/data -e HF_DB=/data/huntflow.db huntworks`
- `CLAUDE*.md` / `.claude/` / `config/` never committed; plans/specs in
  `docs/superpowers/` may be committed