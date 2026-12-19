// regionRush.js — Unit 8 review game adapter: "Region Rush" (SOLO only, single
// class group). A speed MAP-DROP quiz: cities, rivers, landmarks, and facts fly
// onto the screen and the student drops each one onto the Texas region where it
// belongs. Twelve graded drops, four per round, three rounds (spec §1–3).
//
// WHAT MAKES THIS DIFFERENT FROM STATEHOOD SHOWDOWN: every one of the 28 bank
// items has the SAME four possible answers — the four fixed Texas regions, in
// one canonical order, because they map to fixed positions on a map. So the
// forked _quizGame.js runs with two extra options:
//   • shuffleChoices: false — choiceIndex maps 1:1 to a fixed region slot every
//     question (the map's four regions never move).
//   • revealCategory: false — the category IS the correct region, so it is NOT
//     shipped in currentPrompt (that would leak the answer). resolve() returns
//     the answer (answerChoiceIndex / answerCategory) for the "glide to its true
//     home" teaching flourish, post-answer, so nothing leaks pre-answer.
//
// THE ANSWER KEY LIVES HERE, ON THE SERVER (correct flags + feedback). The
// client submits only { kind: 'decision', choiceIndex }. The GRADE is drops
// correct ÷ 12, computed server-side (scoring.js). The 60-second round timer and
// the combo streak are 100% client flourishes — they never touch the grade.
//
// Student-facing text is written at a 5th grade reading level (standards §2).

import { createQuizGame } from './_quizGame.js';

// ---------------------------------------------------------------------------
// The four regions — the four answers, in ONE canonical order. This order is
// the contract with the client: choiceIndex 0..3 = these four regions, in this
// order, matching fixed map positions. The client's region-picker is built
// around the same order. DO NOT reorder without updating the client map.
// ---------------------------------------------------------------------------

export const REGIONS = [
  { key: 'mountains_basins',     name: 'Mountains and Basins', emoji: '🏔️', tagline: 'The high, dry far west.' },
  { key: 'great_plains',         name: 'Great Plains',         emoji: '🌾', tagline: 'The flat, windy high country.' },
  { key: 'north_central_plains', name: 'North Central Plains', emoji: '🐂', tagline: 'Rolling ranch country where the West begins.' },
  { key: 'coastal_plains',       name: 'Coastal Plains',       emoji: '🌊', tagline: 'The broad east and south — the busy heart of Texas.' },
];

// meta.categories drives selectQuestions' balanced draw AND is shipped to the
// client. Keys are in canonical region order (Object key order is preserved).
export const CATEGORIES = {
  mountains_basins:     { name: 'Mountains and Basins', teks: '7.8A' },
  great_plains:         { name: 'Great Plains',         teks: '7.8A' },
  north_central_plains: { name: 'North Central Plains', teks: '7.8A' },
  coastal_plains:       { name: 'Coastal Plains',       teks: '7.8A' },
};

const SERVE = 12; // 3 rounds × 4 drops

// The one internal strength meter the factory needs for report(). Region Rush
// does NOT render a prominent meter bar (the copy pack has none on purpose — the
// visible flourishes are the round timer and the combo streak). Kept light.
export const METERS = {
  focus: { name: 'Map Focus', icon: 'compass', blurb: 'How dialed-in your reading of the map is. Right drops sharpen it; wrong drops nudge it down.' },
};

// ---------------------------------------------------------------------------
// The 28-item drag pool (copy pack). Each raw item is expanded below so every
// one of its four choices is a region, exactly one correct, and ALL FOUR share
// the SAME feedback line — the copy pack's single teaching line, written to
// teach the right answer no matter which region the student dropped it on.
//
// `icon` tags a small reusable SVG symbol (peak | city | canyon | river |
// coast | fact) so the client reuses a handful of hand-drawn icons instead of
// 28 unique images (art-budget discipline, standards §5).
// ---------------------------------------------------------------------------

