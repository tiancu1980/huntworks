# Huntworks motion background & how-to videos — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add the approved animated signal-web background (all pages + login), a Guides page with 12 narrated how-to videos and a per-page help button, then ship as v2.0.0.

**Architecture:** One shared vanilla-JS canvas module (`js/web-bg.js`) mounted on every page; a new static `guides.html` page wired through the existing role-nav system in `js/app.js`; videos produced offline (Playwright captures of the running app + edge-tts narration + FFmpeg mix) and shipped as static files under `videos/`, copied into the Docker image.

**Tech Stack:** vanilla JS/canvas (no runtime deps — stdlib-only rule), Playwright + FFmpeg + edge-tts at production time only.

**Spec:** `docs/superpowers/specs/2026-12-06-motion-videos-design.md`

## Global Constraints

- No new server-side dependencies; runtime stays stdlib Python + static files.
- `../th-magma-public` is never modified.
- Any change to `css/app.css` or `js/app.js` → bump `app.css?v=15`→`v=16` and `app.js?v=20`→`v=21` in **all 13 HTML pages** (sed across the folder).
- Version: major feature → `APP_VERSION` in `js/app.js` becomes `2.0.0`.
- Git identity: one-shot `git -c user.name="ReaverVision" -c user.email="41986941+tiancu1980@users.noreply.github.com"` — never touch git config.
- Container recreate needs `MSYS_NO_PATHCONV=1` in Git Bash.
- Video production uses the code-video skill pipeline (`render.mjs`, `mix_audio.py`, skill-local `.venv` — edge-tts install user-approved); if FFmpeg or Node is missing, stop and ask the user before installing.
- Never commit `.db`, `config/`, `CLAUDE*.md`, `.claude/`, or the `_mockup-*.html` throwaways.

## Review Focus

- Light theme: web must switch to graphite `70,90,110` — the app has a theme toggle; a background hardcoded dark would glare on light pages. (Pinned: Task 1 step 5.)
- `prefers-reduced-motion: reduce`: animation must render static, not blank. (Pinned: Task 1 step 5.)
- Cursor over UI (buttons, tables): repulsion is visual only — no pointer capture, no `preventDefault`, clicks keep working. (Pinned: Task 1 step 5.)
- Login page with an existing session must still redirect instantly — background must not delay the existing `App.hydrate()` guard. (Pinned: Task 2 step 4.)
- Roles see only their Guides entries and their page's help button resolves to a real video (no dead links for sdm/sales). (Pinned: Task 3 step 5.)
- Videos must actually play inside the container (`videos/` served by `server.py` static route with correct MIME). (Pinned: Task 5 step 4.)

**Testing reality:** the app has no JS test framework; verification is `python -I test_modules.py`, curl checks, and the in-app browser. Each task ends with those, not pytest.

---

### Task 1: Shared signal-web background (`js/web-bg.js`) on the 12 app pages

**Files:**
- Create: `js/web-bg.js`
- Modify: all 12 app pages (`index, admin, attack, backlog, calculator, hunts, manager, new-hunt, plugins, references, sales, sdm`.html) — one `<script src="js/web-bg.js"></script>` before `</body>`
- Modify: `css/app.css` — `.webbg` canvas rules

**Interfaces:**
- Produces: `WebBG.mount(opts?)` auto-runs on load; reads theme from `document.documentElement.dataset.theme`; exposes `window.WebBG = { mount }`. Nothing else depends on it.
- Port of the approved mockup `_mockup-signal-web.html` script block verbatim, minus the demo card/theme button.

