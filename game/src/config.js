// OJEK RUSH — Jakarta. Tuning, content data and world constants.
// One clear job: every number and every piece of content the game uses lives here,
// so balancing never means hunting through logic files.

export const CANVAS_W = 960;
export const CANVAS_H = 720;

// Road geometry: five lanes across the middle of the screen.
export const ROAD_LEFT = 180;
export const ROAD_RIGHT = 780;
export const LANE_COUNT = 5;
export const LANE_W = (ROAD_RIGHT - ROAD_LEFT) / LANE_COUNT;
export const laneCenter = (lane) => ROAD_LEFT + LANE_W * (lane + 0.5);

export const PLAYER_Y = 600;
export const PLAYER_W = 46;
export const PLAYER_H = 74;

// Speeds in px/s. The world scrolls down past the player; traffic moves
// down at (scroll - ownSpeed), so slower vehicles fall behind the player.
export const SPEED = {
  cruise: 270,
  max: 430,
  min: 150,
  boostMult: 1.6,
  boostSeconds: 1.5,
  boostCooldown: 3.0,
  accel: 520,
  steer: 560,
  rainSteerMult: 0.72,
};

// Fuel: drains with speed, refilled by bensin canisters.
export const FUEL = {
  max: 100,
  drainCruise: 1.1,
  drainBoost: 3.2,
  canister: 35,
  emptySpeedMult: 0.45,
};

export const LIVES_START = 3;
export const INVULN_SECONDS = 1.6;

// Scoring.
export const SCORE = {
  coin: 10,
  nearMiss: 25,
  pickup: 50,
  dropoffBase: 100,
  tipMaxPct: 1.0, // up to +100% tip for a fast, smooth ride
  boostMult: 2,
  distancePerSecond: 4,
};

// Shifts ("waves"): each lasts SHIFT_SECONDS, then traffic gets denser/faster.
export const SHIFT_SECONDS = 45;
export const SHIFTS = [
  { name: 'SHIFT 1 — PAGI', sub: 'Berangkat kerja • lalu lintas santai', density: 0.68, speedMult: 1.0, rain: false, night: false },
  { name: 'SHIFT 2 — SIANG', sub: 'Macet total • angkot di mana-mana', density: 0.8, speedMult: 1.12, rain: false, night: false },
  { name: 'SHIFT 3 — SORE', sub: 'Hujan deras • jalan licin!', density: 0.95, speedMult: 1.2, rain: true, night: false },
  { name: 'SHIFT 4 — MALAM', sub: 'Pasar malam • neon menyala', density: 1.1, speedMult: 1.3, rain: false, night: true },
  { name: 'SHIFT 5 — LEMBUR', sub: 'Jakarta tak pernah tidur', density: 1.25, speedMult: 1.42, rain: true, night: true },
];

// Seven vehicle types. w/h are hitbox sizes; speed is their own forward speed.
export const VEHICLES = {
  motor:   { w: 34, h: 62, speed: [200, 300], color: '#e74c3c', top: '#c0392b', label: 'motor', risk: 1 },
  mobil:   { w: 52, h: 96, speed: [120, 190], color: '#3498db', top: '#2c81ba', label: 'mobil', risk: 1 },
  taksi:   { w: 52, h: 96, speed: [130, 200], color: '#f1c40f', top: '#d4ac0d', label: 'taksi', risk: 1 },
  angkot:  { w: 56, h: 104, speed: [90, 150], color: '#27ae60', top: '#1e8449', label: 'angkot', risk: 1 },
  bajaj:   { w: 48, h: 66, speed: [70, 120], color: '#e67e22', top: '#ca6f1e', label: 'bajaj', risk: 2, weaves: true },
  bus:     { w: 104, h: 210, speed: [80, 120], color: '#8e44ad', top: '#7d3c98', label: 'bus TransJakarta', risk: 2, wide: true },
  truk:    { w: 58, h: 150, speed: [70, 110], color: '#95a5a6', top: '#7f8c8d', label: 'truk', risk: 2 },
};

