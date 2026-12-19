// RegionMap.jsx — the four-region Texas map that IS the game board (replaces the
// serpentine Board from Statehood Showdown).
//
// GEOMETRY IS SHARED WITH "Read the Map: Four Regions" (the Unit 8 Pattern B
// study app this game is the "warm-up twin" of — spec §3: "reuse the Read the
// Map app's base for visual consistency"). Both apps were built independently
// on 2026-07-18 and initially diverged; this file was reconciled afterward to
// lift Read the Map's polygons VERBATIM (including its own post-deploy
// accuracy audit fixes) so a student recognizes the same region shapes in both
// apps. Source of truth for the geometry: `Read the Map Four Regions App/index.html`
// — if that app's polygons change again, re-lift them here too, don't drift.
//
// Read the Map's documented projection (equirectangular, cosine-corrected for
// ~31°N): lonMin=-106.5, latMax=36.5, scaleY=64, scaleX=scaleY*0.86, originX=52,
// originY=40; x = originX+(lon-lonMin)*scaleX, y = originY+(latMax-lat)*scaleY.
// viewBox 0 0 820 760 (matches Read the Map's, NOT this file's own prior 720×760
// — do not reintroduce the old viewBox, every downstream coordinate assumes 820).
//
// Boundaries encoded (standard TEKS four-region map, audited): Mountains and
// Basins = only the far-west Trans-Pecos corner, west of the Pecos River;
// Great Plains = the Panhandle PLUS the Llano Estacado/Caprock and the Edwards
// Plateau, running south to the Balcones Escarpment (so Lubbock/Amarillo land
// inside it, and Austin sits right at its southern tip — the "Balcones edge"
// feedback line is literally true here); North Central Plains = the Cross
// Timbers band between the Caprock/Balcones line and a line running east of Dallas and Fort Worth, down to Waco;
// Coastal Plains = everything east/south of that to the Gulf and Rio Grande.
// Dallas and Fort Worth (the Metroplex) both sit in the North Central Plains —
// the border was moved east of Dallas on 2026-12-19 to match Texas textbooks
// (it used to put Dallas in the Coastal Plains).
// Re-verified independently with a point-in-polygon check against 15 real
// landmark coordinates (14 direct + Brazos River) before adoption — all pass.
//
// The parchment texture at client/public/assets/images/parchment-texture.jpg
// is the SAME shared asset Read the Map (and Border Dispute Map before it)
// uses — reused directly, not regenerated, per the established "check sibling
// apps before generating new art" practice. Hand-plotted region polygons are
// drawn on top in an ink-line style with hover/armed/verdict states.
//
// INTERACTION: tap-to-select-then-tap-to-place is the PRIMARY interaction, so it
// works identically by mouse, touch, and keyboard. When a tile is "picked up"
// (armed), the four regions become live, focusable drop targets. Tapping/Entering
// a region calls onPlace(regionIndex) — regionIndex is the FIXED canonical index
// (0..3), which the server reads as choiceIndex. Color is never the only signal:
// a placed region also shows a ✓/✗ mark and (on a miss) the true home pulses.

const VIEWBOX = { w: 820, h: 760 };

// Region polygons, in FIXED canonical order (index = choiceIndex the server grades).
// Lifted VERBATIM from Read the Map's audited geometry (see header) — do not
// hand-tweak a vertex here without re-running the point-in-polygon check AND
// updating Read the Map's copy to match, or the two apps will drift again.
const SHAPES = {
  mountains_basins:
    '52,344 52,328 189.6,328 299.7,392 327.2,456 338.2,475.2 272.2,470.1 230.9,504 167.6,484.2',
  great_plains:
    '241.9,40 354.7,40 354.7,168 338.2,264 327.2,328 327.2,340.8 505,340.8 510,388 528,432 485,487 360.2,497 338.2,475.2 327.2,456 299.7,392 189.6,328 241.9,328',
  north_central_plains:
    '354.7,40 409.8,40 409.8,164.2 464.8,180.8 519.8,206.4 558.4,216 602.4,206.4 621.8,209.1 640,277 558.4,340.8 327.2,340.8 327.2,328 338.2,264 354.7,168',
  coastal_plains:
    '621.8,209.1 740,225.6 740,360 756.5,436.8 751,475.2 685,520 602.4,558.4 552.9,628.8 566.6,715.2 437.3,616 360.2,497 485,487 528,432 510,388 505,340.8 558.4,340.8 640,277',
};

// Label anchor + wrapped name lines per region (client-owned — this game always
// shows region names on the map, unlike Read the Map's click-to-open panels, so
// these anchors are computed here, not lifted). Each anchor is the polygon's
// "pole of inaccessibility" (point of maximum clearance from every edge) via a
// grid search, EXCEPT Great Plains, which is deliberately anchored in its
// northern Panhandle block (where Amarillo/Lubbock/Palo Duro Canyon actually
// are) rather than the geometrically-widest southern Edwards Plateau lobe, so
// the label sits near the content students associate with it. All four verified
// inside their own polygon; all four label boxes verified non-overlapping.
const LABELS = {
  mountains_basins:     { cx: 208, cy: 421, lines: ['Mountains', 'and Basins'] },
  great_plains:         { cx: 299, cy: 96,  lines: ['Great Plains'] },
  north_central_plains: { cx: 426, cy: 256, lines: ['North Central', 'Plains'] },
  coastal_plains:       { cx: 639, cy: 416, lines: ['Coastal Plains'] },
};

const EMOJI = {
  mountains_basins: '🏔️', great_plains: '🌾', north_central_plains: '🐂', coastal_plains: '🌊',
};

