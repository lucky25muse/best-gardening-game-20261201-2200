// Staged scenes behind ?shot=cover|spring|harvest|winter&seed=N.
// Each one builds a real game state by hand — same tiles, same rules —
// so the screenshots show the game exactly as a player would see it.

import { createState } from './state.js';

function setTile(state, x, y, crop, growth, moisture = 65, fertility = 70, pest = false) {
  const tile = state.tiles[y * 6 + x];
  tile.crop = crop;
  tile.growth = growth;
  tile.moisture = moisture;
  tile.fertility = fertility;
  tile.pest = pest;
  return tile;
}
function soil(state, x, y, moisture, fertility) {
  const tile = state.tiles[y * 6 + x];
  tile.moisture = moisture;
  tile.fertility = fertility;
}

function coverScene(seed) {
  const s = createState(seed);
  s.day = 16; s.year = 1; // Summer, day 6
  s.dayClock = 0.34;
  s.weather = 'sunny'; s.forecast = 'rain';
  s.coins = 186; s.earned = 322;
  s.unlocks = { moonberry: true, bigcan: true };
  s.seeds = { radish: 3, carrot: 2, sunflower: 1, tomato: 2, pumpkin: 1, moonberry: 1, starmelon: 1 };
  s.harvest = { tomato: 3, sunflower: 2, radish: 5 };
  s.tool = 'can';
  s.cursor = { x: 2, y: 1 };
  s.speed = 0;
  // a garden in full swing: every stage on show
  setTile(s, 0, 0, 'sunflower', 1, 70, 80);
  setTile(s, 1, 0, 'tomato', 0.82, 62, 66);
  setTile(s, 2, 0, 'carrot', 1, 58, 74);
  setTile(s, 3, 0, 'radish', 0.45, 76, 82);
  setTile(s, 4, 0, 'pumpkin', 0.3, 68, 88);
  soil(s, 5, 0, 40, 92);
  setTile(s, 0, 1, 'tomato', 1, 66, 70);
  setTile(s, 1, 1, 'sunflower', 0.55, 72, 77);
  setTile(s, 2, 1, 'tomato', 0.62, 34, 64); // the bed being watered
  setTile(s, 3, 1, 'carrot', 0.25, 60, 71);
  setTile(s, 4, 1, 'radish', 1, 55, 60);
  setTile(s, 5, 1, 'moonberry', 0.18, 64, 85);
  setTile(s, 0, 2, 'carrot', 0.7, 63, 69, true); // aphids!
  setTile(s, 1, 2, 'pumpkin', 0.12, 71, 90);
  setTile(s, 2, 2, 'sunflower', 0.9, 67, 79);
  setTile(s, 3, 2, 'tomato', 0.4, 59, 63);
  setTile(s, 4, 2, 'radish', 0.08, 74, 84);
  setTile(s, 5, 2, 'carrot', 1, 57, 72);
  soil(s, 0, 3, 48, 95);
  setTile(s, 1, 3, 'radish', 0.6, 69, 76);
  setTile(s, 2, 3, 'moonberry', 0.5, 66, 81);
  setTile(s, 3, 3, 'sunflower', 0.22, 73, 78);
  setTile(s, 4, 3, 'tomato', 0.95, 61, 67);
  setTile(s, 5, 3, 'starmelon', 0.75, 70, 89);
  s.log = ['Sold: Tomato ×2 (+80) — 80 coins.', 'Big Can unlocked — watering now covers 3×3 beds!', 'Aphids moved into a carrot bed!'];
  return { state: s, fx: [{ kind: 'water', x: 2, y: 1 }] };
}

function springScene(seed) {
  const s = createState(seed);
  s.day = 3; s.year = 1;
  s.dayClock = 0.3;
  s.weather = 'rain'; s.forecast = 'sunny';
  s.coins = 28; s.earned = 12;
  s.seeds = { radish: 2, carrot: 1 };
  s.harvest = {};
  s.tool = 'seed';
  s.seedChoice = 'radish';
  s.cursor = { x: 3, y: 1 };
  s.speed = 0;
  setTile(s, 0, 0, 'radish', 0.3, 88, 72);
  setTile(s, 1, 0, 'radish', 0.18, 90, 68);
  soil(s, 2, 0, 86, 80);
  soil(s, 3, 0, 84, 64);
  setTile(s, 4, 0, 'carrot', 0.06, 87, 75);
  soil(s, 5, 0, 82, 70);
  setTile(s, 0, 1, 'carrot', 0.22, 89, 71);
  soil(s, 1, 1, 85, 66);
  setTile(s, 2, 1, 'radish', 0.5, 91, 73);
  soil(s, 3, 1, 88, 78);
  soil(s, 4, 1, 83, 62);
  setTile(s, 5, 1, 'radish', 0.1, 86, 69);
  soil(s, 0, 2, 84, 74);
  setTile(s, 1, 2, 'carrot', 0.12, 88, 67);
  soil(s, 2, 2, 87, 79);
  soil(s, 3, 2, 85, 71);
  setTile(s, 4, 2, 'radish', 0.38, 90, 76);
  soil(s, 5, 2, 82, 65);
  setTile(s, 0, 3, 'radish', 0.05, 86, 70);
  soil(s, 1, 3, 84, 73);
  soil(s, 2, 3, 88, 68);
  setTile(s, 3, 3, 'carrot', 0.28, 87, 74);
  soil(s, 4, 3, 83, 77);
  soil(s, 5, 3, 85, 63);
  s.log = ['Welcome to Sunpatch Garden! Pick a seed, then click a bed.', 'Rain today — every bed drinks for free.'];
  return { state: s, fx: [{ kind: 'plant', x: 3, y: 1 }] };
}

