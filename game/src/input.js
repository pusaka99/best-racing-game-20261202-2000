// Input: keyboard (panah/WASD + Enter/Spasi) dan mouse (klik tombol menu).
// Satu objek dibaca tiap frame oleh main.js.
export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.clicked = null;
    this.mouse = { x: 0, y: 0 };
    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }
      this.keys.add(e.key.toLowerCase());
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.key.toLowerCase());
    });
    canvas.addEventListener('pointerdown', (e) => {
      const rect = canvas.getBoundingClientRect();
      this.mouse.x = (e.clientX - rect.left) * (canvas.width / rect.width);
      this.mouse.y = (e.clientY - rect.top) * (canvas.height / rect.height);
      this.clicked = { x: this.mouse.x, y: this.mouse.y };
    });
  }

  /** Kontrol mengemudi dari keyboard: throttle -1..1, steer -1..1. */
  drive() {
    const up = this.keys.has('arrowup') || this.keys.has('w');
    const down = this.keys.has('arrowdown') || this.keys.has('s');
    const left = this.keys.has('arrowleft') || this.keys.has('a');
    const right = this.keys.has('arrowright') || this.keys.has('d');
    return {
      throttle: up ? 1 : down ? -1 : 0,
      steer: left ? -1 : right ? 1 : 0,
    };
  }

  get confirm() {
    return this.keys.has('enter') || this.keys.has(' ');
  }

  /** Ambil lalu kosongkan klik terakhir (sekali baca per klik). */
  takeClick() {
    const click = this.clicked;
    this.clicked = null;
    return click;
  }
}
