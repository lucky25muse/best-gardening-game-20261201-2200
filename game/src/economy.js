// The market: buying seeds, selling the harvest, seasonal prices,
// and the unlocks that reward a growing garden.

import { CROPS, CROP_ORDER, UNLOCKS, ORDERS_PER_SEASON, SEASONS } from './config.js';
import { seasonOf, logLine } from './state.js';
import { harvestQuality } from './garden.js';

// Market orders: each season the market posts ORDERS_PER_SEASON orders
// for in-season crops. Sell a basket holding at least the ordered
// quantity before the season ends and the market pays a bonus on top
// of the normal price, plus a reputation star.
export function ensureOrders(state) {
  const season = seasonOf(state.day);
  if (state.ordersSeason === season && state.orders?.length) return state.orders;
  const pool = CROP_ORDER.filter((id) => {
    const crop = CROPS[id];
    if (crop.seasons[season] < 0.9) return false;
    if (crop.unlockEarned && state.earned < crop.unlockEarned - 60) return false;
    return true;
  });
  const picks = [];
  const shuffled = [...pool].sort(() => state.rng() - 0.5);
  for (const id of shuffled) {
    if (picks.length >= ORDERS_PER_SEASON) break;
    picks.push(id);
  }
  state.orders = picks.map((cropId) => {
    const qty = 2 + Math.floor(state.rng() * 3); // 2..4
    const bonus = Math.round(CROPS[cropId].sell * qty * 0.6) + 10;
    return { cropId, qty, bonus, done: false, season };
  });
  state.ordersSeason = season;
  if (state.orders.length) {
    const list = state.orders.map((o) => `${CROPS[o.cropId].name} ×${o.qty} (+${o.bonus})`).join(', ');
    logLine(state, `📋 ${SEASONS[season]} market orders: ${list}. Sell a full basket to claim the bonus!`);
  }
  return state.orders;
}

export function openOrders(state) {
  return (state.orders ?? []).filter((o) => !o.done);
}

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
// so the basket stores counts; price uses the day's season. A basket
// that covers an open market order earns that order's bonus as well.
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
  let bonusTotal = 0;
  for (const order of openOrders(state)) {
    if ((state.harvest[order.cropId] ?? 0) >= order.qty) {
      order.done = true;
      bonusTotal += order.bonus;
      state.reputation = (state.reputation ?? 0) + 1;
      state.stats.ordersDone = (state.stats.ordersDone ?? 0) + 1;
      lines.push(`📋 Order filled: ${CROPS[order.cropId].name} ×${order.qty} (+${order.bonus} bonus)`);
    }
  }
  total += bonusTotal;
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
