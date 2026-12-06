"""Data modules. A module owns one huntworks_* key end to end: its table DDL,
its merge (client snapshot -> DB) and its snapshot (DB -> wire shape).
The core (server.py) drives them; adding a module = one file here + one entry
in ALL + the key in js/app.js (see CLAUDE.md, "Adding a module")."""
from . import hunts, users, tenants, sla, sdm, refs, presence

# Order = snapshot output order (matches the pre-refactor wire shape).
ALL = [users.MODULE, tenants.MODULE, hunts.MODULE, sla.MODULE,
       sdm.MODULE, refs.MODULE, presence.MODULE]

# Free-form values: stored as meta rows, no table of their own. huntworks_plugins
# = the Plugins page' experimental-connector configuration (non-secret only).
FLAG_KEYS = ['huntworks_seed', 'huntworks_migrated2', 'huntworks_migrated3', 'huntworks_plugins']
