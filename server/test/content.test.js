// content.test.js — sanity + balance checks on the Region Rush drag pool and
// the four-region map quiz it powers.
import test from 'node:test';
import assert from 'node:assert/strict';
import game, {
  BANK, REGIONS, FLASH_CARDS, CATEGORIES, endingFor, ENDINGS, expandItem,
} from '../src/games/regionRush.js';

const CATEGORY_KEYS = Object.keys(CATEGORIES); // canonical region order
const REGION_KEYS = REGIONS.map((r) => r.key);
const ICONS = new Set(['peak', 'city', 'canyon', 'river', 'coast', 'fact']);

test('the four regions are in the fixed canonical order the map depends on', () => {
  assert.deepEqual(REGION_KEYS, ['mountains_basins', 'great_plains', 'north_central_plains', 'coastal_plains']);
  assert.deepEqual(CATEGORY_KEYS, REGION_KEYS, 'category keys match region order');
  assert.equal(game.sides.length, 1, 'a single class group');
  assert.equal(game.sides[0], 'explorer', 'everyone rushes the same map');
  assert.equal(game.totalActions, 12, '12 graded drops');
  assert.equal(game.chapterCount, 3, 'three rounds');
});

test('the bank has 28 items; each has 4 region choices, exactly one correct, shared feedback', () => {
  assert.equal(BANK.length, 28, `bank size ${BANK.length} (want 28)`);
  const ids = new Set();
  for (const q of BANK) {
    assert.ok(!ids.has(q.id), `duplicate id ${q.id}`);
    ids.add(q.id);
    assert.ok(REGION_KEYS.includes(q.category), `${q.id} has a valid region category`);
    assert.ok(ICONS.has(q.icon), `${q.id} has a valid icon tag (${q.icon})`);
    assert.ok(q.prompt?.length > 1, `${q.id} has a label`);

    // All four regions appear as choices, in canonical order.
    assert.equal(q.choices.length, 4, `${q.id} has 4 choices`);
    assert.deepEqual(q.choices.map((c) => c.label), REGIONS.map((r) => r.name),
      `${q.id} choices are the four regions in canonical order`);

    // Exactly one correct, at the canonical index of the item's region.
    const correct = q.choices.filter((c) => c.correct);
    assert.equal(correct.length, 1, `${q.id} has exactly one correct choice`);
    const correctIdx = q.choices.findIndex((c) => c.correct);
    assert.equal(correctIdx, REGION_KEYS.indexOf(q.category), `${q.id} correct choice sits at its region's slot`);

    // The one teaching line is shared by ALL four choices (shown after every drop).
    const fb = q.choices[0].feedback;
    assert.ok(fb?.length > 10, `${q.id} has a teaching line`);
    for (const c of q.choices) assert.equal(c.feedback, fb, `${q.id} all choices share the feedback line`);
  }
});

test('every region has at least 3 items so each match can draw a balanced 3-per-region', () => {
  const counts = Object.fromEntries(REGION_KEYS.map((k) => [k, 0]));
  for (const q of BANK) counts[q.category]++;
  const perRegion = game.totalActions / REGION_KEYS.length; // 12 / 4 = 3
  for (const k of REGION_KEYS) {
    assert.ok(counts[k] >= perRegion, `${k} has ${counts[k]} (want >= ${perRegion})`);
  }
  // Pool shape: 7 / 6 / 7 / 8 (Dallas moved Coastal -> North Central 2026-12-19).
  assert.deepEqual(REGION_KEYS.map((k) => counts[k]), [7, 6, 7, 8]);
});

test('expandItem shares one feedback line across all four regions', () => {
  const q = expandItem({ id: 'x', category: 'great_plains', icon: 'city', item: 'Testville', feedback: 'A teaching line about Testville.' });
  assert.equal(q.choices.length, 4);
  assert.equal(q.choices.filter((c) => c.correct).length, 1);
  assert.ok(q.choices.find((c) => c.label === 'Great Plains').correct);
  assert.ok(new Set(q.choices.map((c) => c.feedback)).size === 1, 'one shared feedback line');
});

test('three flash cards, each a kicker plus a body, no date/waypoint', () => {
  assert.equal(FLASH_CARDS.length, 3, 'three flash cards');
  for (const [i, fc] of FLASH_CARDS.entries()) {
    assert.ok(fc.title?.length > 3, `flash ${i} has a kicker`);
    assert.ok(fc.event?.length > 20, `flash ${i} has a body`);
    assert.equal(fc.date, undefined, `flash ${i} has no date`);
    assert.equal(fc.waypoint, undefined, `flash ${i} has no waypoint`);
  }
});

