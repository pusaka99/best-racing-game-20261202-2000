// Adegan screenshot: mainkan balapan sungguhan dari dunia baru (seed tetap)
// dengan autopilot, lalu kembalikan layar yang harus digambar. Tiap adegan
// deterministik: seed yang sama selalu memberi frame yang sama.
import { AI } from './config.js';
import { PHASE_FINISH, PHASE_RACE, PHASE_TITLE, World } from './world.js';

const STEP = 1 / 60;
const START_SECONDS = 6;
// Satu putaran ~7 detik pada kecepatan penuh; 12 detik = tengah putaran 2.
const PLAY_SECONDS = 12;
const END_LIMIT_SECONDS = 900;

/** Jalankan dunia selama `seconds` dengan autopilot untuk semua mobil. */
function playFor(world, seconds) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    world.step(STEP, autopilotInput(world));
    if (world.phase === PHASE_FINISH) break;
  }
}

/** Input autopilot untuk mobil pemain: kejar garis tengah seperti AI. */
function autopilotInput(world) {
  const player = world.player;
  const spec = { lookAhead: 150, offset: 10 };
  return player.autopilot(world.track, spec.lookAhead, spec.offset, 1);
}

/**
 * Siapkan adegan bernama (start, play, end; nama lain = start) dan kembalikan
 * layar yang digambar + info adegan untuk main.js.
 */
export function stageShot(name, world, seed = 1, seconds = PLAY_SECONDS) {
  world.reset(seed);
  if (name === 'play') {
    world.startRace();
    world.step(STEP, autopilotInput(world));
    // Lewati hitung mundur.
    while (world.phase === 'countdown') world.step(STEP, autopilotInput(world));
    playFor(world, seconds);
    return { screen: PHASE_RACE, best: world.player.bestLap };
  }
  if (name === 'end') {
    world.startRace();
    while (world.phase === 'countdown') world.step(STEP, autopilotInput(world));
    // Autopilot cepat: pemain memakai kecepatan AI tercepat supaya finis.
    const fast = world.player;
    const savedTop = fast.topSpeed;
    fast.topSpeed = AI[0].topSpeed + 12;
    playFor(world, END_LIMIT_SECONDS);
    fast.topSpeed = savedTop;
    return { screen: world.phase === PHASE_FINISH ? PHASE_FINISH : PHASE_RACE, best: world.player.bestLap };
  }
  // start: grid + hitung mundur sebentar, masih di layar title.
  for (let i = 0; i < START_SECONDS / STEP; i += 1) {
    world.step(STEP, { throttle: 0, steer: 0 });
  }
  return { screen: PHASE_TITLE, best: 0 };
}