const RAW_ITEMS = [
  // ---- MOUNTAINS AND BASINS (7 items) ----
  { id: 'mb1', category: 'mountains_basins', icon: 'peak',   item: 'Guadalupe Peak',
    feedback: 'Guadalupe Peak is the top of Texas — 8,751 feet up in the Mountains and Basins.' },
  { id: 'mb2', category: 'mountains_basins', icon: 'city',   item: 'El Paso',
    feedback: 'El Paso sits at the far western tip of Texas, deep in the Mountains and Basins.' },
  { id: 'mb3', category: 'mountains_basins', icon: 'canyon', item: 'Big Bend',
    feedback: `Big Bend's desert canyons belong to the Mountains and Basins, the wild far west.` },
  { id: 'mb4', category: 'mountains_basins', icon: 'river',  item: 'Rio Grande',
    feedback: 'The Rio Grande borders more than one region, but its famous great turn is in the Mountains and Basins.' },
  { id: 'mb5', category: 'mountains_basins', icon: 'fact',   item: 'Driest Region in Texas',
    feedback: `The Mountains and Basins get the least rain of any Texas region — it's true desert country.` },
  { id: 'mb6', category: 'mountains_basins', icon: 'fact',   item: 'Farms Fed by Irrigation',
    feedback: `It's so dry in the Mountains and Basins that farms must be fed by irrigation — water brought to the fields.` },
  { id: 'mb7', category: 'mountains_basins', icon: 'fact',   item: 'Fewest People Live Here',
    feedback: 'The Mountains and Basins region is the emptiest in Texas — wide open land, very few towns.' },

  // ---- GREAT PLAINS (6 items) ----
  { id: 'gp1', category: 'great_plains', icon: 'canyon', item: 'Palo Duro Canyon',
    feedback: 'Palo Duro Canyon — "the Grand Canyon of Texas" — cuts right into the Great Plains.' },
  { id: 'gp2', category: 'great_plains', icon: 'city',   item: 'Lubbock',
    feedback: 'Lubbock is a big city of the Great Plains, out on the flat cotton country.' },
  { id: 'gp3', category: 'great_plains', icon: 'city',   item: 'Amarillo',
    feedback: 'Amarillo sits up in the Panhandle, which makes it a Great Plains city.' },
  { id: 'gp4', category: 'great_plains', icon: 'fact',   item: 'The Panhandle',
    feedback: 'The Panhandle — the square top of the Texas map — is part of the Great Plains.' },
  { id: 'gp5', category: 'great_plains', icon: 'fact',   item: 'Cotton-and-Cattle Plains',
    feedback: 'Cotton fields and cattle cover the high, windy flats of the Great Plains.' },
  { id: 'gp6', category: 'great_plains', icon: 'fact',   item: 'The Cap Rock',
    feedback: 'The Cap Rock is the steep edge of the Great Plains, where the high country drops off.' },

  // ---- NORTH CENTRAL PLAINS (7 items) ----
  { id: 'nc1', category: 'north_central_plains', icon: 'city',  item: 'Fort Worth',
    feedback: 'Fort Worth is called "where the West begins" — the gateway to the North Central Plains.' },
  { id: 'nc7', category: 'north_central_plains', icon: 'city',  item: 'Dallas',
    feedback: 'Dallas and Fort Worth are next-door neighbors, and both sit in the North Central Plains.' },
  { id: 'nc2', category: 'north_central_plains', icon: 'city',  item: 'Abilene',
    feedback: 'Abilene grew up as a ranch and railroad town in the North Central Plains.' },
  { id: 'nc3', category: 'north_central_plains', icon: 'fact',  item: 'Rolling Ranch Country',
    feedback: 'Rolling hills and big ranches are the trademark of the North Central Plains.' },
  { id: 'nc4', category: 'north_central_plains', icon: 'river', item: 'Brazos River',
    feedback: 'The Brazos River rolls right through the heart of the North Central Plains.' },
  { id: 'nc5', category: 'north_central_plains', icon: 'fact',  item: 'The Cross Timbers',
    feedback: 'The Cross Timbers — strips of tough oak forest — stripe across the North Central Plains.' },
  { id: 'nc6', category: 'north_central_plains', icon: 'fact',  item: 'Between Cap Rock and Prairie',
    feedback: 'The North Central Plains sit between the Cap Rock to the west and the blackland prairie to the east.' },

  // ---- COASTAL PLAINS (8 items) ----
  { id: 'cp1', category: 'coastal_plains', icon: 'city',  item: 'Houston',
    feedback: 'Houston, the biggest city in Texas, sits near the Gulf in the Coastal Plains.' },
  { id: 'cp2', category: 'coastal_plains', icon: 'city',  item: 'San Antonio',
    feedback: 'San Antonio lies in the Coastal Plains, the region where most Texans live.' },
  { id: 'cp4', category: 'coastal_plains', icon: 'city',  item: 'Austin',
    feedback: `Austin sits right near the Balcones line at the region's edge, but it counts as Coastal Plains.` },
  { id: 'cp5', category: 'coastal_plains', icon: 'coast', item: 'Corpus Christi',
    feedback: 'Corpus Christi sits right on the Gulf of Mexico, in the Coastal Plains.' },
  { id: 'cp6', category: 'coastal_plains', icon: 'coast', item: 'Gulf Beaches',
    feedback: 'Every Texas beach touches the Gulf, so the beaches all belong to the Coastal Plains.' },
  { id: 'cp7', category: 'coastal_plains', icon: 'coast', item: 'Galveston',
    feedback: 'Galveston is an island city on the Gulf — Coastal Plains through and through.' },
  { id: 'cp8', category: 'coastal_plains', icon: 'fact',  item: 'Most Texans Live Here',
    feedback: 'Most Texans live in the Coastal Plains, home to the biggest cities and busiest ports.' },
  { id: 'cp9', category: 'coastal_plains', icon: 'fact',  item: 'The Piney Woods',
    feedback: 'The tall pine forests of the Piney Woods fill the eastern Coastal Plains.' },
];