test('each match serves a region-balanced, interleaved 12, and the mix varies run to run', () => {
  const orders = new Set();
  for (let run = 0; run < 25; run++) {
    const state = game.initMatch();
    const qs = state.sides.explorer.questions;
    assert.equal(qs.length, 12, 'serves 12');
    assert.equal(new Set(qs.map((q) => q.id)).size, 12, 'no repeats in a served set');
    // All four regions represented, three each.
    const counts = Object.fromEntries(REGION_KEYS.map((k) => [k, 0]));
    for (const q of qs) counts[q.category]++;
    for (const k of REGION_KEYS) assert.equal(counts[k], 3, `${k} served 3 times`);
    orders.add(qs.map((q) => q.id).join(','));
  }
  assert.ok(orders.size > 1, 'the served set changes between runs');
});

test('choices never shuffle: currentPrompt always ships the four regions in canonical order', () => {
  for (let run = 0; run < 10; run++) {
    const state = game.initMatch();
    game.chapterEvent(state);
    const prompt = game.currentPrompt(state);
    assert.deepEqual(prompt.choices, REGIONS.map((r) => r.name),
      'choices are the four region names, fixed order, every question');
  }
});

test('currentPrompt withholds the category (it is the answer) and leaks no answer key', () => {
  const state = game.initMatch();
  game.chapterEvent(state);
  const prompt = game.currentPrompt(state);
  assert.equal(prompt.kind, 'decision');
  assert.equal(prompt.category, null, 'category is withheld — it would give away the region');
  assert.ok(prompt.icon, 'the tile icon travels with the prompt');
  assert.ok(prompt.march && prompt.march.serve === 12, 'progress travels with the prompt');
  for (const c of prompt.choices) assert.equal(typeof c, 'string', 'a choice is just a label string');
  // The choices carry no answer key — just label strings.
  const choicesJson = JSON.stringify(prompt.choices);
  assert.ok(!choicesJson.includes('"correct"'), 'no correct flag ships on the choices');
  assert.ok(!choicesJson.includes('"feedback"'), 'no feedback ships on the choices');
});

test('resolve grades a fixed slot and returns the true home for the glide-back flourish', () => {
  const state = game.initMatch();
  const ss = state.sides.explorer;
  const q0 = ss.questions[0];
  const correctIdx = REGION_KEYS.indexOf(q0.category);
  // Drop it on the WRONG region.
  const wrongIdx = (correctIdx + 1) % 4;
  const res = game.resolve(state, 'explorer', { kind: 'decision', choiceIndex: wrongIdx });
  assert.equal(res.verdict, 'wrong');
  assert.equal(res.correct, false);
  assert.equal(res.answerChoiceIndex, correctIdx, 'resolve reveals the correct slot (post-answer)');
  assert.equal(res.answerCategory, q0.category, 'resolve reveals the correct region key');
  assert.ok(res.feedback.length > 10, 'the teaching line comes back');
});

// --- Playthrough helpers (drive the adapter directly, no GameManager) --------

function playRun(pick) {
  const state = game.initMatch();
  for (let step = 0; step < game.totalActions; step++) {
    game.chapterEvent(state);           // idempotent per round; safe to call each step
    const res = game.resolve(state, 'explorer', pick(state));
    assert.ok(!res.error, `step ${step} failed: ${res.error}`);
  }
  return { report: game.report(state), map: state.map };
}

const rightMove = (state) => game.aiMove(state);

function wrongMove(state) {
  const ss = state.sides.explorer;
  const q = ss.questions[ss.cursor];
  const correctIdx = REGION_KEYS.indexOf(q.category);
  return { kind: 'decision', choiceIndex: (correctIdx + 1) % 4 };
}

test('all-right run: 100% accuracy, Master Mapmaker, twelve drops home', () => {
  const { report, map } = playRun(rightMove);
  const you = report.perSide.explorer;
  assert.equal(you.accuracy, 100);
  assert.equal(you.correct, 12);
  assert.equal(you.ending.key, 'master');
  assert.equal(map.march.answered, 12, 'all twelve tiles dropped');
  assert.equal(map.march.correct, 12, 'all twelve right');
  assert.ok(you.debrief.includes('four different stories'), 'the debrief ships');
});

test('all-wrong run: 0% accuracy, Compass in Hand — but all twelve tiles still get placed', () => {
  const { report, map } = playRun(wrongMove);
  const you = report.perSide.explorer;
  assert.equal(you.accuracy, 0);
  assert.equal(you.correct, 0);
  assert.equal(you.ending.key, 'compass');
  assert.equal(map.march.answered, 12, 'every tile was placed');
  assert.equal(map.march.correct, 0, 'but none were right');
});

test('accuracy tiers: master >= 75, scout 42-74, compass < 42', () => {
  assert.equal(endingFor(100).key, 'master');
  assert.equal(endingFor(75).key, 'master');
  assert.equal(endingFor(74).key, 'scout');
  assert.equal(endingFor(42).key, 'scout');
  assert.equal(endingFor(41).key, 'compass');
  assert.equal(endingFor(0).key, 'compass');
  assert.equal(ENDINGS.master.title, 'Master Mapmaker');
});
