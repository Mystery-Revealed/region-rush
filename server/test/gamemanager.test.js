// gamemanager.test.js — drives the manager the way socketHandlers does and
// inspects the emit instructions it returns. No sockets involved. Region Rush is
// single-role solo (everyone rushes the same Texas map), so these focus on the
// solo lifecycle and the 12-drop grade.
import test from 'node:test';
import assert from 'node:assert/strict';
import { GameManager } from '../src/GameManager.js';
import game, { REGIONS } from '../src/games/regionRush.js';

const PIN = '4242';
const REGION_KEYS = REGIONS.map((r) => r.key);

function makeSession(manager, { requireApproval = false } = {}) {
  const res = manager.createSession({ pin: PIN, requireApproval });
  assert.ok(res.joinCode, 'session created');
  return res.joinCode;
}

function join(manager, joinCode, nickname, mode = 'solo') {
  const res = manager.joinStudent({ joinCode, nickname, mode });
  assert.ok(!res.error, `join failed: ${res.error}`);
  return res;
}

const eventsOf = (emits, name) => emits.filter((e) => e.event === name);
const studentEvents = (emits, studentId, name) =>
  emits.filter((e) => e.to.type === 'student' && e.to.studentId === studentId && (!name || e.event === name));

function currentQuestion(manager, joinCode, studentId) {
  const session = manager.registry.get(joinCode);
  const student = session.students.get(studentId);
  const match = session.matches.get(student.matchId);
  const ss = match.gameState.sides.explorer;
  return ss.questions[ss.cursor];
}

// Drop the current tile on the RIGHT region.
function dropRight(manager, joinCode, studentId) {
  const q = currentQuestion(manager, joinCode, studentId);
  const choiceIndex = REGION_KEYS.indexOf(q.category);
  return manager.submitMove({ joinCode, studentId, move: { kind: 'decision', choiceIndex } });
}

// Drop the current tile on a WRONG region.
function dropWrong(manager, joinCode, studentId) {
  const q = currentQuestion(manager, joinCode, studentId);
  const correct = REGION_KEYS.indexOf(q.category);
  return manager.submitMove({ joinCode, studentId, move: { kind: 'decision', choiceIndex: (correct + 1) % 4 } });
}

test('createSession rejects a bad PIN', () => {
  const manager = new GameManager();
  assert.equal(manager.createSession({ pin: 'abc' }).error, 'bad_pin');
  assert.equal(manager.createSession({ pin: '12345' }).error, 'bad_pin');
});

test('the default game is Region Rush', () => {
  const manager = new GameManager();
  const joinCode = makeSession(manager);
  assert.equal(manager.registry.get(joinCode).gameId, 'region-rush');
});

test('teacher ops require the right PIN', () => {
  const manager = new GameManager();
  const joinCode = makeSession(manager);
  assert.equal(manager.endSession({ joinCode, pin: '9999' }).error, 'bad_pin');
  assert.equal(manager.setApproval({ joinCode, pin: '0000', requireApproval: false }).error, 'bad_pin');
});

test('solo student starts on join and an all-correct 12-drop run scores 100%', () => {
  const manager = new GameManager();
  const joinCode = makeSession(manager);
  const res = join(manager, joinCode, 'Ana');

  const begin = studentEvents(res.emits, res.studentId, 'match:begin');
  assert.equal(begin.length, 1, 'solo match begins on join');
  assert.equal(begin[0].payload.side, 'explorer');
  assert.equal(begin[0].payload.mode, 'solo');
  assert.equal(begin[0].payload.chapterCount, 3, 'three rounds');
  assert.equal(begin[0].payload.rivalMeters, null, 'single-role solo has no rival');
  assert.ok(begin[0].payload.map.march, 'the progress ships in the map');
  assert.equal(begin[0].payload.map.march.answered, 0, 'no tiles dropped yet');
  assert.equal(studentEvents(res.emits, res.studentId, 'chapter:event').length, 1, 'the first flash card fires');
  assert.equal(studentEvents(res.emits, res.studentId, 'turn:begin').length, 1, 'the first tile is served');

  let last;
  for (let i = 0; i < 12; i++) {
    last = dropRight(manager, joinCode, res.studentId);
    assert.ok(!last.error, `step ${i}: ${last.error}`);
  }
  const end = studentEvents(last.emits, res.studentId, 'match:end');
  assert.equal(end.length, 1, 'match ends after 12 drops');
  assert.equal(end[0].payload.you.accuracy, 100);
  assert.equal(end[0].payload.you.correct, 12);
  assert.equal(end[0].payload.yourSide, 'explorer');
  assert.equal(end[0].payload.you.ending.key, 'master', 'a perfect run is Master Mapmaker');
  assert.equal(end[0].payload.rival, null, 'no rival card in a solo game');

  assert.equal(eventsOf(last.emits, 'student:end').length, 1, 'the teacher gets the end card');
  const roster = manager.roster(manager.registry.get(joinCode));
  assert.equal(roster.students[0].status, 'completed');
  assert.equal(roster.students[0].accuracy, 100);
  assert.equal(roster.classAccuracy.explorer.count, 1, 'one class group: explorer');
  assert.equal(roster.classAccuracy.explorer.average, 100);
});

