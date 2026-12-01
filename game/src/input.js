// Keyboard + mouse input. Every frame the game reads direction() and takeActions().
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_EAT = 4;
export const ACTION_ATTACK = 8;
export const ACTION_TAME = 16;

export function createInput(canvas) {
  const keys = new Set();
  let actions = 0;
  let mouseX = 0, mouseY = 0, mouseDown = false, mouseClicked = false, rightClicked = false;
  let blueprintKey = null;

  const keyMap = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right' };
  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    keys.add(e.code);
    if (e.code === 'Enter' || e.code === 'Space') actions |= ACTION_CONFIRM;
    if (e.code === 'KeyP' || e.code === 'Escape') actions |= ACTION_PAUSE;
    if (e.code === 'KeyQ') actions |= ACTION_EAT;
    if (e.code === 'KeyF') actions |= ACTION_TAME;
    if (e.code === 'Space') actions |= ACTION_ATTACK;
    if (/^Digit[1-6]$/.test(e.code)) blueprintKey = e.code.slice(5);
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  canvas.addEventListener('mousemove', (e) => { const r = canvas.getBoundingClientRect(); mouseX = e.clientX - r.left; mouseY = e.clientY - r.top; });
  canvas.addEventListener('mousedown', (e) => {
    if (e.button === 2) { rightClicked = true; return; }
    mouseDown = true; mouseClicked = true;
  });
  window.addEventListener('mouseup', () => { mouseDown = false; });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  function direction() {
    let x = 0, y = 0;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) x -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) x += 1;
    if (keys.has('KeyW') || keys.has('ArrowUp')) y -= 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) y += 1;
    return { x, y };
  }
  function takeActions() { const a = actions; actions = 0; return a; }
  function takeClick() { const c = mouseClicked; mouseClicked = false; return c; }
  function takeRightClick() { const c = rightClicked; rightClicked = false; return c; }
  function takeBlueprint() { const b = blueprintKey; blueprintKey = null; return b; }
  function gatherHeld() { return keys.has('KeyE'); }
  function mouse() { return { x: mouseX, y: mouseY, down: mouseDown }; }
  return { direction, takeActions, takeClick, takeRightClick, takeBlueprint, gatherHeld, mouse };
}
