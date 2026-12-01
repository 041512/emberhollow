// All drawing for Emberhollow, Soul Knight-style pixel art:
// every sprite is a string-grid pixel map (sprites.js), drawn with crisp
// fillRects and a dark outline. No images, no fonts from the network.
import { BLUEPRINTS, VIEW_H, VIEW_W, WORLD } from './config.js';
import {
  BUSH, FIRE_A, FIRE_B, FLOWER, ICON_BERRY, ICON_FIBER, ICON_MOON, ICON_STONE, ICON_WOOD,
  KEEPER, MOON, MOONFLOWER, PINE, ROCK, SHELTER, SPIKE, TORCH, TREE, TUFT, WALL, WOLF, WOLF_EYES,
  drawSprite,
} from './sprites.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_PAUSED = 2;
export const SCREEN_OVER = 3;
export const SCREEN_WIN = 4;

const TAU = Math.PI * 2;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const OUTLINE = '#23232e';
const PANEL = 'rgba(16,18,28,0.82)';

function skyColors(daylight) {
  if (daylight > 0.7) return { g1: '#7ec850', g2: '#71b844', water: '#4fb3e8', water2: '#79c4e6' };
  if (daylight > 0.35) return { g1: '#8a9a48', g2: '#7d8c3e', water: '#4a90c0', water2: '#5fa8d0' };
  return { g1: '#2c4a33', g2: '#27412c', water: '#1d3a52', water2: '#24455f' };
}

