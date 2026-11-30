// Change script for ticket T-015 (final challenge: README Quickstart fix).
// Usage: node tickets/changes/t-015-readme-quickstart.mjs <repo-root>
// Idempotent: exits 0 without changes if the README/AGENTS.md fixes and
// the T-016 example ticket already exist.
//
// Rewrites the README Quickstart block (runnable example ticket T-016,
// default branch master, demo viewing step, one-shot ticket rule), fixes the
// same stale T-001 example in AGENTS.md Setup, and creates the runnable
// example ticket T-016 (ticket + change script). It does NOT run T-016.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const root = process.argv[2];
if (!root) { console.error('usage: t-015-readme-quickstart.mjs <repo-root>'); process.exit(2); }

function replaceOnce(text, oldStr, newStr, what) {
  if (text.includes(newStr)) return { text, changed: false };
  if (!text.includes(oldStr)) {
    console.error(`anchor not found for ${what}: ${JSON.stringify(oldStr)}`);
    process.exit(2);
  }
  return { text: text.replace(oldStr, newStr), changed: true };
}

// --- README.md ---
const readmePath = join(root, 'README.md');
let readme = readFileSync(readmePath, 'utf8');
let r;

r = replaceOnce(
  readme,
  '## Quickstart\n\n```bash\n',
  '## Quickstart\n\n```bash\ngit clone https://github.com/opelphantom96/agent-factory.git   # default branch: master\ncd agent-factory\n',
  'README clone lines',
);
readme = r.text;
if (r.changed) console.log('README: added clone lines (default branch: master)');

r = replaceOnce(
  readme,
  'npm run demo        # build the dashboard → apps/f1-telemetry/index.html',
  'npm run demo        # build the dashboard → apps/f1-telemetry/index.html\n                    # then open apps/f1-telemetry/index.html in your browser',
  'README demo viewing line',
);
readme = r.text;
if (r.changed) console.log('README: added demo viewing line');

r = replaceOnce(
  readme,
  'node src/factory/index.js run --ticket T-001   # run the factory on a ticket',
  'node src/factory/index.js run --ticket T-016   # run the factory on the example ticket',
  'README example ticket',
);
readme = r.text;
if (r.changed) console.log('README: example ticket T-001 -> T-016');

r = replaceOnce(
  readme,
  'Node 20+ required. No dependencies to install.',
  'Node 20+ required. No dependencies to install.\n\nT-016 is the runnable example ticket (status "ready"): the factory adds a\nsmall "Gear changes" section to the dashboard, runs the tests, and approves\nthe change. Tickets are one-shot — once a ticket has run, its status becomes\n"done". Running a done ticket (for example T-001, which is already done)\nfails the spec gate and the factory escalates by design; that is not a broken\nfactory. To run the factory again, create a new ticket — see tickets/ for the\nformat (goal, acceptance criteria, change script, test).',
  'README one-shot note',
);
readme = r.text;
if (r.changed) console.log('README: added one-shot ticket note');

writeFileSync(readmePath, readme);

// --- AGENTS.md (same stale T-001 example in Setup) ---
const agentsPath = join(root, 'AGENTS.md');
let agents = readFileSync(agentsPath, 'utf8');
r = replaceOnce(
  agents,
  '`node src/factory/index.js run --ticket T-001`',
  '`node src/factory/index.js run --ticket T-016` (the runnable example ticket)',
  'AGENTS.md example ticket',
);
agents = r.text;
if (r.changed) console.log('AGENTS.md: example ticket T-001 -> T-016');
writeFileSync(agentsPath, agents);

// --- Example ticket T-016 (ticket + change script) ---
const t016 = {
  acceptance: [
    'gearChanges(samples) returns the number of gear shifts in the lap (samples where gear differs from the previous sample)',
    "Dashboard shows a 'Gear changes' section naming the count for the lap",
    'New tests in src/demo/gear-changes.test.js pass (synthetic gear sequence, real-lap cross-check, render output)',
    'Full verify suite green (npm test + npm run verify); no gate weakened; zero new dependencies',
  ],
  change: 'tickets/changes/t-016-gear-changes.mjs',
  files: ['src/demo/features.js'],
  goal: 'Example ticket for the README Quickstart (status ready): show the number of gear changes on the F1 dashboard. The dashboard charts gear over the lap but never says how many times the driver shifted. Add a small \'Gear changes\' section with the count for the lap.',
  id: 'T-016',
  status: 'ready',
  tests: ['src/demo/gear-changes.test.js'],
  title: 'Show the number of gear changes on the dashboard',
};

