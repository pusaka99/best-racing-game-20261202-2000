// Mobil: fisika arcade top-down (gas, rem, belok) dan pengemudi AI yang
// mengikuti garis tengah lintasan.
import { CAR, ROAD } from './config.js';

function clamp(v, min, max) {
  return v < min ? min : v > max ? v : v;
}

function angleDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export class Car {
  constructor({ x, y, angle, color, name, topSpeed, isPlayer }) {
    this.x = x;
    this.y = y;
    this.angle = angle;
    this.speed = 0;
    this.color = color;
    this.name = name;
    this.topSpeed = topSpeed;
    this.isPlayer = isPlayer;
    // Kemajuan balapan: jarak total yang sudah ditempuh di lintasan.
    this.progress = 0;
    this.lap = 1;
    this.checkpoint = 0;
    this.finished = false;
    this.finishTime = null;
    this.lastLapTime = null;
    this.bestLap = null;
    this.lapStart = 0;
    this.offRoad = false;
    this.spin = 0;
  }

  /** Satu langkah fisika. throttle -1..1, steer -1..1, dt detik. */
  step(dt, throttle, steer, track) {
    const near = track.nearest(this.x, this.y);
    this.offRoad = near.dist > ROAD.halfWidth;
    const top = this.offRoad ? CAR.topSpeedGrass : this.topSpeed;
    if (throttle > 0) this.speed += CAR.accel * throttle * dt;
    else if (throttle < 0) {
      this.speed += (this.speed > 5 ? -CAR.brake : CAR.reverse) * -throttle * dt;
    }
    // Gesekan: selalu ada, jauh lebih besar di rumput.
    const drag = CAR.drag + (this.offRoad ? CAR.grassDrag : 0);
    this.speed -= this.speed * drag * dt;
    if (this.speed > top) this.speed = top;
    if (this.speed < -CAR.reverse) this.speed = -CAR.reverse;
    // Belok hanya terasa saat mobil bergerak; mundur membalik arah belok.
    const steerAuthority = clamp(Math.abs(this.speed) / 120, 0, 1);
    this.angle += steer * CAR.steerRate * steerAuthority * dt * (this.speed < 0 ? -1 : 1);
    this.x += Math.cos(this.angle) * this.speed * dt;
    this.y += Math.sin(this.angle) * this.speed * dt;
    if (this.spin > 0) this.spin -= dt;
    return near;
  }

  /**
   * AI: kejar titik di depan pada garis tengah (dengan offset lateral),
   * gas penuh di lurusan, rem sebelum tikungan tajam.
   */
  autopilot(track, lookAhead, offset, aggression) {
    const near = track.nearest(this.x, this.y);
    const target = track.pointAt(near.s + lookAhead);
    const tx = target.x + -Math.sin(target.angle) * offset;
    const ty = target.y + Math.cos(target.angle) * offset;
    const want = Math.atan2(ty - this.y, tx - this.x);
    const diff = angleDiff(want, this.angle);
    const steer = clamp(diff * 2.2, -1, 1);
    // Lihat tikungan jauh di depan: kalau arah jalan berubah tajam, rem.
    const far = track.pointAt(near.s + lookAhead * 2.4);
    const turn = Math.abs(angleDiff(far.angle, target.angle));
    const throttle = turn > 0.55 && this.speed > 190 ? -0.6 : 1;
    void aggression;
    return { throttle, steer };
  }
}

/** Dorong dua mobil yang bertabrakan supaya tidak saling menembus. */
export function separate(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const d = Math.hypot(dx, dy);
  const min = CAR.length * 0.8;
  if (d === 0 || d >= min) return;
  const push = (min - d) / 2;
  const nx = dx / d;
  const ny = dy / d;
  a.x -= nx * push;
  a.y -= ny * push;
  b.x += nx * push;
  b.y += ny * push;
  const avg = (a.speed + b.speed) / 2;
  a.speed = avg * 0.92;
  b.speed = avg * 0.92;
}
