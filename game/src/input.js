// Keyboard and pointer input. Held keys give a thrust direction; one-shot presses (start,
// pause, scan, mute) are queued as bit flags and taken once by the loop, so a press between
// two frames is never lost and never counted twice. A mouse click sets a waypoint the
// autopilot flies to (or targets a planet when the click lands on one); holding the mouse
// button fires the mining laser toward the cursor.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_SCAN = 4;
export const ACTION_MUTE = 8;
export const ACTION_CONTINUE = 16;
export const ACTION_CODEX = 32;
export const ACTION_SPEEDRUN = 64;
export const ACTION_DAILY = 128;
export const ACTION_CRAFT = 256;
export const ACTION_RUSH = 512;

const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const SCAN = new Set(['KeyE']);
const MUTE = new Set(['KeyM']);
const CONTINUE = new Set(['KeyC']);
const CODEX = new Set(['KeyK']);
const SPEEDRUN = new Set(['KeyR']);
const DAILY = new Set(['KeyT']);
const CRAFT = new Set(['KeyU']);
const RUSH = new Set(['KeyB']);
const FIRE = new Set(['Space']);
const BUY = new Set(['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7']);

export function createInput(target) {
  let up = false;
  let down = false;
  let left = false;
  let right = false;
  let fireKey = false;
  let actions = 0;
  let buy = null;
  // Pointer state in the canvas's own (logical) coordinates.
  const pointer = { x: 0, y: 0, down: false, clicked: null };

  function toLogical(event) {
    const rect = target.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * target.width,
      y: ((event.clientY - rect.top) / rect.height) * target.height,
    };
  }

  window.addEventListener('keydown', (event) => {
    if (UP.has(event.code)) up = true;
    else if (DOWN.has(event.code)) down = true;
    else if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (SCAN.has(event.code)) {
      if (!event.repeat) actions |= ACTION_SCAN;
    } else if (MUTE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_MUTE;
    } else if (CONTINUE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONTINUE;
    } else if (CODEX.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CODEX;
    } else if (SPEEDRUN.has(event.code)) {
      if (!event.repeat) actions |= ACTION_SPEEDRUN;
    } else if (DAILY.has(event.code)) {
      if (!event.repeat) actions |= ACTION_DAILY;
    } else if (CRAFT.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CRAFT;
    } else if (RUSH.has(event.code)) {
      if (!event.repeat) actions |= ACTION_RUSH;
    } else if (BUY.has(event.code)) {
      if (!event.repeat) buy = event.code.replace('Digit', '');
    } else return;
    if (FIRE.has(event.code)) fireKey = true;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (UP.has(event.code)) up = false;
    else if (DOWN.has(event.code)) down = false;
    else if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
    else if (FIRE.has(event.code)) fireKey = false;
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    up = down = left = right = fireKey = false;
    pointer.down = false;
  });
  target.addEventListener('pointermove', (event) => {
    const p = toLogical(event);
    pointer.x = p.x;
    pointer.y = p.y;
  });
  target.addEventListener('pointerdown', (event) => {
    const p = toLogical(event);
    pointer.x = p.x;
    pointer.y = p.y;
    pointer.down = true;
    pointer.clicked = { x: p.x, y: p.y };
    event.preventDefault();
  });
  window.addEventListener('pointerup', () => {
    pointer.down = false;
  });

  return {
    /** Thrust direction from held keys: {x, y} each in -1..1. */
    thrust() {
      return { x: (right ? 1 : 0) - (left ? 1 : 0), y: (down ? 1 : 0) - (up ? 1 : 0) };
    },
    firing() {
      return fireKey || pointer.down;
    },
    pointer,
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** The latest click position since the last call, or null. */
    takeClick() {
      const c = pointer.clicked;
      pointer.clicked = null;
      return c;
    },
    /** A workshop purchase key (1-4) or salvage-craft key (5-7) pressed since the last call, or null. */
    takeBuy() {
      const b = buy;
      buy = null;
      return b;
    },
  };
}
