# Qodo Hackathon — Day 19: What is your factory learning?

**Status: POSTED 26 Nov 2026 20:42 WIB — Discussion #20 comment https://github.com/orgs/qodo-hackathon/discussions/20#discussioncomment-19923449 (verified: content matches this file, DRAFT meta line excluded).**

**⚠️ CORRECTION 27 Nov 08:21 WIB (watch run, verified live): Discussion #20 is the Day 18 discussion — this comment is MISFILED. The Day 19 discussion is #21 (https://github.com/orgs/qodo-hackathon/discussions/21), which has no comment from opelphantom96. Re-post this text to #21 from the user's GitHub account; decide whether to delete the #20 comment.**

- Challenge email: Filip Hric at Qodo, 26 Nov 2026 19:02 WIB
  (Gmail id `1a217bc3653a27e3`) — "Day 19: What is your factory learning?"
- Discussion: https://github.com/orgs/qodo-hackathon/discussions/20
  ("Day 19: What is your factory learning?")
- Repo: https://github.com/opelphantom96/agent-factory (public, personal account)
- Outcome: **COMPLETE.** PR #7 created 26 Nov 19:58 WIB; Qodo reviewed
  it ~20:00 WIB with 4 Medium findings; the fix (commit 71e370b) was
  pushed 20:09 WIB and Qodo marked all 4 findings '✓ Resolved' in its
  own review; PR merged 26 Nov 20:39 WIB (merge commit 1483637, 3
  commits, CI 2/2 green). Question asked and answered from the real
  review records, one evidence-based improvement built and tested
  (70/70, verify green), factory escalated 3× on process grounds
  (2 false positives + 1 already-applied re-run) — human decision
  19:57 WIB: proceed to PR with local approval basis, Qodo review on
  the PR, then merge.

## Question and scope

**Question:** Do Qodo's Reliability findings across PRs #4–#6 point to
one recurring gap, or different problems sharing a category?

**Scope (saved):** repo `opelphantom96/agent-factory`; the 6 real Qodo
findings on PR #4 (Agent Session Review, 24 Nov), PR #5 (20 Nov) and
PR #6 (25 Nov). Excluded: the Day 11 local stand-in reviews (not real
Qodo reviews).

**Honest caveat on Analytics:** Qodo Analytics itself was NOT opened
for this — I have no browser access in this session, and the email
says access for hackathon trial participants is unconfirmed. The
analysis below uses the verbatim local Qodo review records
(`day18/qodo-feedback-pr6.md`, `evidence/runs/T-009-…`,
`T-011-…`, the Day 17 decision record). No Analytics numbers are
claimed here; if Analytics is reachable, the same question should be
re-checked there. Analytics dashboard metrics also exclude local
findings and findings detected after merge, so that slice would not
show everything the factory caught anyway.

## Findings and PRs inspected

| # | PR | Severity | Finding | Outcome |
|---|----|----------|---------|---------|
| 1 | #5 | Medium | Braking zones under-measured by one sample step (`detectBrakingZones`) | Genuine — fixed T-009 |
| 2 | #6 | Medium, Reliability | Red test blocks the verify gate — `detectDrsZones` one-step undercount | Genuine — **same root cause as #1**, fixed T-010 |
| 3 | #5 | Medium | Approval evidence rests on a stub (T-008 record) | Different problem (verdict/evidence process) — fixed T-009 |
| 4 | #5 | High | Failed reviews still appear approved | Different problem (verdict process) — fixed T-011 |
| 5 | #6 | Low, Maintainability | Test comment says DRAFT while the PR is open | Different problem (stale comment) — fixed in T-010 |
| 6 | #4 | Medium | Import/execution-guard risk in `collectJsFiles` (Agent Session Review) | **Counterexample — did NOT reproduce** under any supported invocation (import / direct / absolute path / `npm run verify`). False positive, not a code gap |

**Answer: yes, one recurring gap — but only among the Reliability
detector findings (2 of 2).** Both zone detectors measured a run
first-to-last sample and compared the span against a threshold, so a
run covering exactly the threshold was dropped (50 m read as 40 m in
braking; 250 m read as 240 m in DRS). The other findings are different
problems that happen to share a category label. A failure-case /
boundary check would help: nothing in the factory forced the DRS
detector through the same boundary scrutiny the braking fix had
established — the second detector shipped with the same defect the
first one had just been fixed for.

## Decision — one small change

