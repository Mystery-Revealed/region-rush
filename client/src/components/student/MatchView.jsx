// MatchView.jsx — the rush. One tile at a time: flash card → hold a tile →
// drop it on a region → teaching feedback. Single-role solo, so it's always your
// turn. The four-region map is always on screen; the action panel swaps between
// the held tile, the between-round flash card, and the drop feedback.
//
// PRIMARY interaction is tap-to-select-then-tap-to-place (works by mouse, touch,
// and keyboard alike): tap the tile to pick it up, then tap the region it belongs
// to. A pointer/touch drag is layered on top as a nice-to-have — but tap always
// works standalone. The 60-second round timer and the 🔥 combo streak are pure
// on-screen energy: they never touch the grade (which is correct ÷ 12, server-side).

import { useEffect, useRef, useState } from 'react';
import { emitAck, errorText } from '../../services/socket.js';
import RegionMap, { TileIcon } from '../shared/RegionMap.jsx';

const ROUND_SECONDS = 60;
const DRAG_THRESHOLD = 8; // px of movement before a press becomes a drag

export default function MatchView({ state, dispatch }) {
  const { match } = state;
  const { begin, eventCard, turn, feedback } = match;
  const meta = begin.meta;
  const regions = meta?.regions || [];
  const march = match.map?.march || { correct: 0, answered: 0, serve: meta?.serve || 12 };

  // The "current round" — race-proof. The server pushes the NEXT round's
  // chapter:event AND its first turn:begin synchronously with the CURRENT
  // round's LAST turn:resolution — it doesn't wait for the student to dismiss
  // anything. So while a round-ending drop's feedback is on screen, eventCard
  // AND turn have BOTH already raced ahead, and preferring either would make
  // the chip (and the round timer's fresh clock) jump one round early. Only
  // feedback.stepIndex is baked into the feedback payload itself and can't
  // race — derive the round from it (same questions-per-round rule the server's
  // chapterOf uses). Once feedback is dismissed, eventCard/turn are exactly
  // what's on screen next, so THEIR chapter is what should show.
  const chapters = meta?.chapters || [];
  const stepsPerChapter = meta?.stepsPerChapter || 2;
  const roundIndexFor = (stepIndex) =>
    Math.min(Math.floor(stepIndex / stepsPerChapter), chapters.length - 1);
  const liveRoundIndex = feedback ? roundIndexFor(feedback.stepIndex)
    : turn?.yourTurn ? roundIndexFor(turn.stepIndex)
    : eventCard ? eventCard.chapter.index
    : null;
  const round = liveRoundIndex != null && chapters[liveRoundIndex]
    ? { index: liveRoundIndex, count: chapters.length, ...chapters[liveRoundIndex] }
    : (eventCard?.chapter || turn?.chapter); // fallback if meta.chapters is ever absent
  const roundIndex = round?.index ?? 0;
  const roundCount = round?.count ?? 3;

  const decisionActive = !!turn?.yourTurn && !feedback && !eventCard;

  // ---- per-tile pick-up state ------------------------------------------------
  const [pickedUp, setPickedUp] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [lastChosen, setLastChosen] = useState(null);
  const stepRef = useRef(-1);
  useEffect(() => {
    if (turn?.stepIndex != null && turn.stepIndex !== stepRef.current) {
      stepRef.current = turn.stepIndex;
      setPickedUp(false);
      setBusy(false);
      setErr('');
    }
  }, [turn?.stepIndex]);

  // ---- combo streak (client-only; resets on a wrong drop) --------------------
  const [streak, setStreak] = useState(0);
  const seenStep = useRef(-1);
  useEffect(() => {
    if (!feedback || feedback.stepIndex === seenStep.current) return;
    seenStep.current = feedback.stepIndex;
    setStreak((s) => (feedback.verdict === 'right' ? s + 1 : 0));
  }, [feedback]);

  // ---- 60-second round timer (cosmetic; never blocks) ------------------------
  const [timeLeft, setTimeLeft] = useState(ROUND_SECONDS);
  useEffect(() => { setTimeLeft(ROUND_SECONDS); }, [roundIndex]); // fresh clock each round
  useEffect(() => {
    if (!decisionActive || timeLeft <= 0) return;
    const t = setTimeout(() => setTimeLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [decisionActive, timeLeft]);
  const timeUp = timeLeft <= 0;

  // ---- placing a tile --------------------------------------------------------
  async function place(regionIndex) {
    if (busy || !decisionActive) return;
    setBusy(true);
    setErr('');
    setLastChosen(regionIndex);
    const res = await emitAck('student:submit_move', { move: { kind: 'decision', choiceIndex: regionIndex } });
    if (!res.ok) { setErr(errorText(res.error)); setBusy(false); setPickedUp(false); }
    // On success the server pushes turn:resolution and the feedback panel takes over.
  }

  const flash = feedback
    ? { chosenIndex: lastChosen, correctIndex: feedback.answerChoiceIndex, verdict: feedback.verdict }
    : null;

  return (
    <div className="match">
      <header className="match-header">
        <div className="side-chip">Rushing the <b>Texas map</b></div>
        <div className="progress-chip" title="Tiles dropped in the right region so far">
          Correct <b>{march.correct}</b><span className="muted"> / {march.serve}</span>
        </div>
        {round && <div className="round-chip">Round {roundIndex + 1} of {roundCount}</div>}
        <div className={`timer-chip ${timeUp ? 'up' : ''}`} title="Just for hustle — the clock never changes your grade">
          {timeUp ? "⏱️ Time's up — grade is safe" : `⏱️ 0:${String(timeLeft).padStart(2, '0')}`}
        </div>
        {streak >= 2 && <div className="streak-chip" aria-live="polite">🔥 Streak ×{streak}!</div>}
      </header>

      <div className="match-body">
        <section className="action-panel" aria-live="polite">
          {feedback ? (
            <FeedbackPanel
              feedback={feedback}
              endOfRound={!!eventCard}
              matchEnded={!!state.matchEnd}
              onContinue={() => dispatch({ type: 'dismiss-feedback' })}
            />
          ) : eventCard ? (
            <FlashCard eventCard={eventCard} roundCount={roundCount} onContinue={() => dispatch({ type: 'dismiss-event' })} />
          ) : decisionActive ? (
            <TileTray
              turn={turn}
              pickedUp={pickedUp}
              busy={busy}
              err={err}
              onToggle={() => setPickedUp((v) => !v)}
              onDragPlace={place}
              setPickedUp={setPickedUp}
            />
          ) : (
            <div className="waiting-panel"><div className="pulse-dot" aria-hidden="true" /><p>Shuffling tiles…</p></div>
          )}
        </section>

        <section className="map-panel">
          <div className="map-frame">
            <RegionMap
              regions={regions}
              armed={pickedUp && decisionActive}
              disabled={busy}
              flash={flash}
              timeUp={timeUp && decisionActive}
              onPlace={place}
            />
          </div>
          <p className="map-hint muted" aria-hidden="true">
            {feedback ? '' : pickedUp ? 'Now tap the region where it belongs.' : 'Pick up a tile, then tap its region.'}
          </p>
        </section>
      </div>
    </div>
  );
}

/* -------- the held tile (tap to pick up, tap a region to drop) -------- */

function TileTray({ turn, pickedUp, busy, err, onToggle, onDragPlace, setPickedUp }) {
  // Optional pointer-drag: a press that moves past a threshold becomes a drag; on
  // release we hit-test the region under the pointer. A plain tap falls through
  // to onToggle (pick up / put down). Tap-to-place never depends on this.
  const [ghost, setGhost] = useState(null); // { x, y } while dragging
  const drag = useRef({ active: false, moved: false, startX: 0, startY: 0 });

  const onPointerDown = (e) => {
    if (busy) return;
    drag.current = { active: true, moved: false, startX: e.clientX, startY: e.clientY };
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* ignore */ }
  };
  const onPointerMove = (e) => {
    const d = drag.current;
    if (!d.active) return;
    if (!d.moved && Math.hypot(e.clientX - d.startX, e.clientY - d.startY) > DRAG_THRESHOLD) {
      d.moved = true;
      setPickedUp(true); // picking a tile up by dragging arms the map
    }
    if (d.moved) setGhost({ x: e.clientX, y: e.clientY });
  };
  const endDrag = (e) => {
    const d = drag.current;
    if (!d.active) return;
    drag.current = { ...d, active: false };
    setGhost(null);
    if (!d.moved) return; // a tap — let the click handler toggle pick-up
    const el = document.elementFromPoint(e.clientX, e.clientY);
    const hit = el && el.closest && el.closest('[data-ri]');
    if (hit) onDragPlace(Number(hit.getAttribute('data-ri')));
  };

  // Suppress the click that follows a real drag (so it doesn't toggle pick-up back).
  const onClick = () => { if (!drag.current.moved) onToggle(); };

  return (
    <div className="tile-tray">
      <div className="tray-label">{pickedUp ? 'Tile in hand — drop it on the map' : 'Your tile'}</div>
      <button
        type="button"
        className={`tile ${pickedUp ? 'picked' : ''} icon-${turn.icon || 'fact'}`}
        disabled={busy}
        aria-pressed={pickedUp}
        aria-label={`Tile: ${turn.prompt}. ${pickedUp ? 'Picked up — now choose its region.' : 'Tap to pick it up.'}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onClick={onClick}
      >
        <span className="tile-ic" aria-hidden="true"><TileIcon icon={turn.icon} /></span>
        <span className="tile-label">{turn.prompt}</span>
      </button>

      <p className="tray-instruction">
        {pickedUp
          ? '2. Now tap the region on the map where it belongs.'
          : '1. Tap the tile above to pick it up.'}
      </p>
      {turn.hint && <p className="hint">💡 {turn.hint}</p>}
      <p className="err" role="alert">{err}</p>

      {ghost && (
        <div className="drag-ghost" style={{ left: ghost.x, top: ghost.y }} aria-hidden="true">
          <span className="tile-ic"><TileIcon icon={turn.icon} /></span>
          <span className="tile-label">{turn.prompt}</span>
        </div>
      )}
    </div>
  );
}

/* -------- between-round flash card -------- */

function FlashCard({ eventCard, roundCount, onContinue }) {
  const ch = eventCard.chapter;
  return (
    <div className="flash-card">
      <div className="event-kicker">Round {ch.index + 1} of {roundCount}</div>
      <h2>{ch.title}</h2>
      <p className="event-text">{eventCard.text}</p>
      <button className="btn big" onClick={onContinue}>
        {ch.index === 0 ? 'Start the rush!' : 'Rush on!'}
      </button>
    </div>
  );
}

/* -------- drop feedback -------- */

const VERDICT_UI = {
  right: { label: "Right! It's home", className: 'right', icon: '✓' },
  wrong: { label: 'Not quite — watch it glide home', className: 'wrong', icon: '✗' },
};

function FeedbackPanel({ feedback, endOfRound, matchEnded, onContinue }) {
  const v = VERDICT_UI[feedback.verdict] || VERDICT_UI.wrong;
  const label = matchEnded ? 'See how your rush went' : endOfRound ? 'See the flash card' : 'Next tile';
  return (
    <div className="feedback-panel">
      <div className={`verdict-badge ${v.className}`}>
        <span aria-hidden="true">{v.icon}</span> {v.label}
      </div>
      <p className="feedback-text">{feedback.feedback}</p>
      <button className="btn big" onClick={onContinue}>{label}</button>
    </div>
  );
}
