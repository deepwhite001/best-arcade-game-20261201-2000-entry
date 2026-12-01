// LumenMotes: the glowing pickups shattered enemies drop. Fly to the player
// when close (magnet), and pay 25 points each, multiplied by the combo.
export class LumenMotes {
  constructor() {
    this.motes = [];
  }

  /** Drop `count` motes around (x, y) with a little random scatter. */
  drop(x, y, count) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const dist = 8 + Math.random() * 26;
      this.motes.push({
        x: x + Math.cos(angle) * dist,
        y: y + Math.sin(angle) * dist,
        vx: Math.cos(angle) * 40,
        vy: Math.sin(angle) * 40,
        radius: 6,
        life: 7,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  update(dt, player) {
    for (const mote of this.motes) {
      const dx = player.x - mote.x;
      const dy = player.y - mote.y;
      const dist = Math.hypot(dx, dy) || 1;
      if (dist < 130) {
        // Magnet: close motes accelerate toward the skiff.
        mote.vx += (dx / dist) * 900 * dt;
        mote.vy += (dy / dist) * 900 * dt;
      }
      mote.vx *= Math.exp(-2 * dt);
      mote.vy *= Math.exp(-2 * dt);
      mote.x += mote.vx * dt;
      mote.y += mote.vy * dt;
      mote.life -= dt;
    }
    this.motes = this.motes.filter((m) => m.life > 0);
  }

  /** Collect motes touching the player; returns how many were taken. */
  collect(player) {
    let taken = 0;
    this.motes = this.motes.filter((mote) => {
      const touching = Math.hypot(player.x - mote.x, player.y - mote.y) < player.radius + mote.radius + 4;
      if (touching) taken++;
      return !touching;
    });
    return taken;
  }

  draw(ctx, timeMs) {
    ctx.save();
    for (const mote of this.motes) {
      const pulse = 0.7 + Math.sin(timeMs / 180 + mote.phase) * 0.3;
      const blink = mote.life < 2 ? (Math.floor(timeMs / 120) % 2 === 0 ? 0.35 : 1) : 1;
      ctx.globalAlpha = pulse * blink;
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(mote.x, mote.y, mote.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fefce8';
      ctx.beginPath();
      ctx.arc(mote.x, mote.y, mote.radius * 0.45, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
