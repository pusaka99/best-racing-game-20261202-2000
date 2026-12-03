// Loop utama: baca input, majukan dunia, gambar. Mode ?shot= dipakai untuk
// screenshot: adegan disiapkan sekali, digambar, lalu window.__shotReady
// memberi tahu alat screenshot bahwa frame sudah siap.
import { VIEW } from './config.js';
import { AudioEngine } from './audio.js';
import { Input } from './input.js';
import { Renderer } from './render.js';
import { stageShot } from './shots.js';
import { PHASE_COUNTDOWN, PHASE_FINISH, PHASE_RACE, PHASE_TITLE, World } from './world.js';

window.__gameErrors = [];
window.addEventListener('error', (e) => {
  window.__gameErrors.push(String(e.message ?? e.error ?? 'error'));
});
window.addEventListener('unhandledrejection', (e) => {
  window.__gameErrors.push(String(e.reason ?? 'rejection'));
});

const canvas = document.getElementById('game');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const world = new World(1);
const input = new Input(canvas);
const renderer = new Renderer(canvas, world.track);
const audio = new AudioEngine();

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const shotSeed = Number(params.get('seed') ?? 1) || 1;
const shotSeconds = Number(params.get('seconds') ?? 12) || 12;
let shotScreen = null;

if (shotName) {
  const staged = stageShot(shotName, world, shotSeed, shotSeconds);
  shotScreen = staged.screen;
  renderer.draw(world, input);
  window.__shotReady = true;
  window.__shotInfo = { shot: shotName, screen: shotScreen, time: world.time };
  document.getElementById('status').textContent = JSON.stringify({
    ready: true, shot: shotName, screen: shotScreen,
    time: Number(world.time.toFixed(2)), errors: window.__gameErrors,
  });
} else {
  let last = performance.now();
  let lastCountdown = null;
  let paused = false;

  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    if (input.keys.has('p') && !frame._pHeld) {
      paused = !paused;
    }
    frame._pHeld = input.keys.has('p');
    if (!paused) {
      // Title: klik tombol MULAI atau ENTER. Finis: ENTER untuk ulang.
      if (world.phase === PHASE_TITLE) {
        const click = input.takeClick();
        if (input.confirm || (click && click.y > 380 && click.y < 442)) {
          audio.ensure();
          world.startRace();
        }
      } else if (world.phase === PHASE_FINISH) {
        if (input.confirm) {
          world.reset(1);
        }
      } else if (world.phase === PHASE_RACE || world.phase === PHASE_COUNTDOWN) {
        if (world.phase === PHASE_COUNTDOWN) {
          const n = Math.ceil(world.countdown / 1000);
          if (n !== lastCountdown) {
            lastCountdown = n;
            audio.ensure();
            audio.beep(n > 0 ? 660 : 990, 0.15);
          }
        }
        world.step(dt, input.drive());
      }
      const racing = world.phase === PHASE_RACE;
      audio.engine(Math.abs(world.player.speed) / 460, racing);
    }
    renderer.draw(world, input);
    frame._n = (frame._n ?? 0) + 1;
    if (frame._n % 30 === 0) {
      document.getElementById('status').textContent = JSON.stringify({
        phase: world.phase, time: Number(world.time.toFixed(2)),
        errors: window.__gameErrors,
      });
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