- [ ] **Step 1: Create `js/web-bg.js`** — port the approved mockup's IIFE: N=70, LINK=170, drift, link formation, pulses every 0.8–2.2s, red alerts every 1–2.5s, hunter field (FIELD=150, push 90, ease dt*8), reduced-motion static render. Theme colors via the app's own vars: `data-theme="light"` → `70,90,110`, else `56,189,248`; re-read on `document.documentElement.dataset.theme` change (MutationObserver) so the app's theme toggle switches colors live. Canvas gets `class="webbg"`.
- [ ] **Step 2: CSS** — in `css/app.css` add `.webbg { position: fixed; inset: 0; z-index: -1; pointer-events: none; }` (pointer-events:none guarantees clicks pass through; body already paints `--bg`, so keep canvas opaque=false — do NOT set a background on it).
- [ ] **Step 3: Include on 12 pages** — add `<script src="js/web-bg.js"></script>` after the `app.js` tag in each of the 12 pages.
- [ ] **Step 4: Bump cache-busters** — `app.css?v=15`→`v=16`, `app.js?v=20`→`v=21` across all 13 pages.
- [ ] **Step 5: Verify** — run `python -I test_modules.py` (PASS); `python server.py` with a temp DB; in the browser pane at `http://localhost:8080`: web visible and moving, links/pulses/red alerts fire, cursor disperses the web, clicking a nav pill still navigates, theme toggle switches web to graphite, emulate reduced-motion → static web. Commit: `feat: animated signal-web background on app pages`.

### Task 2: Login page background + one-time sonar ping

**Files:**
- Modify: `login.html` — add `<script src="js/web-bg.js"></script>` before the inline boot script, plus the WebAudio ping block (port from `_mockup-login.html`): first `pointerdown` plays one sine 880→440 Hz glide, gain 0.03, ~0.6s, then never again for that page load.

**Interfaces:**
- Consumes: `js/web-bg.js` from Task 1.

- [ ] **Step 1: Add script tag + ping block to `login.html`** (inline `<script>`, ~12 lines, exactly as approved in the mockup).
- [ ] **Step 2: Verify** — `http://localhost:8080/login.html`: web runs behind the card, first click plays the faint ping once, second click silent; login still works (admin/admin); with a stale `huntworks_user` in localStorage the redirect guard still fires. Commit: `feat: animated login background with one-time sonar ping`.

### Task 3: Guides page + nav/help wiring

**Files:**
- Create: `guides.html`
- Modify: `js/app.js` — `ALL_PAGES` (+`['guides.html','Guides','play']`), every `NAV` role list (+`guides.html`), `NAV_GROUPS` Tools group (+`guides.html`), `chrome()` topbar (+ ▶ help button before the tenant select, `id="t-help"`, link `guides.html#<page-slug>`), `APP_VERSION` → `'2.0.0'`
- Modify: `css/app.css` — `.guides-grid`, `.video-card`, player styles
- Modify: `videos/catalog.js` → actually create `js/guides-data.js` — `GUIDES = [{id, role, page, title, file, blurb}]` for the 12 approved topics; `guides.html` renders from it; the topbar help button maps `location.pathname` → guide via `GUIDES.find(g => g.page === page)`.

**Interfaces:**
- Consumes: nothing from Tasks 1–2.
- Produces: `window.GUIDES` (array above); video files `videos/<id>.mp4` with ids: `admin-users, admin-plugins, admin-backup, manager-kpis, manager-review, analyst-hunt, analyst-backlog, analyst-attack, sdm-workflow, sdm-references, sales-pipeline, sales-calculator`. Task 4 must produce exactly these filenames.

- [ ] **Step 1: `js/guides-data.js`** — 12 entries, exact fields above; page values from `ALL_PAGES` filenames.
- [ ] **Step 2: `guides.html`** — standard page shell (same head/nav boot as other pages), groups videos by role heading, each card: title, blurb, `<video controls preload="none" src="videos/<id>.mp4">` (poster optional); `#<id>` in the URL auto-opens that card's player inline.
- [ ] **Step 3: `js/app.js` wiring** — per Files above; help button visible on every page; on pages without a guide it still links to `guides.html`.
- [ ] **Step 4: Bump cache-busters again** (`v=16`/`v=21` → since Task 1 already bumped to 16/21, keep 16/21 — only bump if app.css/app.js change *after* the Task 1 bump was already committed; they do here, so bump `v=16`→`v=17`, `v=21`→`v=22` across all pages).
- [ ] **Step 5: Verify** — each role logs in: Guides in nav; help button appears; `guides.html` lists all 12 with players (videos 404 until Task 4 — player shows empty frame, acceptable); no console errors. Commit: `feat: guides page, nav entry and per-page help button`.

