// Gravflip Dash — tuning, palette and small helpers.
// One job: every number the game balances on, in one place.
const CFG = {
  width: 960,
  height: 640,
  groundY: 560,
  ceilingY: 80,
  playerX: 200,
  playerSize: 34,
  gravity: 2600,
  baseSpeed: 300,
  speedPerWave: 34,
  speedMax: 620,
  startLives: 3,
  invincibleTime: 1.6,
  orbScore: 50,
  nearMissScore: 10,
  waveMeters: 400,
  spikeGapMin: 260,
  spikeGapMax: 430,
};

const PALETTE = {
  bgTop: '#2a1602',
  bgBottom: '#120a02',
  ground: '#3d2410',
  groundTop: '#ff9a3d',
  runner: '#ffd23f',
  runnerDark: '#c78d12',
  spike: '#ff4d6d',
  orb: '#2de2ff',
  orbCore: '#eafcff',
  gold: '#ffd23f',
  hud: '#fff3d6',
  hudDim: '#c8a98f',
  danger: '#ff4d5e',
};

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(value, min, max) {
  return value < min ? min : value > max ? value : value;
}
