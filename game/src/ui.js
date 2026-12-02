// DOM interface around the canvas: top bar, season calendar, seed shop,
// tools, harvest basket, goal card, log, and the overlay screens.

import { CROPS, CROP_ORDER, TOOLS, WEATHER, SEASONS, DAYS_PER_SEASON, GOAL_COINS, COMPOST_COST } from './config.js';
import { seasonOf, dayOfSeason } from './state.js';
import { sellPrice, basketValue } from './economy.js';
import { growthStage, STAGE_NAMES } from './garden.js';

function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function drawCropIcon(canvas, cropId) {
  const crop = CROPS[cropId];
  const c = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  c.clearRect(0, 0, w, h);
  const cx = w / 2, cy = h / 2 + 4;
  c.strokeStyle = '#3c7a3f'; c.lineWidth = 2.4;
  c.beginPath(); c.moveTo(cx, cy + 8); c.lineTo(cx, cy - 4); c.stroke();
  c.fillStyle = crop.leaf;
  for (const s of [-1, 1]) {
    c.beginPath();
    c.ellipse(cx + s * 7, cy - 2, 7, 3.4, s * 0.5, 0, Math.PI * 2);
    c.fill();
  }
  if (cropId === 'sunflower') {
    c.fillStyle = crop.color;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      c.beginPath(); c.ellipse(cx + Math.cos(a) * 8, cy - 9 + Math.sin(a) * 8, 4.4, 2.4, a, 0, Math.PI * 2); c.fill();
    }
    c.fillStyle = '#8a5a2b';
    c.beginPath(); c.arc(cx, cy - 9, 5.4, 0, Math.PI * 2); c.fill();
  } else if (cropId === 'pumpkin') {
    c.fillStyle = crop.color;
    c.beginPath(); c.ellipse(cx, cy + 4, 10, 7.4, 0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#c25e10'; c.lineWidth = 1.2;
    c.beginPath(); c.ellipse(cx, cy + 4, 4.4, 7, 0, 0, Math.PI * 2); c.stroke();
  } else if (cropId === 'starmelon') {
    c.fillStyle = crop.color;
    c.beginPath(); c.ellipse(cx, cy + 3, 11, 7.6, 0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#2c7a49'; c.lineWidth = 1.4;
    for (const dx of [-6, 0, 6]) { c.beginPath(); c.ellipse(cx + dx, cy + 3, 2.6, 7, 0, 0, Math.PI * 2); c.stroke(); }
    c.fillStyle = '#ffe9a8';
    c.beginPath(); c.arc(cx, cy - 8, 2.6, 0, Math.PI * 2); c.fill();
  } else if (cropId === 'carrot') {
    c.fillStyle = crop.color;
    c.beginPath();
    c.moveTo(cx - 5, cy + 2); c.lineTo(cx + 5, cy + 2); c.lineTo(cx, cy + 13); c.closePath(); c.fill();
  } else if (cropId === 'moonberry') {
    c.fillStyle = 'rgba(154,124,255,0.4)';
    c.beginPath(); c.arc(cx, cy - 6, 9, 0, Math.PI * 2); c.fill();
    c.fillStyle = crop.color;
    for (const [dx, dy] of [[-4, -8], [4, -11], [0, -3]]) {
      c.beginPath(); c.arc(cx + dx, cy + dy, 3.4, 0, Math.PI * 2); c.fill();
    }
  } else {
    c.fillStyle = crop.color;
    c.beginPath(); c.arc(cx, cy - 6, 6, 0, Math.PI * 2); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.55)';
    c.beginPath(); c.arc(cx - 2, cy - 8, 2, 0, Math.PI * 2); c.fill();
  }
}

