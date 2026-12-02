// Game state: the garden grid, the calendar, the purse, and save/load.

import { COLS, ROWS, DAYS_PER_SEASON, SEASONS, START_COINS } from './config.js';
import { makeRng } from './rng.js';

const SAVE_KEY = 'sunpatch-garden-save-v1';

export function emptyTile() {
  return {
    crop: null, growth: 0, moisture: 45, fertility: 70, pest: false, plantedDay: -1,
    lastFamily: null, // family last harvested here (rotation memory)
    rotated: false,   // planted into fresh-family soil: growth bonus
    tired: false,     // planted into same-family soil: growth penalty
    pollinated: false, // visited by sunflower bees: +1 quality star
    golden: false,    // golden ripe crop: double yield at harvest
  };
}

export function createState(seed = 20261202) {
  const tiles = [];
  for (let i = 0; i < COLS * ROWS; i++) tiles.push(emptyTile());
  return {
    seed,
    rng: makeRng(seed),
    tiles,
    day: 1,               // 1..40 within the year
    year: 1,
    dayClock: 0,          // 0..1 through the current day
    speed: 1,             // 0 paused, 1, 3
    weather: 'sunny',
    forecast: 'cloudy',
    coins: START_COINS,
    earned: 0,            // lifetime earnings (drives unlocks + goal)
    seeds: { radish: 4, carrot: 2 },
    harvest: {},          // cropId -> count in the basket
    tool: 'seed',
    seedChoice: 'radish',
    cursor: { x: 2, y: 1 },
    unlocks: {},
    orders: [],           // this season's market orders (see economy.js)
    ordersSeason: -1,     // season index the orders belong to
    reputation: 0,        // completed orders, shown as market stars
    stats: { planted: 0, harvested: 0, watered: 0, pestsShooed: 0, ordersDone: 0, goldenHarvested: 0 },
    log: ['Welcome to Sunpatch Garden! Pick a seed, then click a bed.'],
    won: false,
    over: false,
    lastSummary: null,
  };
}

export function seasonOf(day) {
  return Math.floor(((day - 1) % (DAYS_PER_SEASON * SEASONS.length)) / DAYS_PER_SEASON);
}
export function dayOfSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}
export function seasonName(day) {
  return SEASONS[seasonOf(day)];
}

export function tileAt(state, x, y) {
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return null;
  return state.tiles[y * COLS + x];
}

export function logLine(state, text) {
  state.log.push(text);
  if (state.log.length > 40) state.log.splice(0, state.log.length - 40);
}

export function saveGame(state) {
  try {
    const { rng, ...rest } = state;
    localStorage.setItem(SAVE_KEY, JSON.stringify(rest));
  } catch { /* storage may be unavailable; the game still plays */ }
}

export function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    const state = createState(data.seed ?? 20261202);
    Object.assign(state, data);
    state.rng = makeRng((data.seed ?? 1) + data.day * 7919);
    return state;
  } catch {
    return null;
  }
}

export function clearSave() {
  try { localStorage.removeItem(SAVE_KEY); } catch { /* ignore */ }
}
export function hasSave() {
  try { return !!localStorage.getItem(SAVE_KEY); } catch { return false; }
}
