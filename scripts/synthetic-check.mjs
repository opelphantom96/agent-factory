// Scheduled synthetic check for the deployed F1 telemetry dashboard
// (Day 20, T-013). Zero dependencies; Node 20+ (global fetch).
//
// What it checks — a MEANINGFUL assertion, not a homepage HTTP 200 ping:
// the deployed dashboard page must return HTTP 200 AND contain the exact
// content markers of a real rendered lap (title, lap time, top speed,
// sample count, lap length). A deploy that serves the wrong page, a stale
// build, or an empty shell fails even though it answers 200.
//
// Usage:
//   node scripts/synthetic-check.mjs --url <url> [--expect <marker> ...]
//       [--timeout-ms <n>] [--out <path>]
//   SYNTHETIC_CHECK_URL / SYNTHETIC_CHECK_EXPECT (comma-separated) also work.
// Exit 0 on pass, 1 on any failure. Always prints one JSON result object;
// --out writes the same object to a file (evidence).
//
// Defaults target the GitHub Pages deployment of this repo (pending the
// Pages enablement decision — see day20/day20-plan.md). The URL and the
// markers are overridable so the same script checks a staging/preview URL
// or proves a controlled failure with a deliberately unmet marker.
import { writeFileSync } from 'node:fs';

export const DEFAULT_URL =
  'https://opelphantom96.github.io/agent-factory/apps/f1-telemetry/';

export const DEFAULT_MARKERS = [
  'F1 Telemetry — Harbour Ring, Lap 12',
  '98.891 s',
  '328.3 km/h',
  '542 samples',
  '5,412 m',
];

/**
 * Check a body for the required markers. Pure function, unit-tested.
 * @returns {{ ok: boolean, missing: string[] }}
 */
export function assertMarkers(body, markers) {
  const missing = markers.filter((m) => !body.includes(m));
  return { ok: missing.length === 0, missing };
}

/**
 * Fetch `url` and assert the dashboard markers. Never throws on a failed
 * fetch or a bad status — it returns a failure result instead, so the
 * scheduled workflow can record the alert from the result object.
 * @returns {Promise<{ ok: boolean, url: string, status: number|null,
 *   missing: string[], checkedAt: string, durationMs: number,
 *   error?: string }>}
 */
export async function checkUrl(url, markers, { timeoutMs = 15000 } = {}) {
  const started = Date.now();
  const checkedAt = new Date().toISOString();
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
    const body = await res.text();
    const { ok, missing } = assertMarkers(body, markers);
    return {
      ok: ok && res.status === 200,
      url,
      status: res.status,
      missing: res.status === 200 ? missing : markers,
      checkedAt,
      durationMs: Date.now() - started,
    };
  } catch (err) {
    return {
      ok: false,
      url,
      status: null,
      missing: markers,
      checkedAt,
      durationMs: Date.now() - started,
      error: String(err?.message ?? err),
    };
  }
}

function parseArgs(argv) {
  const out = { url: null, expect: [], timeoutMs: 15000, outPath: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--url') out.url = argv[++i];
    else if (a === '--expect') out.expect.push(argv[++i]);
    else if (a === '--timeout-ms') out.timeoutMs = Number(argv[++i]);
    else if (a === '--out') out.outPath = argv[++i];
    else if (a === '--help' || a === '-h') {
      console.log(
        'Usage: node scripts/synthetic-check.mjs [--url <url>] [--expect <marker> ...] [--timeout-ms <n>] [--out <path>]\n' +
          `Defaults: --url ${DEFAULT_URL}\n` +
          `Markers: ${DEFAULT_MARKERS.join(' | ')}`,
      );
      process.exit(0);
    } else {
      throw new Error(`unknown argument: ${a}`);
    }
  }
  return out;
}

// Only run the CLI when this file is executed directly, so tests can
// import checkUrl / assertMarkers without exiting the process.
if (process.argv[1] === new URL(import.meta.url).pathname) {
  const args = parseArgs(process.argv.slice(2));
  const url =
    args.url ?? process.env.SYNTHETIC_CHECK_URL ?? DEFAULT_URL;
  const markers =
    args.expect.length > 0
      ? args.expect
      : (process.env.SYNTHETIC_CHECK_EXPECT?.split(',').filter(Boolean) ??
        DEFAULT_MARKERS);
  const result = await checkUrl(url, markers, { timeoutMs: args.timeoutMs });
  const json = JSON.stringify(result, null, 2);
  console.log(json);
  if (args.outPath) writeFileSync(args.outPath, json + '\n');
  process.exit(result.ok ? 0 : 1);
}