export function buildUi(root, cb) {
  root.innerHTML = '';
  const refs = {};

  // --- top bar ---
  const top = el('header', 'topbar');
  const title = el('div', 'game-title', '🌻 Sunpatch Garden');
  refs.coins = el('div', 'stat coins', '');
  refs.calendarText = el('div', 'stat calendar-text', '');
  refs.weather = el('div', 'stat weather', '');
  const speedBox = el('div', 'speed-box');
  refs.speedBtns = {};
  for (const [id, label] of [['pause', '⏸'], ['play', '▶'], ['fast', '⏩']]) {
    const b = el('button', 'btn small', label);
    b.title = id === 'pause' ? 'Pause (P)' : id === 'play' ? 'Normal speed' : 'Fast';
    b.addEventListener('click', () => cb.onSpeed(id));
    refs.speedBtns[id] = b;
    speedBox.append(b);
  }
  refs.endDay = el('button', 'btn primary', 'End Day 🌙');
  refs.endDay.addEventListener('click', () => cb.onEndDay());
  refs.mute = el('button', 'btn small', '🔊');
  refs.mute.addEventListener('click', () => cb.onMute());
  refs.help = el('button', 'btn small', '? Help');
  refs.help.addEventListener('click', () => cb.onHelp());
  top.append(title, refs.coins, refs.calendarText, refs.weather, speedBox, refs.endDay, refs.mute, refs.help);
  root.append(top);

  // --- season calendar strip ---
  const cal = el('div', 'calendar-strip');
  refs.seasonBlocks = SEASONS.map((name) => {
    const block = el('div', 'season-block');
    block.append(el('div', 'season-name', name));
    const pips = el('div', 'pips');
    const pipEls = [];
    for (let i = 0; i < DAYS_PER_SEASON; i++) {
      const pip = el('span', 'pip');
      pips.append(pip);
      pipEls.push(pip);
    }
    block.append(pips);
    cal.append(block);
    return { block, pipEls };
  });
  root.append(cal);

  // --- main row ---
  const main = el('div', 'main-row');

  const shop = el('aside', 'panel shop');
  shop.append(el('h2', '', '🌰 Seed Shop'));
  refs.cropCards = {};
  for (const cropId of CROP_ORDER) {
    const crop = CROPS[cropId];
    const card = el('div', 'crop-card');
    const icon = document.createElement('canvas');
    icon.width = 36; icon.height = 36; icon.className = 'crop-icon';
    drawCropIcon(icon, cropId);
    const info = el('div', 'crop-info');
    const nameRow = el('div', 'crop-name', crop.name);
    const meta = el('div', 'crop-meta', `${crop.days}d · sells ${crop.sell}`);
    const seasonsRow = el('div', 'crop-seasons');
    crop.seasons.forEach((m, i) => {
      const dot = el('span', 'season-dot' + (m >= 1.2 ? ' good' : m <= 0.5 ? ' bad' : ''), SEASONS[i][0]);
      dot.title = `${SEASONS[i]} ×${m}`;
      seasonsRow.append(dot);
    });
    info.append(nameRow, meta, seasonsRow);
    const right = el('div', 'crop-right');
    const owned = el('div', 'owned', '');
    const buy = el('button', 'btn small buy', `${crop.seed} 🪙`);
    buy.addEventListener('click', (e) => { e.stopPropagation(); cb.onBuy(cropId); });
    right.append(owned, buy);
    card.append(icon, info, right);
    card.title = crop.blurb;
    card.addEventListener('click', () => cb.onSeedSelect(cropId));
    refs.cropCards[cropId] = { card, owned, buy };
    shop.append(card);
  }
  shop.append(el('div', 'shop-note', 'Click a seed, then click a bed to plant. Keys 1–7 pick seeds.'));
  main.append(shop);

  const stage = el('section', 'stage');
  refs.canvas = document.createElement('canvas');
  refs.canvas.width = 960;
  refs.canvas.height = 640;
  refs.canvas.id = 'garden-canvas';
  stage.append(refs.canvas);
  refs.hint = el('div', 'hint', '');
  stage.append(refs.hint);
  main.append(stage);

  const side = el('aside', 'panel side');
  side.append(el('h2', '', '🧰 Tools'));
  const toolGrid = el('div', 'tool-grid');
  refs.toolBtns = {};
  for (const tool of TOOLS) {
    const b = el('button', 'tool-btn');
    b.append(el('span', 'tool-icon', tool.icon), el('span', 'tool-name', tool.name));
    b.title = tool.hint;
    b.addEventListener('click', () => cb.onTool(tool.id));
    refs.toolBtns[tool.id] = b;
    toolGrid.append(b);
  }
  side.append(toolGrid);

  side.append(el('h2', '', '🧺 Harvest Basket'));
  refs.basket = el('div', 'basket');
  side.append(refs.basket);
  refs.sellBtn = el('button', 'btn primary wide', 'Sell basket');
  refs.sellBtn.addEventListener('click', () => cb.onSell());
  side.append(refs.sellBtn);

  side.append(el('h2', '', '📋 Market Orders'));
  refs.orders = el('div', 'orders');
  side.append(refs.orders);
  refs.reputation = el('div', 'reputation', '');
  side.append(refs.reputation);

  side.append(el('h2', '', '🏆 Goal'));
  refs.goalBar = el('div', 'goal-bar');
  refs.goalFill = el('div', 'goal-fill');
  refs.goalBar.append(refs.goalFill);
  refs.goalText = el('div', 'goal-text', '');
  refs.unlocks = el('div', 'unlocks');
  side.append(refs.goalBar, refs.goalText, refs.unlocks);

  side.append(el('h2', '', '📜 Garden Log'));
  refs.log = el('div', 'log');
  side.append(refs.log);
  main.append(side);
  root.append(main);

  // --- overlays ---
  refs.titleOverlay = buildTitleOverlay(cb);
  refs.helpOverlay = buildHelpOverlay(cb);
  refs.summaryCard = buildSummaryCard(cb);
  refs.winOverlay = buildWinOverlay(cb);
  root.append(refs.titleOverlay, refs.helpOverlay, refs.summaryCard, refs.winOverlay);

  return refs;
}