Added a `span-undercount` **warning** rule to the factory's local
reviewer (`reviewDiff`, `src/factory/review.js`, demo code only):
a detector body that compares a first-to-last span against a number
without adding `SAMPLE_STEP_M` is flagged, so the next detector
written that way is caught at review time instead of shipping.
Warning, not blocker — the pattern is heuristic and a human must
confirm. Ticket T-012, branch `day-19-analytics`, change script
`tickets/changes/t-012-span-undercount-check.mjs` (proven to
reproduce the manual edits byte-for-byte from HEAD in a scratch
worktree, idempotent rerun OK).

**Relevant case tried:** `reviewDiff` on the pre-fix DRS body
(commit `0381cf9`) returns exactly 1 finding — warning
`span-undercount` naming `detectDrsZones`; on the post-fix body
(HEAD) it returns 0 span-undercount findings. The rule would have
caught the T-010 defect at review time.

**Checks:** local `npm test` **70 pass / 0 fail** (48 baseline + 22 new:
11 T-012 + 11 PR #7 follow-up: comment-blindness, parenthesized/named
spans, single-pass extraction), `npm run verify` green, re-verified
26 Nov ~20:10 WIB on the branch after the PR #7 fix. The change script
(`tickets/changes/t-012-span-undercount-check.mjs`) was regenerated to
reproduce the hardened rule byte-for-byte from pre-T-012 HEAD (replay
verified in a scratch worktree, idempotent rerun OK).
`checkSpanUndercount` over all current `src/demo/*.js` files: clean
(both detectors fixed, `sectorTimes` untouched — no false positives on
the existing code). No gate weakened, nothing under `scripts/**`
touched. Qodo review did NOT run at factory time (Qodo CLI 2.7.0
present, but the `qodo review` commands failed in all three factory
runs; approval basis is local checks only, `qodoReviewPending=true`)
— Qodo reviewed PR #7 instead (~20:00 WIB, 4 Medium findings; fix
71e370b pushed 20:09 WIB, Qodo marked all 4 '✓ Resolved', no separate
new review posted (checked until 20:20 WIB), merged 20:39 WIB per the
T-009/T-011 pattern).

## Factory gate — escalated twice (honest record)

The factory run on T-012 escalated **twice**, both times on
false-positive blockers from its own `FORBIDDEN_IN_DIFF` check — and
per AGENTS.md rule 5 (escalate after 2 gate failures) no third run
was attempted at that point; a human decided the next step (see Run 3
below).

- **Run 1** (`evidence/runs/T-012-2026-11-26T12-52-23-981Z.json`):
  `eval-call` + `function-constructor` blockers on
  `src/factory/review.js`. The matches were the reviewer's own
  rule-table messages, which contain the very literals the patterns
  match — not real calls. Fix: reworded the two messages (detection
  regexes untouched), pinned by regression tests.
- **Run 2** (`evidence/runs/T-012-2026-11-26T12-54-08-529Z.json`):
  the same two rule types, this time in the new test file's
  positive-control fixtures (the forbidden text appeared literally
  in the fixtures). Fix applied: the fixtures now build the text at
  runtime so the test file stays clean, with the same assertions —
  detection untouched. Locally verified after the fix (59/59,
  verify green, literal scan clean). Both ESCALATED records stay in
  `evidence/runs/` as history; nothing was edited to make a run
  green.
- **Run 3 — authorized by the human, 26 Nov ~19:57 WIB**
  (`evidence/runs/T-012-2026-11-26T12-57-26-623Z.json`): ticket
  set back to `ready` for the re-run. Verdict ESCALATED again, but
  NOT on a defect: implement changed 0 files because the change was
  already applied (idempotent skip → implement `ok: false`), all
  other stages green (plan review, code review, verify). Qodo CLI
  review failed again at plan + diff stages. Human decision: no
  4th run — it would repeat the same 0-change escalation. Substance
  is complete and locally verified; proceed to PR with local
  approval basis and get Qodo's review on the PR itself (the
  T-009/T-011 pattern), then merge, then post this.

Full record: `day19/day-19-analytics.json` + `evidence/runs/T-012-…`.

## What remains unknown

- Whether Qodo Analytics is reachable for trial participants, and
  whether its counts agree with this 6-finding sample.
- Whether Qodo posts a separate fresh review of PR #7 after the merge
  (its first review already marks all 4 findings resolved; no separate
  new review appeared by 20:20 WIB).
- Nothing else on the factory side: run 3 was authorized and
  escalated on already-applied + Qodo-CLI-unavailable; the human
  decision is to proceed to PR (no 4th run).

Status (COMPLETE or INCOMPLETE) and reason: **COMPLETE on substance,
INCOMPLETE on process** — the question is answered from evidence, the
improvement is built, tested and verified locally, PR #7 is merged
(1483637) and this post completes Day 19; but the factory gate
escalated 3× (2 false positives + 1 already-applied re-run), so the
process record is not a clean pass.
