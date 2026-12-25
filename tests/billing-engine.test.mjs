import test from 'node:test';
import assert from 'node:assert/strict';
import { bill, reconcile, toHundredths } from '../src/scripts/billing-engine.js';
import { billing } from '../src/data/billing-demo.js';
import { readFileSync } from 'node:fs';

const { terms, worked, billed, printed } = billing;

test('el ejemplo separa la hora de más del centavo del total', () => {
  const result = reconcile(worked, billed, printed, terms);
  assert.equal(result.expected.total, 38466);
  assert.equal(result.invoice.total, 39701);
  assert.deepEqual([result.fromHours, result.fromTotal, result.difference], [1235, 1, 1236]);
  assert.deepEqual(result.days, [0, 0, 100, 0, 0]);
});
test('corregidas las horas y el total no queda diferencia', () => {
  assert.equal(reconcile(worked, worked, 38466, terms).difference, 0);
});
test('sin superar el límite no hay segundo tramo', () => {
  assert.equal(bill([3000], terms).lines[1].amount, 0);
  assert.equal(bill([4000], terms).lines[1].hours, 0);
});
test('medio centavo redondea hacia arriba y los decimales no se acumulan', () => {
  assert.equal(bill([50], { limit: 4000, base: 1, extra: 1 }).total, 1);
  assert.equal(toHundredths('1.15'), 115);
});
