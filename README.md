# Threat-Hunting-MaGMa-doker — self-contained Docker deployment

> **Made with AI.** This project was built with the assistance of AI
> (Anthropic's Claude Code), under the direction, review and authorship of
> its human maintainer.

The Huntworks threat-hunting app (a copy of `th-magma-public`) in one container:
a stdlib-only Python server + a SQLite database (the single source of truth).
No host installation: `docker run` → open a browser. Huntworks runs threat
hunting across **many customers (tenants)**: a cross-customer portfolio
backlog, the same hunt run separately per customer, and aggregated dashboards
for the roles that own more than one.

A step-by-step usage guide for every role (admin, manager, analyst, SDM, sales)
— the topbar, the core loop, and how to run a hunt — is in [HOW-TO.md](HOW-TO.md).

## What's new in v2.0.0

- **Built-in how-to guides** — a Guides page with 12 narrated short videos
  (one per role and per page) served from the container; the **▶** button in
  the topbar opens the guide for the page you are on.
- **General hunt library** — New Hunt no longer picks a customer: every new
  hunt lands in a general library and is cloned per customer (*Run for a
  customer*) when you actually run it. Each clone is independent — its own
  runs, metrics and backlog.
- **New look & motion** — animated signal-web background on every app page,
  an animated login screen with a one-time sonar ping, accent-colored
  highlights throughout.
- **UX polish** — the backlog portfolio is centered on wide screens, the hunt
  drawer is resizable (drag its left edge — the width is remembered), and
  saving a hunt flushes the sync before the page navigates, so no hunt is
  ever lost to the redirect.

## Watch the 90-second promo

https://github.com/user-attachments/assets/d2d01d5b-b45a-401b-b3e7-da3ff7d13fc1

[Download the promo (MP4)](https://github.com/tiancu1980/huntworks/releases/download/v2.0.0/huntworks-promo.mp4)

## The multi-tenant portfolio

Huntworks is a service delivered to many customers. The app is multi-tenant from
the start — every hunt, KPI and SLA is scoped to a tenant — and the dashboard
roles (Manager, SDM, Analyst) already aggregate across the tenants they can
access. The portfolio layer adds three things on top of that:

- **Cross-customer portfolio backlog.** The backlog is no longer one customer
  at a time. The default "All customers (aggregated)" view groups a single
  hunt-concept across every accessible customer ("3 of 5 customers") and shows
  which customers already have a run and which are not initiated yet. Pick one
  customer to drop to its own backlog, as before.
- **General library, cloned per customer.** New hunts live in a general
  library — no customer attached. *Run for a customer* clones the concept into
  an independent run for any customer you can access: its own status, runs and
  metrics, while the "what to hunt" (subject, hypothesis, ATT&CK mapping,
  technique, logic) is copied from the origin. Library concepts nobody has run
  yet appear in the portfolio as *not initiated* groups.
- **Per-customer KPI / KCI / KRI, plus a Risk (KRI) tier.** Metrics are computed
  per customer (a customer's KPIs are exactly that customer's clones). The
  dashboards also carry a distinct **Risk (KRI)** card — Incidents,
  Vulnerabilities, Avg dwell — for the selected scope, and the Manager's
  per-customer table shows those KRI numbers per customer.

**How it works (no schema change).** A hunt initiated for a second customer is
an ordinary hunt record that references the origin via a `templateId` field.
`templateId` is free-form data inside the hunt's `data` blob, so it round-trips
with no migration and no server change; a hunt with no `templateId` is its own
one-customer template. That is why the existing seed hunts needed no backfill
and the KPI engine was left untouched. Clones are independent after creation —
editing one does not change its siblings.

**Access.** Global roles (admin, manager, analyst) see every tenant; an SDM
sees the customers it is assigned (`huntworks_sdm_assign`). The portfolio, the
initiate picker and the New-Hunt customer picker all list only accessible
customers, and the dashboards aggregate over that same set.

## Maturity → SOC handover

A mature hunt is proof the program produces value; handing it to the SOC turns
that proof into detections. The lifecycle rides on free-form hunt fields (no
schema change):

- **Maturity.** A hunt matures at its *rehunt target* — a manager-set run
  count (default 3) — automatically when a completed run reaches it, or by
  hand: the manager marks/unmarks it in the hunt drawer or checks
  "mark mature" while approving a proposal.
- **SDM proposes, manager sends.** The SDM proposes mature hunts to the SOC
  (SDM view → SOC proposals); the manager sends them over (Manager view → SOC
  handover, or the hunt drawer). A sent hunt records who and when.
- **Done for that customer.** A hunt sent to SOC stays visible in the backlog
  with a "sent to SOC" pill, but leaves the session shuffle and loses its
  queue / initiate / rerun actions **for that customer** — it is not re-run
  until it would add value again. Other customers' clones of the same concept,
  and customers whose copy is not yet mature, remain fully runnable.
- **KPI.** "SOC detections" (and "Mature (final)") are KPI tiles on the
  Manager and SDM views and sections of their exported reports — the metric
  that measures the program's added value.

## Version notice

The app bakes in its version (`APP_VERSION` in `js/app.js`) and checks the
GitHub **latest release** of this repository once a day (silently, offline-
safe). When a newer release exists, a pill in the topbar links to the releases
page. Publishing an update therefore means: bump `APP_VERSION`, commit, and
cut a GitHub release.

## Reports & exports

The Manager, SDM and Sales views carry **PDF / XLSX / JPEG** buttons that turn
the current scope into a shareable report: a print-ready PDF, a styled
spreadsheet (a Summary sheet plus one sheet per section), or a dark-themed
image. Per-role report content and file naming: [HOW-TO.md](HOW-TO.md),
section **Reports & exports**.

## Deploy

```
docker build -t huntworks .
docker run -d --name huntworks -p 8080:8080 -v huntworks-data:/data huntworks
```

Open `http://localhost:8080` (or `http://<machine-ip>:8080` from the LAN).
Plain HTTP only — there is no TLS in this deployment.

First run: **admin / admin** — change the password right away (topbar → Change
password). Every other account is created by an admin (Admin → Users & roles)
with a policy password.

## Data

Everything lives in one SQLite file on the `huntworks-data` **named volume**:
`/data/huntworks.db` — hunts, users, tenants, SLAs, SDM assignments, references,
presence, flags. The database runs in WAL mode (a `-wal`/`-shm` pair sits beside
the main file); see Upgrading for how to back it up safely.

## Upgrading (data survives)

The `huntworks-data` named volume is decoupled from the container and the image:
it survives `docker build` and `docker rm huntworks`. To upgrade, rebuild and
re-run against the **same volume name** — your hunts and accounts come straight
back:

```
docker build -t huntworks .
docker rm huntworks          # removes the container only, not the volume
docker run -d --name huntworks -p 8080:8080 -v huntworks-data:/data huntworks
```

Data is lost **only** if the volume itself is removed: never `docker volume rm
huntworks-data`, and be careful with `docker volume prune` / `docker system
prune -a` and a Docker Desktop reinstall — each can drop it.

Schema changes ride along automatically: on every start the server runs an
idempotent, versioned migration (`PRAGMA user_version`), so new features that
reshape the schema upgrade the existing DB in place — no manual step. How to add
one: §Schema & migrations.

Backup before you upgrade (WAL-safe, one file, no downtime):

```
docker exec huntworks python -c "import sqlite3; c=sqlite3.connect('/data/huntworks.db'); c.execute('PRAGMA wal_checkpoint(TRUNCATE)'); c.close()"
docker cp huntworks:/data/huntworks.db .\huntworks-backup.db
```

## Without Docker (local test)

```
python server.py
```
serves the identical app on `0.0.0.0:8080` with the DB at `./huntworks.db`.

## Known issues

The current limitations of this deployment. A full security audit was run
(vulnerabilities found and since fixed).

- **Plain HTTP only (by design).** The password travels as SHA-256 computed in
  the browser (Web Crypto in secure contexts, a built-in pure-JS fallback
  elsewhere); at rest it is stored as per-user salted PBKDF2-SHA256. But the
  hash and all app data travel unencrypted, so treat this as a **private/LAN**
  app — do not expose port 8080 to the internet, and no `Secure` cookie is
  possible over plain HTTP.
- **Merges are per-record rev-wins** (same as the original sync): two people
  saving the same hunt, the later save wins; a pull that supersedes your unsaved
  edits raises a warning toast. No field-level merge.
- **Sessions** expire after 30 days (checked in real time on every request);
  logout clears the current browser's cookie only.
- **The app copy is one-way:** changes here do not flow back to
  `th-magma-public`.
- **Container runs as root.** Acceptable for a private single-user deployment;
  running as a dedicated non-root user is a documented recommendation, not a
  defect.
- **Factory-reset edge (latent).** The real UI reset re-seeds hunts + tenant
  only (no `huntworks_users`), so it always lands on a working admin/admin. A
  *synthetic* reset payload that carries a `huntworks_users` list whose password
  hash ends up NULL can leave that account locked out (login returns `nopass`);
  no UI button produces this, and import uses `/api/save`, which preserves the
  stored hash. Flagged as a hardening opportunity; no code change applied.

## Roadmap (future developments)

Not built yet.

- **SIEM connection** — pull alerts/events in to seed hunts, and push finalized
  hunts out, over a SIEM's API (Wazuh, Splunk, Sentinel, …).
- **AI-driven threat hunting** — suggest hunts/hypotheses and draft hunt logic
  from the data, using a connected model.
- **Recurrent-task automation** — a scheduler to re-run hunts on a cadence (e.g.
  weekly/monthly per SLA) without initiating them by hand each time.
- **AI-model connections** — chat/analysis against ChatGPT, Claude, Gemini, or
  any local model behind an OpenAI-compatible API (bring your own key).
- **MCP deployment** — expose Huntworks as an MCP server (and/or consume MCP
  tools) so agents can drive hunts directly.
- **Webhook** — inbound/outbound webhooks: notify on hunt status change, or
  receive external triggers to start a hunt.
