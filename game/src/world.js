// The rules of Emberhollow, no drawing and no browser in it.
// step(dt, input) advances one fixed step and returns event bit flags.
import { BLUEPRINTS, DAY_LENGTH, NODE_YIELD, PLAYER, WIN_DAY, WORLD } from './config.js';
import { randRange } from './random.js';

export const KIND_TREE = 'tree';
export const KIND_ROCK = 'rock';
export const KIND_BUSH = 'bush';
export const KIND_MOONFLOWER = 'moonflower';

export const EVENT_HIT = 1;
export const EVENT_GATHER = 2;
export const EVENT_BUILD = 4;
export const EVENT_EAT = 8;
export const EVENT_KILL = 16;
export const EVENT_DAY = 32;
export const EVENT_OVER = 64;
export const EVENT_WIN = 128;
export const EVENT_TAME = 256;

const TAU = Math.PI * 2;
const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export function createWorld(random) {
  const state = {
    day: 1, time: 0.08, // 0..1 across the cycle; 0 dawn, 0.5 dusk, night 0.62..0.97
    elapsed: 0, score: 0, kills: 0, gathered: 0, built: 0,
    over: false, won: false, paused: false,
    player: {
      x: WORLD.w / 2, y: WORLD.h / 2 + 60, hp: 100, hunger: 92,
      facing: -Math.PI / 2, swing: 0, swingCd: 0, invuln: 0, moving: false,
      gatherTarget: null, gatherProgress: 0,
    },
    inv: { wood: 2, stone: 1, berry: 2, fiber: 1, moonpetal: 0 },
    nodes: [], buildings: [], wolves: [], floats: [], embers: [],
    log: [], blueprint: null, // selected blueprint id or null
    spawnTimer: 6, respawnTimer: 0, fireflies: [], alphaSpawned: false,
  };

  function toast(text, color = '#ffe9b0') {
    state.log.unshift({ text, color, life: 4 });
    if (state.log.length > 4) state.log.pop();
  }
  function floatText(x, y, text, color = '#ffe9b0') {
    state.floats.push({ x, y, text, color, life: 1.4 });
    if (state.floats.length > 24) state.floats.shift();
  }
  function isNight() { return state.time >= 0.6 || state.time < 0.04; }
  function daylight() {
    // 1 at noon, 0 at midnight; smooth.
    const t = state.time;
    if (t < 0.5) return 1 - t * 0.9; // dawn -> noon -> dusk
    if (t < 0.6) return 0.55 - (t - 0.5) * 4.5;
    if (t < 0.97) return 0.1;
    return 0.1 + (t - 0.97) * 30;
  }

  function scatterNodes() {
    state.nodes = [];
    const cx = WORLD.w / 2, cy = WORLD.h / 2;
    const kinds = [];
    for (let i = 0; i < 26; i++) kinds.push(KIND_TREE);
    for (let i = 0; i < 14; i++) kinds.push(KIND_ROCK);
    for (let i = 0; i < 16; i++) kinds.push(KIND_BUSH);
    for (const kind of kinds) {
      let x, y, tries = 0;
      do {
        x = randRange(random, 90, WORLD.w - 90);
        y = randRange(random, 90, WORLD.h - 90);
        tries++;
      } while (dist(x, y, cx, cy) < 190 && tries < 20);
      // keep the pond (bottom-right) clear
      if (dist(x, y, WORLD.w - 330, WORLD.h - 300) < 190) continue;
      state.nodes.push({
        kind, x, y, hp: kind === KIND_ROCK ? 3 : 2, maxHp: kind === KIND_ROCK ? 3 : 2,
        r: kind === KIND_ROCK ? 26 : 22, gone: 0, sway: random() * TAU,
      });
    }
  }

  function addBuilding(id, x, y) {
    const bp = BLUEPRINTS.find((b) => b.id === id);
    const b = { id, x, y, hp: bp.hp, maxHp: bp.hp, lit: true, flicker: random() * TAU };
    state.buildings.push(b);
    return b;
  }

  function spawnWolf(x, y, alpha = false) {
    const w = {
      x, y, hp: alpha ? 170 : 55 + state.day * 6, maxHp: alpha ? 170 : 55 + state.day * 6,
      speed: alpha ? 105 : 118 + Math.min(45, state.day * 7), attackCd: 0, lunge: 0,
      targetWall: null, hitFlash: 0, growl: random() * TAU,
      tamed: false, alpha,
    };
    state.wolves.push(w);
    return w;
  }

  // Shared death handling: score, fiber, and moonpetal drops (alpha always drops 3).
  function killWolf(w) {
    state.wolves.splice(state.wolves.indexOf(w), 1);
    state.kills += 1; state.score += 25;
    state.inv.fiber += 1;
    if (w.alpha) {
      state.inv.moonpetal += 3;
      floatText(w.x, w.y - 40, 'Alpha down! +3 moonpetal', '#a8c8ff');
    } else if (random() < 0.25) {
      state.inv.moonpetal += 1;
      floatText(w.x, w.y - 40, 'Wolf driven off! +1 fiber, +1 moonpetal', '#a8e6a1');
    } else {
      floatText(w.x, w.y - 40, 'Wolf driven off! +1 fiber', '#a8e6a1');
    }
  }

  // At dusk, glowing moonflowers bloom — the only source of moonpetals.
  // They wilt at dawn, so night is a risk/reward harvest, not just danger.
  function bloomMoonflowers() {
    const p = state.player;
    let placed = 0, tries = 0;
    while (placed < 5 && tries < 40) {
      tries++;
      const x = randRange(random, 90, WORLD.w - 90);
      const y = randRange(random, 90, WORLD.h - 90);
      if (dist(x, y, p.x, p.y) < 240) continue;
      if (dist(x, y, WORLD.w - 330, WORLD.h - 300) < 190) continue;
      if (state.nodes.some((n) => n.gone <= 0 && dist(n.x, n.y, x, y) < 70)) continue;
      state.nodes.push({ kind: KIND_MOONFLOWER, x, y, hp: 1, maxHp: 1, r: 18, gone: 0, sway: random() * TAU });
      placed++;
    }
    if (placed) toast('Moonflowers bloom in the dark — gather them for moonpetals.', '#a8c8ff');
  }
  function wiltMoonflowers() {
    const n = state.nodes.filter((nd) => nd.kind === KIND_MOONFLOWER).length;
    if (n) {
      state.nodes = state.nodes.filter((nd) => nd.kind !== KIND_MOONFLOWER);
      toast('The moonflowers wilted with the dawn.', '#cfe8ff');
    }
  }

  // Feed a nearby shadow-wolf a berry (F): it becomes your ally and fights
  // wild wolves beside you. The threat becomes a companion.
  function tryTame() {
    const p = state.player;
    let best = null, bestD = 80;
    for (const w of state.wolves) {
      if (w.tamed) continue;
      const d = dist(p.x, p.y, w.x, w.y);
      if (d < bestD) { bestD = d; best = w; }
    }
    if (!best) { toast('No wolf close enough to tame — walk up to one.', '#ffb3a0'); return 0; }
    if (state.inv.berry <= 0) { toast('Taming takes a berry — pick some from a bush first.', '#ffb3a0'); return 0; }
    state.inv.berry -= 1;
    best.tamed = true;
    best.hp = best.maxHp;
    state.score += 20;
    floatText(best.x, best.y - 30, 'Tamed! It fights for you.', '#ffb3a0');
    toast('The wolf wears your amber collar now.', '#ffb3a0');
    return EVENT_TAME;
  }

  function reset() {
    state.day = 1; state.time = 0.08; state.elapsed = 0; state.score = 0;
    state.kills = 0; state.gathered = 0; state.built = 0;
    state.over = false; state.won = false;
    state.player.x = WORLD.w / 2; state.player.y = WORLD.h / 2 + 60;
    state.player.hp = 100; state.player.hunger = 92; state.player.facing = -Math.PI / 2;
    state.player.swing = 0; state.player.swingCd = 0; state.player.invuln = 0;
    state.player.gatherTarget = null; state.player.gatherProgress = 0;
    state.inv = { wood: 2, stone: 1, berry: 2, fiber: 1, moonpetal: 0 };
    state.buildings = []; state.wolves = []; state.floats = []; state.embers = [];
    state.log = []; state.blueprint = null; state.spawnTimer = 6; state.alphaSpawned = false;
    state.fireflies = [];
    for (let i = 0; i < 26; i++) state.fireflies.push({ x: random() * WORLD.w, y: random() * WORLD.h, p: random() * TAU });
    scatterNodes();
    addBuilding('fire', WORLD.w / 2, WORLD.h / 2);
    toast('Day 1 — gather wood, stone and berries before dark.', '#ffe9b0');
    toast('Wolves hunt at night. Keep the fire burning.', '#ffb3a0');
  }

  function nearestNode(maxD) {
    const p = state.player;
    let best = null, bestD = maxD;
    for (const n of state.nodes) {
      if (n.gone > 0) continue;
      const d = dist(p.x, p.y, n.x, n.y) - n.r;
      if (d < bestD) { bestD = d; best = n; }
    }
    return best;
  }

  function canAfford(bp) {
    return Object.entries(bp.cost).every(([k, v]) => (state.inv[k] ?? 0) >= v);
  }
  function pay(bp) {
    for (const [k, v] of Object.entries(bp.cost)) state.inv[k] -= v;
  }

  function tryBuild(x, y) {
    const bp = BLUEPRINTS.find((b) => b.id === state.blueprint);
    if (!bp) return 0;
    const p = state.player;
    if (dist(p.x, p.y, x, y) > 260) { toast('Too far — build closer to yourself.', '#ffb3a0'); return 0; }
    if (x < 60 || x > WORLD.w - 60 || y < 60 || y > WORLD.h - 60) return 0;
    if (!canAfford(bp)) { toast(`Need ${Object.entries(bp.cost).map(([k, v]) => `${v} ${k}`).join(' + ')} for a ${bp.name}.`, '#ffb3a0'); return 0; }
    for (const b of state.buildings) if (dist(b.x, b.y, x, y) < 64) { toast('Something is already there.', '#ffb3a0'); return 0; }
    for (const n of state.nodes) if (n.gone <= 0 && dist(n.x, n.y, x, y) < n.r + 30) { toast('Too close to a tree or rock.', '#ffb3a0'); return 0; }
    pay(bp);
    addBuilding(bp.id, x, y);
    state.built += 1; state.score += 15;
    floatText(x, y - 30, `${bp.name} built!`, '#a8e6a1');
    toast(`${bp.name} built.`, '#a8e6a1');
    return EVENT_BUILD;
  }

  function tryEat() {
    if (state.inv.berry <= 0) { toast('No berries — pick some from a bush (E).', '#ffb3a0'); return 0; }
    if (state.player.hunger >= 99 && state.player.hp >= 99) return 0;
    state.inv.berry -= 1;
    state.player.hunger = clamp(state.player.hunger + 26, 0, 100);
    state.player.hp = clamp(state.player.hp + 6, 0, 100);
    floatText(state.player.x, state.player.y - 34, '+berry', '#ff9ecf');
    return EVENT_EAT;
  }

  function doAttack() {
    const p = state.player;
    if (p.swingCd > 0) return 0;
    p.swing = PLAYER.attackTime; p.swingCd = PLAYER.attackCd;
    let events = 0;
    for (const w of [...state.wolves]) {
      if (w.tamed) continue; // never swing at your own wolf
      const d = dist(p.x, p.y, w.x, w.y);
      if (d > PLAYER.attackRange + 18) continue;
      const ang = Math.atan2(w.y - p.y, w.x - p.x);
      let diff = Math.abs(ang - p.facing);
      if (diff > Math.PI) diff = TAU - diff;
      if (diff > PLAYER.attackArc) continue;
      w.hp -= PLAYER.attackDamage;
      w.hitFlash = 0.18;
      const kb = 130;
      w.x += Math.cos(ang) * kb * 0.12; w.y += Math.sin(ang) * kb * 0.12;
      floatText(w.x, w.y - 26, `-${PLAYER.attackDamage}`, '#ffd166');
      if (w.hp <= 0) {
        killWolf(w);
        events |= EVENT_KILL;
      }
    }
    return events;
  }

  function nearestLight(x, y) {
    let best = Infinity;
    for (const b of state.buildings) {
      if (b.id === 'fire' || b.id === 'torch' || b.id === 'moon') best = Math.min(best, dist(x, y, b.x, b.y));
    }
    return best;
  }

  function step(dt, input) {
    if (state.over || state.won) return 0;
    let events = 0;
    const p = state.player;
    state.elapsed += dt;

    // --- clock ---
    const prevTime = state.time;
    state.time += dt / DAY_LENGTH;
    if (prevTime < 0.6 && state.time >= 0.6) bloomMoonflowers(); // dusk: flowers bloom
    if (state.time >= 1) {
      state.time -= 1;
      state.day += 1;
      state.alphaSpawned = false;
      wiltMoonflowers(); // dawn: flowers wilt, tamed wolves stay
      events |= EVENT_DAY;
      toast(`Day ${state.day} dawns. You survived the night.`, '#a8e6a1');
      state.score += 50;
      if (state.day >= WIN_DAY) {
        state.won = true;
        return events | EVENT_WIN;
      }
    }
    const night = isNight();

    // --- movement ---
    const mx = input.mx || 0, my = input.my || 0;
    const len = Math.hypot(mx, my);
    p.moving = len > 0.05;
    if (p.moving) {
      const nx = mx / (len || 1), ny = my / (len || 1);
      p.facing = Math.atan2(ny, nx);
      p.x = clamp(p.x + nx * PLAYER.speed * dt, 40, WORLD.w - 40);
      p.y = clamp(p.y + ny * PLAYER.speed * dt, 40, WORLD.h - 40);
      // soft collision with nodes and solid buildings
      for (const n of state.nodes) {
        if (n.gone > 0) continue;
        const d = dist(p.x, p.y, n.x, n.y), min = n.r + PLAYER.radius - 6;
        if (d < min && d > 0.01) { p.x += ((p.x - n.x) / d) * (min - d); p.y += ((p.y - n.y) / d) * (min - d); }
      }
      for (const b of state.buildings) {
        if (b.id !== 'wall' && b.id !== 'shelter' && b.id !== 'fire') continue;
        const d = dist(p.x, p.y, b.x, b.y), min = (b.id === 'fire' ? 30 : 34) + PLAYER.radius - 8;
        if (d < min && d > 0.01) { p.x += ((p.x - b.x) / d) * (min - d); p.y += ((p.y - b.y) / d) * (min - d); }
      }
    }
    if (p.swing > 0) p.swing -= dt;
    if (p.swingCd > 0) p.swingCd -= dt;
    if (p.invuln > 0) p.invuln -= dt;

    // --- hunger / health ---
    p.hunger = clamp(p.hunger - dt * 0.5, 0, 100);
    if (p.hunger <= 0) p.hp -= dt * 2.2;
    else {
      const nearFire = nearestLight(p.x, p.y) < 150;
      const nearShelter = state.buildings.some((b) => b.id === 'shelter' && dist(p.x, p.y, b.x, b.y) < 130);
      if ((nearFire || nearShelter) && p.hunger > 40) p.hp = clamp(p.hp + dt * 2.5, 0, 100);
    }
    if (p.hp <= 0) {
      p.hp = 0; state.over = true;
      return events | EVENT_OVER;
    }

    // --- gathering ---
    const node = nearestNode(PLAYER.gatherRange);
    p.gatherTarget = node;
    if (input.gather && node) {
      p.gatherProgress += dt / PLAYER.gatherTime;
      if (Math.random() < dt * 6) state.embers.push({ x: node.x + randRange(random, -14, 14), y: node.y + randRange(random, -14, 14), vx: 0, vy: -22, life: 0.5, size: 2, color: '#ffe9b0' });
      if (p.gatherProgress >= 1) {
        p.gatherProgress = 0;
        node.hp -= 1;
        const yld = NODE_YIELD[node.kind];
        for (const [k, v] of Object.entries(yld)) state.inv[k] = (state.inv[k] ?? 0) + v;
        state.gathered += 1; state.score += 5;
        floatText(node.x, node.y - 34, `+${Object.entries(yld).map(([k, v]) => `${v} ${k}`).join(' ')}`, '#ffe9b0');
        events |= EVENT_GATHER;
        if (node.hp <= 0) {
          if (node.kind === KIND_MOONFLOWER) {
            // picked clean — moonflowers never regrow, they bloom again next dusk
            state.nodes.splice(state.nodes.indexOf(node), 1);
            floatText(node.x, node.y - 52, 'Moonflower gathered', '#a8c8ff');
          } else {
            node.gone = 45; node.hp = node.maxHp;
            floatText(node.x, node.y - 52, node.kind === KIND_TREE ? 'Tree felled' : node.kind === KIND_ROCK ? 'Rock mined out' : 'Bush picked clean', '#cfe8ff');
          }
        }
      }
    } else {
      p.gatherProgress = Math.max(0, p.gatherProgress - dt * 2);
    }
    for (const n of state.nodes) if (n.gone > 0) n.gone -= dt;

    // --- actions ---
    if (input.attack) events |= doAttack();
    if (input.eat) events |= tryEat();
    if (input.place) events |= tryBuild(input.placeX, input.placeY);

    // --- wolves ---
    if (night) {
      state.spawnTimer -= dt;
      const cap = Math.min(5, 1 + state.day);
      if (state.spawnTimer <= 0 && state.wolves.filter((w) => !w.tamed).length < cap) {
        state.spawnTimer = randRange(random, 7, 12);
        const ang = random() * TAU;
        const r = 520;
        const x = clamp(p.x + Math.cos(ang) * r, 60, WORLD.w - 60);
        const y = clamp(p.y + Math.sin(ang) * r, 60, WORLD.h - 60);
        if (state.day >= 3 && !state.alphaSpawned) {
          state.alphaSpawned = true;
          spawnWolf(x, y, true);
          toast('An alpha shadow-wolf stalks the hollow — it carries moonpetals.', '#c8a8ff');
        } else {
          spawnWolf(x, y);
          toast('A shadow-wolf is closing in…', '#ffb3a0');
        }
      }
    }
    for (const w of [...state.wolves]) {
      if (w.hitFlash > 0) w.hitFlash -= dt;
      if (w.attackCd > 0) w.attackCd -= dt;
      if (w.tamed) {
        // your wolf: stays at your side, hunts the nearest wild wolf
        const prey = state.wolves.filter((o) => !o.tamed)
          .sort((a, b) => dist(w.x, w.y, a.x, a.y) - dist(w.x, w.y, b.x, b.y))[0];
        const dPrey = prey ? dist(w.x, w.y, prey.x, prey.y) : Infinity;
        const dKeeper = dist(w.x, w.y, p.x, p.y);
        let tx = null, ty = null;
        if (prey && dPrey < 280) { tx = prey.x; ty = prey.y; }
        else if (dKeeper > 110) { tx = p.x; ty = p.y; }
        if (tx !== null) {
          const d = Math.hypot(tx - w.x, ty - w.y) || 1;
          w.x += ((tx - w.x) / d) * 215 * dt;
          w.y += ((ty - w.y) / d) * 215 * dt;
        }
        if (prey && dPrey < 48 && w.attackCd <= 0) {
          w.attackCd = 0.9;
          prey.hp -= 18; prey.hitFlash = 0.15;
          floatText(prey.x, prey.y - 24, '-18', '#ffb3a0');
          if (prey.hp <= 0) { killWolf(prey); events |= EVENT_KILL; }
        }
        continue;
      }
      const dP = dist(w.x, w.y, p.x, p.y);
      const lightD = nearestLight(w.x, w.y);
      // moon lanterns push wolves back outright
      const moon = state.buildings.find((bb) => bb.id === 'moon' && dist(w.x, w.y, bb.x, bb.y) < 150);
      // wolves shy away from bright firelight unless very close to prey
      let tx = p.x, ty = p.y, speed = w.speed;
      if (moon) {
        tx = w.x + (w.x - moon.x); ty = w.y + (w.y - moon.y); speed *= 0.85;
      } else if (lightD < 120 && dP > 130) {
        const b = state.buildings.find((bb) => (bb.id === 'fire' || bb.id === 'torch') && dist(w.x, w.y, bb.x, bb.y) < 130);
        if (b) { tx = w.x + (w.x - b.x); ty = w.y + (w.y - b.y); speed *= 0.7; }
      }
      // chew a wall in the way
      let blocked = false;
      for (const b of state.buildings) {
        if (b.id !== 'wall' && b.id !== 'shelter') continue;
        if (dist(w.x, w.y, b.x, b.y) < 46 && dist(p.x, p.y, b.x, b.y) > dist(w.x, w.y, b.x, b.y)) {
          blocked = true;
          if (w.attackCd <= 0) {
            w.attackCd = 1.1;
            b.hp -= 9;
            floatText(b.x, b.y - 28, '-9', '#ffb3a0');
            if (b.hp <= 0) { state.buildings.splice(state.buildings.indexOf(b), 1); toast('A palisade was torn down!', '#ffb3a0'); }
          }
          break;
        }
      }
      if (!blocked) {
        const d = Math.hypot(tx - w.x, ty - w.y) || 1;
        w.x += ((tx - w.x) / d) * speed * dt;
        w.y += ((ty - w.y) / d) * speed * dt;
      }
      // spikes
      for (const b of state.buildings) {
        if (b.id === 'spike' && dist(w.x, w.y, b.x, b.y) < 34) {
          w.hp -= 30 * dt * 2;
          if (Math.random() < dt * 4) floatText(w.x, w.y - 24, '-spike', '#ffd166');
          if (w.hp <= 0) {
            killWolf(w);
            events |= EVENT_KILL;
          }
        }
      }
      if (state.wolves.includes(w) && dP < PLAYER.radius + 20 && w.attackCd <= 0 && p.invuln <= 0) {
        w.attackCd = 1.2;
        p.hp -= 9 + state.day;
        p.invuln = 0.9;
        floatText(p.x, p.y - 34, `-${9 + state.day}`, '#ff6b6b');
        events |= EVENT_HIT;
        if (p.hp <= 0) { p.hp = 0; state.over = true; return events | EVENT_OVER; }
      }
    }
    if (!night && state.wolves.length > 0 && state.time > 0.06) {
      // dawn: wild wolves melt back into the mist — tamed ones stay with you
      const wild = state.wolves.filter((w) => !w.tamed);
      if (wild.length) {
        state.wolves = state.wolves.filter((w) => w.tamed);
        toast('Dawn breaks — the wolves are gone.', '#a8e6a1');
      }
    }

    // --- embers / floats / log decay ---
    for (const f of [...state.floats]) { f.life -= dt; f.y -= 22 * dt; if (f.life <= 0) state.floats.splice(state.floats.indexOf(f), 1); }
    for (const e of [...state.embers]) {
      e.life -= dt; e.x += (e.vx || 0) * dt; e.y += (e.vy || 0) * dt;
      if (e.life <= 0) state.embers.splice(state.embers.indexOf(e), 1);
    }
    for (const l of [...state.log]) { l.life -= dt; if (l.life <= 0) state.log.splice(state.log.indexOf(l), 1); }
    if (Math.random() < dt * 14) {
      const fires = state.buildings.filter((b) => b.id === 'fire' || b.id === 'torch');
      if (fires.length) {
        const f = fires[Math.floor(random() * fires.length)];
        state.embers.push({ x: f.x + randRange(random, -8, 8), y: f.y - 6, vx: randRange(random, -6, 6), vy: randRange(random, -34, -18), life: randRange(random, 0.5, 1.1), size: randRange(random, 1.5, 3.5), color: random() < 0.5 ? '#ffb347' : '#ff7b3d' });
      }
    }
    // day length sanity: keep time in range even if dt spikes
    state.time = ((state.time % 1) + 1) % 1;
    return events;
  }

  // --- staging helpers used only by ?shot= scenes (same spawn/build code as play) ---
  function setTimeOfDay(t) { state.time = t; }
  function setDay(d) { state.day = d; }
  function give(inv) { Object.assign(state.inv, inv); }
  function setVitals(hp, hunger) { state.player.hp = hp; state.player.hunger = hunger; }

  reset();
  return {
    state, reset, step, isNight, daylight, tryBuild, tryEat, doAttack, tryTame,
    setTimeOfDay, setDay, give, setVitals, spawnWolf, addBuilding, toast, floatText,
    bloomMoonflowers,
  };
}
