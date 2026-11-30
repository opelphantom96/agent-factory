// Change script for ticket T-014 (final challenge: fastest-sector highlight).
// Usage: node tickets/changes/t-014-fastest-sector.mjs <repo-root>
// Idempotent: exits 0 without changes if the feature and test already exist.
//
// Appends a fastest-sector feature to src/demo/features.js (same pattern as
// the DRS/braking-zones features) and writes its test. The fastest sector
// is the minimum of the 3 sector times from sectorTimes(); ties go to the
// earliest sector.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const root = process.argv[2];
if (!root) { console.error('usage: t-014-fastest-sector.mjs <repo-root>'); process.exit(2); }

const FEATURE_CODE = `
export function fastestSector(samples) {
  // The fastest of the lap's 3 sectors (same 0-1804 / 1804-3608 /
  // 3608-5412 m split as sectorTimes). Ties go to the earliest sector.
  const times = sectorTimes(samples);
  let best = 0;
  for (let s = 1; s < 3; s++) {
    if (times[s] < times[best]) best = s;
  }
  return { sector: best + 1, timeS: times[best] };
}

FEATURES.push({
  id: 'fastest-sector',
  title: 'Fastest sector',
  render(ctx) {
    const times = sectorTimes(ctx.samples);
    const best = fastestSector(ctx.samples);
    const parts = times.map(function (t, i) {
      const label = 'S' + (i + 1) + ' ' + t.toFixed(3) + ' s';
      return i === best.sector - 1 ? '<strong>' + label + ' ★</strong>' : label;
    }).join(' · ');
    const html = '<section><h2>Fastest sector</h2><p>Sector ' + best.sector
      + ' was the fastest part of the lap: <strong>' + best.timeS.toFixed(3)
      + ' s</strong> (' + parts + ').</p></section>';
    return { htmlExtra: html };
  },
});
`;

const TEST_SRC = `import test from 'node:test';
import assert from 'node:assert/strict';
import { generateLap } from './telemetry.js';
import { FEATURES, sectorTimes, fastestSector } from './features.js';

function syntheticLap(speeds) {
  // 542 samples, 10 m apart; speeds[0..2] = km/h per sector
  // (sectors: 0-1804, 1804-3608, 3608-5412 m).
  const samples = [];
  for (let d = 0; d <= 5410; d += 10) {
    const s = d >= 3608 ? 2 : (d >= 1804 ? 1 : 0);
    samples.push({ distance: d, speed: speeds[s], throttle: 100, brake: 0, gear: 7 });
  }
  return samples;
}

test('fastestSector picks the fastest sector on synthetic samples', () => {
  // Sector 2 at 300 km/h is much faster than sector 1 (100) and 3 (150).
  const best = fastestSector(syntheticLap([100, 300, 150]));
  assert.equal(best.sector, 2, 'sector 2 should be fastest');
  // 180 samples x 10 m / (300 km/h) = 180 x 0.12 s = 21.6 s.
  assert.ok(Math.abs(best.timeS - 21.6) < 0.01, 'expected ~21.6 s, got ' + best.timeS);
});

test('fastestSector matches the minimum of sectorTimes on the real lap', () => {
  const { samples } = generateLap(42);
  const times = sectorTimes(samples);
  const best = fastestSector(samples);
  assert.ok(best.sector >= 1 && best.sector <= 3, 'sector must be 1-3');
  assert.ok(best.timeS > 0, 'fastest sector time must be positive');
  assert.equal(best.timeS, Math.min(...times), 'time must be the minimum sector time');
  assert.equal(times[best.sector - 1], best.timeS, 'sector index must match the minimum');
});

test('fastestSector breaks ties towards the earliest sector', () => {
  // Sectors 1 and 2 at the same speed tie; sector 3 is slower.
  const best = fastestSector(syntheticLap([200, 200, 150]));
  assert.equal(best.sector, 1, 'a tie goes to the earliest sector');
  assert.ok(Math.abs(best.timeS - 32.4) < 0.01, 'expected ~32.4 s, got ' + best.timeS);
});

test('fastest-sector feature renders a section naming the fastest sector', () => {
  const lap = generateLap(42);
  const feature = FEATURES.find((f) => f.id === 'fastest-sector');
  assert.ok(feature, 'feature not registered');
  const out = feature.render({ samples: lap.samples, stats: lap.stats, lap, xFor: (d) => d, yForSpeed: (v) => v });
  const best = fastestSector(lap.samples);
  assert.match(out.htmlExtra, /Fastest sector/);
  assert.match(out.htmlExtra, new RegExp('Sector ' + best.sector));
  assert.match(out.htmlExtra, new RegExp(best.timeS.toFixed(3) + ' s'));
  // All three sector times are listed.
  for (const t of sectorTimes(lap.samples)) {
    assert.ok(out.htmlExtra.includes(t.toFixed(3) + ' s'), 'sector time ' + t.toFixed(3) + ' missing');
  }
});
`;

const featuresPath = join(root, 'src/demo/features.js');
const src = readFileSync(featuresPath, 'utf8');
if (src.includes("id: 'fastest-sector'")) {
  console.log('fastest-sector feature already present, skipping');
} else {
  writeFileSync(featuresPath, src + FEATURE_CODE);
  console.log('added fastest-sector feature to src/demo/features.js');
}

const testPath = join(root, 'src/demo/fastest-sector.test.js');
if (existsSync(testPath)) {
  console.log('src/demo/fastest-sector.test.js already exists, skipping');
} else {
  writeFileSync(testPath, TEST_SRC);
  console.log('wrote src/demo/fastest-sector.test.js');
}
