// node --experimental-strip-types --test tests/refund.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TABLE_CASES, SAMPLES, routeRules, runRefundRouting } from '../src/components/demo/refundRouting.ts';

function refund(amount, limit, days = 1, refunds = 0) {
  return runRefundRouting({
    ...SAMPLES[0].input,
    order: { amount, days_since_delivery: days },
    customer: { refunds_90d: refunds },
  }, routeRules(limit));
}

test('changing only the limit changes the same eligible order', () => {
  assert.equal(refund('129.00', 100).output.reason, 'amount');
  assert.equal(refund('129.00', 200).code, 'AUTO_REFUND');
  assert.deepEqual(routeRules(), routeRules(200));
});

test('amount and day limits are inclusive', () => {
  for (let limit = 100; limit <= 200; limit++) {
    assert.equal(refund(limit + '.00', limit, 30, 2).code, 'AUTO_REFUND');
    assert.equal(refund(limit + '.01', limit).output.reason, 'amount');
    assert.equal(refund('15', limit, 31).output.reason, 'outside_window');
    assert.equal(refund('15', limit, 31, 3).output.reason, 'repeat_refunds');
  }
});

test('the original table, escalation and intent routes are preserved', () => {
  assert.deepEqual(TABLE_CASES.map(({input}) => runRefundRouting(input).code),
    ['AUTO_REFUND', 'LLM_DRAFT', 'HUMAN_REVIEW', 'HUMAN_REVIEW', 'HUMAN_REVIEW', 'HUMAN_REVIEW']);
  assert.deepEqual(SAMPLES.map(({input}) => runRefundRouting(input).code),
    ['AUTO_REFUND', 'AUTO_REFUND', 'ROUTE_TEAM', 'ESCALATE']);
  assert.equal(runRefundRouting(TABLE_CASES.at(-1).input).output.reason, 'low_confidence');
});
