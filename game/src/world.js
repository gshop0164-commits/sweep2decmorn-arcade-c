// Gravflip Dash — world state and rules. One job: the runner, gravity
// flips, spikes, orbs and scoring; it never draws a pixel.
const World = {
  screen: 'title', // 'title' | 'play' | 'paused' | 'over'
  score: 0,
  lives: CFG.startLives,
  wave: 1,
  distance: 0,
  time: 0,
  shake: 0,
  flash: 0,
  speed: CFG.baseSpeed,
  runner: { y: CFG.groundY, vy: 0, flipped: false, invincible: 0, rot: 0 },
  spikes: [],
  orbs: [],
  particles: [],
  floats: [],
  hills: [],
  nextSpawnX: 900,

  reset() {
    this.score = 0;
    this.scoreBonus = 0;
    this.lives = CFG.startLives;
    this.wave = 1;
    this.distance = 0;
    this.time = 0;
    this.shake = 0;
    this.flash = 0;
    this.speed = CFG.baseSpeed;
    this.runner = { y: CFG.groundY, vy: 0, flipped: false, invincible: 0, rot: 0 };
    this.spikes = [];
    this.orbs = [];
    this.particles = [];
    this.floats = [];
    this.hills = [];
    const rnd = mulberry32(555);
    for (let i = 0; i < 14; i++) this.hills.push({ x: rnd() * CFG.width, w: 90 + rnd() * 160, h: 30 + rnd() * 60, speed: 0.3 + rnd() * 0.4 });
    this.nextSpawnX = 1000;
  },

  startGame() {
    this.reset();
    this.screen = 'play';
  },

  runnerRestY() {
    return this.runner.flipped ? CFG.ceilingY : CFG.groundY;
  },

  flip() {
    const r = this.runner;
    r.flipped = !r.flipped;
    r.vy = r.flipped ? -900 : 900;
    AudioFX.flip();
    this.burst(CFG.playerX, r.y, PALETTE.orb, 6, 120);
  },

  burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = speed * (0.3 + Math.random() * 0.7);
      this.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.4 + Math.random() * 0.35, max: 0.75, color, r: 1.5 + Math.random() * 2.5 });
    }
  },

  addFloat(x, y, text, color) {
    this.floats.push({ x, y, text, color: color || PALETTE.gold, life: 1.0 });
  },

  spawnPattern(x, rnd) {
    // One cluster: spikes on floor and/or ceiling, plus an orb trail to chase.
    const roll = rnd();
    const n = 1 + Math.floor(rnd() * 3);
    if (roll < 0.42) {
      for (let i = 0; i < n; i++) this.spikes.push({ x: x + i * 34, side: 0, w: 30, h: 30 + rnd() * 22, passed: false });
      this.orbs.push({ x: x + n * 34 + 60, y: CFG.ceilingY + 60 + rnd() * 60, r: 11, spin: 0, taken: false });
    } else if (roll < 0.8) {
      for (let i = 0; i < n; i++) this.spikes.push({ x: x + i * 34, side: 1, w: 30, h: 30 + rnd() * 22, passed: false });
      this.orbs.push({ x: x + n * 34 + 60, y: CFG.groundY - 60 - rnd() * 60, r: 11, spin: 0, taken: false });
    } else {
      // Gauntlet: spikes on both sides with a safe lane in the middle.
      for (let i = 0; i < n; i++) {
        this.spikes.push({ x: x + i * 34, side: 0, w: 30, h: 34, passed: false });
        this.spikes.push({ x: x + i * 34 + 17, side: 1, w: 30, h: 34, passed: false });
      }
      this.orbs.push({ x: x + n * 34 + 40, y: CFG.height / 2, r: 11, spin: 0, taken: false });
      this.orbs.push({ x: x + n * 34 + 90, y: CFG.height / 2, r: 11, spin: 0, taken: false });
    }
  },

  hurt() {
    const r = this.runner;
    if (r.invincible > 0 || this.screen !== 'play') return;
    this.lives -= 1;
    this.shake = 14;
    this.flash = 0.35;
    this.burst(CFG.playerX, r.y, PALETTE.danger, 24, 260);
    AudioFX.hurt();
    if (this.lives <= 0) {
      this.screen = 'over';
      AudioFX.gameOver();
    } else {
      r.invincible = CFG.invincibleTime;
    }
  },

  update(dt) {
    this.time += dt;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 30);
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 1.6);
    for (const h of this.hills) {
      h.x -= this.speed * h.speed * dt;
      if (h.x + h.w < 0) h.x = CFG.width + 40;
    }
    if (this.screen !== 'play') { this.updateParticles(dt); return; }

    const r = this.runner;
    if (Input.flipPressed()) this.flip();
    if (r.invincible > 0) r.invincible -= dt;

    // Gravity pulls toward the current surface; land with a squash.
    const rest = this.runnerRestY();
    const dir = r.flipped ? -1 : 1;
    r.vy += dir * CFG.gravity * dt;
    r.y += r.vy * dt;
    const half = CFG.playerSize / 2;
    if (!r.flipped && r.y >= rest - half) { r.y = rest - half; r.vy = 0; }
    if (r.flipped && r.y <= rest + half) { r.y = rest + half; r.vy = 0; }
    r.rot += dt * (r.flipped ? -6 : 6) * (r.vy !== 0 ? 1 : 0.2);

    // Speed and wave ramp with distance.
    this.distance += this.speed * dt;
    this.score = Math.floor(this.distance / 10) + this.scoreBonus;
    const wave = 1 + Math.floor(this.distance / (CFG.waveMeters * 10));
    if (wave > this.wave) {
      this.wave = wave;
      this.addFloat(CFG.width / 2, 200, 'WAVE ' + wave + ' — FASTER!', PALETTE.gold);
      AudioFX.waveUp();
    }
    this.speed = Math.min(CFG.speedMax, CFG.baseSpeed + (this.wave - 1) * CFG.speedPerWave);

    // Spawn patterns ahead of the runner.
    this.nextSpawnX -= this.speed * dt;
    if (this.nextSpawnX < CFG.width) {
      const gap = CFG.spikeGapMin + Math.random() * (CFG.spikeGapMax - CFG.spikeGapMin);
      this.spawnPattern(CFG.width + 40, Math.random);
      this.nextSpawnX = CFG.width + 40 + gap;
    }

    // Move and collide spikes.
    const px = CFG.playerX, py = r.y, pr = half - 4;
    for (let i = this.spikes.length - 1; i >= 0; i--) {
      const s = this.spikes[i];
      s.x -= this.speed * dt;
      if (s.x + s.w < -40) { this.spikes.splice(i, 1); continue; }
      if (!s.passed && s.x + s.w < px - pr) {
        s.passed = true;
        this.scoreBonus += CFG.nearMissScore;
        this.addFloat(px + 30, py - 30, 'CLOSE +' + CFG.nearMissScore, PALETTE.orb);
        AudioFX.nearMiss();
      }
      const sy = s.side === 0 ? CFG.groundY - s.h : CFG.ceilingY;
      if (r.invincible <= 0 && px + pr > s.x + 4 && px - pr < s.x + s.w - 4 && py + pr > sy + 4 && py - pr < sy + s.h - 4) {
        this.hurt();
      }
    }

    // Orbs.
    for (let i = this.orbs.length - 1; i >= 0; i--) {
      const o = this.orbs[i];
      o.x -= this.speed * dt;
      o.spin += dt * 4;
      if (o.x < -30) { this.orbs.splice(i, 1); continue; }
      const dx = o.x - px, dy = o.y - py;
      if (dx * dx + dy * dy < (o.r + pr + 8) * (o.r + pr + 8)) {
        this.scoreBonus += CFG.orbScore;
        this.addFloat(o.x, o.y - 16, '+' + CFG.orbScore, PALETTE.orb);
        this.burst(o.x, o.y, PALETTE.orb, 8, 140);
        AudioFX.orb();
        this.orbs.splice(i, 1);
      }
    }

    this.updateParticles(dt);
  },

  scoreBonus: 0,

  updateParticles(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.98;
      pt.vy *= 0.98;
      pt.life -= dt;
      if (pt.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.floats.length - 1; i >= 0; i--) {
      const f = this.floats[i];
      f.y -= 30 * dt;
      f.life -= dt;
      if (f.life <= 0) this.floats.splice(i, 1);
    }
  },

  // Deterministic staged scene for screenshots: ?shot=play|title|over&wave=&score=
  setupShot(kind, wave, score) {
    this.screen = kind === 'over' ? 'over' : kind === 'title' ? 'title' : 'play';
    this.score = score || 0;
    this.scoreBonus = score || 0;
    this.wave = wave || 2;
    this.lives = kind === 'over' ? 0 : 2;
    this.distance = (this.wave - 1) * CFG.waveMeters * 10 + 1230;
    this.speed = CFG.baseSpeed + (this.wave - 1) * CFG.speedPerWave;
    this.spikes = [];
    this.orbs = [];
    this.particles = [];
    this.floats = [];
    this.hills = [];
    const rnd = mulberry32(3131);
    for (let i = 0; i < 14; i++) this.hills.push({ x: rnd() * CFG.width, w: 90 + rnd() * 160, h: 30 + rnd() * 60, speed: 0.3 + rnd() * 0.4 });
    if (kind === 'play') {
      this.runner = { y: CFG.groundY - CFG.playerSize / 2, vy: 0, flipped: false, invincible: 0, rot: 0.3 };
      this.spikes.push({ x: 420, side: 0, w: 30, h: 44, passed: false });
      this.spikes.push({ x: 454, side: 0, w: 30, h: 36, passed: false });
      this.spikes.push({ x: 700, side: 1, w: 30, h: 40, passed: false });
      this.spikes.push({ x: 734, side: 1, w: 30, h: 32, passed: false });
      this.orbs.push({ x: 330, y: 300, r: 11, spin: 0.6, taken: false });
      this.orbs.push({ x: 580, y: 320, r: 11, spin: 1.4, taken: false });
      this.orbs.push({ x: 850, y: 200, r: 11, spin: 2.2, taken: false });
      this.floats.push({ x: 580, y: 280, text: '+50', color: PALETTE.orb, life: 1 });
    } else if (kind === 'title') {
      this.runner = { y: CFG.groundY - CFG.playerSize / 2, vy: 0, flipped: false, invincible: 0, rot: 0 };
    } else {
      this.runner = { y: CFG.groundY - CFG.playerSize / 2, vy: 0, flipped: false, invincible: 0, rot: 0 };
    }
  },
};