// Canonical region key order — the contract with the server (choiceIndex 0..3).
export const REGION_ORDER = ['mountains_basins', 'great_plains', 'north_central_plains', 'coastal_plains'];

export default function RegionMap({ regions, armed = false, disabled = false, flash = null, onPlace, timeUp = false }) {
  // Prefer server-provided region names; fall back to the canonical order.
  const order = (regions && regions.length === 4) ? regions.map((r) => r.key) : REGION_ORDER;

  const place = (i) => { if (armed && !disabled && !flash) onPlace?.(i); };
  const onKey = (e, i) => {
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
      e.preventDefault();
      place(i);
    }
  };

  return (
    <svg
      className={`region-map ${armed ? 'armed' : ''} ${timeUp ? 'time-up' : ''}`}
      viewBox={`0 0 ${VIEWBOX.w} ${VIEWBOX.h}`}
      role="group"
      aria-label="Map of the four Texas regions. Pick up a tile, then choose the region it belongs to."
    >
      {/* parchment fallback under the (not-yet-generated) map texture */}
      <rect x="0" y="0" width={VIEWBOX.w} height={VIEWBOX.h} className="map-parchment" />
      <image
        href="/assets/images/parchment-texture.jpg"
        x="0" y="0" width={VIEWBOX.w} height={VIEWBOX.h}
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      />

      {order.map((key, i) => {
        const name = regions?.[i]?.name || LABELS[key]?.lines.join(' ') || key;
        const lbl = LABELS[key];
        const isChosen = flash && flash.chosenIndex === i;
        const isHome = flash && flash.correctIndex === i;
        const state = isChosen
          ? (flash.verdict === 'right' ? 'chosen-right' : 'chosen-wrong')
          : (isHome ? 'home' : '');
        const live = armed && !disabled && !flash;

        return (
          <g
            key={key}
            className={`region r-${key} ${state} ${live ? 'live' : ''}`}
            data-ri={i}
            role="button"
            aria-label={`${name}${isChosen ? (flash.verdict === 'right' ? ' — correct' : ' — not here') : ''}${isHome && !isChosen ? ' — the correct region' : ''}`}
            aria-disabled={!live}
            tabIndex={live ? 0 : -1}
            onClick={() => place(i)}
            onKeyDown={(e) => onKey(e, i)}
          >
            <polygon points={SHAPES[key]} className="region-shape" />

            {/* label */}
            {lbl && (
              <g className="region-label" aria-hidden="true">
                <text x={lbl.cx} y={lbl.cy - (lbl.lines.length > 1 ? 20 : 14)} className="region-emoji" textAnchor="middle">
                  {EMOJI[key]}
                </text>
                {lbl.lines.map((line, li) => (
                  <text
                    key={li}
                    x={lbl.cx}
                    y={lbl.cy + 6 + li * 17}
                    textAnchor="middle"
                    className="region-name"
                  >
                    {line}
                  </text>
                ))}
              </g>
            )}

            {/* verdict mark on the placed region (icon + color, never color alone) */}
            {isChosen && lbl && (
              <text x={lbl.cx} y={lbl.cy + (lbl.lines.length > 1 ? 44 : 34)} textAnchor="middle"
                    className={`region-verdict ${flash.verdict}`}>
                {flash.verdict === 'right' ? '✓' : '✗'}
              </text>
            )}
            {/* on a miss, the true home gets a "home" mark too */}
            {isHome && !isChosen && lbl && (
              <text x={lbl.cx} y={lbl.cy + (lbl.lines.length > 1 ? 44 : 34)} textAnchor="middle" className="region-verdict home">
                ★
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

// ---------------------------------------------------------------------------
// TileIcon — a handful of reusable line icons so the 28 tiles reuse 6 symbols
// (peak | city | canyon | river | coast | fact) instead of 28 raster images
// (art-budget discipline, standards §5). Rendered on the "held tile" card.
// ---------------------------------------------------------------------------

export function TileIcon({ icon, className = '' }) {
  return (
    <svg className={`tile-icon ${className}`} viewBox="0 0 24 24" aria-hidden="true"
         fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      {ICON_PATHS[icon] || ICON_PATHS.fact}
    </svg>
  );
}

const ICON_PATHS = {
  peak: (
    <>
      <path d="M2 20 L9 6 L13 13 L16 9 L22 20 Z" />
      <path d="M7 9 L9 6 L11 9" />
    </>
  ),
  city: (
    <>
      <path d="M3 21 V11 H10 V21" />
      <path d="M12 21 V5 H20 V21" />
      <path d="M6 14 H7 M6 17 H7 M15 9 H17 M15 13 H17 M15 17 H17" />
      <path d="M2 21 H22" />
    </>
  ),
  canyon: (
    <>
      <path d="M3 4 V15 L7 18 V8" />
      <path d="M21 4 V15 L17 18 V8" />
      <path d="M9 21 Q12 18 15 21" />
    </>
  ),
  river: (
    <>
      <path d="M3 7 Q6 4 9 7 T15 7 T21 7" />
      <path d="M3 13 Q6 10 9 13 T15 13 T21 13" />
      <path d="M4 19 Q7 16 10 19" />
    </>
  ),
  coast: (
    <>
      <circle cx="17" cy="7" r="3" />
      <path d="M2 15 Q5 12 8 15 T14 15 T20 15" />
      <path d="M2 20 Q5 17 8 20 T14 20 T20 20" />
    </>
  ),
  fact: (
    <>
      <path d="M12 3 L14.6 8.6 L20.5 9.3 L16 13.3 L17.3 19 L12 15.9 L6.7 19 L8 13.3 L3.5 9.3 L9.4 8.6 Z" />
    </>
  ),
};