// Expand one raw item into the factory's question shape: ALL FOUR regions as
// choices (fixed canonical order), exactly one correct, all sharing the item's
// single teaching feedback line (shown after every drop, right or wrong).
export function expandItem({ id, category, icon, item, feedback }) {
  return {
    id,
    category,
    icon,
    prompt: item,
    choices: REGIONS.map((r) => ({ label: r.name, correct: r.key === category, feedback })),
  };
}

export const BANK = RAW_ITEMS.map(expandItem);

// ---------------------------------------------------------------------------
// FLASH CARDS — the three between-round teaching cards. They fire via the same
// chapterEvent mechanism as Statehood Showdown's zone cards, just re-skinned as
// flash cards with no date/waypoint. One shows before each round of four.
// ---------------------------------------------------------------------------

export const FLASH_CARDS = [
  {
    title: 'Welcome to the map!', image: null,
    event: `Texas splits into four natural regions: Mountains and Basins, Great Plains, North Central Plains, and Coastal Plains. Twelve tiles are coming — drag each one home, and let's see how well you know your state.`,
  },
  {
    title: 'Watch the tricky edge!', image: null,
    event: 'Dallas and Fort Worth are next-door neighbors, and both sit in the North Central Plains — rolling ranch country squeezed between the Cap Rock and the prairie. The Coastal Plains start just to the east and south, so watch the border near Austin.',
  },
  {
    title: 'Now head west.', image: null,
    event: 'The Great Plains are the high, windy Panhandle country, with Palo Duro Canyon carved into them and the Cap Rock at their edge. Keep going west and you hit the Mountains and Basins — the driest region, with Guadalupe Peak standing tallest in all of Texas.',
  },
];

// ---------------------------------------------------------------------------
// Endings & debrief. The GRADE is accuracy (correct ÷ 12). Tiers change only
// the closing text (spec §9). Master Mapmaker ≥ 75, Trail Scout 42–74,
// Compass in Hand < 42.
// ---------------------------------------------------------------------------

export const ENDINGS = {
  master: { key: 'master', title: 'Master Mapmaker',
    text: `You dropped tile after tile right where it belonged. You don't just know Texas cities — you know the land under them. Hand this student a blank map and stand back.` },
  scout: { key: 'scout', title: 'Trail Scout',
    text: `You've got the shape of Texas in your head — most tiles found their home. A few border spots, like the Austin edge, still need a second look. One more rush and you'll have the whole map cold.` },
  compass: { key: 'compass', title: 'Compass in Hand',
    text: `The map fought back this time — that's okay, every explorer starts somewhere. Reread the flash cards, then picture the four regions like puzzle pieces. Play again and watch your correct count climb.` },
};

// Ending tier from accuracy (0–100). 12 tiles → each worth ~8 points.
export function endingFor(accuracy) {
  if (accuracy >= 75) return ENDINGS.master;   // ~9+ of 12
  if (accuracy >= 42) return ENDINGS.scout;    // ~5–8 of 12
  return ENDINGS.compass;                      // ~4 or fewer
}

export const DEBRIEF =
  `Texas is one state, but the land tells four different stories. In the far west, dry mountains and basins push farms to the rivers and keep towns small and far apart. Up on the Great Plains, flat land and steady wind make perfect country for cotton and cattle. The rolling North Central Plains grew ranch towns like Fort Worth, where the West begins. And the broad Coastal Plains — with rich soil, Gulf ports, and room to build — became home to most Texans and most of the state's big cities. Geography shapes where Texans live, what they farm, and how they travel. Learn the land, and the whole story of Texas makes more sense.`;

export const META = {
  meters: METERS,
  categories: CATEGORIES,
  regions: REGIONS,   // shipped so the client can label the four map regions
  serve: SERVE,
};

export default createQuizGame({
  id: 'region-rush',
  title: 'Region Rush',
  side: 'explorer',            // everyone rushes the same map — a single class group
  bank: BANK,
  serve: SERVE,
  legs: FLASH_CARDS,
  meta: META,
  questionsPerChapter: 4,      // 3 rounds × 4 drops
  orderedCategories: false,    // interleave — a speed round mixes regions unpredictably
  shuffleChoices: false,       // the four region slots never move (fixed map positions)
  revealCategory: false,       // the category is the answer — withhold it until resolve
  startStrength: 50,
  rightDelta: 5,
  wrongDelta: -3,
  strengthKey: 'focus',
  endingFor,
  debrief: DEBRIEF,
});
