// Sunpatch Garden — boot, game loop, and tool handling.
// Ties the simulation (garden.js), economy, renderer, UI, and input
// together; a day lasts DAY_SECONDS at 1x, then the garden advances.

import { DAY_SECONDS, GOAL_COINS } from './config.js';
import { createState, loadGame, saveGame, clearSave, hasSave, tileAt, logLine } from './state.js';
import { plantSeed, waterTile, compostTile, shovelTile, harvestTile, shooPest, advanceDay } from './garden.js';
import { buySeed, sellBasket, checkUnlocks, ensureOrders } from './economy.js';
import { createRenderer } from './render.js';
import { buildUi, refreshUi, showSummary } from './ui.js';
import { attachInput } from './input.js';
import { sfx, isMuted, setMuted, startAmbience } from './audio.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const shotSeed = Number(params.get('seed') ?? 1) || 1;

let state = createState();
let playing = false;
let summaryOpen = false;
let winShown = false;

const root = document.getElementById('app');
const callbacks = {
  onTool(id) {
    state.tool = id;
    sfx.click();
    refresh();
  },
  onSeedSelect(cropId) {
    state.seedChoice = cropId;
    state.tool = 'seed';
    sfx.click();
    refresh();
  },
  onBuy(cropId) {
    if (buySeed(state, cropId)) {
      state.seedChoice = cropId;
      state.tool = 'seed';
      sfx.coin();
    } else sfx.denied();
    refresh();
  },
  onSell() {
    const total = sellBasket(state);
    if (total) {
      sfx.coin();
      if (checkUnlocks(state).length) sfx.unlock();
      if (!state.won && state.earned >= GOAL_COINS) {
        state.won = true;
        showWin();
      }
    } else sfx.denied();
    saveGame(state);
    refresh();
  },
  onEndDay() {
    if (!playing || summaryOpen) return;
    endDay();
  },
  onSpeed(id) {
    state.speed = id === 'pause' ? 0 : id === 'fast' ? 3 : 1;
    sfx.click();
    refresh();
  },
  onMute() {
    setMuted(!isMuted());
    refresh();
  },
  onHelp() {
    refs.helpOverlay.classList.remove('hidden');
    sfx.click();
  },
  onCloseHelp() {
    refs.helpOverlay.classList.add('hidden');
    sfx.click();
  },
  onNewGame() {
    clearSave();
    Object.assign(state, createState((Math.random() * 1e9) | 0));
    winShown = false;
    startPlaying();
  },
  onContinue() {
    const loaded = loadGame();
    if (loaded) Object.assign(state, loaded);
    startPlaying();
  },
  onDismissSummary() {
    summaryOpen = false;
    refs.summaryCard.classList.add('hidden');
    sfx.click();
  },
  onDismissWin() {
    refs.winOverlay.classList.add('hidden');
    sfx.click();
  },
  applyTool(x, y) {
    if (!playing || summaryOpen) return;
    const tile = tileAt(state, x, y);
    if (!tile) return;
    let ev = null;
    if (state.tool === 'seed') {
      ev = plantSeed(state, x, y, state.seedChoice);
      if (ev) {
        renderer.spawnFx('plant', x, y); sfx.plant();
        if (ev.rotated) logLine(state, '↻ Fresh-family soil — rotation bonus +20% growth!');
        else if (ev.tired) logLine(state, 'Tired soil: same family as last time (-15%). Rotate families for a bonus.');
      }
      else if ((state.seeds[state.seedChoice] ?? 0) <= 0) {
        logLine(state, `No ${state.seedChoice} seeds left — buy more in the shop!`);
        sfx.denied();
      }
    } else if (state.tool === 'can') {
      ev = waterTile(state, x, y);
      if (ev) {
        for (const t of ev.tiles) renderer.spawnFx('water', t.x, t.y);
        sfx.water();
      }
    } else if (state.tool === 'compost') {
      ev = compostTile(state, x, y);
      if (ev) { renderer.spawnFx('compost', x, y); sfx.compost(); }
      else { logLine(state, 'Compost costs 4 coins.'); sfx.denied(); }
    } else if (state.tool === 'shovel') {
      ev = shovelTile(state, x, y);
      if (ev) { renderer.spawnFx('plant', x, y); sfx.shovel(); }
    } else { // hand: pests first, then harvest
      ev = shooPest(state, x, y);
      if (ev) { renderer.spawnFx('shoo', x, y); sfx.shoo(); }
      else {
        ev = harvestTile(state, x, y);
        if (ev) {
          renderer.spawnFx('harvest', x, y, ev.golden ? `★ GOLDEN ${ev.cropId}! ×2` : `${ev.cropId}! ${'★'.repeat(ev.stars)}`);
          if (ev.golden) { sfx.unlock(); logLine(state, `★ Golden ${ev.cropId} harvested — double yield!`); }
          else sfx.harvest();
        }
      }
    }
    saveGame(state);
    refresh();
  },
};

const refs = buildUi(root, callbacks);
const renderer = createRenderer(refs.canvas);
const input = attachInput(refs.canvas, state, callbacks);

function refresh() {
  refreshUi(refs, state, isMuted());
}

function showWin() {
  if (winShown) return;
  winShown = true;
  refs.winOverlay.classList.remove('hidden');
  sfx.unlock();
}

function startPlaying() {
  playing = true;
  summaryOpen = false;
  ensureOrders(state);
  refs.titleOverlay.classList.add('hidden');
  refs.helpOverlay.classList.add('hidden');
  refs.winOverlay.classList.add('hidden');
  refs.summaryCard.classList.add('hidden');
  startAmbience();
  sfx.dayEnd();
  saveGame(state);
  refresh();
}

function endDay() {
  const summary = advanceDay(state);
  sfx.dayEnd();
  ensureOrders(state); // a new season posts fresh market orders
  if (summary.golden?.length) sfx.unlock();
  const newly = checkUnlocks(state);
  if (newly.length) sfx.unlock();
  if (state.won) showWin();
  saveGame(state);
  summaryOpen = true;
  showSummary(refs, state, summary);
  refresh();
}

// --- boot ---
if (shotName) {
  const staged = stageShot(shotName, shotSeed);
  Object.assign(state, staged.state);
  playing = true;
  refs.titleOverlay.classList.add('hidden');
  for (const fx of staged.fx) renderer.spawnFx(fx.kind, fx.x, fx.y, fx.text ?? '');
  // keep the staged action alive so any frame shows it mid-motion
  setInterval(() => {
    for (const fx of staged.fx) renderer.spawnFx(fx.kind, fx.x, fx.y, fx.text ?? '');
  }, 750);
  refresh();
} else {
  refs.titleOverlay._continueBtn.style.display = hasSave() ? '' : 'none';
  // a lively garden behind the title card
  const staged = stageShot('cover', 7);
  Object.assign(state, staged.state);
  state.speed = 0;
  refresh();
}

let last = performance.now();
function loop(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (playing && !summaryOpen && state.speed > 0) {
    state.dayClock += (dt * state.speed) / DAY_SECONDS;
    if (state.dayClock >= 1) endDay();
  }
  renderer.draw(state, now, input.getHover());
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

// keep the HUD hint in step with the moving cursor
setInterval(() => { if (playing) refresh(); }, 400);