function harvestScene(seed) {
  const s = createState(seed);
  s.day = 28; s.year = 1; // Autumn, day 8
  s.dayClock = 0.42;
  s.weather = 'sunny'; s.forecast = 'cloudy';
  s.coins = 342; s.earned = 458;
  s.unlocks = { moonberry: true, bigcan: true, sprinkler: true };
  s.seeds = { radish: 2, carrot: 3, sunflower: 0, tomato: 1, pumpkin: 2, moonberry: 2 };
  s.harvest = { pumpkin: 2, tomato: 4, carrot: 3, sunflower: 1 };
  s.tool = 'hand';
  s.cursor = { x: 2, y: 1 };
  s.speed = 0;
  setTile(s, 0, 0, 'pumpkin', 1, 60, 84);
  setTile(s, 1, 0, 'pumpkin', 0.88, 64, 80);
  setTile(s, 2, 0, 'tomato', 1, 58, 72);
  setTile(s, 3, 0, 'carrot', 1, 62, 75);
  setTile(s, 4, 0, 'moonberry', 0.6, 66, 86);
  soil(s, 5, 0, 45, 90);
  setTile(s, 0, 1, 'tomato', 0.75, 63, 70);
  setTile(s, 1, 1, 'pumpkin', 1, 61, 82);
  setTile(s, 2, 1, 'pumpkin', 1, 59, 85);
  setTile(s, 3, 1, 'sunflower', 0.35, 57, 68);
  setTile(s, 4, 1, 'carrot', 0.8, 64, 73);
  setTile(s, 5, 1, 'radish', 1, 56, 66);
  setTile(s, 0, 2, 'moonberry', 0.3, 65, 88);
  setTile(s, 1, 2, 'carrot', 0.5, 60, 71);
  setTile(s, 2, 2, 'pumpkin', 0.55, 62, 83);
  setTile(s, 3, 2, 'tomato', 1, 59, 74);
  setTile(s, 4, 2, 'pumpkin', 0.95, 63, 81);
  setTile(s, 5, 2, 'starmelon', 1, 64, 90);
  soil(s, 0, 3, 52, 91);
  setTile(s, 1, 3, 'radish', 0.7, 58, 69);
  setTile(s, 2, 3, 'carrot', 1, 61, 76);
  setTile(s, 3, 3, 'moonberry', 0.85, 67, 87);
  setTile(s, 4, 3, 'tomato', 0.45, 60, 72);
  setTile(s, 5, 3, 'pumpkin', 0.2, 64, 89);
  s.log = ['✨ Ripened: Pumpkin, Tomato, Carrot — harvest with the Hand!', 'Sprinkler unlocked — every bed gets +12 moisture at dawn!'];
  return { state: s, fx: [{ kind: 'harvest', x: 2, y: 1, text: 'Pumpkin! ★★★' }] };
}

function winterScene(seed) {
  const s = createState(seed);
  s.day = 35; s.year = 1; // Winter, day 5
  s.dayClock = 0.3;
  s.weather = 'frost'; s.forecast = 'cloudy';
  s.coins = 410; s.earned = 512;
  s.won = true;
  s.unlocks = { moonberry: true, bigcan: true, sprinkler: true };
  s.seeds = { radish: 4, carrot: 2, sunflower: 1, tomato: 0, pumpkin: 1, moonberry: 3 };
  s.harvest = { moonberry: 4, radish: 2 };
  s.tool = 'can';
  s.cursor = { x: 3, y: 2 };
  s.speed = 0;
  setTile(s, 0, 0, 'moonberry', 1, 55, 84);
  setTile(s, 1, 0, 'moonberry', 0.8, 58, 82);
  setTile(s, 2, 0, 'radish', 0.4, 52, 70);
  soil(s, 3, 0, 48, 88);
  setTile(s, 4, 0, 'carrot', 0.3, 54, 72);
  setTile(s, 5, 0, 'moonberry', 0.55, 57, 86);
  setTile(s, 0, 1, 'radish', 0.65, 53, 68);
  setTile(s, 1, 1, 'moonberry', 0.35, 56, 83);
  soil(s, 2, 1, 50, 90);
  setTile(s, 3, 1, 'moonberry', 1, 59, 85);
  setTile(s, 4, 1, 'radish', 1, 51, 66);
  setTile(s, 5, 1, 'carrot', 0.5, 55, 71);
  setTile(s, 0, 2, 'carrot', 0.2, 52, 73);
  setTile(s, 1, 2, 'moonberry', 0.7, 57, 84);
  setTile(s, 2, 2, 'radish', 0.85, 54, 69);
  setTile(s, 3, 2, 'moonberry', 0.45, 38, 80);
  setTile(s, 4, 2, 'moonberry', 0.9, 58, 87);
  soil(s, 5, 2, 46, 92);
  soil(s, 0, 3, 49, 94);
  setTile(s, 1, 3, 'radish', 0.15, 53, 67);
  setTile(s, 2, 3, 'moonberry', 0.25, 56, 82);
  setTile(s, 3, 3, 'carrot', 0.6, 52, 74);
  setTile(s, 4, 3, 'moonberry', 0.65, 57, 85);
  setTile(s, 5, 3, 'radish', 0.5, 54, 70);
  s.log = ['Goal reached — you are a Master Gardener!', 'Frost tonight: young dry crops are at risk.'];
  return { state: s, fx: [{ kind: 'water', x: 3, y: 2 }] };
}

export function stageShot(name, seed) {
  switch (name) {
    case 'spring': return springScene(seed);
    case 'harvest': return harvestScene(seed);
    case 'winter': return winterScene(seed);
    default: return coverScene(seed);
  }
}
