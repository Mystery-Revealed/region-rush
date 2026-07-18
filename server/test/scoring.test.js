// scoring.test.js — pins the accuracy math (run with `npm test`).
import test from 'node:test';
import assert from 'node:assert/strict';
import { accuracyPercent, pointsEarned, averageAccuracy } from '../src/scoring.js';

test('all right = 100%', () => {
  const actions = Array.from({ length: 12 }, () => ({ verdict: 'right' }));
  assert.equal(accuracyPercent(actions, 12), 100);
});

test('all wrong = 0%', () => {
  const actions = Array.from({ length: 12 }, () => ({ verdict: 'wrong' }));
  assert.equal(accuracyPercent(actions, 12), 0);
});

test('mixed drops: correct math (9 of 12 right = 75%)', () => {
  const actions = [
    ...Array.from({ length: 9 }, () => ({ verdict: 'right' })),
    ...Array.from({ length: 3 }, () => ({ verdict: 'wrong' })),
  ];
  assert.equal(pointsEarned(actions), 9);
  assert.equal(accuracyPercent(actions, 12), 75); // 9/12 = 75%
});

test('rounding: 7 of 12 right = 58%', () => {
  const actions = [
    ...Array.from({ length: 7 }, () => ({ verdict: 'right' })),
    ...Array.from({ length: 5 }, () => ({ verdict: 'wrong' })),
  ];
  assert.equal(accuracyPercent(actions, 12), 58); // 7/12 = 58.33 -> 58
});

test('class average by group', () => {
  assert.equal(averageAccuracy([{ accuracy: 80 }, { accuracy: 90 }, { accuracy: 70 }]), 80);
  assert.equal(averageAccuracy([]), 0);
});
