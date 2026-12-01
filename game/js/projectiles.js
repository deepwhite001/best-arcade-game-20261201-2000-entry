// Projectiles and particles: player bolts, enemy shatter bursts and floating score text.
// No allocations in the hot path beyond small pooled arrays that are filtered in place.
export class BoltPool {
  constructor() {
    this.bolts = [];
  }

  add(bolt) {
    this.bolts.push({ ...bolt, radius: 4, life: 0.9 });
  }

  update(dt, arena) {
    for (const bolt of this.bolts) {
      bolt.x += bolt.vx * dt;
      bolt.y += bolt.vy * dt;
      bolt.life -= dt;
    }
    this.bolts = this.bolts.filter(
      (b) => b.life > 0 && b.x > -20 && b.x < arena.width + 20 && b.y > -20 && b.y < arena.height + 20,
    );
  }

  draw(ctx) {
    ctx.save();
    ctx.lineCap = 'round';
    for (const bolt of this.bolts) {
      ctx.strokeStyle = 'rgba(103, 232, 249, 0.35)';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(bolt.x - bolt.vx * 0.02, bolt.y - bolt.vy * 0.02);
      ctx.lineTo(bolt.x, bolt.y);
      ctx.stroke();
      ctx.strokeStyle = '#ecfeff';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(bolt.x - bolt.vx * 0.02, bolt.y - bolt.vy * 0.02);
      ctx.lineTo(bolt.x, bolt.y);
      ctx.stroke();
    }
    ctx.restore();
  }
}

export class ParticleBurst {
  constructor() {
    this.particles = [];
  }

  /** A shatter burst: coloured sparks flying out of (x, y). */
  spawn(x, y, color, count = 16) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 60 + Math.random() * 220;
      this.particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0.35 + Math.random() * 0.35,
        maxLife: 0.7,
        color,
        size: 2 + Math.random() * 3,
      });
    }
  }

  update(dt) {
    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= Math.exp(-2.5 * dt);
      p.vy *= Math.exp(-2.5 * dt);
      p.life -= dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
  }

  draw(ctx) {
    ctx.save();
    for (const p of this.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

/** Floating "+100" score popups that rise and fade. */
export class ScorePopups {
  constructor() {
    this.popups = [];
  }

  add(x, y, text, color = '#fef08a') {
    this.popups.push({ x, y, text, color, life: 0.9 });
  }

  update(dt) {
    for (const p of this.popups) {
      p.y -= 42 * dt;
      p.life -= dt;
    }
    this.popups = this.popups.filter((p) => p.life > 0);
  }

  draw(ctx) {
    ctx.save();
    ctx.font = 'bold 15px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    for (const p of this.popups) {
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life / 0.5));
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x, p.y);
    }
    ctx.restore();
  }
}
