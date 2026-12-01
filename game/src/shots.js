// Screenshot scenes for ?shot=day|gather|night|build (&seed=N).
// Each scene plays the real rules forward from a fresh world, then stages the
// moment with the world's own spawn/build/give helpers, so the frame is a
// real render of the game's code and the same seed always gives the same frame.
import { STEP } from './config.js';
import { SCREEN_PLAY } from './render.js';

function run(world, seconds, input) {
  for (let i = 0; i < seconds / STEP; i++) world.step(STEP, input || { mx: 0, my: 0 });
}

export function stageShot(name, world) {
  const s = world.state;
  world.reset();
  if (name === 'gather') {
    // Midday: the keeper chops a tree while berries wait nearby.
    world.setTimeOfDay(0.3);
    world.give({ wood: 6, stone: 4, berry: 5, fiber: 3 });
    const tree = s.nodes.find((n) => n.kind === 'tree');
    if (tree) {
      s.player.x = tree.x - 60; s.player.y = tree.y + 30;
      s.player.facing = Math.atan2(tree.y - s.player.y, tree.x - s.player.x);
      run(world, 1.05, { mx: 0, my: 0, gather: true }); // finishes one chop: +3 wood floats up
      s.player.gatherProgress = 0.45; // ring shows the next chop already underway
    }
    return { screen: SCREEN_PLAY, best: 2 };
  }
  if (name === 'night') {
    // Deep night: an alpha wolf, a tamed ally at your side, moonflowers blooming.
    world.setDay(3);
    world.setTimeOfDay(0.85);
    world.give({ wood: 9, stone: 6, berry: 4, fiber: 5, moonpetal: 3 });
    world.setVitals(68, 54);
    world.addBuilding('torch', s.player.x - 150, s.player.y - 60);
    world.addBuilding('torch', s.player.x + 170, s.player.y + 40);
    world.addBuilding('wall', s.player.x - 120, s.player.y + 110);
    world.addBuilding('moon', s.player.x + 60, s.player.y - 150);
    world.bloomMoonflowers();
    const flowers = s.nodes.filter((n) => n.kind === 'moonflower');
    if (flowers[0]) { flowers[0].x = s.player.x - 100; flowers[0].y = s.player.y + 150; }
    if (flowers[1]) { flowers[1].x = s.player.x + 100; flowers[1].y = s.player.y + 170; }
    const ally = world.spawnWolf(s.player.x - 90, s.player.y + 60);
    ally.tamed = true;
    const w1 = world.spawnWolf(s.player.x + 190, s.player.y - 130, true); // alpha
    const w2 = world.spawnWolf(s.player.x - 210, s.player.y + 60);
    const w3 = world.spawnWolf(s.player.x + 120, s.player.y + 190);
    w1.hp = 120; w2.hp = 48;
    s.player.facing = Math.atan2(w1.y - s.player.y, w1.x - s.player.x);
    s.player.swing = 0.2;
    run(world, 0.4, { mx: 0, my: 0 });
    return { screen: SCREEN_PLAY, best: 2 };
  }
  if (name === 'build') {
    // Morning: a little camp is taking shape — walls, torch, spikes, shelter, moon lantern.
    world.setTimeOfDay(0.16);
    world.give({ wood: 11, stone: 8, berry: 6, fiber: 6, moonpetal: 4 });
    const cx = s.player.x, cy = s.player.y;
    world.addBuilding('wall', cx - 130, cy - 110);
    world.addBuilding('wall', cx - 130, cy + 130);
    world.addBuilding('torch', cx + 140, cy - 100);
    world.addBuilding('spike', cx + 150, cy + 110);
    world.addBuilding('shelter', cx + 210, cy - 40);
    world.addBuilding('moon', cx - 210, cy - 40);
    s.blueprint = 'wall';
    s.ghost = { x: cx - 60, y: cy - 130 };
    s.player.x = cx - 40; s.player.y = cy + 60;
    run(world, 0.5, { mx: 0, my: 0 });
    return { screen: SCREEN_PLAY, best: 3 };
  }
  // day (default, also the cover): bright midday in the valley.
  world.setTimeOfDay(0.28);
  world.give({ wood: 5, stone: 3, berry: 4, fiber: 2 });
  s.player.x += 90; s.player.y += 80; // stand beside the fire, not in it
  run(world, 1.2, { mx: 0, my: 0 });
  return { screen: SCREEN_PLAY, best: 1 };
}
