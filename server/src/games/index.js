// games/index.js — registry of playable games. GameManager looks games up here,
// keeping the engine reusable across Texas History units.

import regionRush from './regionRush.js';

export const GAMES = {
  [regionRush.id]: regionRush,
};

export function getGame(id) {
  return GAMES[id] || null;
}
