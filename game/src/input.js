// Emberwild — keyboard and mouse. WASD or arrows to move, Shift to sprint,
// E to gather, Space or click to swing, C to craft, Q to eat, R to restart,
// M to mute. Exposes a plain object the loop reads each frame; edge-triggered
// actions (attack, eat, craft toggle) are consumed by main.js.
export function createInput(canvas) {
  const keys = new Set();
  const input = {
    up: false, down: false, left: false, right: false,
    sprint: false, gather: false,
    attackPressed: false, // edge: set on keydown/click, cleared by main.js
    eatPressed: false,
    craftPressed: false,
    restartPressed: false,
    mutePressed: false,
    sleepPressed: false,
    mouseX: 0, mouseY: 0,
    mouseDown: false,
  };

  const KEYMAP = {
    KeyW: 'up', ArrowUp: 'up',
    KeyS: 'down', ArrowDown: 'down',
    KeyA: 'left', ArrowLeft: 'left',
    KeyD: 'right', ArrowRight: 'right',
    ShiftLeft: 'sprint', ShiftRight: 'sprint',
    KeyE: 'gather',
  };

  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    if (e.repeat) return;
    keys.add(e.code);
    const mapped = KEYMAP[e.code];
    if (mapped) input[mapped] = true;
    if (e.code === 'Space') input.attackPressed = true;
    if (e.code === 'KeyQ') input.eatPressed = true;
    if (e.code === 'KeyC') input.craftPressed = true;
    if (e.code === 'KeyR') input.restartPressed = true;
    if (e.code === 'KeyM') input.mutePressed = true;
    if (e.code === 'KeyF') input.sleepPressed = true;
  });
  window.addEventListener('keyup', (e) => {
    keys.delete(e.code);
    const mapped = KEYMAP[e.code];
    if (mapped) input[mapped] = false;
  });
  window.addEventListener('blur', () => {
    keys.clear();
    input.up = input.down = input.left = input.right = false;
    input.sprint = false;
    input.gather = false;
  });

  canvas.addEventListener('mousedown', (e) => {
    input.mouseDown = true;
    input.mouseX = e.clientX;
    input.mouseY = e.clientY;
    input.attackPressed = true;
  });
  window.addEventListener('mouseup', () => {
    input.mouseDown = false;
  });
  canvas.addEventListener('mousemove', (e) => {
    input.mouseX = e.clientX;
    input.mouseY = e.clientY;
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  return input;
}

// Edge-triggered flags, cleared once the loop has read them.
export function consumeEdges(input) {
  const edges = {
    attack: input.attackPressed,
    eat: input.eatPressed,
    craft: input.craftPressed,
    restart: input.restartPressed,
    mute: input.mutePressed,
    sleep: input.sleepPressed,
  };
  input.attackPressed = false;
  input.eatPressed = false;
  input.craftPressed = false;
  input.restartPressed = false;
  input.mutePressed = false;
  input.sleepPressed = false;
  return edges;
}
