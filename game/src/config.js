// Senja Rush: angka, warna dan bentuk sirkuit. Satu tempat untuk semua
// konstanta yang bisa diutak-atik, supaya file lain tidak berisi angka ajaib.
export const VIEW = { width: 1280, height: 720 };

export const RACE = {
  laps: 3,
  cars: 4,
  countdownMs: 3000,
  // Kecepatan: piksel per detik di jalan; tampil di HUD sebagai km/jam.
  kmhPerPps: 0.9,
};

// Sirkuit "Senja": loop searah jarum jam, garis lurus bawah tempat garis
// start/finish, tikungan kanan atas, chicane di lurus atas, lalu sisi kiri
// yang menurun. Titik-titik ini dilewati Catmull-Rom di track.js.
export const CONTROL = [
  [640, 600], [960, 600], [1100, 540], [1140, 360], [1090, 190],
  [900, 140], [770, 145], [710, 235], [590, 235], [530, 145],
  [350, 135], [210, 190], [155, 350], [165, 510], [250, 595],
];

export const ROAD = {
  halfWidth: 56,
  curb: 7,
  // Jarak (piksel sepanjang garis tengah) antar tiang penanda tepi.
  markerEvery: 130,
};

export const CAR = {
  length: 34,
  width: 18,
  // Piksel/detik^2: akselerasi mesin, rem, dan mundur.
  accel: 430,
  brake: 700,
  reverse: 220,
  topSpeed: 460,
  topSpeedGrass: 170,
  // Radian/detik pada kecepatan penuh; makin pelan makin sulit belok.
  steerRate: 3.1,
  // Gesekan dasar dan ekstra saat di rumput.
  drag: 0.35,
  grassDrag: 1.9,
};

// Lawan AI: kecepatan puncak, seberapa jauh ia memandang ke depan, dan
// seberapa lebar ia mengambil jalur (offset dari garis tengah).
export const AI = [
  { name: 'BIRU', color: '#2f7fe0', topSpeed: 438, lookAhead: 150, offset: -16 },
  { name: 'HIJAU', color: '#2fbf5a', topSpeed: 424, lookAhead: 135, offset: 14 },
  { name: 'UNGU', color: '#9b59d0', topSpeed: 412, lookAhead: 120, offset: 0 },
];

export const PLAYER = { name: 'KAMU', color: '#ff7a1a' };

// Warna: senja di atas rumput hijau gelap, aspal abu, kerb merah-putih.
export const COLORS = {
  grass: '#3d7a3a',
  grassDark: '#356b33',
  asphalt: '#4a4d55',
  asphaltEdge: '#33363d',
  curbRed: '#d93b3b',
  curbWhite: '#f2f2f2',
  lineWhite: '#e8e8e8',
  lineYellow: '#f5c542',
  sand: '#c9a86a',
  tree: '#2c5c2a',
  treeLight: '#3f7d36',
  tire: '#1c1e22',
  grandstand: '#8a5a2b',
  hudBg: 'rgba(12, 16, 24, 0.78)',
  hudText: '#ffffff',
  hudDim: '#b8c0cc',
  accent: '#ffb02e',
};