### Task 4: Video production (12 narrated MP4s) — via the code-video skill pipeline

**Files:**
- Create: `tools/videos/scenes/<id>.html` — one deterministic scene per video (1920×1080, `overflow:hidden`, all motion as `window.renderAtTime(seconds)`, never rAF/setTimeout)
- Create: `tools/videos/audio/<id>.json` — timeline per video (`voice: "en-US-JennyNeural"`, `music.mood: "tutorial"` at ~0.15 volume, `lines` timed to the scene steps)
- Create: `videos/` (12 mp4s, muxed by the renderer)

**Interfaces:**
- Produces: the 12 files Task 3's catalog references (`videos/<id>.mp4`). Filenames are fixed by Task 3.
- Consumes: the code-video skill at `C:\Users\tudor\Desktop\Code\.claude\skills\code-video\` — `render.mjs` (frame-step Playwright→FFmpeg pipe; 7th arg = audio file), `mix_audio.py` (edge-tts narration + synth music bed, uses the skill-local `.venv`). Scenes reproduce the real app's pages in Huntworks style (same palette/cards/nav from `css/app.css`) so users recognize their UI.

- [ ] **Step 1: Env** — confirm the skill's `.venv` exists (`C:\Users\tudor\Desktop\Code\.claude\skills\code-video\.venv`); if not, set it up per the skill (edge-tts install already approved by user). Check `ffmpeg -version` and `node -v`; **if either missing, stop and ask the user**.
- [ ] **Step 2: First scene end-to-end** — build `scenes/analyst-hunt.html` + `audio/analyst-hunt.json`; mix with `.venv/Scripts/python mix_audio.py`; render 4 preview keyframes (t=0/25/50/85%) and **inspect them with vision** for clipping/contrast; fix; then `node render.mjs` full render → `videos/analyst-hunt.mp4`. Verify: plays, audio+video, 60–120s.
- [ ] **Step 3: Remaining 11 scenes** — same loop per id (keyframe inspect → fix → render). Work in batches; each batch verified before moving on.
- [ ] **Step 4: Spot-check** — play 3 of 12 in the browser (one per role area); confirm narration is calm/professional and scenes match the real app's look.
- [ ] **Step 5: Commit** — `videos/*.mp4` + `tools/videos/` sources: `feat: 12 narrated how-to videos`. (No venv, no preview PNGs.)

### Task 5: Dockerfile, deploy, release v2.0.0

**Files:**
- Modify: `Dockerfile` — add `COPY videos/ videos/` and `COPY js/guides-data.js` if static files are enumerated individually (match existing COPY style); confirm `server.py` serves `.mp4` (Python `SimpleHTTPRequestHandler`-style mimetypes cover mp4; if the custom static handler lacks it, add the mapping — one line).
- Modify: `js/app.js` — `APP_VERSION '2.0.0'` (set in Task 3; confirm here).

- [ ] **Step 1: server.py MIME check** — grep the static handler for mimetype logic; add `video/mp4` if absent; `python -I test_modules.py` still PASS.
- [ ] **Step 2: Dockerfile** — add the COPY line(s) in the existing static-files block.
- [ ] **Step 3: Build & deploy** — `docker build -t huntworks .`; stop+rm the `huntworks` container; `MSYS_NO_PATHCONV=1 docker run -d --name huntworks -p 8080:8080 -v huntworks-data:/data -e HF_DB=/data/huntflow.db huntworks`; wait for healthy.
- [ ] **Step 4: Live verify** — curl: `/guides.html` 200, `/videos/analyst-hunt.mp4` 200 with `Content-Type: video/mp4`; in the browser: login animation, guides play, help buttons, web background on inner pages.
- [ ] **Step 5: Release** — commit everything (incl. docs/), one-shot git identity, tag `v2.0.0`, push, `gh release create v2.0.0` (release writes may need a permission-mode switch). Delete the two `_mockup-*.html` throwaways in the same commit if still present.