const t016Path = join(root, 'tickets', 'T-016-gear-changes.json');
if (existsSync(t016Path)) {
  console.log('tickets/T-016-gear-changes.json already exists, skipping');
} else {
  writeFileSync(t016Path, JSON.stringify(t016, null, 2) + '\n');
  console.log('wrote tickets/T-016-gear-changes.json');
}

const T016_SCRIPT = `// Change script for ticket T-016 (README Quickstart example ticket).
// Usage: node tickets/changes/t-016-gear-changes.mjs <repo-root>
// Idempotent: exits 0 without changes if the feature and test already exist.
//
// Appends a gear-changes feature to src/demo/features.js (same pattern as
// the DRS/braking-zones/fastest-sector features) and writes its test. A
// gear change is a sample whose gear differs from the previous sample's.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const root = process.argv[2];
if (!root) { console.error('usage: t-016-gear-changes.mjs <repo-root>'); process.exit(2); }

const FEATURE_CODE = \`
export function gearChanges(samples) {
  // Number of gear shifts in the lap: count samples where the gear
  // differs from the previous sample's gear.
  let changes = 0;
  for (let i = 1; i < samples.length; i++) {
    if (samples[i].gear !== samples[i - 1].gear) changes++;
  }
  return changes;
}

FEATURES.push({
  id: 'gear-changes',
  title: 'Gear changes',
  render(ctx) {
    const n = gearChanges(ctx.samples);
    const html = '<section><h2>Gear changes</h2><p>' + n
      + ' gear changes during the lap.</p></section>';
    return { htmlExtra: html };
  },
});
\`;

const TEST_SRC = \`import test from 'node:test';
import assert from 'node:assert/strict';
import { generateLap } from './telemetry.js';
import { FEATURES, gearChanges } from './features.js';

function gearSequence(gears) {
  // One sample per gear value; a change is counted when the gear differs
  // from the previous sample's gear.
  return gears.map((gear, i) => ({ distance: i * 10, speed: 200, throttle: 100, brake: 0, gear }));
}

test('gearChanges counts shifts in a synthetic gear sequence', () => {
  assert.equal(gearChanges(gearSequence([1, 1, 2, 2, 3, 2])), 3, '1->2, 2->3, 3->2 = 3 changes');
  assert.equal(gearChanges(gearSequence([7])), 0, 'a single sample has no changes');
  assert.equal(gearChanges(gearSequence([1, 2, 3, 4, 5, 6, 7, 8])), 7, 'every step up is a change');
});

test('gearChanges matches an independent count on the real lap', () => {
  const { samples } = generateLap(42);
  let expected = 0;
  for (let i = 1; i < samples.length; i++) {
    if (samples[i].gear !== samples[i - 1].gear) expected++;
  }
  assert.ok(expected > 0, 'the real lap should have gear changes');
  assert.equal(gearChanges(samples), expected, 'count must match the independent count');
});

test('gear-changes feature renders a section with the count', () => {
  const lap = generateLap(42);
  const feature = FEATURES.find((f) => f.id === 'gear-changes');
  assert.ok(feature, 'feature not registered');
  const out = feature.render({ samples: lap.samples, stats: lap.stats, lap, xFor: (d) => d, yForSpeed: (v) => v });
  const n = gearChanges(lap.samples);
  assert.match(out.htmlExtra, /Gear changes/);
  assert.ok(out.htmlExtra.includes(String(n)), 'count ' + n + ' missing from render output');
});
\`;

const featuresPath = join(root, 'src/demo/features.js');
const src = readFileSync(featuresPath, 'utf8');
if (src.includes("id: 'gear-changes'")) {
  console.log('gear-changes feature already present, skipping');
} else {
  writeFileSync(featuresPath, src + FEATURE_CODE);
  console.log('added gear-changes feature to src/demo/features.js');
}

const testPath = join(root, 'src/demo/gear-changes.test.js');
if (existsSync(testPath)) {
  console.log('src/demo/gear-changes.test.js already exists, skipping');
} else {
  writeFileSync(testPath, TEST_SRC);
  console.log('wrote src/demo/gear-changes.test.js');
}
`;

const t016ScriptPath = join(root, 'tickets', 'changes', 't-016-gear-changes.mjs');
if (existsSync(t016ScriptPath)) {
  console.log('tickets/changes/t-016-gear-changes.mjs already exists, skipping');
} else {
  writeFileSync(t016ScriptPath, T016_SCRIPT);
  console.log('wrote tickets/changes/t-016-gear-changes.mjs');
}
