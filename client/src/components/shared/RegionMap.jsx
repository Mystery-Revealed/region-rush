// RegionMap.jsx — the four-region Texas map that IS the game board (replaces the
// serpentine Board from Statehood Showdown). Geometry is derived from real
// lon/lat (projection x = (lon+106.65)/13.15*700+10, y = (36.5-lat)/10.7*700+30)
// along the standard TEKS four-region boundaries, so it's not just four "honest
// chunks" — it's accurate enough that real cities land in their real region:
//   • Mountains and Basins — ONLY the far-west Trans-Pecos corner, west of the
//     Pecos River (El Paso point, Big Bend dip to the south).
//   • Great Plains — the Panhandle PLUS the Llano Estacado/Caprock and the
//     Edwards Plateau, running south to the Balcones Escarpment (so Lubbock and
//     Amarillo both land inside it, not just the Panhandle rectangle).
//   • North Central Plains — the Cross Timbers band between the Caprock/Balcones
//     line and a Fort Worth–Waco line (Fort Worth and Abilene land inside it).
//   • Coastal Plains — everything east/south of that line to the Gulf and Rio
//     Grande (Dallas, on the blackland prairie, and Austin, near the Balcones
//     edge, both land here — the game's deliberate "Dallas trap" and Austin
//     edge-case are literally true on this map, not just in the feedback text).
// Verified with a point-in-polygon check against 14 real landmark coordinates
// plus a label-overlap check before landing (see build history).
//
// viewBox is 0 0 720 760 (aspect ~0.947:1, slightly portrait, echoing Texas's
// near-square footprint). The blank parchment/map texture at
// client/public/assets/images/region_base.jpg is drawn as an <image> backdrop
// (Higgsfield-generated, 1080×1140, matches this viewBox's aspect). Hand-plotted
// region polygons are drawn on top in an ink-line style with hover/armed/verdict
// states.
//
// INTERACTION: tap-to-select-then-tap-to-place is the PRIMARY interaction, so it
// works identically by mouse, touch, and keyboard. When a tile is "picked up"
// (armed), the four regions become live, focusable drop targets. Tapping/Entering
// a region calls onPlace(regionIndex) — regionIndex is the FIXED canonical index
// (0..3), which the server reads as choiceIndex. Color is never the only signal:
// a placed region also shows a ✓/✗ mark and (on a miss) the true home pulses.

const VIEWBOX = { w: 720, h: 760 };

// Region polygons, in FIXED canonical order (index = choiceIndex the server grades).
// Adjacent polygons share vertices so the four chunks tile cleanly. Derived from
// real geography (see header) and verified by point-in-polygon against 14 real
// landmarks — do not hand-tweak a vertex without re-running that check.
const SHAPES = {
  mountains_basins:
    '13,324 146,324 210,395 281,469 199,511 131,484 18,339',
  great_plains:
    '202,30 364,30 364,157 311,324 340,360 484,436 444,493 306,498 281,469 210,395 146,324 201,324',
  north_central_plains:
    '364,157 513,200 518,357 484,436 340,360 311,324',
  coastal_plains:
    '513,200 681,223 691,475 620,565 505,728 380,619 306,498 444,493 484,436 518,357',
};

// Label anchor + wrapped name lines per region (client-fixed; the map geometry
// is client-owned, unlike the region *names/order*, which also arrive in meta).
// Anchors verified inside their own polygon; label boxes verified non-overlapping.
const LABELS = {
  mountains_basins:     { cx: 160, cy: 420, lines: ['Mountains', 'and Basins'] },
  great_plains:         { cx: 272, cy: 225, lines: ['Great Plains'] },
  north_central_plains: { cx: 420, cy: 280, lines: ['North Central', 'Plains'] },
  coastal_plains:       { cx: 555, cy: 470, lines: ['Coastal Plains'] },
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
        href="/assets/images/region_base.jpg"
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
