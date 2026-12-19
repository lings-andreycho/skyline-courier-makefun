// Keyboard and mouse controls. Mouse position steers gently; keys override.
export function createInput(canvas) {
  const keys = new Set();
  const mouse = { x: 0, y: 0, active: false };
  const pressed = new Set();

  addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) event.preventDefault();
    if (!keys.has(key)) pressed.add(key);
    keys.add(key);
  });
  addEventListener('keyup', (event) => keys.delete(event.key.toLowerCase()));
  canvas.addEventListener('pointermove', (event) => {
    mouse.x = (event.clientX / innerWidth - 0.5) * 2;
    mouse.y = (event.clientY / innerHeight - 0.5) * 2;
    mouse.active = true;
  });
  canvas.addEventListener('pointerdown', () => pressed.add('pointer'));

  const down = (...names) => names.some((name) => keys.has(name));

  return {
    // -1..1 roll command (left..right) and pitch command (down..up).
    axes() {
      let roll = (down('d', 'arrowright') ? 1 : 0) - (down('a', 'arrowleft') ? 1 : 0);
      let pitch = (down('w', 'arrowup') ? 1 : 0) - (down('s', 'arrowdown') ? 1 : 0);
      if (roll === 0 && mouse.active) roll = Math.max(-1, Math.min(1, mouse.x * 1.15));
      if (pitch === 0 && mouse.active) pitch = Math.max(-1, Math.min(1, -mouse.y * 0.9));
      return { roll, pitch };
    },
    throttleUp: () => down('shift'),
    throttleDown: () => down('control', 'c'),
    boost: () => down(' '),
    brake: () => down('b'),
    wasPressed(name) {
      const hit = pressed.has(name);
      if (hit) pressed.delete(name);
      return hit;
    },
    anyStart: () => pressed.has('enter') || pressed.has('pointer') || pressed.has(' '),
    clearPressed: () => pressed.clear(),
  };
}