function buildTitleOverlay(cb) {
  const overlay = el('div', 'overlay title-overlay');
  const card = el('div', 'overlay-card');
  card.append(el('div', 'title-sun', '🌻'));
  card.append(el('h1', '', 'Sunpatch Garden'));
  card.append(el('p', 'title-sub', 'Plant, water, and harvest your way through a year of seasons. Earn 500 coins before the year ends to become a Master Gardener!'));
  const play = el('button', 'btn primary big', '▶ Start Gardening');
  play.addEventListener('click', () => cb.onNewGame());
  const cont = el('button', 'btn big', '↩ Continue Garden');
  cont.addEventListener('click', () => cb.onContinue());
  const help = el('button', 'btn big', '? How to Play');
  help.addEventListener('click', () => cb.onHelp());
  card.append(play, cont, help);
  card.append(el('p', 'title-keys', 'Mouse, touch, or keyboard: arrows move · Enter acts · 1–7 seeds · Q W E R T tools · N ends the day'));
  overlay.append(card);
  overlay._continueBtn = cont;
  return overlay;
}

function buildHelpOverlay(cb) {
  const overlay = el('div', 'overlay hidden');
  const card = el('div', 'overlay-card help-card');
  card.append(el('h1', '', 'How to Play'));
  const rows = [
    ['🌱 Plant', 'Pick a seed in the shop (or press 1–6), then click an empty bed. Each crop grows in its own number of days — watch the green bar fill.'],
    ['🫗 Water', 'Crops only grow when the soil is damp. Dark soil is wet, pale soil is dry. Rain waters everything for free; heatwaves dry beds fast.'],
    ['🧺 Harvest', 'When a crop sparkles it is ripe. Click it with the Hand tool, then sell your basket. Fertile soil makes 3-star crops that sell for more.'],
    ['🍂 Feed the soil', 'Every harvest tires the soil. Compost (4 coins) restores fertility; resting a bed helps a little too.'],
    ['🐛 Pests', 'Aphids stop growth. Click them with the Hand to shoo them away.'],
    ['🗓 Seasons', 'Spring, Summer, Autumn, Winter — 10 days each. Crops grow faster and sell for more in their favourite season. Watch the calendar and tomorrow\'s forecast!'],
    ['📋 Market orders', 'Each season the market posts 3 orders. Sell a basket holding the ordered crop and quantity before the season ends to earn the bonus coins and a reputation star.'],
    ['↻ Rotation', 'Soil remembers the last crop family (root, fruit, flower, berry). Plant a different family next for +20% growth (green ↻ badge); repeating the family tires the soil (-15%).'],
    ['🐝 Bees & golden crops', 'Budding sunflowers send bees to leafy neighbours — pollinated crops harvest with +1 quality star. And now and then a ripening crop turns ★ GOLDEN ★: harvest it for double yield!'],
    ['🏆 Goal', 'Earn 500 coins in total to become a Master Gardener. Earnings unlock Moonberry and Star Melon seeds, the 3×3 Big Can, and a dawn Sprinkler.'],
  ];
  for (const [head, body] of rows) {
    const row = el('div', 'help-row');
    row.append(el('div', 'help-head', head), el('div', 'help-body', body));
    card.append(row);
  }
  const close = el('button', 'btn primary big', 'Back to the Garden');
  close.addEventListener('click', () => cb.onCloseHelp());
  card.append(close);
  overlay.append(card);
  return overlay;
}

function buildSummaryCard(cb) {
  const card = el('div', 'summary-card hidden');
  const title = el('h3', '', '');
  const body = el('div', 'summary-body');
  const btn = el('button', 'btn primary', 'Start the Day ☀');
  btn.addEventListener('click', () => cb.onDismissSummary());
  card.append(title, body, btn);
  card._title = title;
  card._body = body;
  return card;
}

