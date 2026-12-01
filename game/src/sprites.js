// Pixel-art sprites for Emberhollow, drawn as string grids.
// Each sprite: rows of characters, one char = one pixel, '.' = transparent.
// Palette maps chars to colours. Drawn with crisp fillRects, no smoothing —
// the chunky, dark-outlined look of a Soul Knight-style pixel game.
export function makeSprite(rows, pal) {
  return { w: rows[0].length, h: rows.length, rows, pal };
}

// Draw a sprite centred on (cx, cy) at its feet (bottom-centre), scale = px per pixel.
// flip mirrors it horizontally.
export function drawSprite(ctx, sprite, cx, feetY, scale, flip = false, alpha = 1) {
  const w = sprite.w * scale, h = sprite.h * scale;
  const x0 = Math.round(cx - w / 2), y0 = Math.round(feetY - h);
  ctx.save();
  if (alpha < 1) ctx.globalAlpha = alpha;
  for (let r = 0; r < sprite.h; r++) {
    const row = sprite.rows[r];
    for (let c = 0; c < sprite.w; c++) {
      const ch = row[c];
      if (ch === '.' || ch === ' ') continue;
      const col = sprite.pal[ch];
      if (!col) continue;
      const cc = flip ? sprite.w - 1 - c : c;
      ctx.fillStyle = col;
      ctx.fillRect(x0 + cc * scale, y0 + r * scale, scale, scale);
    }
  }
  ctx.restore();
}

const K = '#23232e'; // outline

// --- the keeper: hooded, blue cloak, orange scarf, lantern in hand ---
export const KEEPER = makeSprite([
  '.....KKKKK......',
  '....KBBBBBK.....',
  '...KBBBBBBBK....',
  '...KBBKBBKBBK...',
  '...KBBBBBBBK....',
  '....KFFFFFFK....',
  '....KFEKKEFK....',
  '....KFFFFFFK....',
  '.....KFFFFK.....',
  '...KKOOOOOKK....',
  '...KOOOOOOOK....',
  '..KCCCCCCCCCK...',
  '..KCCKCCCKCCK...',
  '..KCCCCCCCCCK...',
  '...KCCK.KCCK....',
  '...KKK...KKK....',
], {
  K, B: '#33507a', F: '#f2c9a0', E: '#23232e', O: '#ff7b3d', C: '#3d5a80',
});

// --- shadow-wolf, side view, faces right (flip to face left) ---
export const WOLF = makeSprite([
  '................',
  '...........KK...',
  '..........KGGK..',
  '..........KGGGK.',
  '.KKKGGGGGGGGGGK.',
  '.KGGGGGGGGGGGGK.',
  '..KGGGGGGGGGGK..',
  '...KK....KK.....',
  '...KK....KK.....',
  '................',
  '................',
  '................',
], {
  K, G: '#4d5566', R: '#ff6b3d',
});
export const WOLF_EYES = makeSprite([
  '................',
  '................',
  '................',
  '............R...',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
], { R: '#ff6b3d' });

// --- oak tree ---
export const TREE = makeSprite([
  '......KKKK......',
  '....KKLLLLKK....',
  '...KLLLLLLLLK...',
  '...KLDLLLLLLK...',
  '..KLLLLLLLLLLK..',
  '..KLLLDLLLLLLK..',
  '...KLLLLLLLLK...',
  '....KKLLLLKK....',
  '......KTTK......',
  '......KTTK......',
  '......KTTK......',
  '.....KKTTKK.....',
  '................',
  '................',
  '................',
  '................',
], {
  K, L: '#3a9a3c', D: '#2a7a2e', T: '#6b4423',
});

// --- pine tree ---
export const PINE = makeSprite([
  '.......KK.......',
  '......KLLK......',
  '.....KLLLLK.....',
  '....KLLDLLLK....',
  '...KLLLLLLLLK...',
  '..KLLDLLLLDLLK..',
  '..KLLLLLLLLLLK..',
  '.KLLLDLLLLDLLLK.',
  '.KLLLLLLLLLLLLK.',
  '......KTTK......',
  '......KTTK......',
  '.....KKTTKK.....',
  '................',
  '................',
  '................',
  '................',
], {
  K, L: '#2a7a3e', D: '#1e5c2e', T: '#5a3a1e',
});

// --- rock ---
export const ROCK = makeSprite([
  '................',
  '................',
  '....KKKKKKK.....',
  '...KSSSSSSSK....',
  '..KSSWSSSSSSK...',
  '..KSSSSSSSSSK...',
  '..KSSSSSSSSSK...',
  '..KSSSSSSSSSK...',
  '...KKKKKKKKK....',
  '................',
  '................',
  '................',
], { K, S: '#8a919e', W: '#c8d0da' });

// --- berry bush ---
export const BUSH = makeSprite([
  '................',
  '................',
  '....KKKKKKK.....',
  '...KLLLLLLLK....',
  '..KLRLLLLRLLK...',
  '..KLLLLLLLLLK...',
  '..KLLRLLLRLLK...',
  '..KLLLLLLLLLK...',
  '...KKKKKKKKK....',
  '................',
  '................',
  '................',
], { K, L: '#2f7a34', R: '#e85d75' });

