// Dunia balapan: grid start, putaran, checkpoint, posisi, waktu, dan
// tabrakan antar mobil. Satu langkah = satu frame logika (dt tetap 1/60
// saat adegan screenshot, dt nyata saat dimainkan).
import { AI, CAR, PLAYER, RACE } from './config.js';
import { Car, separate } from './car.js';
import { Track } from './track.js';
import { mulberry32, range } from './random.js';

export const PHASE_TITLE = 'title';
export const PHASE_COUNTDOWN = 'countdown';
export const PHASE_RACE = 'race';
export const PHASE_FINISH = 'finish';

export class World {
  constructor(seed = 1) {
    this.seed = seed;
    this.track = new Track();
    this.reset(seed);
  }

  reset(seed = 1) {
    this.seed = seed;
    const rng = mulberry32(seed);
    this.time = 0;
    this.phase = PHASE_TITLE;
    this.countdown = RACE.countdownMs;
    this.cars = [];
    const start = this.track.pointAt(0);
    // Grid: pemain di belakang, AI di depan, selang-seling kiri-kanan.
    const grid = [
      { ...AI[0], isPlayer: false },
      { ...AI[1], isPlayer: false },
      { ...AI[2], isPlayer: false },
      { ...PLAYER, topSpeed: CAR.topSpeed, isPlayer: true },
    ];
    grid.forEach((spec, i) => {
      const back = 46 + i * 52;
      const lateral = i % 2 === 0 ? -26 : 26;
      const at = this.track.pointAt(-back);
      const jitter = range(rng, -6, 6);
      this.cars.push(new Car({
        x: at.x + -Math.sin(at.angle) * (lateral + jitter),
        y: at.y + Math.cos(at.angle) * (lateral + jitter),
        angle: at.angle,
        color: spec.color,
        name: spec.name,
        topSpeed: spec.topSpeed,
        isPlayer: spec.isPlayer,
      }));
    });
    this.player = this.cars.find((c) => c.isPlayer);
    this.events = [];
  }

  get raceOver() {
    return this.phase === PHASE_FINISH;
  }

  /** Urutan mobil: lap, checkpoint, lalu jarak sepanjang lintasan. */
  positions() {
    const order = [...this.cars].sort((a, b) => {
      if (a.finished !== b.finished) return a.finished ? -1 : 1;
      if (a.lap !== b.lap) return b.lap - a.lap;
      if (a.checkpoint !== b.checkpoint) return b.checkpoint - a.checkpoint;
      return b.progress - a.progress;
    });
    return order;
  }

  playerPosition() {
    return this.positions().indexOf(this.player) + 1;
  }

  startRace() {
    if (this.phase !== PHASE_TITLE) return;
    this.phase = PHASE_COUNTDOWN;
    this.countdown = RACE.countdownMs;
  }

  /** Majukan dunia sebesar dt detik. input: {throttle, steer} pemain. */
  step(dt, input) {
    if (this.phase === PHASE_COUNTDOWN) {
      this.countdown -= dt * 1000;
      if (this.countdown <= 0) {
        this.phase = PHASE_RACE;
        this.time = 0;
        for (const car of this.cars) car.lapStart = 0;
      }
      return;
    }
    if (this.phase !== PHASE_RACE) return;
    this.time += dt;
    const aiSpec = AI;
    for (const car of this.cars) {
      let control;
      if (car.isPlayer) {
        control = input;
      } else {
        const spec = aiSpec.find((s) => s.name === car.name) ?? aiSpec[0];
        control = car.autopilot(this.track, spec.lookAhead, spec.offset, 1);
      }
      const near = car.step(dt, control.throttle, control.steer, this.track);
      this.updateProgress(car, near);
    }
    for (let i = 0; i < this.cars.length; i += 1) {
      for (let j = i + 1; j < this.cars.length; j += 1) {
        separate(this.cars[i], this.cars[j]);
      }
    }
    if (this.player.finished && this.phase === PHASE_RACE) {
      this.phase = PHASE_FINISH;
    }
  }

  /** Hitung kemajuan + putaran dari posisi mobil di lintasan. */
  updateProgress(car, near) {
    const L = this.track.length;
    // Jarak sepanjang lintasan relatif terhadap garis start.
    const s = ((near.s % L) + L) % L;
    if (car._prevS === undefined) car._prevS = s;
    let ds = s - car._prevS;
    if (ds < -L / 2) ds += L;
    if (ds > L / 2) ds -= L;
    car.progress += ds;
    car._prevS = s;
    // Checkpoint: lewati 25/50/75% sebelum garis start dihitung.
    const cp = this.track.checkpoints[car.checkpoint];
    if (cp !== undefined && car.progress >= cp) {
      car.checkpoint += 1;
    }
    // Garis start: satu putaran penuh + semua checkpoint terlewati.
    if (car.progress >= L && car.checkpoint >= this.track.checkpoints.length) {
      car.lap += 1;
      const lapTime = this.time - car.lapStart;
      car.lastLapTime = lapTime;
      if (car.bestLap === null || lapTime < car.bestLap) car.bestLap = lapTime;
      car.lapStart = this.time;
      car.progress -= L;
      car.checkpoint = 0;
      if (car.lap > RACE.laps) {
        car.finished = true;
        car.finishTime = this.time;
        this.events.push(`${car.name} finis ${this.time.toFixed(1)} dtk`);
      }
    }
  }
}