function buildWinOverlay(cb) {
  const overlay = el('div', 'overlay hidden');
  const card = el('div', 'overlay-card');
  card.append(el('div', 'title-sun', '🏆'));
  card.append(el('h1', '', 'Master Gardener!'));
  card.append(el('p', 'title-sub', 'You earned 500 coins and grew a garden to be proud of. The seasons keep turning — keep gardening as long as you like!'));
  const keep = el('button', 'btn primary big', 'Keep Gardening 🌻');
  keep.addEventListener('click', () => cb.onDismissWin());
  const fresh = el('button', 'btn big', 'Start a New Garden');
  fresh.addEventListener('click', () => cb.onNewGame());
  card.append(keep, fresh);
  overlay.append(card);
  return overlay;
}

export function refreshUi(refs, state, muted) {
  refs.coins.textContent = `🪙 ${state.coins}`;
  const season = seasonOf(state.day);
  refs.calendarText.textContent = `Year ${state.year} · ${['Spring', 'Summer', 'Autumn', 'Winter'][season]} · Day ${dayOfSeason(state.day)} of 10`;
  const w = WEATHER[state.weather];
  const f = WEATHER[state.forecast];
  refs.weather.textContent = `${w.icon} ${w.name} · tomorrow ${f.icon} ${f.name}`;
  refs.mute.textContent = muted ? '🔇' : '🔊';

  refs.seasonBlocks.forEach(({ block, pipEls }, i) => {
    block.classList.toggle('current', i === season);
    pipEls.forEach((pip, d) => {
      pip.classList.toggle('done', i === season && d < dayOfSeason(state.day) - 1);
      pip.classList.toggle('today', i === season && d === dayOfSeason(state.day) - 1);
    });
  });

  for (const [id, btn] of Object.entries(refs.speedBtns)) {
    const active = (id === 'pause' && state.speed === 0) || (id === 'play' && state.speed === 1) || (id === 'fast' && state.speed === 3);
    btn.classList.toggle('active', active);
  }

  for (const cropId of CROP_ORDER) {
    const crop = CROPS[cropId];
    const { card, owned, buy } = refs.cropCards[cropId];
    const locked = crop.unlockEarned && state.earned < crop.unlockEarned;
    card.classList.toggle('selected', state.seedChoice === cropId && state.tool === 'seed');
    card.classList.toggle('locked', !!locked);
    owned.textContent = locked ? `🔒 earn ${crop.unlockEarned}` : `seeds: ${state.seeds[cropId] ?? 0}`;
    buy.disabled = !!locked || state.coins < crop.seed;
    buy.textContent = locked ? 'Locked' : `${crop.seed} 🪙`;
  }

  for (const [id, btn] of Object.entries(refs.toolBtns)) {
    btn.classList.toggle('active', state.tool === id);
  }

  // basket
  refs.basket.innerHTML = '';
  const entries = Object.entries(state.harvest).filter(([, n]) => n > 0);
  if (!entries.length) {
    refs.basket.append(el('div', 'basket-empty', 'Empty — harvest ripe crops with the Hand.'));
  } else {
    for (const [cropId, count] of entries) {
      const row = el('div', 'basket-row');
      const icon = document.createElement('canvas');
      icon.width = 24; icon.height = 24;
      drawCropIcon(icon, cropId);
      row.append(icon, el('span', '', `${CROPS[cropId].name} ×${count}`), el('span', 'basket-price', `${sellPrice(state, cropId) * count} 🪙`));
      refs.basket.append(row);
    }
  }
  const value = basketValue(state);
  refs.sellBtn.textContent = value > 0 ? `Sell basket · ${value} 🪙` : 'Sell basket';
  refs.sellBtn.disabled = value === 0;

  // market orders: progress counts the basket plus ripe beds
  refs.orders.innerHTML = '';
  const orders = state.orders ?? [];
  if (!orders.length) {
    refs.orders.append(el('div', 'basket-empty', 'New orders arrive with the season.'));
  } else {
    for (const order of orders) {
      const inBasket = state.harvest[order.cropId] ?? 0;
      const ripe = state.tiles.filter((t) => t.crop === order.cropId && t.growth >= 1).length;
      const row = el('div', 'basket-row order-row' + (order.done ? ' done' : ''));
      const icon = document.createElement('canvas');
      icon.width = 24; icon.height = 24;
      drawCropIcon(icon, order.cropId);
      const label = order.done
        ? `${CROPS[order.cropId].name} ×${order.qty} — filled!`
        : `${CROPS[order.cropId].name} ${Math.min(inBasket + ripe, order.qty)}/${order.qty} (basket ${inBasket})`;
      row.append(icon, el('span', '', label), el('span', 'basket-price', order.done ? '★' : `+${order.bonus} 🪙`));
      refs.orders.append(row);
    }
  }
  const rep = state.reputation ?? 0;
  refs.reputation.textContent = rep > 0 ? `Market reputation: ${'★'.repeat(Math.min(rep, 10))} (${rep} orders filled)` : 'Fill orders to earn market reputation stars.';

  const pct = Math.min(100, (state.earned / GOAL_COINS) * 100);
  refs.goalFill.style.width = `${pct}%`;
  refs.goalText.textContent = state.won
    ? `Master Gardener! Earned ${state.earned} 🪙 in total.`
    : `Earned ${state.earned} / ${GOAL_COINS} 🪙 to become a Master Gardener`;
  refs.unlocks.innerHTML = '';
  const unlockRows = [
    ['moonberry', 'Moonberry seeds', 150],
    ['bigcan', 'Big Can (3×3)', 250],
    ['sprinkler', 'Dawn Sprinkler', 400],
  ];
  for (const [id, name, at] of unlockRows) {
    refs.unlocks.append(el('div', 'unlock-row' + (state.unlocks[id] ? ' got' : ''), `${state.unlocks[id] ? '✅' : '🔒'} ${name} — earn ${at}`));
  }

  refs.log.innerHTML = '';
  for (const line of state.log.slice(-4)) refs.log.append(el('div', 'log-line', line));

  // hint line: describe the cursor tile + current tool
  const tile = state.tiles[state.cursor.y * 6 + state.cursor.x];
  let hint = '';
  if (tile && tile.crop) {
    const stage = growthStage(tile);
    hint = `${CROPS[tile.crop].name} · ${STAGE_NAMES[stage]} · moisture ${Math.round(tile.moisture)} · fertility ${Math.round(tile.fertility)}${tile.pest ? ' · 🐛 pests! Shoo them with the Hand' : ''}${stage === 4 ? ' · click with Hand to harvest!' : ''}`;
    if (tile.golden && stage === 4) hint += ' · ★ GOLDEN — double yield!';
    if (tile.pollinated) hint += ' · 🐝 pollinated (+1★)';
    if (tile.rotated) hint += ' · ↻ rotation bonus +20%';
    else if (tile.tired) hint += ' · tired soil (same family, -15%)';
  } else if (tile) {
    hint = `Empty bed · moisture ${Math.round(tile.moisture)} · fertility ${Math.round(tile.fertility)}`;
    if (tile.lastFamily) hint += ` · last family: ${tile.lastFamily} — plant a different family for ↻ +20%`;
  }
  const tool = TOOLS.find((t) => t.id === state.tool);
  if (state.tool === 'seed') hint += ` — planting ${CROPS[state.seedChoice].name} (${state.seeds[state.seedChoice] ?? 0} seeds)`;
  else if (tool) hint += ` — ${tool.name}: ${tool.hint}`;
  if (state.tool === 'compost') hint += ` (${COMPOST_COST} coins)`;
  refs.hint.textContent = hint;
}