// --- campfire, two frames (flame flickers) ---
export const FIRE_A = makeSprite([
  '................',
  '.......KK.......',
  '......KYYK......',
  '.....KYOYYK.....',
  '....KYOOOYYK....',
  '....KYOYYOYK....',
  '...KYOOYYOOYK...',
  '...KYYYYYYYK....',
  '....KKKKKKK.....',
  '...KTTTTTTTK....',
  '..KTTKTTKTTK....',
  '..KTTTTTTTTTK...',
  '...KKKKKKKKK....',
  '................',
  '................',
  '................',
], { K, Y: '#ffe9b0', O: '#ff7b3d', T: '#7a5a34' });
export const FIRE_B = makeSprite([
  '................',
  '......KK........',
  '.....KYYK.......',
  '....KYOYYK......',
  '....KYOOYYK.....',
  '...KYOYYOYYK....',
  '...KYOOYYOYK....',
  '...KYYYYYYYK....',
  '....KKKKKKK.....',
  '...KTTTTTTTK....',
  '..KTTKTTKTTK....',
  '..KTTTTTTTTTK...',
  '...KKKKKKKKK....',
  '................',
  '................',
  '................',
  '................',
], { K, Y: '#ffe9b0', O: '#ff7b3d', T: '#7a5a34' });

// --- torch ---
export const TORCH = makeSprite([
  '...KK...',
  '..KYYK..',
  '..KYOK..',
  '..KYYK..',
  '...KK...',
  '...TT...',
  '...TT...',
  '...TT...',
  '..KTTK..',
  '........',
], { K, Y: '#ffb347', O: '#ff7b3d', T: '#6b4423' });

// --- palisade wall: solid log wall, one dark seam (no letter-like pattern) ---
export const WALL = makeSprite([
  'KKKKKKKKKKKKKKKK',
  'KLLLLLLLLLLLLLLK',
  'KLLLLLLLLLLLLLLK',
  'KWWWWWWWWWWWWWWK',
  'KWWWWWWWWWWWWWWK',
  'KDDDDDDDDDDDDDDK',
  'KWWWWWWWWWWWWWWK',
  'KKKKKKKKKKKKKKKK',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
], { K, W: '#8f6b3f', L: '#b08a52', D: '#5f4426' });

// --- spike trap: plain steel triangles, no outline hooks ---
export const SPIKE = makeSprite([
  '..W...W...W.....',
  '.WWW.WWW.WWW....',
  '.WWW.WWW.WWW....',
  'WWWWWWWWWWWW....',
  'KKKKKKKKKKKK....',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
], { K, W: '#c8d0da' });

// --- shelter (little tent) ---
export const SHELTER = makeSprite([
  '.......KK.......',
  '......KWWK......',
  '.....KWWWWK.....',
  '....KWWWWWWK....',
  '...KWWKWWKWWK...',
  '..KWWWWWWWWWWK..',
  '..KWKKKKKKKKWK..',
  '..KWKDDDDDDKWK..',
  '..KWKDDDDDDKWK..',
  '..KWKDDDDDDKWK..',
  '..KKKKKKKKKKK...',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
], { K, W: '#c98f4e', D: '#2f1f14' });

// --- moonflower: blooms only at night, glows blue ---
export const MOONFLOWER = makeSprite([
  '.......KK.......',
  '......KBBBK.....',
  '.....KBBBBBK....',
  '.....KBBWBBK....',
  '......KBBBK.....',
  '.......KK.......',
  '.......GG.......',
  '......KGGK......',
  '.....KGGGGK.....',
  '......KGGK......',
  '.......GG.......',
  '................',
  '................',
  '................',
  '................',
  '................',
], { K, B: '#7aa2ff', W: '#dbeafe', G: '#3a7a4a' });

// --- moon lantern: a hanging blue flame, wolves will not come near ---
export const MOON = makeSprite([
  '.......KK.......',
  '......KTTK......',
  '......KTTK......',
  '.....KKTTKK.....',
  '....KBBBBBBK....',
  '....KBBWWBBK....',
  '....KBBBBBBK....',
  '....KBBWWBBK....',
  '.....KBBBBK.....',
  '......KKKK......',
  '.......TT.......',
  '.......TT.......',
  '......KTTK......',
  '................',
  '................',
  '................',
], { K, B: '#7aa2ff', W: '#dbeafe', T: '#5a3a1e' });

// --- small icons (8x8) for the inventory bar ---
export const ICON_MOON = makeSprite([
  '...KKK..',
  '..KBBBK.',
  '.KBBBK..',
  '.KBBK...',
  '.KBBBK..',
  '..KBBBK.',
  '...KKK..',
  '........',
], { K, B: '#7aa2ff' });
export const ICON_WOOD = makeSprite([
  'KKKKKKKK',
  'KWKWWKWK',
  'KWWKWKWK',
  'KWKWWKWK',
  'KWWKWKWK',
  'KWKWWKWK',
  'KWWKWKWK',
  'KKKKKKKK',
], { K, W: '#b07a3d' });
export const ICON_STONE = makeSprite([
  '.KKKKK..',
  'KSSSSSK.',
  'KSWSSSK.',
  'KSSSSSK.',
  'KSSSSSK.',
  '.KKKKK..',
  '........',
  '........',
], { K, S: '#8a919e', W: '#c8d0da' });
export const ICON_BERRY = makeSprite([
  '..KK....',
  '.KRRK...',
  'KRRRRK..',
  'KRRRRK..',
  '.KRRK...',
  '..KK....',
  '...K....',
  '........',
], { K, R: '#e85d75' });
export const ICON_FIBER = makeSprite([
  'K..K..K.',
  '.K.K.K..',
  '..KKK...',
  '.K.K.K..',
  'K..K..K.',
  '........',
  '........',
  '........',
], { K, G: '#7bc47f' });

// --- grass tuft / flower, drawn scattered on the ground ---
export const TUFT = makeSprite([
  'K.K.K...',
  '.KKK....',
  '..K.....',
  '........',
], { K, G: '#4e9a33' });
export const FLOWER = makeSprite([
  '..K..K..',
  '.KPKPK..',
  '..KYK...',
  '...K....',
  '........',
  '........',
  '........',
  '........',
], { K, P: '#ff9ecf', Y: '#ffd166' });
