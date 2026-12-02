// Gravflip Dash — all drawing. One job: turn the world state into pixels,
// including the HUD, title screen and game-over panel.
const Render = {
  draw(ctx) {
    ctx.save();
    if (World.shake > 0) ctx.translate((Math.random() - 0.5) * World.shake, (Math.random() - 0.5) * World.shake);
    this.drawBackground(ctx);
    if (World.screen === 'title') {
      this.drawGround(ctx);
      this.drawRunner(ctx);
      this.drawTitle(ctx);
    } else {
      this.drawGround(ctx);
      this.drawSpikes(ctx);
      this.drawOrbs(ctx);
      if (World.screen !== 'over') this.drawRunner(ctx);
      this.drawParticles(ctx);
      this.drawFloats(ctx);
      this.drawHUD(ctx);
      if (World.screen === 'over') this.drawGameOver(ctx);
      if (World.screen === 'paused') this.drawPaused(ctx);
    }
    if (World.flash > 0) {
      ctx.fillStyle = 'rgba(255, 77, 94, ' + (World.flash * 0.5).toFixed(3) + ')';
      ctx.fillRect(0, 0, CFG.width, CFG.height);
    }
    ctx.restore();
  },

  drawBackground(ctx) {
    const g = ctx.createLinearGradient(0, 0, 0, CFG.height);
    g.addColorStop(0, PALETTE.bgTop);
    g.addColorStop(1, PALETTE.bgBottom);
    ctx.fillStyle = g;
    ctx.fillRect(-20, -20, CFG.width + 40, CFG.height + 40);
    // Sun.
    ctx.fillStyle = '#ff9a3d';
    ctx.globalAlpha = 0.9;
    ctx.beginPath(); ctx.arc(780, 150, 46, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath(); ctx.arc(780, 150, 32, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    // Distant hills.
    ctx.fillStyle = 'rgba(61, 36, 16, 0.8)';
    for (const h of World.hills) {
      ctx.beginPath();
      ctx.ellipse(h.x + h.w / 2, CFG.groundY + 4, h.w / 2, h.h, 0, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(h.x + h.w / 2, CFG.ceilingY - 4, h.w / 2, h.h * 0.7, 0, 0, Math.PI);
      ctx.fill();
    }
  },

  drawGround(ctx) {
    // Floor.
    ctx.fillStyle = PALETTE.ground;
    ctx.fillRect(0, CFG.groundY, CFG.width, CFG.height - CFG.groundY);
    ctx.fillStyle = PALETTE.groundTop;
    ctx.fillRect(0, CFG.groundY, CFG.width, 5);
    // Ceiling.
    ctx.fillStyle = PALETTE.ground;
    ctx.fillRect(0, 46, CFG.width, CFG.ceilingY - 46);
    ctx.fillStyle = PALETTE.groundTop;
    ctx.fillRect(0, CFG.ceilingY - 5, CFG.width, 5);
    // Speed dashes on both surfaces.
    ctx.fillStyle = 'rgba(255, 210, 63, 0.35)';
    const off = (World.distance % 60);
    for (let x = -off; x < CFG.width; x += 60) {
      ctx.fillRect(x, CFG.groundY + 16, 26, 4);
      ctx.fillRect(x + 30, CFG.ceilingY - 20, 26, 4);
    }
  },

  drawRunner(ctx) {
    const r = World.runner;
    if (r.invincible > 0 && Math.floor(World.time * 12) % 2 === 0) return; // blink while invincible
    ctx.save();
    ctx.translate(CFG.playerX, r.y);
    ctx.rotate(r.rot * 0.35);
    const s = CFG.playerSize;
    // Body: a chunky dash-bot.
    ctx.fillStyle = PALETTE.runner;
    ctx.beginPath();
    ctx.roundRect(-s / 2, -s / 2, s, s, 8);
    ctx.fill();
    ctx.fillStyle = PALETTE.runnerDark;
    ctx.fillRect(-s / 2, s / 2 - 9, s, 9);
    // Eye visor.
    ctx.fillStyle = '#1a0e02';
    ctx.beginPath();
    ctx.roundRect(2, -8, 14, 9, 3);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(12, -3, 2.5, 0, Math.PI * 2); ctx.fill();
    // Little legs, mid-stride.
    ctx.fillStyle = PALETTE.runnerDark;
    const step = Math.sin(World.time * 14) * 5;
    ctx.fillRect(-10, s / 2 - 2, 7, 8 + step);
    ctx.fillRect(4, s / 2 - 2, 7, 8 - step);
    ctx.restore();
  },

  drawSpikes(ctx) {
    for (const s of World.spikes) {
      const y = s.side === 0 ? CFG.groundY : CFG.ceilingY;
      const dir = s.side === 0 ? -1 : 1;
      ctx.fillStyle = PALETTE.spike;
      ctx.beginPath();
      ctx.moveTo(s.x, y);
      ctx.lineTo(s.x + s.w / 2, y + dir * s.h);
      ctx.lineTo(s.x + s.w, y);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      ctx.beginPath();
      ctx.moveTo(s.x + s.w / 2 - 3, y + dir * (s.h - 8));
      ctx.lineTo(s.x + s.w / 2, y + dir * s.h);
      ctx.lineTo(s.x + s.w / 2 + 3, y + dir * (s.h - 8));
      ctx.closePath(); ctx.fill();
    }
  },

  drawOrbs(ctx) {
    for (const o of World.orbs) {
      ctx.save();
      ctx.translate(o.x, o.y);
      ctx.rotate(o.spin);
      ctx.fillStyle = 'rgba(45, 226, 255, 0.3)';
      ctx.beginPath(); ctx.arc(0, 0, o.r + 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = PALETTE.orb;
      ctx.beginPath();
      ctx.moveTo(0, -o.r); ctx.lineTo(o.r * 0.8, 0); ctx.lineTo(0, o.r); ctx.lineTo(-o.r * 0.8, 0);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = PALETTE.orbCore;
      ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  },

  drawParticles(ctx) {
    for (const pt of World.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.max);
      ctx.fillStyle = pt.color;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  },

  drawFloats(ctx) {
    ctx.textAlign = 'center';
    ctx.font = 'bold 18px "Courier New", monospace';
    for (const f of World.floats) {
      ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
  },

  drawRunnerIcon(ctx, x, y) {
    ctx.fillStyle = PALETTE.runner;
    ctx.beginPath();
    ctx.roundRect(x - 7, y - 7, 14, 14, 3);
    ctx.fill();
    ctx.fillStyle = '#1a0e02';
    ctx.fillRect(x + 1, y - 4, 5, 4);
  },

  drawHUD(ctx) {
    ctx.fillStyle = 'rgba(18, 10, 2, 0.72)';
    ctx.fillRect(0, 0, CFG.width, 46);
    ctx.fillStyle = PALETTE.groundTop;
    ctx.fillRect(0, 46, CFG.width, 2);
    ctx.textAlign = 'left';
    ctx.font = 'bold 15px "Courier New", monospace';
    ctx.fillStyle = PALETTE.hudDim;
    ctx.fillText('LIVES', 16, 20);
    for (let i = 0; i < Math.max(0, World.lives); i++) this.drawRunnerIcon(ctx, 82 + i * 26, 15);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = 'bold 13px "Courier New", monospace';
    ctx.fillText('SCORE', CFG.width / 2, 16);
    ctx.fillStyle = PALETTE.hud;
    ctx.font = 'bold 24px "Courier New", monospace';
    ctx.fillText(String(World.score).padStart(6, '0'), CFG.width / 2, 40);
    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = 'bold 13px "Courier New", monospace';
    ctx.fillText('WAVE', CFG.width - 16, 16);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 24px "Courier New", monospace';
    ctx.fillText(String(World.wave), CFG.width - 16, 40);
    // Distance meter under the score.
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = 'bold 13px "Courier New", monospace';
    ctx.fillText(Math.floor(World.distance / 10) + ' m', CFG.width / 2, 68);
  },

  drawTitle(ctx) {
    ctx.fillStyle = 'rgba(18, 10, 2, 0.5)';
    ctx.fillRect(0, 0, CFG.width, CFG.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff9a3d';
    ctx.font = 'bold 62px "Courier New", monospace';
    ctx.fillText('GRAVFLIP DASH', CFG.width / 2, 250);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 20px "Courier New", monospace';
    ctx.fillText('— ONE BUTTON • TWO GRAVITIES • NO MERCY —', CFG.width / 2, 288);
    ctx.fillStyle = PALETTE.hud;
    ctx.font = 'bold 18px "Courier New", monospace';
    ctx.fillText('SPACE or CLICK flips gravity — run on the floor or the ceiling', CFG.width / 2, 380);
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = '16px "Courier New", monospace';
    ctx.fillText('Dodge the spikes. Grab the blue orbs. Near misses pay bonus points.', CFG.width / 2, 412);
    ctx.fillText('Every 400 metres the dash gets faster. Three lives — spend them well.', CFG.width / 2, 436);
    ctx.fillStyle = Math.floor(World.time * 2) % 2 === 0 ? PALETTE.gold : PALETTE.hud;
    ctx.font = 'bold 22px "Courier New", monospace';
    ctx.fillText('PRESS ENTER TO RUN', CFG.width / 2, 510);
  },

  drawGameOver(ctx) {
    ctx.fillStyle = 'rgba(18, 10, 2, 0.75)';
    ctx.fillRect(0, 0, CFG.width, CFG.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.danger;
    ctx.font = 'bold 58px "Courier New", monospace';
    ctx.fillText('GAME OVER', CFG.width / 2, 220);
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = 'bold 16px "Courier New", monospace';
    ctx.fillText('THE SPIKES WIN THIS ROUND', CFG.width / 2, 254);
    ctx.fillStyle = PALETTE.hud;
    ctx.font = 'bold 15px "Courier New", monospace';
    ctx.fillText('FINAL SCORE', CFG.width / 2, 320);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 52px "Courier New", monospace';
    ctx.fillText(String(World.score), CFG.width / 2, 378);
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = 'bold 17px "Courier New", monospace';
    ctx.fillText('WAVE REACHED: ' + World.wave + '   •   DISTANCE: ' + Math.floor(World.distance / 10) + ' m', CFG.width / 2, 424);
    ctx.fillStyle = Math.floor(World.time * 2) % 2 === 0 ? PALETTE.gold : PALETTE.hud;
    ctx.font = 'bold 21px "Courier New", monospace';
    ctx.fillText('PRESS R TO RUN AGAIN', CFG.width / 2, 500);
  },

  drawPaused(ctx) {
    ctx.fillStyle = 'rgba(18, 10, 2, 0.6)';
    ctx.fillRect(0, 0, CFG.width, CFG.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.hud;
    ctx.font = 'bold 44px "Courier New", monospace';
    ctx.fillText('PAUSED', CFG.width / 2, CFG.height / 2);
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = '17px "Courier New", monospace';
    ctx.fillText('Press P to resume', CFG.width / 2, CFG.height / 2 + 36);
  },
};
