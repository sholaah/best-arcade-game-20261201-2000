// Keyboard + mouse input. One clear job: turn raw events into game intents
// (steer left/right, accelerate, brake, boost, pause, restart, mute).
// Supports keyboard (arrows/WASD + Space) and mouse (move to steer, click to boost).

export class Input {
  constructor(canvas) {
    this.left = false;
    this.right = false;
    this.up = false;
    this.down = false;
    this.boostHeld = false;
    this.mouseX = null; // last pointer x in canvas coords, or null when unused
    this.mouseActive = false;
    this.pressed = new Set(); // edge-triggered keys, consumed by the game each frame
    this.canvas = canvas;

    window.addEventListener('keydown', (e) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(e.key)) e.preventDefault();
      this.pressed.add(e.key.toLowerCase());
      this.updateKey(e.key.toLowerCase(), true);
    });
    window.addEventListener('keyup', (e) => this.updateKey(e.key.toLowerCase(), false));
    window.addEventListener('blur', () => {
      this.left = this.right = this.up = this.down = this.boostHeld = false;
    });

    canvas.addEventListener('pointermove', (e) => {
      const rect = canvas.getBoundingClientRect();
      this.mouseX = ((e.clientX - rect.left) / rect.width) * canvas.width;
      this.mouseActive = true;
    });
    canvas.addEventListener('pointerdown', (e) => {
      const rect = canvas.getBoundingClientRect();
      this.mouseX = ((e.clientX - rect.left) / rect.width) * canvas.width;
      this.mouseActive = true;
      this.pressed.add('click');
    });
  }

  updateKey(key, down) {
    if (key === 'arrowleft' || key === 'a') this.left = down;
    if (key === 'arrowright' || key === 'd') this.right = down;
    if (key === 'arrowup' || key === 'w') this.up = down;
    if (key === 'arrowdown' || key === 's') this.down = down;
    if (key === ' ') this.boostHeld = down;
  }

  // True once when the key was pressed since the last frame; consumes it.
  wasPressed(key) {
    const k = key.toLowerCase();
    if (this.pressed.has(k)) {
      this.pressed.delete(k);
      return true;
    }
    return false;
  }

  endFrame() {
    this.pressed.clear();
  }
}
