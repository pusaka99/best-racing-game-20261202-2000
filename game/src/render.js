// Semua gambar: sirkuit, mobil, HUD, dan layar title/hitung mundur/finis.
// Digambar penuh di canvas 2D, tanpa file gambar apa pun.
import { CAR, COLORS, RACE, ROAD, VIEW } from './config.js';
import { PHASE_COUNTDOWN, PHASE_FINISH, PHASE_RACE, PHASE_TITLE } from './world.js';
import { mulberry32, range } from './random.js';

const TAU = Math.PI * 2;

function formatTime(seconds) {
  if (seconds === null || seconds === undefined || !Number.isFinite(seconds)) return '--:--.-';
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export class Renderer {
  constructor(canvas, track) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.track = track;
    // Dekorasi tetap: pohon dan tumpukan ban di luar lintasan. Jauhkan dari
    // tribun bawah supaya teks tribun tidak tertutup.
    const rng = mulberry32(99);
    this.trees = [];
    for (let i = 0; i < 90; i += 1) {
      const x = range(rng, 30, VIEW.width - 30);
      const y = range(rng, 30, VIEW.height - 30);
      if (y > 640) continue;
      if (track.nearest(x, y).dist > ROAD.halfWidth + 46) {
        this.trees.push({ x, y, r: range(rng, 9, 16) });
      }
    }
    this.tires = [];
    for (let i = 0; i < 10; i += 1) {
      const s = range(rng, 0, track.length);
      const at = track.pointAt(s);
      const side = i % 2 === 0 ? 1 : -1;
      const d = ROAD.halfWidth + 26;
      const tx = at.x + -Math.sin(at.angle) * d * side;
      const ty = at.y + Math.cos(at.angle) * d * side;
      if (ty > 640 && tx > 400 && tx < 880) continue;
      this.tires.push({ x: tx, y: ty });
    }
  }

  draw(world, input) {
    const ctx = this.ctx;
    this.drawGrass(ctx);
    this.drawTrack(ctx);
    this.drawDecor(ctx);
    for (const car of world.cars) this.drawCar(ctx, car);
    if (world.phase === PHASE_TITLE) this.drawTitle(ctx, world);
    else if (world.phase === PHASE_COUNTDOWN) this.drawCountdown(ctx, world);
    else {
      this.drawHud(ctx, world);
      if (world.phase === PHASE_FINISH) this.drawFinish(ctx, world);
    }
    void input;
  }

  drawGrass(ctx) {
    ctx.fillStyle = COLORS.grass;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    // Garis-garis potong rumput, selang-seling gelap-terang.
    ctx.fillStyle = COLORS.grassDark;
    for (let y = 0; y < VIEW.height; y += 72) {
      ctx.fillRect(0, y, VIEW.width, 36);
    }
  }

  drawTrack(ctx) {
    const pts = this.track.points;
    const path = () => {
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.closePath();
    };
    // Aspal.
    path();
    ctx.strokeStyle = COLORS.asphalt;
    ctx.lineWidth = ROAD.halfWidth * 2;
    ctx.lineJoin = 'round';
    ctx.stroke();
    // Garis tepi putih.
    path();
    ctx.strokeStyle = COLORS.lineWhite;
    ctx.lineWidth = 3;
    ctx.setLineDash([26, 22]);
    ctx.stroke();
    ctx.setLineDash([]);
    // Kerb merah-putih di kedua tepi: segmen pendek berselang-seling.
    const step = 26;
    for (let edge = -1; edge <= 1; edge += 2) {
      for (let s = 0; s < this.track.length; s += step) {
        const at = this.track.pointAt(s);
        const nx = -Math.sin(at.angle) * edge;
        const ny = Math.cos(at.angle) * edge;
        const ox = at.x + nx * (ROAD.halfWidth + ROAD.curb / 2);
        const oy = at.y + ny * (ROAD.halfWidth + ROAD.curb / 2);
        const ahead = this.track.pointAt(s + step * 0.9);
        const ax = ahead.x + -Math.sin(ahead.angle) * edge * (ROAD.halfWidth + ROAD.curb / 2);
        const ay = ahead.y + Math.cos(ahead.angle) * edge * (ROAD.halfWidth + ROAD.curb / 2);
        ctx.strokeStyle = (Math.floor(s / step) % 2 === 0) ? COLORS.curbRed : COLORS.curbWhite;
        ctx.lineWidth = ROAD.curb;
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        ctx.lineTo(ax, ay);
        ctx.stroke();
      }
    }
    this.drawStartLine(ctx);
  }

  drawStartLine(ctx) {
    const at = this.track.pointAt(0);
    const nx = -Math.sin(at.angle);
    const ny = Math.cos(at.angle);
    const cols = 8;
    const rows = 2;
    const cell = (ROAD.halfWidth * 2) / cols;
    const along = 10;
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const dark = (r + c) % 2 === 0;
        ctx.fillStyle = dark ? '#151515' : '#f5f5f5';
        const cx = at.x + nx * (-ROAD.halfWidth + c * cell) + Math.cos(at.angle) * (r * along - along);
        const cy = at.y + ny * (-ROAD.halfWidth + c * cell) + Math.sin(at.angle) * (r * along - along);
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(at.angle);
        ctx.fillRect(0, 0, along, cell);
        ctx.restore();
      }
    }
  }

  drawDecor(ctx) {
    // Tribun di luar lurus bawah.
    ctx.fillStyle = COLORS.grandstand;
    ctx.fillRect(430, 668, 420, 34);
    ctx.fillStyle = '#e8dcc8';
    for (let x = 446; x < 830; x += 18) ctx.fillRect(x, 674, 10, 8);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SENJA RUSH  •  SIRKUIT SENJA', 640, 696);
    // Pohon.
    for (const t of this.trees) {
      ctx.fillStyle = COLORS.tree;
      ctx.beginPath();
      ctx.arc(t.x, t.y, t.r, 0, TAU);
      ctx.fill();
      ctx.fillStyle = COLORS.treeLight;
      ctx.beginPath();
      ctx.arc(t.x - 3, t.y - 3, t.r * 0.55, 0, TAU);
      ctx.fill();
    }
    // Tumpukan ban di luar tikungan.
    for (const t of this.tires) {
      ctx.fillStyle = COLORS.tire;
      ctx.beginPath();
      ctx.arc(t.x, t.y, 11, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#3a3d44';
      ctx.beginPath();
      ctx.arc(t.x, t.y, 5, 0, TAU);
      ctx.fill();
    }
  }

  drawCar(ctx, car) {
    ctx.save();
    ctx.translate(car.x, car.y);
    ctx.rotate(car.angle);
    // Bayangan.
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    roundRect(ctx, -CAR.length / 2 + 2, -CAR.width / 2 + 3, CAR.length, CAR.width, 6);
    ctx.fill();
    // Roda.
    ctx.fillStyle = '#141414';
    const wheelW = 9;
    const wheelH = 5;
    for (const [wx, wy] of [[-11, -CAR.width / 2 - 2], [11, -CAR.width / 2 - 2], [-11, CAR.width / 2 - 3], [11, CAR.width / 2 - 3]]) {
      ctx.fillRect(wx - wheelW / 2, wy - wheelH / 2, wheelW, wheelH);
    }
    // Bodi.
    ctx.fillStyle = car.color;
    roundRect(ctx, -CAR.length / 2, -CAR.width / 2, CAR.length, CAR.width, 6);
    ctx.fill();
    // Hidung + kokpit + sayap belakang.
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillRect(CAR.length / 2 - 8, -3, 6, 6);
    ctx.fillStyle = '#20242c';
    roundRect(ctx, -4, -6, 12, 12, 4);
    ctx.fill();
    ctx.fillStyle = car.color;
    ctx.fillRect(-CAR.length / 2, -CAR.width / 2 - 2, 4, CAR.width + 4);
    ctx.restore();
    // Nama di atas mobil.
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = 'rgba(0,0,0,0.7)';
    ctx.lineWidth = 3;
    ctx.strokeText(car.name, car.x, car.y - 16);
    ctx.fillText(car.name, car.x, car.y - 16);
    if (car.offRoad) {
      ctx.fillStyle = COLORS.accent;
      ctx.font = 'bold 11px sans-serif';
      ctx.fillText('OFF-TRACK!', car.x, car.y + 30);
    }
  }

  drawHud(ctx, world) {
    const p = world.player;
    ctx.fillStyle = COLORS.hudBg;
    roundRect(ctx, 12, 10, 560, 54, 10);
    ctx.fill();
    ctx.fillStyle = COLORS.hudText;
    ctx.textAlign = 'left';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText(`LAP ${Math.min(p.lap, RACE.laps)}/${RACE.laps}`, 28, 36);
    ctx.fillStyle = COLORS.accent;
    ctx.fillText(`P${world.playerPosition()}/${world.cars.length}`, 150, 36);
    ctx.fillStyle = COLORS.hudText;
    ctx.font = '18px sans-serif';
    ctx.fillText(`WAKTU ${formatTime(world.time)}`, 250, 35);
    ctx.fillStyle = COLORS.hudDim;
    ctx.fillText(`TERBAIK ${formatTime(p.bestLap)}`, 420, 35);
    // Kecepatan besar di kanan bawah.
    const kmh = Math.round(Math.abs(p.speed) * RACE.kmhPerPps);
    ctx.fillStyle = COLORS.hudBg;
    roundRect(ctx, VIEW.width - 190, VIEW.height - 84, 178, 72, 10);
    ctx.fill();
    ctx.fillStyle = COLORS.hudText;
    ctx.textAlign = 'right';
    ctx.font = 'bold 44px sans-serif';
    ctx.fillText(String(kmh), VIEW.width - 72, VIEW.height - 30);
    ctx.font = 'bold 15px sans-serif';
    ctx.fillStyle = COLORS.hudDim;
    ctx.fillText('km/jam', VIEW.width - 26, VIEW.height - 30);
    this.drawMinimap(ctx, world);
  }

  drawMinimap(ctx, world) {
    const w = 210;
    const h = 118;
    const x0 = 12;
    const y0 = VIEW.height - h - 12;
    ctx.fillStyle = COLORS.hudBg;
    roundRect(ctx, x0, y0, w, h, 8);
    ctx.fill();
    const sx = w / VIEW.width;
    const sy = h / VIEW.height;
    ctx.strokeStyle = COLORS.lineWhite;
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i <= world.track.points.length; i += 1) {
      const pt = world.track.points[i % world.track.points.length];
      const x = x0 + pt[0] * sx;
      const y = y0 + pt[1] * sy;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.stroke();
    for (const car of world.cars) {
      ctx.fillStyle = car.color;
      ctx.beginPath();
      ctx.arc(x0 + car.x * sx, y0 + car.y * sy, car.isPlayer ? 5 : 4, 0, TAU);
      ctx.fill();
    }
  }

  drawCountdown(ctx, world) {
    const n = Math.ceil(world.countdown / 1000);
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.accent;
    ctx.font = 'bold 120px sans-serif';
    ctx.fillText(String(Math.max(n, 1)), VIEW.width / 2, VIEW.height / 2 + 40);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText('SIAP...', VIEW.width / 2, VIEW.height / 2 + 110);
  }

  drawTitle(ctx, world) {
    void world;
    ctx.fillStyle = 'rgba(8, 12, 20, 0.55)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.accent;
    ctx.font = 'bold 84px sans-serif';
    ctx.fillText('SENJA RUSH', VIEW.width / 2, 250);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('Balapan 3 putaran di Sirkuit Senja — kalahkan 3 rival!', VIEW.width / 2, 300);
    ctx.font = '20px sans-serif';
    ctx.fillStyle = COLORS.hudDim;
    ctx.fillText('↑ gas  •  ↓ rem/mundur  •  ← → belok  •  P jeda', VIEW.width / 2, 340);
    ctx.fillStyle = '#ff7a1a';
    roundRect(ctx, VIEW.width / 2 - 130, 380, 260, 62, 12);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText('▶  MULAI BALAPAN', VIEW.width / 2, 420);
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = '16px sans-serif';
    ctx.fillText('Tekan ENTER atau klik tombol di atas', VIEW.width / 2, 470);
  }

  drawFinish(ctx, world) {
    ctx.fillStyle = 'rgba(8, 12, 20, 0.6)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    const order = world.positions();
    const place = world.playerPosition();
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.accent;
    ctx.font = 'bold 56px sans-serif';
    ctx.fillText(place === 1 ? 'MENANG! 🏆' : `FINIS — P${place}`, VIEW.width / 2, 170);
    ctx.fillStyle = '#fff';
    ctx.font = '22px sans-serif';
    order.forEach((car, i) => {
      const time = car.finishTime === null ? formatTime(car.bestLap) + ' (terbaik)' : formatTime(car.finishTime);
      ctx.fillText(`${i + 1}.  ${car.name}  —  ${car.finishTime === null ? 'belum finis, ' : ''}${time}`, VIEW.width / 2, 230 + i * 36);
    });
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = '18px sans-serif';
    ctx.fillText('Tekan ENTER untuk balapan lagi', VIEW.width / 2, 420);
  }
}
