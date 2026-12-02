// Gravflip Dash — keyboard and mouse input. One job: turn keys and the
// pointer into a clean state the world reads every frame.
const Input = {
  keys: {},
  pressed: {},

  init(canvas) {
    window.addEventListener('keydown', (e) => {
      if (e.key === ' ') e.preventDefault();
      if (!this.keys[e.key]) this.pressed[e.key] = true;
      this.keys[e.key] = true;
    });
    window.addEventListener('keyup', (e) => { this.keys[e.key] = false; });
    window.addEventListener('blur', () => { this.keys = {}; });
    canvas.addEventListener('mousedown', (e) => {
      e.preventDefault();
      this.pressed['Mouse'] = true;
    });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  },

  flipPressed() {
    return this.consume(' ') || this.consume('Mouse');
  },

  consume(key) {
    if (this.pressed[key]) { this.pressed[key] = false; return true; }
    return false;
  },

  endFrame() { this.pressed = {}; },
};
