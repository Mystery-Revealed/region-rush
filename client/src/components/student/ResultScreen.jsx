// ResultScreen.jsx — the rush wraps up in ONE beat (no finale card): the tier
// title + closer, the accuracy block (the score the teacher sees), and the
// debrief that ties the four regions together. Accuracy = correct ÷ 12, from the
// server. Master Mapmaker (≥75%) / Trail Scout (42–74%) / Compass in Hand (<42%).

const TIER_CLASS = { master: 'win', scout: 'mid', compass: 'low' };
const TIER_EMOJI = { master: '🗺️', scout: '🧭', compass: '🌟' };

export default function ResultScreen({ state, dispatch }) {
  const end = state.matchEnd;
  const you = end.you;
  const ending = you.ending;
  const tier = TIER_CLASS[ending.key] || 'mid';

  return (
    <div className="card result-screen">
      <div className="result-badge" aria-hidden="true">{TIER_EMOJI[ending.key] || '🧭'}</div>
      <h1 className={`result-headline ${tier}`}>{ending.title}</h1>

      <div className="ending-block">
        <p>{ending.text}</p>
      </div>

      <div className="accuracy-block">
        <div className="accuracy-number">{you.accuracy}%</div>
        <div>
          <b>Your accuracy — the score your teacher sees.</b>
          <p>
            {you.correct} of {you.total} tiles landed in the right region. Streaks and
            speed were the sizzle; this number is the steak.
          </p>
        </div>
      </div>

      <div className="debrief">
        <h3>One Texas, four faces</h3>
        <p>{you.debrief}</p>
      </div>

      <div className="btn-col">
        <button className="btn big" onClick={() => dispatch({ type: 'play-again' })}>
          Play again
        </button>
      </div>
    </div>
  );
}