export function showSummary(refs, state, summary) {
  const card = refs.summaryCard;
  card._title.textContent = `🌅 Day ${dayOfSeason(state.day)} of ${['Spring', 'Summer', 'Autumn', 'Winter'][seasonOf(state.day)]} — Year ${state.year}`;
  const lines = [];
  const w = WEATHER[state.weather];
  lines.push(`Today: ${w.icon} ${w.name}. Tomorrow: ${WEATHER[state.forecast].icon} ${WEATHER[state.forecast].name}.`);
  if (summary.ripened.length) lines.push(`✨ Ripened: ${summary.ripened.join(', ')} — harvest with the Hand!`);
  if (summary.golden?.length) lines.push(`★ GOLDEN: ${summary.golden.join(', ')} turned golden — double yield at harvest!`);
  if (summary.bees) lines.push(`🐝 Bees pollinated ${summary.bees} crop${summary.bees > 1 ? 's' : ''} (+1 quality star).`);
  if (summary.pests) lines.push(`🐛 ${summary.pests} bed${summary.pests > 1 ? 's' : ''} got aphids — shoo them!`);
  if (summary.died.length) lines.push(`🥀 Frost took: ${summary.died.join(', ')}.`);
  if (!summary.ripened.length && !summary.pests && !summary.died) lines.push('A quiet night. The garden grows on.');
  card._body.innerHTML = '';
  for (const line of lines) card._body.append(el('div', '', line));
  card.classList.remove('hidden');
}
