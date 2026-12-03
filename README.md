# Senja Rush — best-racing-game-20261202-2000

Balapan top-down 2D canvas: 3 putaran di Sirkuit Senja melawan 3 mobil AI.
Keyboard (panah/WASD) + mouse. Semua art digambar di kode, suara synth
WebAudio, tanpa network, tanpa library.

- `game/index.html` + `game/src/`: config, track (spline Catmull-Rom),
  car (fisika + AI), world (putaran/checkpoint/posisi), render, input,
  audio, shots (adegan screenshot deterministik), main (loop).
- `main.ts`: entrypoint Node 22 — salin game/ + screenshots/ ke /output,
  tulis dossier.json via vendor/makefun-game.ts.
- `screenshots/`: 4 JPG render asli dari kode game (`?shot=`).
- Serve lokal: `node serve.ts` lalu buka http://localhost:8080.