// Six named passengers, each with a story beat and a destination.
// One specific place and culture: Jakarta, its streets and its people.
export const PASSENGERS = [
  { id: 'ratna', name: 'Bu Ratna', job: 'Guru SD', story: 'Ujian dimulai jam 07:00 — jangan telat!', dest: 'SDN Menteng', fare: 120, color: '#e91e63' },
  { id: 'dedi', name: 'Pak Dedi', job: 'Pedagang Pasar', story: 'Keranjang sayur harus sampai sebelum subuh.', dest: 'Pasar Senen', fare: 110, color: '#795548' },
  { id: 'sinta', name: 'Sinta', job: 'Mahasiswi UI', story: 'Dosen killer masuk jam 8. Gas, Bang!', dest: 'Kampus UI Depok', fare: 140, color: '#9c27b0' },
  { id: 'jali', name: 'Bang Jali', job: 'Satpam Mal', story: 'Shift malam selesai, pulang ke Tebet.', dest: 'Tebet Barat', fare: 100, color: '#607d8b' },
  { id: 'ayu', name: 'Mbak Ayu', job: 'Perawat RS', story: 'Pasien menunggu — shift pagi dimulai.', dest: 'RS Cipto Mangunkusumo', fare: 150, color: '#00bcd4' },
  { id: 'bimo', name: 'Mas Bimo', job: 'Kurir Paket', story: 'Paket harus sampai sebelum hujan turun.', dest: 'Blok M Square', fare: 130, color: '#ff9800' },
];

// Sixteen feats (achievements). Each has a test the game runs on live state.
export const FEATS = [
  { id: 'first-fare', name: 'Penumpang Pertama', desc: 'Antar 1 penumpang sampai tujuan.' },
  { id: 'five-star', name: 'Lima Bintang', desc: 'Antar 5 penumpang dalam satu permainan.' },
  { id: 'speed-demon', name: 'Tukang Ngebut', desc: 'Pakai boost 10 kali.' },
  { id: 'close-call', name: 'Nyaris!', desc: '10 near-miss dalam satu permainan.' },
  { id: 'coin-king', name: 'Juragan Koin', desc: 'Kumpulkan 50 koin.' },
  { id: 'fuel-saver', name: 'Hemat Bensin', desc: 'Selesaikan satu shift tanpa isi bensin.' },
  { id: 'rain-rider', name: 'Hujan-Hujanan', desc: 'Selesaikan Shift 3 (hujan deras).' },
  { id: 'night-market', name: 'Pasar Malam', desc: 'Capai Shift 4.' },
  { id: 'spotless', name: 'Tanpa Gores', desc: 'Selesaikan satu shift tanpa tabrakan.' },
  { id: 'combo-10', name: 'Kombo 10x', desc: 'Rantai kombo sampai 10.' },
  { id: 'big-tipper', name: 'Tip Sultan', desc: 'Dapat tip 100% dari satu penumpang.' },
  { id: 'regulars', name: 'Langganan Tetap', desc: 'Antar keenam penumpang (semua karakter).' },
  { id: 'traffic-king', name: 'Raja Macet', desc: 'Bertahan 90 detik di Shift 2 atau lebih.' },
  { id: 'ojek-sejati', name: 'Ojek Sejati', desc: 'Skor 5.000 dalam satu permainan.' },
  { id: 'rain-rescue', name: 'Penyelamat Hujan', desc: 'Antar penumpang saat hujan (Shift 3).' },
  { id: 'sudirman-legend', name: 'Legenda Sudirman', desc: 'Skor 10.000 dalam satu permainan.' },
];

export const CRASH_REASONS = {
  motor: 'Ditabrak motor dari belakang!',
  mobil: 'Nyenggol mobil di jalur sebelah!',
  taksi: 'Taksi banting setir tanpa sein!',
  angkot: 'Angkot berhenti mendadak!',
  bajaj: 'Bajaj oleng ke jalurmu!',
  bus: 'Bus TransJakarta menutup jalur!',
  truk: 'Truk ngerem mendadak!',
};
