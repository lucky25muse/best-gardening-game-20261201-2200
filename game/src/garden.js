// The garden simulation: planting, watering, growth, pests, weather,
// and what happens when a day ends.

import {
  COLS, ROWS, CROPS, WEATHER, WATER_AMOUNT, COMPOST_COST, COMPOST_AMOUNT,
  GROW_MOISTURE_MIN, SOGGY, PEST_CHANCE, YEAR_DAYS, GOAL_COINS,
} from './config.js';
import { tileAt, seasonOf, logLine } from './state.js';
import { pickWeighted } from './rng.js';

export function growthStage(tile) {
  if (!tile.crop) return -1;
  const g = tile.growth;
  if (g >= 1) return 4;       // ripe
  if (g >= 0.7) return 3;     // budding
  if (g >= 0.4) return 2;     // leafy
  if (g >= 0.15) return 1;    // sprout
  return 0;                   // seed
}
export const STAGE_NAMES = ['Seed', 'Sprout', 'Leafy', 'Budding', 'Ripe!'];

export function plantSeed(state, x, y, cropId) {
  const tile = tileAt(state, x, y);
  if (!tile || tile.crop) return null;
  if ((state.seeds[cropId] ?? 0) <= 0) return null;
  state.seeds[cropId] -= 1;
  tile.crop = cropId;
  tile.growth = 0.02;
  tile.pest = false;
  tile.plantedDay = state.day;
  state.stats.planted += 1;
  return { type: 'plant', x, y, cropId };
}

export function waterTile(state, x, y) {
  const big = !!state.unlocks.bigcan;
  const done = [];
  for (let dy = big ? -1 : 0; dy <= (big ? 1 : 0); dy++) {
    for (let dx = big ? -1 : 0; dx <= (big ? 1 : 0); dx++) {
      const tile = tileAt(state, x + dx, y + dy);
      if (!tile) continue;
      tile.moisture = Math.min(100, tile.moisture + WATER_AMOUNT);
      done.push({ x: x + dx, y: y + dy });
    }
  }
  if (done.length) state.stats.watered += 1;
  return done.length ? { type: 'water', tiles: done } : null;
}

export function compostTile(state, x, y) {
  const tile = tileAt(state, x, y);
  if (!tile || state.coins < COMPOST_COST) return null;
  state.coins -= COMPOST_COST;
  tile.fertility = Math.min(100, tile.fertility + COMPOST_AMOUNT);
  return { type: 'compost', x, y };
}

export function shovelTile(state, x, y) {
  const tile = tileAt(state, x, y);
  if (!tile || !tile.crop) return null;
  tile.crop = null;
  tile.growth = 0;
  tile.pest = false;
  return { type: 'shovel', x, y };
}

// Quality stars from soil fertility at harvest: 1..3, price multiplier.
export function harvestQuality(tile) {
  if (tile.fertility >= 75) return 3;
  if (tile.fertility >= 45) return 2;
  return 1;
}

export function harvestTile(state, x, y) {
  const tile = tileAt(state, x, y);
  if (!tile || !tile.crop || tile.growth < 1) return null;
  const crop = CROPS[tile.crop];
  const stars = harvestQuality(tile);
  state.harvest[tile.crop] = (state.harvest[tile.crop] ?? 0) + 1;
  tile.fertility = Math.max(0, tile.fertility - crop.appetite);
  tile.crop = null;
  tile.growth = 0;
  tile.pest = false;
  state.stats.harvested += 1;
  return { type: 'harvest', x, y, cropId: crop.name, stars };
}

export function shooPest(state, x, y) {
  const tile = tileAt(state, x, y);
  if (!tile || !tile.pest) return null;
  tile.pest = false;
  state.stats.pestsShooed += 1;
  return { type: 'shoo', x, y };
}

function rollWeather(state) {
  const season = seasonOf(state.day);
  const entries = Object.entries(WEATHER).map(([id, w]) => [id, w.weight[season]]);
  return pickWeighted(state.rng, entries);
}

function companionBoost(state, x, y) {
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (dx === 0 && dy === 0) continue;
      const n = tileAt(state, x + dx, y + dy);
      if (n && n.crop && CROPS[n.crop].companion && n.growth >= 0.4) return 1.15;
    }
  }
  return 1;
}

// Advance one full day: weather lands, soil drinks, crops grow, pests
// wander in, the calendar turns. Returns a summary for the day-end card.
export function advanceDay(state) {
  const summary = { grown: 0, ripened: [], pests: 0, died: [] };
  state.weather = state.forecast;
  const weather = WEATHER[state.weather];
  const season = seasonOf(state.day);

  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const tile = tileAt(state, x, y);
      tile.moisture = Math.max(0, Math.min(100, tile.moisture + weather.moistureDelta));
      if (state.unlocks.sprinkler) tile.moisture = Math.min(100, tile.moisture + 12);
      if (!tile.crop) {
        tile.fertility = Math.min(100, tile.fertility + 2); // fallow soil recovers a little
        continue;
      }
      const crop = CROPS[tile.crop];
      tile.moisture = Math.max(0, tile.moisture - crop.thirst * 0.4);
      const wasRipe = tile.growth >= 1;
      if (!wasRipe && !tile.pest) {
        let rate = (1 / crop.days) * crop.seasons[season] * weather.growth;
        if (tile.moisture < GROW_MOISTURE_MIN) rate = 0;
        else if (tile.moisture > SOGGY) rate *= 0.6;
        rate *= 0.7 + 0.6 * (tile.fertility / 100);
        rate *= companionBoost(state, x, y);
        if (rate > 0) {
          tile.growth = Math.min(1, tile.growth + rate);
          summary.grown += 1;
          if (tile.growth >= 1) summary.ripened.push(crop.name);
        }
      }
      // Frost can kill a young, dry crop.
      if (state.weather === 'frost' && tile.growth < 0.4 && tile.moisture < 20 && state.rng() < 0.35) {
        summary.died.push(crop.name);
        tile.crop = null;
        tile.growth = 0;
        tile.pest = false;
        continue;
      }
      if (tile.crop && !tile.pest && tile.growth >= 0.15 && state.rng() < PEST_CHANCE[season]) {
        tile.pest = true;
        summary.pests += 1;
      }
    }
  }

  state.day += 1;
  if (state.day > YEAR_DAYS) {
    state.day = 1;
    state.year += 1;
    logLine(state, `Year ${state.year} begins! The garden wakes again.`);
  }
  state.forecast = rollWeather(state);
  state.dayClock = 0;

  if (!state.won && state.earned >= GOAL_COINS) {
    state.won = true;
    logLine(state, 'Goal reached — you are a Master Gardener!');
  }
  state.lastSummary = summary;
  return summary;
}
