// The market: buying seeds, selling the harvest, seasonal prices,
// and the unlocks that reward a growing garden.

import { CROPS, UNLOCKS } from './config.js';
import { seasonOf, logLine } from './state.js';
import { harvestQuality } from './garden.js';

// In-season crops fetch 25% more; out-of-season ones 15% less.
export function sellPrice(state, cropId) {
  const crop = CROPS[cropId];
  const seasonMult = crop.seasons[seasonOf(state.day)];
  const priceMult = seasonMult >= 1.2 ? 1.25 : seasonMult <= 0.5 ? 0.85 : 1;
  return Math.max(1, Math.round(crop.sell * priceMult));
}

export function buySeed(state, cropId) {
  const crop = CROPS[cropId];
  if (!crop || state.coins < crop.seed) return false;
  if (crop.unlockEarned && state.earned < crop.unlockEarned) return false;
  state.coins -= crop.seed;
  state.seeds[cropId] = (state.seeds[cropId] ?? 0) + 1;
  return true;
}

// Sell the whole basket. Quality was baked in at harvest via fertility,
// so the basket stores counts; price uses the day's season.
export function sellBasket(state) {
  let total = 0;
  const lines = [];
  for (const [cropId, count] of Object.entries(state.harvest)) {
    if (!count) continue;
    const gain = sellPrice(state, cropId) * count;
    total += gain;
    lines.push(`${CROPS[cropId].name} ×${count} (+${gain})`);
  }
  if (total === 0) return null;
  state.harvest = {};
  state.coins += total;
  state.earned += total;
  logLine(state, `Sold: ${lines.join(', ')} — ${total} coins.`);
  checkUnlocks(state);
  return total;
}

export function basketValue(state) {
  let total = 0;
  for (const [cropId, count] of Object.entries(state.harvest)) {
    total += sellPrice(state, cropId) * (count ?? 0);
  }
  return total;
}

export function checkUnlocks(state) {
  const newly = [];
  for (const unlock of UNLOCKS) {
    if (!state.unlocks[unlock.id] && state.earned >= unlock.earned) {
      state.unlocks[unlock.id] = true;
      newly.push(unlock.text);
      logLine(state, unlock.text);
    }
  }
  return newly;
}

export { harvestQuality };
