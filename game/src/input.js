// Pointer, touch, and keyboard input. Everything funnels into
// applyTool(x, y) in main.js so mouse, touch, and keys play identically.

import { COLS, ROWS, CROP_ORDER } from './config.js';
import { tileFromPoint, VIEW_W, VIEW_H } from './render.js';

const TOOL_KEYS = { q: 'hand', w: 'can', e: 'seed', r: 'compost', t: 'shovel' };

export function attachInput(canvas, state, cb) {
  let hoverTile = null;

  function toCanvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    const clientX = event.touches ? event.touches[0].clientX : event.clientX;
    const clientY = event.touches ? event.touches[0].clientY : event.clientY;
    return {
      x: ((clientX - rect.left) / rect.width) * VIEW_W,
      y: ((clientY - rect.top) / rect.height) * VIEW_H,
    };
  }

  canvas.addEventListener('pointermove', (event) => {
    const p = toCanvasPoint(event);
    hoverTile = tileFromPoint(p.x, p.y);
    if (hoverTile) state.cursor = { ...hoverTile };
  });
  canvas.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    const p = toCanvasPoint(event);
    const tile = tileFromPoint(p.x, p.y);
    if (tile) {
      state.cursor = { ...tile };
      cb.applyTool(tile.x, tile.y);
    }
  });
  canvas.addEventListener('pointerleave', () => { hoverTile = null; });

  window.addEventListener('keydown', (event) => {
    if (event.repeat && !event.key.startsWith('Arrow')) return;
    const key = event.key.toLowerCase();
    const cur = state.cursor;
    if (key === 'arrowleft') { cur.x = Math.max(0, cur.x - 1); event.preventDefault(); }
    else if (key === 'arrowright') { cur.x = Math.min(COLS - 1, cur.x + 1); event.preventDefault(); }
    else if (key === 'arrowup') { cur.y = Math.max(0, cur.y - 1); event.preventDefault(); }
    else if (key === 'arrowdown') { cur.y = Math.min(ROWS - 1, cur.y + 1); event.preventDefault(); }
    else if (key === 'enter' || key === ' ') { cb.applyTool(cur.x, cur.y); event.preventDefault(); }
    else if (TOOL_KEYS[key]) cb.onTool(TOOL_KEYS[key]);
    else if (key >= '1' && key <= '7') cb.onSeedSelect(CROP_ORDER[Number(key) - 1]);
    else if (key === 'n') cb.onEndDay();
    else if (key === 'p') cb.onSpeed(state.speed === 0 ? 'play' : 'pause');
    else if (key === 'm') cb.onMute();
    else if (key === 's') cb.onSell();
  });

  return { getHover: () => hoverTile };
}
