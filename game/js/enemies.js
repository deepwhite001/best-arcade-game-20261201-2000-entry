// DriftShard enemies: three kinds, all drawn as glowing crystal shapes.
//   shard   — slow tumbling crystal, drifts at the player (100 pts)
//   dart    — fast needle that telegraphs, then lunges (150 pts)
//   orbiter — circles the player at range and closes in (200 pts)
export const ENEMY_KINDS = {
  shard: { radius: 16, speed: 55, score: 100, color: '#f472b6', core: '#fce7f3' },
  dart: { radius: 11, speed: 120, score: 150, color: '#fb923c', core: '#ffedd5' },
  orbiter: { radius: 14, speed: 95, score: 200, color: '#a78bfa', core: '#ede9fe' },
};

export class DriftShard {
  constructor(kind, x, y) {
    const spec = ENEMY_KINDS[kind];
    this.kind = kind;
    this.x = x;
    this.y = y;
    this.radius = spec.radius;
    this.speed = spec.speed;
    this.score = spec.score;
    this.color = spec.color;
    this.core = spec.core;
    this.angle = Math.random() * Math.PI * 2;
    this.spin = (Math.random() - 0.5) * 2.4;
    this.orbitAngle = Math.random() * Math.PI * 2;
    this.lungeTimer = 1.2 + Math.random() * 0.8;
    this.lunging = false;
    this.vx = 0;
    this.vy = 0;
  }

  update(dt, player) {
    this.angle += this.spin * dt;
    const dx = player.x - this.x;
    const dy = player.y - this.y;
    const dist = Math.hypot(dx, dy) || 1;
    if (this.kind === 'shard') {
      this.x += (dx / dist) * this.speed * dt;
      this.y += (dy / dist) * this.speed * dt;
    } else if (this.kind === 'dart') {
      this.lungeTimer -= dt;
      if (this.lungeTimer <= 0 && !this.lunging) {
        this.lunging = true;
        this.vx = (dx / dist) * 420;
        this.vy = (dy / dist) * 420;
        this.lungeTimer = 1.4;
      }
      if (this.lunging) {
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        this.vx *= Math.exp(-1.2 * dt);
        this.vy *= Math.exp(-1.2 * dt);
        if (Math.hypot(this.vx, this.vy) < 60) this.lunging = false;
      } else {
        this.x += (dx / dist) * this.speed * 0.4 * dt;
        this.y += (dy / dist) * this.speed * 0.4 * dt;
      }
    } else {
      // orbiter: hold a ring around the player and slowly tighten it.
      this.orbitAngle += dt * 1.1;
      const ring = Math.max(150, 260 - dt * 0);
      const tx = player.x + Math.cos(this.orbitAngle) * ring;
      const ty = player.y + Math.sin(this.orbitAngle) * ring;
      this.x += (tx - this.x) * Math.min(1, dt * 1.6);
      this.y += (ty - this.y) * Math.min(1, dt * 1.6);
    }
  }

  draw(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);
    ctx.fillStyle = this.color;
    ctx.strokeStyle = this.core;
    ctx.lineWidth = 1.5;
    const r = this.radius;
    if (this.kind === 'dart') {
      ctx.beginPath();
      ctx.moveTo(r + 6, 0);
      ctx.lineTo(-r, 7);
      ctx.lineTo(-r + 4, 0);
      ctx.lineTo(-r, -7);
      ctx.closePath();
    } else if (this.kind === 'orbiter') {
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    } else {
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.lineTo(r * 0.8, 0);
      ctx.lineTo(0, r);
      ctx.lineTo(-r * 0.8, 0);
      ctx.closePath();
    }
    ctx.globalAlpha = 0.9;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.stroke();
    ctx.fillStyle = this.core;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

/** Pick a spawn point just outside one of the arena's edges. */
export function edgeSpawnPoint(arena, margin = 30) {
  const side = Math.floor(Math.random() * 4);
  if (side === 0) return { x: -margin, y: Math.random() * arena.height };
  if (side === 1) return { x: arena.width + margin, y: Math.random() * arena.height };
  if (side === 2) return { x: Math.random() * arena.width, y: -margin };
  return { x: Math.random() * arena.width, y: arena.height + margin };
}

/** The wave's roster: shards always, darts from wave 2, orbiters from wave 3. */
export function waveRoster(wave) {
  const kinds = [];
  const shards = 5 + wave;
  const darts = wave >= 2 ? wave : 0;
  const orbiters = wave >= 3 ? wave - 1 : 0;
  for (let i = 0; i < shards; i++) kinds.push('shard');
  for (let i = 0; i < darts; i++) kinds.push('dart');
  for (let i = 0; i < orbiters; i++) kinds.push('orbiter');
  // Shuffle so the kinds arrive mixed.
  for (let i = kinds.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [kinds[i], kinds[j]] = [kinds[j], kinds[i]];
  }
  return kinds;
}
