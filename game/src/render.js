// Canvas rendering: sky, beds, procedurally drawn plants at every
// growth stage, weather, particles, and the tool in hand.

import { COLS, ROWS, CROPS } from './config.js';
import { growthStage } from './garden.js';
import { seasonOf } from './state.js';

export const VIEW_W = 960;
export const VIEW_H = 640;
const GX = 70, GY = 150, TW = 136, TH = 112, GAP = 6;

export function tileRect(x, y) {
  return { x: GX + x * (TW + GAP), y: GY + y * (TH + GAP), w: TW, h: TH };
}
export function tileFromPoint(px, py) {
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const r = tileRect(x, y);
      if (px >= r.x && px < r.x + r.w && py >= r.y && py < r.y + r.h) return { x, y };
    }
  }
  return null;
}

const SKY = [
  ['#aee3ff', '#e8f9ff'], // spring
  ['#7ec8ff', '#dff4ff'], // summer
  ['#ffd9a0', '#fff3d9'], // autumn
  ['#c9d8ea', '#f2f7fc'], // winter
];

function lerpColor(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * t)).join(',')})`;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const particles = [];
  const floaters = [];
  let butterflies = [
    { x: 200, y: 200, p: 0.3, hue: '#f2a7c3' },
    { x: 700, y: 300, p: 2.1, hue: '#a7c8f2' },
  ];

  function spawnFx(kind, tx, ty, text = '') {
    const r = tileRect(tx, ty);
    const cx = r.x + r.w / 2, cy = r.y + r.h / 2;
    if (kind === 'water') {
      for (let i = 0; i < 44; i++) {
        particles.push({ kind, x: cx - 48 + Math.random() * 96, y: r.y - 34 - Math.random() * 26, vx: -8 + Math.random() * 16, vy: 150 + Math.random() * 110, life: 0.6, t: 0, size: 2.6 + Math.random() * 3 });
      }
    } else if (kind === 'harvest') {
      for (let i = 0; i < 18; i++) {
        const a = Math.random() * Math.PI * 2, sp = 30 + Math.random() * 70;
        particles.push({ kind: 'spark', x: cx, y: cy - 10, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40, life: 0.8, t: 0, size: 2 + Math.random() * 3 });
      }
      if (text) floaters.push({ x: cx, y: cy - 30, text, t: 0, life: 1.4 });
    } else if (kind === 'plant') {
      for (let i = 0; i < 8; i++) {
        particles.push({ kind: 'dirt', x: cx - 20 + Math.random() * 40, y: cy + 16, vx: -15 + Math.random() * 30, vy: -30 - Math.random() * 30, life: 0.5, t: 0, size: 2 + Math.random() * 2 });
      }
    } else if (kind === 'compost') {
      for (let i = 0; i < 12; i++) {
        particles.push({ kind: 'dirt', x: cx - 34 + Math.random() * 68, y: r.y + 6, vx: 0, vy: 60 + Math.random() * 40, life: 0.6, t: 0, size: 2.5 + Math.random() * 2.5 });
      }
    } else if (kind === 'shoo') {
      for (let i = 0; i < 3; i++) {
        particles.push({ kind: 'bug', x: cx - 14 + i * 14, y: cy - 16, vx: (i - 1) * 70, vy: -90 - Math.random() * 40, life: 0.9, t: 0, size: 4 });
      }
    }
  }

  function drawLeaf(x, y, len, angle, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(len * 0.5, -len * 0.32, len, 0);
    ctx.quadraticCurveTo(len * 0.5, len * 0.32, 0, 0);
    ctx.fill();
    ctx.restore();
  }

  function drawPlant(tile, r, time, index) {
    const crop = CROPS[tile.crop];
    const stage = growthStage(tile);
    const cx = r.x + r.w / 2;
    const base = r.y + r.h - 26;
    const wilt = tile.moisture < 25 && stage < 4;
    const sway = Math.sin(time / 700 + index * 1.7) * (wilt ? 0.02 : 0.06);
    const leafColor = wilt ? '#8a9a5b' : crop.leaf;
    // soft shadow so the plant sits in the soil
    ctx.fillStyle = 'rgba(40,25,5,0.22)';
    ctx.beginPath(); ctx.ellipse(cx, base + 4, 24, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.save();
    ctx.translate(cx, base);
    ctx.scale(1.42, 1.42);
    ctx.rotate(sway);

    if (stage === 0) {
      ctx.fillStyle = '#5d4126';
      ctx.beginPath(); ctx.ellipse(0, 2, 16, 5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e8d9a0';
      for (const dx of [-7, 0, 7]) { ctx.beginPath(); ctx.arc(dx, -1, 2.2, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
      return;
    }
    const h = [0, 16, 30, 40, 44][stage];
    // stem
    ctx.strokeStyle = wilt ? '#7d8a52' : '#3c7a3f';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(wilt ? 4 : 0, -h * 0.6, 0, -h); ctx.stroke();
    // leaves: a wide rosette at the base plus a tier up the stem, so
    // older plants read as leafy bushes rather than little pines
    if (stage >= 2) {
      for (const a of [-1.15, -0.55, 0.55, 1.15]) {
        drawLeaf(0, -3, 17 + stage * 2, a * (wilt ? 1.25 : 1), leafColor);
      }
    }
    const leafCount = [0, 3, 6, 7, 7][stage];
    for (let i = 0; i < leafCount; i++) {
      const ly = -h * (0.35 + 0.55 * (i / Math.max(1, leafCount - 1)));
      const side = i % 2 === 0 ? 1 : -1;
      drawLeaf(0, ly, 14 + stage * 2.5, side * (wilt ? 0.8 : 0.55), leafColor);
    }
    // crop tops
    if (stage >= 3) {
      const topY = -h - 4;
      if (tile.crop === 'sunflower') {
        ctx.fillStyle = '#8a5a2b';
        ctx.beginPath(); ctx.arc(0, topY, stage === 4 ? 11 : 6, 0, Math.PI * 2); ctx.fill();
        if (stage === 4) {
          ctx.fillStyle = crop.color;
          for (let i = 0; i < 10; i++) {
            const a = (i / 10) * Math.PI * 2;
            ctx.beginPath();
            ctx.ellipse(Math.cos(a) * 15, topY + Math.sin(a) * 15, 6, 3.4, a, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      } else if (tile.crop === 'tomato' && stage === 4) {
        ctx.fillStyle = crop.color;
        for (const [dx, dy] of [[-12, -15], [11, -22], [0, -7], [-6, -26]]) {
          ctx.beginPath(); ctx.arc(dx, dy, 8.4, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#ffb3a0'; ctx.beginPath(); ctx.arc(dx - 2.4, dy - 2.4, 2.4, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = crop.color;
        }
      } else if (tile.crop === 'starmelon' && stage === 4) {
        ctx.fillStyle = crop.color;
        ctx.beginPath(); ctx.ellipse(0, -3, 19, 12.5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#2c7a49'; ctx.lineWidth = 2;
        for (const dx of [-11, -4, 4, 11]) {
          ctx.beginPath(); ctx.ellipse(dx, -3, 3.4, 11.5, 0, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.fillStyle = '#ffe9a8';
        ctx.beginPath(); ctx.arc(0, -16, 3.2, 0, Math.PI * 2); ctx.fill();
      } else if (tile.crop === 'pumpkin' && stage === 4) {
        ctx.fillStyle = crop.color;
        ctx.beginPath(); ctx.ellipse(0, -4, 20, 14, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#c25e10'; ctx.lineWidth = 1.6;
        for (const dx of [-11, 0, 11]) { ctx.beginPath(); ctx.ellipse(dx, -4, 6, 13, 0, 0, Math.PI * 2); ctx.stroke(); }
      } else if (tile.crop === 'moonberry') {
        const glow = stage === 4 ? 0.55 + 0.3 * Math.sin(time / 300 + index) : 0.25;
        ctx.fillStyle = `rgba(154,124,255,${glow})`;
        ctx.beginPath(); ctx.arc(0, topY, 13, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = crop.color;
        for (const [dx, dy] of [[-8, -12], [7, -18], [1, -5]]) {
          ctx.beginPath(); ctx.arc(dx, dy, stage === 4 ? 5 : 3, 0, Math.PI * 2); ctx.fill();
        }
      } else if (stage === 3) {
        ctx.fillStyle = '#f7e8a0';
        ctx.beginPath(); ctx.arc(0, topY, 4.5, 0, Math.PI * 2); ctx.fill();
      }
    }
    if (stage === 4 && tile.crop === 'radish') {
      ctx.fillStyle = crop.color;
      ctx.beginPath(); ctx.ellipse(0, 1, 11.5, 8.6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffd9da'; ctx.beginPath(); ctx.ellipse(-3.6, -1.4, 3.8, 2.4, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ffd9da'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(0, 8); ctx.lineTo(0, 13); ctx.stroke();
    }
    if (stage === 4 && tile.crop === 'carrot') {
      ctx.fillStyle = crop.color;
      ctx.beginPath(); ctx.ellipse(0, 2, 10.5, 6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#c96a12'; ctx.lineWidth = 1.4;
      for (const dx of [-5, 0, 5]) { ctx.beginPath(); ctx.moveTo(dx, -1); ctx.lineTo(dx, 5); ctx.stroke(); }
    }
    ctx.restore();

    if (tile.pest) drawPests(r, time, index);
    if (stage === 4) {
      const s = 0.5 + 0.5 * Math.sin(time / 260 + index * 2.3);
      ctx.fillStyle = `rgba(255,236,150,${0.35 + 0.4 * s})`;
      ctx.beginPath(); ctx.arc(cx + 24, r.y + 20, 2.6 + s * 1.6, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx - 28, r.y + 30, 2 + s * 1.2, 0, Math.PI * 2); ctx.fill();
    }
    // Golden crop: a pulsing gold halo + star so it reads at a glance.
    if (tile.golden && stage === 4) {
      const pulse = 0.5 + 0.5 * Math.sin(time / 200 + index);
      ctx.strokeStyle = `rgba(255,190,40,${0.55 + 0.4 * pulse})`;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(cx, r.y + r.h - 58, 26 + pulse * 4, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#ffbe28';
      ctx.font = 'bold 15px system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('★ GOLDEN ★', cx, r.y + 13);
    }
    // Bees: sunflowers draw a little orbiting trio; pollinated
    // neighbours carry one bee so the +1 star link is visible.
    if (tile.crop === 'sunflower' && stage >= 3) drawBees(cx, r.y + r.h - 78, time, index, 3);
    else if (tile.pollinated && stage >= 2) drawBees(cx, r.y + r.h - 66, time, index, 1);
    // Rotation badges: green ↻ for fresh-family soil, brown for tired.
    if (tile.rotated || tile.tired) {
      ctx.fillStyle = tile.rotated ? '#3e9b4f' : '#8a6a3f';
      ctx.beginPath(); ctx.arc(r.x + 14, r.y + 14, 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('↻', r.x + 14, r.y + 14.5);
    }
  }

  function drawBees(cx, cy, time, index, count) {
    for (let i = 0; i < count; i++) {
      const a = time / 420 + index * 1.3 + i * (Math.PI * 2 / count);
      const bx = cx + Math.cos(a) * 22;
      const by = cy + Math.sin(a) * 8 + Math.sin(time / 130 + i * 2) * 2;
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath(); ctx.ellipse(bx - 2, by - 3, 4, 2.2, -0.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(bx + 2, by - 3, 4, 2.2, 0.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f5c542';
      ctx.beginPath(); ctx.ellipse(bx, by, 4.6, 3.4, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#3d2b12';
      ctx.fillRect(bx - 1, by - 3, 2, 6);
    }
  }

  function drawPests(r, time, index) {
    const cx = r.x + r.w / 2, cy = r.y + r.h - 52;
    for (let i = 0; i < 3; i++) {
      const bx = cx - 16 + i * 16 + Math.sin(time / 180 + i * 2 + index) * 3;
      const by = cy + Math.cos(time / 220 + i * 1.7) * 3;
      ctx.fillStyle = '#5b8c3e';
      ctx.beginPath(); ctx.ellipse(bx, by, 5, 4, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#3c5c28'; ctx.lineWidth = 1.2;
      for (const s of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(bx + s * 4, by); ctx.lineTo(bx + s * 8, by + 3); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(bx + s * 4, by - 1); ctx.lineTo(bx + s * 8, by - 4); ctx.stroke();
      }
      ctx.fillStyle = '#22330f';
      ctx.beginPath(); ctx.arc(bx + 3, by - 1, 1.3, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#d93b2b';
    ctx.beginPath(); ctx.arc(r.x + r.w - 14, r.y + 14, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('!', r.x + r.w - 14, r.y + 14.5);
  }

  function drawCan(x, y, tilt, scale = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt);
    ctx.scale(scale, scale);
    ctx.fillStyle = '#4a90b8';
    ctx.beginPath();
    ctx.moveTo(-13, -6); ctx.lineTo(10, -6); ctx.lineTo(13, 12); ctx.lineTo(-10, 12); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#3a7396';
    ctx.fillRect(-13, -9, 23, 4);
    ctx.strokeStyle = '#3a7396'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(10, -2); ctx.lineTo(24, 4); ctx.stroke();
    ctx.beginPath(); ctx.arc(-4, -12, 7, Math.PI, 0); ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.arc(-1, 3, 3.4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function draw(state, time, hoverTile) {
    const season = seasonOf(state.day);
    const dayT = state.dayClock;
    // sky
    const grad = ctx.createLinearGradient(0, 0, 0, 170);
    grad.addColorStop(0, SKY[season][0]);
    grad.addColorStop(1, SKY[season][1]);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    // sun arc
    const sunX = 90 + dayT * 780, sunY = 96 - Math.sin(dayT * Math.PI) * 58;
    ctx.fillStyle = state.weather === 'frost' ? '#eef3f8' : '#ffd94d';
    ctx.beginPath(); ctx.arc(sunX, sunY, 21, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,217,77,0.3)';
    ctx.beginPath(); ctx.arc(sunX, sunY, 31, 0, Math.PI * 2); ctx.fill();
    // clouds
    ctx.fillStyle = state.weather === 'rain' ? 'rgba(120,135,155,0.85)' : 'rgba(255,255,255,0.9)';
    for (let i = 0; i < 4; i++) {
      const cx = ((time / 90 + i * 260) % 1120) - 80;
      const cy = 30 + (i % 2) * 26;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 42, 14, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 26, cy + 3, 30, 11, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // distant hills + fence
    ctx.fillStyle = season === 3 ? '#dfe9e2' : '#9ed08a';
    ctx.beginPath(); ctx.ellipse(240, 168, 340, 42, 0, Math.PI, 0); ctx.fill();
    ctx.beginPath(); ctx.ellipse(740, 172, 380, 46, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = season === 3 ? '#eef4ea' : '#7fb069';
    ctx.fillRect(0, 150, VIEW_W, VIEW_H - 150);
    ctx.fillStyle = '#a9743f';
    for (let x = 18; x < VIEW_W; x += 46) ctx.fillRect(x, 128, 7, 34);
    ctx.fillRect(0, 138, VIEW_W, 5);
    // sign
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(452, 104, 8, 30);
    ctx.fillStyle = '#f7ead1';
    ctx.beginPath(); ctx.roundRect(398, 78, 116, 30, 6); ctx.fill();
    ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#5d4126';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('Sunpatch Garden', 456, 94);

    // beds
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        const tile = state.tiles[y * COLS + x];
        const r = tileRect(x, y);
        ctx.fillStyle = '#8a5a2b';
        ctx.beginPath(); ctx.roundRect(r.x - 3, r.y - 3, r.w + 6, r.h + 6, 8); ctx.fill();
        ctx.fillStyle = lerpColor('#c49a63', '#5d3d20', tile.moisture / 100);
        ctx.beginPath(); ctx.roundRect(r.x, r.y, r.w, r.h, 6); ctx.fill();
        // per-bed soil tone + a few stones, so beds don't look stamped out
        const tone = ((x * 31 + y * 17) % 5) / 5;
        ctx.fillStyle = `rgba(${tone > 0.5 ? '255,230,180' : '30,18,4'},${0.05 + tone * 0.05})`;
        ctx.beginPath(); ctx.roundRect(r.x, r.y, r.w, r.h, 6); ctx.fill();
        ctx.fillStyle = 'rgba(120,105,85,0.55)';
        for (let st = 0; st < 3; st++) {
          ctx.beginPath();
          ctx.ellipse(r.x + 16 + ((st * 41 + x * 7 + y * 11) % (r.w - 32)), r.y + 14 + ((st * 29 + x * 5) % (r.h - 28)), 3.4, 2.2, 0.4, 0, Math.PI * 2);
          ctx.fill();
        }
        // grass tufts on the frame corners
        ctx.strokeStyle = season === 3 ? '#b9cdb4' : '#5d9c4a';
        ctx.lineWidth = 1.8;
        for (const [gx, gy] of [[r.x + 4, r.y + 4], [r.x + r.w - 4, r.y + 5], [r.x + 5, r.y + r.h - 3]]) {
          ctx.beginPath();
          ctx.moveTo(gx, gy); ctx.lineTo(gx - 2.4, gy - 6);
          ctx.moveTo(gx + 2, gy); ctx.lineTo(gx + 3.4, gy - 7);
          ctx.stroke();
        }
        // furrows + fertility speckles
        ctx.strokeStyle = 'rgba(0,0,0,0.13)';
        ctx.lineWidth = 3;
        for (let f = 1; f <= 3; f++) {
          ctx.beginPath();
          ctx.moveTo(r.x + 8, r.y + (r.h / 4) * f);
          ctx.lineTo(r.x + r.w - 8, r.y + (r.h / 4) * f);
          ctx.stroke();
        }
        ctx.fillStyle = 'rgba(255,240,200,0.5)';
        const dots = Math.round(tile.fertility / 20);
        for (let d = 0; d < dots; d++) {
          ctx.beginPath();
          ctx.arc(r.x + 14 + ((d * 37 + x * 13) % (r.w - 28)), r.y + 12 + ((d * 23 + y * 17) % (r.h - 24)), 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
        // moisture sheen
        if (tile.moisture > 70) {
          ctx.fillStyle = 'rgba(120,190,255,0.16)';
          ctx.beginPath(); ctx.roundRect(r.x, r.y, r.w, r.h, 6); ctx.fill();
        }
        if (tile.crop) drawPlant(tile, r, time, y * COLS + x);
        // growth bar for growing crops
        if (tile.crop && tile.growth < 1) {
          ctx.fillStyle = 'rgba(0,0,0,0.25)';
          ctx.beginPath(); ctx.roundRect(r.x + 14, r.y + r.h - 13, r.w - 28, 6, 3); ctx.fill();
          ctx.fillStyle = tile.pest ? '#d93b2b' : '#7ed957';
          ctx.beginPath(); ctx.roundRect(r.x + 14, r.y + r.h - 13, (r.w - 28) * tile.growth, 6, 3); ctx.fill();
        }
      }
    }

    // cursor + tool in hand
    const cur = hoverTile ?? state.cursor;
    const cr = tileRect(cur.x, cur.y);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(cr.x - 5, cr.y - 5, cr.w + 10, cr.h + 10, 10); ctx.stroke();
    ctx.strokeStyle = '#f5c542';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.roundRect(cr.x - 8, cr.y - 8, cr.w + 16, cr.h + 16, 12); ctx.stroke();
    if (state.tool === 'can') {
      drawCan(cr.x + cr.w - 22, cr.y + 22, -0.55, 1.75);
    } else if (state.tool === 'seed') {
      ctx.font = '26px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('🌱', cr.x + cr.w - 12, cr.y + 22);
    } else if (state.tool === 'hand') {
      ctx.font = '24px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('✋', cr.x + cr.w - 12, cr.y + 22);
    } else if (state.tool === 'compost') {
      ctx.font = '24px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('🍂', cr.x + cr.w - 12, cr.y + 22);
    } else if (state.tool === 'shovel') {
      ctx.font = '24px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('⛏', cr.x + cr.w - 12, cr.y + 22);
    }

    // butterflies
    for (const b of butterflies) {
      b.p += 0.008;
      b.x += Math.sin(b.p * 2.1) * 1.1;
      b.y += Math.cos(b.p * 3.3) * 0.8;
      if (b.x < 60) b.x = 60; if (b.x > 900) b.x = 900;
      if (b.y < 170) b.y = 170; if (b.y > 560) b.y = 560;
      const flap = Math.sin(time / 60 + b.p * 9) * 0.7;
      ctx.fillStyle = b.hue;
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.beginPath(); ctx.ellipse(-5, 0, 6, 3.4, flap, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(5, 0, 6, 3.4, -flap, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // weather overlays
    if (state.weather === 'rain') {
      ctx.strokeStyle = 'rgba(90,140,200,0.55)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let i = 0; i < 90; i++) {
        const rx = (i * 137 + time * 0.55) % VIEW_W;
        const ry = (i * 89 + time * 0.9) % VIEW_H;
        ctx.moveTo(rx, ry); ctx.lineTo(rx - 3, ry + 13);
      }
      ctx.stroke();
    }
    if (state.weather === 'frost') {
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      for (let i = 0; i < 70; i++) {
        const rx = (i * 149 + Math.sin(time / 900 + i) * 12 + VIEW_W) % VIEW_W;
        const ry = (i * 97 + time * 0.12) % VIEW_H;
        ctx.beginPath(); ctx.arc(rx, ry, 2, 0, Math.PI * 2); ctx.fill();
      }
    }
    // dusk tint at day edges
    const edge = Math.max(0, 1 - Math.min(dayT, 1 - dayT) * 6);
    if (edge > 0) {
      ctx.fillStyle = `rgba(255,150,60,${0.13 * edge})`;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }

    // particles + floaters
    const dt = 1 / 60;
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.t += dt;
      if (p.t > p.life) { particles.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.kind === 'spark' || p.kind === 'dirt') p.vy += 160 * dt;
      const a = 1 - p.t / p.life;
      if (p.kind === 'water') {
        ctx.fillStyle = `rgba(80,160,255,${a})`;
        ctx.beginPath(); ctx.ellipse(p.x, p.y, p.size * 0.7, p.size * 1.4, 0, 0, Math.PI * 2); ctx.fill();
      } else if (p.kind === 'spark') {
        ctx.fillStyle = `rgba(255,220,90,${a})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
      } else if (p.kind === 'bug') {
        ctx.fillStyle = `rgba(91,140,62,${a})`;
        ctx.beginPath(); ctx.ellipse(p.x, p.y, p.size, p.size * 0.8, 0, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.fillStyle = `rgba(110,76,40,${a})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
      }
    }
    for (let i = floaters.length - 1; i >= 0; i--) {
      const f = floaters[i];
      f.t += dt;
      if (f.t > f.life) { floaters.splice(i, 1); continue; }
      ctx.font = 'bold 17px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = `rgba(255,255,255,${1 - f.t / f.life})`;
      ctx.strokeStyle = `rgba(90,60,10,${1 - f.t / f.life})`;
      ctx.lineWidth = 3;
      const y = f.y - f.t * 34;
      ctx.strokeText(f.text, f.x, y);
      ctx.fillText(f.text, f.x, y);
    }
  }

  return { draw, spawnFx };
}
