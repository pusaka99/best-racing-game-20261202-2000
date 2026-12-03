// RNG kecil yang bisa diulang: mulberry32. Dipakai supaya adegan screenshot
// dan balapan AI selalu sama untuk seed yang sama.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Bilangan dalam [min, max) dari rng. */
export function range(rng, min, max) {
  return min + rng() * (max - min);
}

/** Pilih satu elemen array secara acak dari rng. */
export function pick(rng, items) {
  return items[Math.floor(rng() * items.length) % items.length];
}
