// Boot and the one loop for Emberhollow.
// ?seed=N fixes the valley. ?shot=day|gather|night|build (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, BLUEPRINTS, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_BUILD, EVENT_EAT, EVENT_GATHER, EVENT_HIT, EVENT_KILL, EVENT_OVER, EVENT_WIN } from './world.js';
import { ACTION_ATTACK, ACTION_CONFIRM, ACTION_EAT, ACTION_PAUSE, ACTION_TAME, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';
import { stageShot } from './shots.js';
import { createAudio } from './audio.js';

const MAX_FRAME = 0.25;
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();
window.__ember = { world, renderer };

function readBest() {
  try { return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0; } catch { return 0; }
}
function saveBest(value) {
  try { window.localStorage.setItem(BEST_KEY, String(value)); } catch { /* private window */ }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best, performance.now() / 1000);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let attackQueued = false;

  function announce(message) { status.textContent = message; }
  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    audio.unlock();
    announce('Playing. Gather before dark.');
  }
  function endGame(won) {
    screen = won ? SCREEN_WIN : SCREEN_OVER;
    const days = world.state.day - (won ? 1 : 0);
    if (days > best) { best = days; saveBest(best); }
    if (won) audio.win();
    announce(won ? `You survived! Score ${world.state.score}.` : `Game over. Score ${world.state.score}.`);
  }

  function handleActions() {
    const actions = input.takeActions();
    const bp = input.takeBlueprint();
    if (bp) {
      const found = BLUEPRINTS[Number(bp) - 1];
      if (found) world.state.blueprint = world.state.blueprint === found.id ? null : found.id;
    }
    if (input.takeRightClick()) world.state.blueprint = null;
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER || screen === SCREEN_WIN)) startGame();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) { screen = SCREEN_PAUSED; announce('Paused.'); }
    else if (actions & ACTION_PAUSE && screen === SCREEN_PAUSED) { screen = SCREEN_PLAY; announce('Playing.'); }
    if (actions & ACTION_EAT && screen === SCREEN_PLAY) {
      const ev = world.tryEat();
      if (ev & EVENT_EAT) audio.eat();
    }
    if (actions & ACTION_TAME && screen === SCREEN_PLAY) world.tryTame();
    if (actions & ACTION_ATTACK) attackQueued = true;
  }

  function step() {
    if (screen === SCREEN_TITLE) { world.step(STEP, { mx: 0, my: 0 }); return; }
    const dir = input.direction();
    const mouse = input.mouse();
    const clicked = input.takeClick();
    let place = null;
    if (clicked && screen === SCREEN_PLAY) {
      if (world.state.blueprint) {
        const w = renderer.toWorld(mouse.x, mouse.y);
        place = { x: w.x, y: w.y };
      }
      // face the click when swinging
      const w = renderer.toWorld(mouse.x, mouse.y);
      world.state.player.facing = Math.atan2(w.y - world.state.player.y, w.x - world.state.player.x);
    }
    const events = world.step(STEP, {
      mx: dir.x, my: dir.y,
      gather: input.gatherHeld(),
      attack: (clicked && !world.state.blueprint) || attackQueued,
      place: place ? true : false,
      placeX: place ? place.x : 0,
      placeY: place ? place.y : 0,
    });
    attackQueued = false;
    if (events & EVENT_GATHER) audio.gather();
    if (events & EVENT_BUILD) audio.build();
    if (events & EVENT_KILL) audio.hit();
    if (events & EVENT_HIT) audio.hurt();
    if (events & EVENT_OVER) endGame(false);
    else if (events & EVENT_WIN) endGame(true);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else accumulator = 0;
    // build ghost follows the mouse while a blueprint is chosen
    if (screen === SCREEN_PLAY && world.state.blueprint) {
      const m = input.mouse();
      world.state.ghost = renderer.toWorld(m.x, m.y);
    } else {
      world.state.ghost = null;
    }
    renderer.draw(world.state, screen, best, now / 1000);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) { screen = SCREEN_PAUSED; announce('Paused.'); }
  });
  window.addEventListener('keydown', (e) => { if (e.code === 'KeyM') audio.toggleMute(); });

  announce('Emberhollow. Press Enter or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
