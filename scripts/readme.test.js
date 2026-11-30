// Test for ticket T-015: the README Quickstart must be followable by a
// newcomer — the example ticket must be runnable, the default branch named,
// the demo viewing step stated, and the one-shot ticket rule explained.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const README = readFileSync(join(ROOT, 'README.md'), 'utf8');

function quickstartBlock() {
  const start = README.indexOf('## Quickstart');
  const end = README.indexOf('\n## ', start + 1);
  return README.slice(start, end === -1 ? undefined : end);
}

function quickstartTicketId() {
  const m = quickstartBlock().match(/run --ticket (T-\d+)/);
  assert.ok(m, 'Quickstart must show a `run --ticket <id>` example');
  return m[1];
}

function ticketStatus(id) {
  const file = readdirSync(join(ROOT, 'tickets'))
    .find((f) => f === `${id}.json` || f.startsWith(`${id}-`));
  assert.ok(file, `ticket ${id} not found in tickets/`);
  return JSON.parse(readFileSync(join(ROOT, 'tickets', file), 'utf8')).status;
}

test('Quickstart example ticket is runnable (status ready)', () => {
  const id = quickstartTicketId();
  assert.equal(
    ticketStatus(id),
    'ready',
    `example ticket ${id} must be "ready" so a newcomer gets a green run, not an escalate`,
  );
});

test('README names the default branch (master)', () => {
  assert.match(README, /default branch:?\s*master/i, 'README must name the default branch');
});

test('Quickstart says how to view the demo in a browser', () => {
  const block = quickstartBlock();
  assert.ok(block.includes('apps/f1-telemetry/index.html'), 'Quickstart must mention the generated dashboard path');
  assert.match(block, /browser/i, 'Quickstart must say to open the dashboard in a browser');
});

test('README explains the one-shot ticket rule (done ticket escalates by design)', () => {
  assert.match(README, /one-shot/i, 'README must explain tickets are one-shot');
  assert.match(README, /escalates by design/i, 'README must say a done ticket escalates by design');
});
