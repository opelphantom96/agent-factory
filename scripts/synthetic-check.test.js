// Tests for scripts/synthetic-check.mjs (Day 20, T-013).
// Zero dependencies; node:test. A local HTTP server stands in for the
// deployed dashboard so the checker's fetch + assertion logic is proven
// without any network or hosting dependency.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { checkUrl, assertMarkers } from './synthetic-check.mjs';

const DASHBOARD = `<!doctype html><title>F1 Telemetry — Harbour Ring, Lap 12</title>
<p>98.891 s</p><p>328.3 km/h</p><p>542 samples</p><p>5,412 m</p>`;

const MARKERS = [
  'F1 Telemetry — Harbour Ring, Lap 12',
  '98.891 s',
  '328.3 km/h',
  '542 samples',
  '5,412 m',
];

function serve(body, status = 200, contentType = 'text/html') {
  const server = createServer((req, res) => {
    res.writeHead(status, { 'content-type': contentType });
    res.end(body);
  });
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, url: `http://127.0.0.1:${port}/` });
    });
  });
}

test('assertMarkers passes when every marker is present', () => {
  const result = assertMarkers(DASHBOARD, MARKERS);
  assert.equal(result.ok, true);
  assert.deepEqual(result.missing, []);
});

test('assertMarkers reports exactly the missing markers', () => {
  const result = assertMarkers(DASHBOARD, ['98.891 s', '00.000 s', 'missing marker']);
  assert.equal(result.ok, false);
  assert.deepEqual(result.missing, ['00.000 s', 'missing marker']);
});

test('checkUrl passes against a live dashboard page', async () => {
  const { server, url } = await serve(DASHBOARD);
  try {
    const result = await checkUrl(url, MARKERS);
    assert.equal(result.ok, true);
    assert.equal(result.status, 200);
    assert.deepEqual(result.missing, []);
  } finally {
    server.close();
  }
});

test('checkUrl fails on a deliberately unmet assertion (controlled failure)', async () => {
  const { server, url } = await serve(DASHBOARD);
  try {
    const result = await checkUrl(url, ['00.000 s']);
    assert.equal(result.ok, false);
    assert.deepEqual(result.missing, ['00.000 s']);
  } finally {
    server.close();
  }
});

test('checkUrl fails when the page is not the dashboard (wrong content)', async () => {
  const { server, url } = await serve('<h1>Something else entirely</h1>');
  try {
    const result = await checkUrl(url, MARKERS);
    assert.equal(result.ok, false);
    assert.equal(result.missing.length, MARKERS.length);
  } finally {
    server.close();
  }
});

test('checkUrl fails on a non-200 status', async () => {
  const { server, url } = await serve('Not Found', 404, 'text/plain');
  try {
    const result = await checkUrl(url, MARKERS);
    assert.equal(result.ok, false);
    assert.equal(result.status, 404);
  } finally {
    server.close();
  }
});

test('checkUrl fails on an unreachable host instead of throwing', async () => {
  const result = await checkUrl('http://127.0.0.1:1/', MARKERS, { timeoutMs: 1000 });
  assert.equal(result.ok, false);
  assert.match(result.error, /fetch failed|ECONNREFUSED|connect/i);
});