test('an all-wrong 12-drop run scores 0% and lands Compass in Hand', () => {
  const manager = new GameManager();
  const joinCode = makeSession(manager);
  const res = join(manager, joinCode, 'Bo');
  let last;
  for (let i = 0; i < 12; i++) last = dropWrong(manager, joinCode, res.studentId);
  const end = studentEvents(last.emits, res.studentId, 'match:end')[0];
  assert.equal(end.payload.you.accuracy, 0);
  assert.equal(end.payload.you.correct, 0);
  assert.equal(end.payload.you.ending.key, 'compass');
});

test('a mixed run grades correct ÷ 12 (7 right, 5 wrong -> 58%)', () => {
  const manager = new GameManager();
  const joinCode = makeSession(manager);
  const res = join(manager, joinCode, 'Cy');
  let last;
  for (let i = 0; i < 12; i++) {
    last = (i < 7)
      ? dropRight(manager, joinCode, res.studentId)
      : dropWrong(manager, joinCode, res.studentId);
    assert.ok(!last.error, `step ${i}: ${last.error}`);
  }
  const end = studentEvents(last.emits, res.studentId, 'match:end')[0];
  assert.equal(end.payload.you.correct, 7);
  assert.equal(end.payload.you.accuracy, 58, '7/12 = 58.33 -> 58');
  assert.equal(end.payload.you.ending.key, 'scout', 'a middling run is Trail Scout');
});

test('approval gate: solo student waits, then starts on approve', () => {
  const manager = new GameManager();
  const joinCode = makeSession(manager, { requireApproval: true });
  const res = join(manager, joinCode, 'Leo');
  assert.equal(res.approved, false);
  assert.equal(studentEvents(res.emits, res.studentId, 'match:begin').length, 0);

  const ok = manager.approveStudent({ joinCode, pin: PIN, studentId: res.studentId });
  assert.equal(studentEvents(ok.emits, res.studentId, 'join:approved').length, 1);
  assert.equal(studentEvents(ok.emits, res.studentId, 'match:begin').length, 1);
});

test('a wrong-kind move is rejected (all drops are decisions)', () => {
  const manager = new GameManager();
  const joinCode = makeSession(manager);
  const res = join(manager, joinCode, 'Ana');
  const bad = manager.submitMove({ joinCode, studentId: res.studentId, move: { kind: 'map', choiceIndex: 0 } });
  assert.equal(bad.error, 'wrong_step_kind');
});

test('a right drop advances the shared map the client renders, and reveals the true home', () => {
  const manager = new GameManager();
  const joinCode = makeSession(manager);
  const res = join(manager, joinCode, 'Ana');
  const out = dropRight(manager, joinCode, res.studentId);
  const resolution = studentEvents(out.emits, res.studentId, 'turn:resolution')[0];
  assert.ok(resolution, 'a resolution is pushed');
  assert.equal(resolution.payload.verdict, 'right');
  assert.equal(resolution.payload.map.march.answered, 1, 'one tile placed');
  assert.equal(resolution.payload.map.march.correct, 1, 'and it was right');
  assert.ok(REGION_KEYS.includes(resolution.payload.answerCategory), 'the true region ships back');
});

test('rejoin returns a full snapshot of the live tile', () => {
  const manager = new GameManager();
  const joinCode = makeSession(manager);
  const res = join(manager, joinCode, 'Ana');
  dropRight(manager, joinCode, res.studentId); // one placed; the next tile is pending

  manager.markDisconnected({ joinCode, studentId: res.studentId });
  const back = manager.rejoinStudent({ joinCode, studentId: res.studentId });
  assert.ok(!back.error);
  assert.equal(back.sync.screen, 'match');
  assert.equal(back.sync.turn.kind, 'decision');
  assert.equal(back.sync.turn.yourTurn, true);
  assert.ok(back.sync.matchBegin.meta.regions, 'region meta ships with the snapshot');
  assert.equal(back.sync.turn.category, null, 'the answer is still withheld on rejoin');
  assert.ok(Array.isArray(back.sync.turn.choices) && back.sync.turn.choices.length === 4);
});

test('end_session wipes the session from memory', () => {
  const manager = new GameManager();
  const joinCode = makeSession(manager);
  join(manager, joinCode, 'Ana');
  const res = manager.endSession({ joinCode, pin: PIN });
  assert.ok(eventsOf(res.emits, 'session:ended').length >= 2, 'teacher + student notified');
  assert.equal(manager.registry.get(joinCode), undefined);
});

test('students cannot reach teacher data: report requires the PIN', () => {
  const manager = new GameManager();
  const joinCode = makeSession(manager);
  assert.equal(manager.sessionReport({ joinCode, pin: '1111' }).error, 'bad_pin');
  assert.ok(manager.sessionReport({ joinCode, pin: PIN }).report);
});

// REGRESSION: the nickname filter used to substring-match mild words, so
// "Michelle" and "Shelly" tripped 'hell' and "Dickinson" tripped 'dick' — real
// students were told "Please pick a different name" and could not join at all.
test('ordinary student names are not rejected as profanity', () => {
  const manager = new GameManager();
  const joinCode = makeSession(manager);
  for (const name of ['Michelle', 'Shelly', 'Dickinson', 'Cassandra', 'Hellen', 'Damian']) {
    join(manager, joinCode, name); // join() asserts the server accepted it
  }
  // ...while the words the filter exists for are still refused.
  for (const bad of ['shit', 'Dick', 'hell']) {
    assert.throws(() => join(manager, joinCode, bad), /nickname_blocked/, `"${bad}" must still be blocked`);
  }
});
