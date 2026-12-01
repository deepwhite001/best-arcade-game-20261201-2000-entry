// PlayerSkiff: the player's ship. WASD/arrows thrust, mouse aims, click/Space fires.
// One job: move, aim, fire, draw. Health and lives live in the game state.
export class PlayerSkiff {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.radius = 14;
    this.angle = -Math.PI / 2;
    this.fireCooldown = 0;
    this.invulnerableUntil = 0;
    this.thrust = 1500;
    this.maxSpeed = 340;
    this.fireInterval = 0.16;
  }

  reset(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.angle = -Math.PI / 2;
    this.fireCooldown = 0;
  }

  get invulnerable() {
    return performance.now() < this.invulnerableUntil;
  }

  grantInvulnerability(seconds) {
    this.invulnerableUntil = performance.now() + seconds * 1000;
  }

  update(dt, input, arena) {
    const ax = input.moveX * this.thrust;
    const ay = input.moveY * this.thrust;
    this.vx += ax * dt;
    this.vy += ay * dt;
    // Damping so the skiff stops crisply when the keys lift.
    const damp = Math.exp(-4.5 * dt);
    this.vx *= damp;
    this.vy *= damp;
    const speed = Math.hypot(this.vx, this.vy);
    if (speed > this.maxSpeed) {
      this.vx = (this.vx / speed) * this.maxSpeed;
      this.vy = (this.vy / speed) * this.maxSpeed;
    }
    this.x = Math.min(Math.max(this.x + this.vx * dt, this.radius), arena.width - this.radius);
    this.y = Math.min(Math.max(this.y + this.vy * dt, this.radius), arena.height - this.radius);
    this.angle = Math.atan2(input.mouseY - this.y, input.mouseX - this.x);
    this.fireCooldown = Math.max(0, this.fireCooldown - dt);
  }

  /** True when a bolt may leave the nose this frame. */
  tryFire(input) {
    if (!input.firing || this.fireCooldown > 0) return null;
    this.fireCooldown = this.fireInterval;
    const noseX = this.x + Math.cos(this.angle) * (this.radius + 6);
    const noseY = this.y + Math.sin(this.angle) * (this.radius + 6);
    return { x: noseX, y: noseY, vx: Math.cos(this.angle) * 640, vy: Math.sin(this.angle) * 640 };
  }

  draw(ctx, timeMs) {
    const blink = this.invulnerable && Math.floor(timeMs / 90) % 2 === 0;
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);
    ctx.globalAlpha = blink ? 0.35 : 1;
    // Engine glow.
    const flame = 10 + Math.sin(timeMs / 60) * 4;
    ctx.fillStyle = 'rgba(255, 170, 60, 0.85)';
    ctx.beginPath();
    ctx.moveTo(-this.radius, 6);
    ctx.lineTo(-this.radius - flame, 0);
    ctx.lineTo(-this.radius, -6);
    ctx.closePath();
    ctx.fill();
    // Hull: a swept arrowhead in bright cyan with a white core.
    ctx.fillStyle = '#22d3ee';
    ctx.strokeStyle = '#a5f3fc';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(this.radius + 6, 0);
    ctx.lineTo(-this.radius, 11);
    ctx.lineTo(-this.radius + 5, 0);
    ctx.lineTo(-this.radius, -11);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ecfeff';
    ctx.beginPath();
    ctx.arc(2, 0, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