function pxText(ctx, text, x, y, color, size = 13, align = 'left') {
  ctx.font = `bold ${size}px "Courier New", monospace`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillStyle = OUTLINE;
  for (const [dx, dy] of [[-2, 0], [2, 0], [0, -2], [0, 2]]) ctx.fillText(text, x + dx, y + dy);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.textAlign = 'left';
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let camX = 0, camY = 0;
  const tufts = [];
  let s = 1234567;
  const rnd = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
  for (let i = 0; i < 260; i++) tufts.push({ x: rnd() * WORLD.w, y: rnd() * WORLD.h, flower: rnd() < 0.25 });
  for (let i = 0; i < 26; i++) tufts.push({ x: rnd() * WORLD.w, y: rnd() * WORLD.h, flower: true });

  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.floor(canvas.clientWidth * dpr);
    canvas.height = Math.floor(canvas.clientHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function viewScale() { return Math.min(canvas.clientWidth / VIEW_W, canvas.clientHeight / VIEW_H); }
  function camera(state) {
    const scale = viewScale();
    const vw = canvas.clientWidth / scale, vh = canvas.clientHeight / scale;
    camX = clamp(state.player.x - vw / 2, 0, Math.max(0, WORLD.w - vw));
    camY = clamp(state.player.y - vh / 2, 0, Math.max(0, WORLD.h - vh));
    return { scale, vw, vh, camX, camY };
  }
  function toWorld(sx, sy) {
    const scale = viewScale();
    return { x: camX + sx / scale, y: camY + sy / scale };
  }
  function circle(x, y, r, fill) { ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }
  function ellipse(x, y, rx, ry, fill) { ctx.fillStyle = fill; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.fill(); }
  function panel(x, y, w, h) {
    ctx.fillStyle = PANEL; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#f2f2e8'; ctx.fillRect(x, y, w, 3); ctx.fillRect(x, y, 3, h);
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(x, y + h - 3, w, 3); ctx.fillRect(x + w - 3, y, 3, h);
  }
  function segBar(x, y, w, frac, fill, empty) {
    const n = 20, gap = 2, sw = (w - gap * (n - 1)) / n;
    for (let i = 0; i < n; i++) {
      ctx.fillStyle = i / n < frac ? fill : empty;
      ctx.fillRect(x + i * (sw + gap), y, sw, 14);
    }
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(x - 2, y - 2, w + 4, 2); ctx.fillRect(x - 2, y + 14, w + 4, 2);
    ctx.fillRect(x - 2, y - 2, 2, 18); ctx.fillRect(x + w, y - 2, 2, 18);
  }

  function drawGround(state, dl, vw, vh) {
    const pal = skyColors(dl);
    // checkerboard grass tiles, 40 px
    const T = 40;
    const x0 = Math.floor((camX - 20) / T) * T, y0 = Math.floor((camY - 20) / T) * T;
    for (let y = y0; y < camY + vh + 40; y += T) {
      for (let x = x0; x < camX + vw + 40; x += T) {
        const odd = (Math.floor(x / T) + Math.floor(y / T)) % 2 === 0;
        ctx.fillStyle = odd ? pal.g1 : pal.g2;
        ctx.fillRect(x, y, T, T);
      }
    }
    // pixel speckles + tufts / flowers
    for (const t of tufts) {
      if (t.x < camX - 20 || t.x > camX + vw + 20 || t.y < camY - 20 || t.y > camY + vh + 20) continue;
      drawSprite(ctx, t.flower ? FLOWER : TUFT, t.x, t.y + 6, 2);
    }
    // the pond, bottom-right, with a chunky outline
    ellipse(WORLD.w - 330, WORLD.h - 300, 210, 130, '#2a6a9a');
    ellipse(WORLD.w - 330, WORLD.h - 300, 198, 118, pal.water);
    ellipse(WORLD.w - 330, WORLD.h - 300, 168, 94, pal.water2);
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.fillRect(WORLD.w - 430, WORLD.h - 340, 60, 8);
    ctx.fillRect(WORLD.w - 400, WORLD.h - 320, 40, 8);
    // world border: dark pines as a thick frame
    ctx.fillStyle = '#1e2f22';
    ctx.fillRect(0, 0, WORLD.w, 24); ctx.fillRect(0, WORLD.h - 24, WORLD.w, 24);
    ctx.fillRect(0, 0, 24, WORLD.h); ctx.fillRect(WORLD.w - 24, 0, 24, WORLD.h);
  }

  function drawNode(n, t) {
    if (n.kind === 'moonflower') {
      // soft blue glow, then the flower
      ctx.fillStyle = 'rgba(122,162,255,0.22)';
      ctx.beginPath(); ctx.arc(n.x, n.y - 8, 26 + Math.sin(t * 2 + n.sway) * 4, 0, TAU); ctx.fill();
      drawSprite(ctx, MOONFLOWER, n.x, n.y + 12, 3);
      return;
    }
    if (n.kind === 'tree') drawSprite(ctx, (Math.floor(n.x + n.y) % 2 === 0) ? TREE : PINE, n.x, n.y + 14, 3);
    else if (n.kind === 'rock') drawSprite(ctx, ROCK, n.x, n.y + 12, 3);
    else drawSprite(ctx, BUSH, n.x, n.y + 12, 3);
    if (n.hp < n.maxHp) segBar(n.x - 20, n.y - 56, 40, n.hp / n.maxHp, '#ffd166', 'rgba(0,0,0,0.4)');
  }

  function drawBuilding(b, t) {
    if (b.id === 'moon') { drawSprite(ctx, MOON, b.x, b.y + 14, 3); return; }
    if (b.id === 'fire') drawSprite(ctx, Math.floor(t * 3 + b.flicker) % 2 === 0 ? FIRE_A : FIRE_B, b.x, b.y + 16, 3);
    else if (b.id === 'wall') drawSprite(ctx, WALL, b.x, b.y + 12, 3);
    else if (b.id === 'torch') drawSprite(ctx, TORCH, b.x, b.y + 12, 3);
    else if (b.id === 'spike') drawSprite(ctx, SPIKE, b.x, b.y + 10, 3);
    else if (b.id === 'shelter') drawSprite(ctx, SHELTER, b.x, b.y + 14, 3);
    if (b.hp < b.maxHp && b.id !== 'fire') segBar(b.x - 20, b.y - 40, 40, b.hp / b.maxHp, '#ff6b6b', 'rgba(0,0,0,0.4)');
  }

  function drawWolf(w, t, player) {
    const bob = Math.sin(t * 8 + w.growl) * 2;
    const flip = w.x > player.x; // faces the player
    const flash = w.hitFlash > 0;
    const scale = w.alpha ? 4 : 3;
    const feetY = w.y + 12 + bob;
    drawSprite(ctx, WOLF, w.x, feetY, scale, flip, flash ? 0.6 : 1);
    if (!w.tamed) drawSprite(ctx, WOLF_EYES, w.x, feetY, scale, flip);
    if (w.alpha) {
      // gold crown spikes above the head
      ctx.fillStyle = '#ffd166';
      const cx = flip ? w.x - 30 : w.x + 10;
      ctx.fillRect(cx, feetY - 52, 6, 8);
      ctx.fillRect(cx + 8, feetY - 56, 6, 12);
      ctx.fillRect(cx + 16, feetY - 52, 6, 8);
    }
    if (w.tamed) {
      // amber collar + a little heart: this wolf fights for you
      ctx.fillStyle = '#ffb347';
      ctx.fillRect(w.x - 12, feetY - 22, 24, 5);
      ctx.fillStyle = '#ff8ab0';
      ctx.fillRect(w.x - 4, feetY - 44, 8, 8);
      ctx.fillRect(w.x - 7, feetY - 41, 4, 4);
      ctx.fillRect(w.x + 3, feetY - 41, 4, 4);
    }
    if (w.hp < w.maxHp) segBar(w.x - 22, w.y - (w.alpha ? 52 : 34), 44, w.hp / w.maxHp, w.tamed ? '#a8e6a1' : '#ff6b6b', 'rgba(0,0,0,0.5)');
  }

  function drawPlayer(p, t) {
    const bob = p.moving ? Math.sin(t * 12) * 2 : 0;
    const flip = Math.cos(p.facing) < 0;
    // shadow as chunky squares
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fillRect(p.x - 14, p.y + 12, 28, 6);
    if (p.invuln > 0 && Math.floor(t * 12) % 2 === 0) ctx.globalAlpha = 0.45;
    drawSprite(ctx, KEEPER, p.x, p.y + 14 + bob, 3, flip);
    ctx.globalAlpha = 1;
    // lantern glow square in the facing hand
    const lx = p.x + Math.cos(p.facing) * 22, ly = p.y - 2 + Math.sin(p.facing) * 14 + bob;
    ctx.fillStyle = OUTLINE; ctx.fillRect(lx - 5, ly - 5, 10, 10);
    ctx.fillStyle = '#ffb347'; ctx.fillRect(lx - 3, ly - 3, 6, 6);
    // axe swing: pixel axe head travelling along an arc
    if (p.swing > 0) {
      const prog = 1 - p.swing / 0.38;
      const a = p.facing - 1.2 + prog * 2.4;
      const ax = p.x + Math.cos(a) * 34, ay = p.y - 4 + Math.sin(a) * 34;
      ctx.fillStyle = OUTLINE; ctx.fillRect(ax - 8, ay - 8, 16, 16);
      ctx.fillStyle = '#8a919e'; ctx.fillRect(ax - 6, ay - 2, 12, 4);
      ctx.fillStyle = '#cfd6de'; ctx.fillRect(ax + 2, ay - 8, 6, 16);
    }
    if (p.gatherTarget && p.gatherProgress > 0) {
      segBar(p.x - 20, p.y - 58, 40, p.gatherProgress, '#ffd166', 'rgba(0,0,0,0.45)');
    }
  }

  function drawNight(state, dl, vw, vh, t) {
    if (dl > 0.55) return;
    const dark = clamp((0.55 - dl) / 0.45, 0, 1) * 0.62;
    ctx.fillStyle = `rgba(8,12,28,${dark})`;
    ctx.fillRect(camX - 20, camY - 20, vw + 40, vh + 40);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const lights = [{ x: state.player.x, y: state.player.y, r: 150, a: 0.20, rgb: '255,170,80' }];
    for (const b of state.buildings) {
      if (b.id === 'fire') lights.push({ x: b.x, y: b.y, r: 210, a: 0.34, rgb: '255,170,80' });
      if (b.id === 'torch') lights.push({ x: b.x, y: b.y, r: 120, a: 0.26, rgb: '255,170,80' });
      if (b.id === 'moon') lights.push({ x: b.x, y: b.y, r: 170, a: 0.30, rgb: '140,190,255' });
    }
    for (const L of lights) {
      const g = ctx.createRadialGradient(L.x, L.y, 8, L.x, L.y, L.r);
      g.addColorStop(0, `rgba(${L.rgb},${L.a})`);
      g.addColorStop(1, `rgba(${L.rgb},0)`);
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(L.x, L.y, L.r, 0, TAU); ctx.fill();
    }
    ctx.restore();
    for (const f of state.fireflies) {
      if (f.x < camX - 10 || f.x > camX + vw + 10 || f.y < camY - 10 || f.y > camY + vh + 10) continue;
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 1.5 + f.p));
      ctx.fillStyle = `rgba(190,255,140,${tw * 0.85})`;
      const fx = Math.round(f.x + Math.sin(t + f.p) * 8), fy = Math.round(f.y + Math.cos(t * 0.8 + f.p) * 6);
      ctx.fillRect(fx - 2, fy - 2, 4, 4);
    }
  }

  function drawHUD(state, screen, best, t, dl) {
    const p = state.player;
    const near = p.gatherTarget;
    const night = state.time >= 0.6 || state.time < 0.04;
    // top-left panel
    panel(14, 12, 300, 104);
    pxText(ctx, '♥ HEALTH', 26, 30, '#ff8a8a', 13);
    segBar(26, 38, 276, p.hp / 100, p.hp < 30 ? '#ff5d5d' : '#e85d5d', '#3a2028');
    pxText(ctx, `${Math.round(p.hp)}`, 296, 30, '#fff', 13, 'right');
    pxText(ctx, '◐ HUNGER', 26, 66, '#ffcf8a', 13);
    segBar(26, 74, 276, p.hunger / 100, '#ffb347', '#3a2c1c');
    const clockH = Math.floor(((state.time * 24 + 6) % 24));
    const clockM = Math.floor((((state.time * 24 + 6) % 1) * 60));
    pxText(ctx, `DAY ${state.day} ${night ? '☾ NIGHT' : '☀ DAY'} ${String(clockH).padStart(2, '0')}:${String(clockM).padStart(2, '0')}`, 26, 100, '#fff', 13);
    // day progress (thin strip at the panel bottom)
    ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(26, 110, 276, 4);
    ctx.fillStyle = night ? '#7aa2ff' : '#ffd166'; ctx.fillRect(26, 110, 276 * state.time, 4);
    // top-right: score
    panel(VIEW_W - 214, 12, 200, 64);
    pxText(ctx, `SCORE ${state.score}`, VIEW_W - 28, 32, '#fff', 15, 'right');
    pxText(ctx, `WOLVES ${state.kills}  BEST ${best}d`, VIEW_W - 28, 56, '#cfe8ff', 12, 'right');
    // toasts
    state.log.forEach((l, i) => {
      ctx.globalAlpha = clamp(l.life, 0, 1);
      ctx.font = 'bold 13px "Courier New", monospace';
      const w = ctx.measureText(l.text).width + 20;
      ctx.fillStyle = PANEL; ctx.fillRect(VIEW_W / 2 - w / 2, 118 + i * 26, w, 22);
      pxText(ctx, l.text, VIEW_W / 2, 130 + i * 26, l.color, 13, 'center');
      ctx.globalAlpha = 1;
    });
    // inventory bar
    const items = [
      { k: 'wood', label: 'WOOD', icon: ICON_WOOD },
      { k: 'stone', label: 'STONE', icon: ICON_STONE },
      { k: 'berry', label: 'BERRY', icon: ICON_BERRY },
      { k: 'fiber', label: 'FIBER', icon: ICON_FIBER },
      { k: 'moonpetal', label: 'MOON', icon: ICON_MOON },
    ];
    const bw = 74, gap = 8, total = items.length * bw + (items.length - 1) * gap;
    let ix = VIEW_W / 2 - total / 2;
    for (const it of items) {
      panel(ix, VIEW_H - 58, bw, 46);
      drawSprite(ctx, it.icon, ix + 20, VIEW_H - 22, 2);
      pxText(ctx, `${state.inv[it.k] ?? 0}`, ix + 34, VIEW_H - 36, '#fff', 14);
      pxText(ctx, it.label, ix + 10, VIEW_H - 18, '#cfe8ff', 10);
      ix += bw + gap;
    }
    // build bar (6 blueprints)
    const bpY = VIEW_H - 116;
    panel(VIEW_W / 2 - 340, bpY, 680, 44);
    let bx = VIEW_W / 2 - 340 + 12;
    const shortCost = { wood: 'wood', stone: 'stone', berry: 'berry', fiber: 'fiber', moonpetal: 'moon' };
    for (const bp of BLUEPRINTS) {
      const sel = state.blueprint === bp.id;
      const cost = Object.entries(bp.cost).map(([k, v]) => `${v} ${shortCost[k] ?? k}`).join('+');
      const afford = Object.entries(bp.cost).every(([k, v]) => (state.inv[k] ?? 0) >= v);
      if (sel) { ctx.fillStyle = 'rgba(255,179,71,0.4)'; ctx.fillRect(bx - 6, bpY + 5, 104, 34); }
      pxText(ctx, `[${bp.key}] ${bp.name}`, bx, bpY + 15, afford ? '#fff' : '#ff9a9a', 11);
      pxText(ctx, cost, bx, bpY + 31, '#cfe8ff', 11);
      bx += 110;
    }
    // hint pill above the build bar
    const hint = state.blueprint
      ? (() => { const bp = BLUEPRINTS.find((b) => b.id === state.blueprint); return `PLACING: ${bp.name} — ${bp.desc}  •  click to place, right-click to cancel`; })()
      : (near ? 'E — gather   •   F — tame wolf (1 berry)   •   Click — swing axe   •   Q — eat berry   •   1-6 — build   •   P — pause'
        : 'WASD — move   •   F — tame wolf (1 berry)   •   Click — swing axe   •   Q — eat berry   •   1-6 — build   •   P — pause');
    ctx.font = 'bold 12px "Courier New", monospace';
    const hw = ctx.measureText(hint).width + 24;
    ctx.fillStyle = PANEL; ctx.fillRect(VIEW_W / 2 - hw / 2, VIEW_H - 168, hw, 24);
    pxText(ctx, hint, VIEW_W / 2, VIEW_H - 155, state.blueprint ? '#ffd166' : '#e8eef5', 12, 'center');
    void t; void dl;
  }

  function overlay(title, lines, accent, drawKeeper = false) {
    ctx.fillStyle = 'rgba(8,12,22,0.78)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    if (drawKeeper) drawSprite(ctx, KEEPER, VIEW_W / 2, VIEW_H / 2 - 110, 6);
    pxText(ctx, title, VIEW_W / 2, VIEW_H / 2 - 40, accent, 44, 'center');
    lines.forEach((l, i) => pxText(ctx, l, VIEW_W / 2, VIEW_H / 2 + 8 + i * 28, '#e8eef5', 15, 'center'));
  }

  function draw(state, screen, best, t) {
    resize();
    const dl = (() => {
      const tt = state.time;
      if (tt < 0.5) return 1 - tt * 0.9;
      if (tt < 0.6) return 0.55 - (tt - 0.5) * 4.5;
      if (tt < 0.97) return 0.1;
      return 0.1 + (tt - 0.97) * 30;
    })();
    const { scale, vw, vh } = camera(state);
    ctx.save();
    ctx.scale(scale, scale);
    ctx.translate(-camX, -camY);
    drawGround(state, dl, vw, vh);
    const drawables = [];
    for (const n of state.nodes) if (n.gone <= 0) drawables.push({ y: n.y, fn: () => drawNode(n, t) });
    for (const b of state.buildings) drawables.push({ y: b.y, fn: () => drawBuilding(b, t) });
    for (const w of state.wolves) drawables.push({ y: w.y, fn: () => drawWolf(w, t, state.player) });
    drawables.push({ y: state.player.y, fn: () => drawPlayer(state.player, t) });
    drawables.sort((a, b) => a.y - b.y);
    for (const d of drawables) d.fn();
    for (const e of state.embers) {
      ctx.globalAlpha = clamp(e.life, 0, 1);
      ctx.fillStyle = e.color;
      ctx.fillRect(Math.round(e.x) - 2, Math.round(e.y) - 2, 4, 4);
    }
    ctx.globalAlpha = 1;
    ctx.font = 'bold 14px "Courier New", monospace'; ctx.textAlign = 'center';
    for (const f of state.floats) {
      ctx.globalAlpha = clamp(f.life, 0, 1);
      pxText(ctx, f.text, f.x, f.y, f.color, 14, 'center');
    }
    ctx.globalAlpha = 1; ctx.textAlign = 'left';
    if (state.blueprint && state.ghost) {
      ctx.save();
      ctx.globalAlpha = 0.55;
      const gb = { id: state.blueprint, x: state.ghost.x, y: state.ghost.y, hp: 100, maxHp: 100, lit: true, flicker: 0 };
      drawBuilding(gb, t);
      ctx.restore();
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2;
      ctx.strokeRect(state.ghost.x - 30, state.ghost.y - 30, 60, 60);
    }
    drawNight(state, dl, vw, vh, t);
    ctx.restore();
    ctx.save();
    ctx.scale(scale, scale);
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) drawHUD(state, screen, best, t, dl);
    ctx.restore();
    ctx.save();
    ctx.scale(scale, scale);
    if (screen === SCREEN_TITLE) {
      overlay('EMBERHOLLOW', [
        'LAST LIGHT OF THE HOLLOW — A SURVIVAL GAME',
        'Gather wood, stone and berries by day. Build by the fire.',
        'At night, moonflowers bloom — gather moonpetals for Moon Lanterns.',
        'Walk up to a wolf and press F: one berry tames it, and it fights for you.',
        'From night 3, an alpha wolf stalks the hollow. It carries moonpetals.',
        'Survive 5 nights. Keep the ember alive.',
        '',
        'WASD move  •  E gather  •  F tame wolf  •  Click swing axe  •  Q eat berry  •  1-6 build',
        'Press Enter or click to begin',
      ], '#ffb347', true);
    } else if (screen === SCREEN_PAUSED) {
      overlay('PAUSED', ['Press P to keep surviving.'], '#cfe8ff');
    } else if (screen === SCREEN_OVER) {
      overlay('THE EMBER WENT OUT...', [
        `You survived ${state.day - 1} night${state.day - 1 === 1 ? '' : 's'}  •  Score ${state.score}  •  Wolves driven off: ${state.kills}`,
        'Press Enter to try again.',
      ], '#ff6b6b');
    } else if (screen === SCREEN_WIN) {
      overlay('DAWN OF DAY 6 — YOU SURVIVED!', [
        `Five nights in the hollow, and the ember still burns.  Score ${state.score}`,
        `Wolves driven off: ${state.kills}  •  Things gathered: ${state.gathered}  •  Things built: ${state.built}`,
        'Press Enter to play again.',
      ], '#a8e6a1');
    }
    ctx.restore();
  }

  return { draw, resize, toWorld, viewScale, camera: (st) => camera(st) };
}
