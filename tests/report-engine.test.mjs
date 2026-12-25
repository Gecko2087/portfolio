import test from 'node:test';
import assert from 'node:assert/strict';
import { buildReport, deliver, parseNumber, toCsv, LIMITS } from '../src/scripts/report-engine.js';
import { demo, period, scenarios } from '../src/data/report-demo.js';

const { headers, texts } = demo.es;
const run = (name, change = {}) => buildReport({ period, headers, texts: { ...scenarios[name](texts), ...change } });

test('clean files: totals per agent and balanced count', () => {
  const report = run('clean');
  assert.deepEqual(report.blockers, []);
  assert.deepEqual(report.totals, { read: 12, used: 12, duplicates: 0, rejected: 0 });
  assert.deepEqual(report.table.find(row => row.agent === 'Sol'), { agent: 'Sol', hours: 6, calls: 2, minutes: 11.5, sales: 2, amount: 1490.5 });
});
test('ES and EN files produce the same table', () => {
  assert.deepEqual(buildReport({ period, ...demo.en }).table, run('clean').table);
});
test('a missing source holds the report and never calls send', () => {
  const report = run('missing');
  assert.deepEqual(report.blockers, [{ code: 'MISSING', kind: 'sales' }]);
  assert.equal(deliver(report, new Map(), () => assert.fail('sent')).status, 'held');
});
test('a header with no rows counts as missing', () => {
  assert.equal(run('clean', { calls: headers.calls }).blockers[0].code, 'MISSING');
});
test('identical duplicates are dropped and do not change the result', () => {
  const report = run('duplicate');
  assert.deepEqual(report.totals, { read: 14, used: 12, duplicates: 2, rejected: 0 });
  assert.equal(report.fingerprint, run('clean').fingerprint);
});
test('same id with different data is held for a person', () => {
  const report = run('conflict');
  assert.equal(report.blockers[0].code, 'CONFLICT');
  assert.equal(report.blockers[0].line, 5);
  assert.equal(deliver(report, new Map()).status, 'held');
});
test('wrong period, bad number, bad columns and unknown agent are reported', () => {
  const calls = [headers.calls, 'a;2026-11-15;Alex;1', 'b;2026-11-16;Alex;x', 'c;2026-11-16;Alex', 'd;2026-11-16;Nadie;2', ';2026-11-16;Alex;2'].join('\n');
  const report = run('clean', { calls });
  assert.deepEqual(report.blockers.map(item => item.code).sort(), ['COLUMNS', 'EMPTY', 'NO_SHIFT', 'NUMBER', 'PERIOD']);
  assert.ok(report.balanced);
});
test('changed header and oversized file are blocked', () => {
  assert.equal(run('clean', { calls: 'x;y\n1;2' }).blockers[0].code, 'BAD_HEADER');
  assert.equal(run('clean', { calls: headers.calls + '\n' + 'x'.repeat(LIMITS.bytes) }).blockers[0].code, 'TOO_LARGE');
});
test('failed delivery can be retried and is delivered once', () => {
  const ledger = new Map();
  let sent = 0;
  assert.equal(deliver(run('retry'), ledger, () => false).status, 'failed');
  assert.equal(ledger.size, 0);
  assert.equal(deliver(run('retry'), ledger, () => { sent += 1; return true; }).status, 'delivered');
  assert.equal(deliver(run('retry'), ledger, () => { sent += 1; return true; }).status, 'unchanged');
  assert.equal(sent, 1);
});
test('new data for a delivered period becomes version 2', () => {
  const ledger = new Map();
  deliver(run('clean'), ledger);
  const later = run('clean', { calls: texts.calls + '\nC-107;2026-11-16;Alex;2' });
  assert.deepEqual(deliver(later, ledger), { status: 'corrected', version: 2 });
});
test('numbers accept both decimal marks and reject the rest', () => {
  assert.equal(parseNumber('12,5'), 12.5);
  for (const bad of ['', '-1', '1e3', '1.234,5', 'x']) assert.equal(parseNumber(bad), null);
});
test('CSV output quotes cells and neutralizes formulas', () => {
  assert.equal(toCsv(['a'], [['=1+1'], ['x;y'], [3]]), "a\r\n'=1+1\r\n\"x;y\"\r\n3\r\n");
});
