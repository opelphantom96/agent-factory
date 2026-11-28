# Day 20 — Monitor your factory's output (DRAFT — NOT POSTED)

Post to: https://github.com/orgs/qodo-hackathon/discussions/22
("Day 20: Monitor your factory's output")
From the user's GitHub account (opelphantom96) — Discussion posts need
the user's GitHub login, same as Days 17–19.

Status at draft time (28 Nov 2026 ~08:30 WIB): implemented and proven
LOCALLY; the live deployment step is BLOCKED on a user decision (see
"If blocked" below). Post this only after the Pages decision, and update
the "Scheduled pass" section with the first real hourly run once the
workflow runs on GitHub.

---

## Monitor setup

**Capability monitored:** The F1 telemetry dashboard — a visitor opens
the deployed dashboard and sees a real rendered lap (title, lap time,
top speed, sample count, lap length). The check asserts the page returns
HTTP 200 AND contains the exact content markers of a rendered lap, so a
deploy serving the wrong page, a stale build, or an empty shell fails
even though it answers 200.

**Deployed environment:** Staging / demo deployment — the F1 dashboard
(`apps/f1-telemetry/index.html`) published on GitHub Pages at
https://opelphantom96.github.io/agent-factory/apps/f1-telemetry/
(Pages enablement pending — see "If blocked").

**Monitoring tool:** A zero-dependency Node script
(`scripts/synthetic-check.mjs`) run by a GitHub Actions workflow
(`.github/workflows/synthetic-check.yml`) — the synthetic-monitoring tool
this repo already runs (CI is GitHub Actions). No new account, no
purchase, no third-party service.

**Schedule and alert destination:** Every hour (`17 * * * *`), plus
manual runs (`workflow_dispatch`). On failure the workflow opens (or
updates) a GitHub Issue in this repo via `GITHUB_TOKEN`, and the failed
run triggers GitHub's failure notification email to the repo owner.
Both are channels I actually read.

**Assertion checked:** HTTP 200 AND all five markers present in the
served page: `F1 Telemetry — Harbour Ring, Lap 12`, `98.891 s`,
`328.3 km/h`, `542 samples`, `5,412 m`.

**Check script or redacted config:** `scripts/synthetic-check.mjs` in
the repo (PR pending — see "If blocked"). No secrets anywhere: the URL
is public, the markers are public dashboard content.

**Test identity/data and cleanup approach:** No account, no login, no
test data — the check is a read-only GET of a static page, so there is
nothing to clean up.

## Scheduled pass and controlled failure

**Successful scheduled execution evidence:** [TO UPDATE after the first
real hourly run on GitHub.] Local proof (28 Nov 08:21 WIB, real HTTP
server serving the generated dashboard): `{"ok": true, "status": 200,
"missing": [], "durationMs": 36}` —
`evidence/runs/day-20-scheduled-pass.json`.

**Controlled failure method:** A one-off run of the same script with a
deliberately unmet assertion (`--expect '00.000 s'`), the same check
logic and the same alert route the workflow uses. (The workflow also
accepts an `expect_marker` input for this, so the controlled failure can
be run on demand without touching the hourly check.)

**Actual failure notification evidence:** Local run 28 Nov 08:21 WIB:
`{"ok": false, "status": 200, "missing": ["00.000 s"], "durationMs":
31}`, exit 1 — `evidence/runs/day-20-controlled-failure.json`. The
alert text the workflow would file as a GitHub Issue is recorded in
`evidence/runs/day-20-failure-alert.json`. The LIVE Issue + failure
email are still pending the Pages enablement + PR merge (see below).

**Restoration state:** The failing expectation was a one-off CLI run,
not a deployed monitor — nothing to disable or remove. The real check
(default markers) passes against the same server in the same minute.
Nothing on the site changed; the check creates no test data.

## First response and notes

**What I would investigate first when this alert fires, and why:**
open the Pages URL and check whether it is down vs. wrong content —
that splits the problem in two. If it is down: check GitHub Pages
status, then the last Pages deploy on main. If it loads but the markers
are wrong: re-run `npm run demo` locally and diff the fresh
`index.html` against the deployed copy (a stale deploy means the newest
merge is the first suspect); then check `apps/f1-telemetry/data.json`
and the last CI run. The dashboard only changes when a merge deploys,
so the newest merge is the first suspect either way.

**Optional: Qodo-reviewed PR for check-as-code:** PR pending (see "If
blocked"). The check ships with 7 tests (`scripts/synthetic-check.test.js`,
fail-before/pass-after) and the full local gate is green (`npm test`
77/77, `npm run verify`).

**If blocked:** The demo dashboard has NO public deployment yet — no
GitHub Pages, no hosting config anywhere in the repo. The check script,
its tests, and the hourly workflow are built and proven locally against
the real generated dashboard served over HTTP, but the live Pages URL,
the hourly runs on GitHub, and the live Issue + email alert need two
user approvals first: (a) enable GitHub Pages on
`opelphantom96/agent-factory`, (b) approve the workflow design (hourly
schedule, Issue + failure-email alert route). Nothing is pushed yet —
branch `day-20-synthetic-check`, local commit only. Once approved: push,
open the PR for Qodo review, merge, confirm the first hourly pass and
the controlled-failure alert live, then post this comment.

**Assistance:** The factory's own pipeline (ticket T-013) + the daily
email watch wrote the check, its tests, and the workflow; no other
tools.
