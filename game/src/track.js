// Geometri sirkuit: garis tengah di-sample dari spline Catmull-Rom tertutup,
// plus fungsi untuk menempelkan mobil ke lintasan (jarak sepanjang lintasan,
// jarak lateral, dan arah jalan di satu titik).
import { CONTROL, ROAD } from './config.js';

const SAMPLES = 720;

/** Satu titik spline Catmull-Rom tertutup pada parameter t. */
function splinePoint(points, t) {
  const n = points.length;
  const segment = Math.floor(t * n) % n;
  const local = t * n - Math.floor(t * n);
  const p0 = points[(segment - 1 + n) % n];
  const p1 = points[segment];
  const p2 = points[(segment + 1) % n];
  const p3 = points[(segment + 2) % n];
  const t2 = local * local;
  const t3 = t2 * local;
  const x = 0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * local
    + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2
    + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
  const y = 0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * local
    + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2
    + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
  return [x, y];
}

/** Titik tengah spline pada indeks kontrol i (dipakai untuk garis start). */
export function controlPoint(i) {
  return CONTROL[i % CONTROL.length];
}

export class Track {
  constructor() {
    this.points = [];
    for (let i = 0; i < SAMPLES; i += 1) {
      this.points.push(splinePoint(CONTROL, i / SAMPLES));
    }
    // Panjang kumulatif di tiap sample, dan panjang total lintasan.
    this.cum = [0];
    for (let i = 1; i <= SAMPLES; i += 1) {
      const a = this.points[i - 1];
      const b = this.points[i % SAMPLES];
      this.cum.push(this.cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
    }
    this.length = this.cum[SAMPLES];
    // Checkpoint putaran di 25%, 50%, 75% panjang lintasan.
    this.checkpoints = [0.25, 0.5, 0.75].map((f) => f * this.length);
  }

  /** Posisi + arah jalan pada jarak s sepanjang lintasan (s dibungkus). */
  pointAt(s) {
    const wrapped = ((s % this.length) + this.length) % this.length;
    let lo = 0;
    let hi = SAMPLES;
    while (lo < hi - 1) {
      const mid = (lo + hi) >> 1;
      if (this.cum[mid] <= wrapped) lo = mid; else hi = mid;
    }
    const a = this.points[lo];
    const b = this.points[(lo + 1) % SAMPLES];
    const segLen = this.cum[lo + 1] - this.cum[lo] || 1;
    const f = (wrapped - this.cum[lo]) / segLen;
    const x = a[0] + (b[0] - a[0]) * f;
    const y = a[1] + (b[1] - a[1]) * f;
    const angle = Math.atan2(b[1] - a[1], b[0] - a[0]);
    return { x, y, angle };
  }

  /**
   * Sample terdekat dari (x, y): jarak sepanjang lintasan, jarak lateral
   * (positif = kiri arah jalan), dan jarak lurus ke garis tengah.
   */
  nearest(x, y) {
    let best = 0;
    let bestD2 = Infinity;
    for (let i = 0; i < SAMPLES; i += 1) {
      const p = this.points[i];
      const dx = p[0] - x;
      const dy = p[1] - y;
      const d2 = dx * dx + dy * dy;
      if (d2 < bestD2) { bestD2 = d2; best = i; }
    }
    const p = this.points[best];
    const q = this.points[(best + 1) % SAMPLES];
    const segLen = this.cum[best + 1] - this.cum[best] || 1;
    const along = this.cum[best] + segLen * 0.5;
    const angle = Math.atan2(q[1] - p[1], q[0] - p[0]);
    // Jarak lateral bertanda: cross product arah jalan dengan vektor ke mobil.
    const lateral = (x - p[0]) * -Math.sin(angle) + (y - p[1]) * Math.cos(angle);
    return { s: along, lateral, dist: Math.sqrt(bestD2), angle };
  }

  /** True bila (x, y) masih di atas aspal. */
  onRoad(x, y) {
    return this.nearest(x, y).dist <= ROAD.halfWidth;
  }
}
