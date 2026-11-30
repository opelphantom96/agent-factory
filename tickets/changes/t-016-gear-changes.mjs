// Change script for ticket T-016 (README Quickstart example ticket).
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

const FEATURE_CODE = `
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
`;

const TEST_SRC = `import test from 'node:test';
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
`;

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
