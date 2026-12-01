// LumenDriftGame: the state machine and the rules. Owns the player, the
// enemies, the bolts, the motes, the score, the lives and the waves.
// States: 'title' -> 'playing' -> 'paused' | 'gameover' -> 'playing'.
import { PlayerSkiff } from './player.js';
import { DriftShard, edgeSpawnPoint, waveRoster } from './enemies.js';
import { BoltPool, ParticleBurst, ScorePopups } from './projectiles.js';
import { LumenMotes } from './collectibles.js';
import { SoundBank } from './audio.js';
import { Hud } from './hud.js';

export class LumenDriftGame {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.arena = { width: canvas.width, height: canvas.height };
    this.sounds = new SoundBank();
    this.player = new PlayerSkiff(this.arena.width / 2, this.arena.height / 2 + 80);
    this.bolts = new BoltPool();
    this.bursts = new ParticleBurst();
    this.popups = new ScorePopups();
    this.motes = new LumenMotes();
    this.enemies = [];
    this.spawnQueue = [];
    this.spawnTimer = 0;
    this.state = 'title';
    this.score = 0;
    this.lives = 3;
    this.wave = 1;
    this.combo = 0;
    this.comboTimer = 0;
    this.bestCombo = 0;
    this.kills = 0;
    this.bannerUntil = 0;
    this.shakeUntil = 0;
    this.shakeStrength = 0;
    this.stars = LumenDriftGame.makeStarfield(this.arena);
  }

  static makeStarfield(arena) {
    const stars = [];
    for (let i = 0; i < 110; i++) {
      stars.push({
        x: Math.random() * arena.width,
        y: Math.random() * arena.height,
        size: Math.random() * 1.8 + 0.4,
        twinkle: Math.random() * Math.PI * 2,
        speed: 4 + Math.random() * 14,
      });
    }
    return stars;
  }

  /** Start a fresh run from the title or game-over screen. */
  startRun() {
    this.score = 0;
    this.lives = 3;
    this.wave = 1;
    this.combo = 0;
    this.comboTimer = 0;
    this.bestCombo = 0;
    this.kills = 0;
    this.enemies = [];
    this.spawnQueue = [];
    this.bolts.bolts = [];
    this.motes.motes = [];
    this.bursts.particles = [];
    this.popups.popups = [];
    this.player.reset(this.arena.width / 2, this.arena.height / 2 + 80);
    this.player.grantInvulnerability(1);
    this.beginWave(1);
    this.state = 'playing';
    this.sounds.unlock();
  }

  beginWave(wave) {
    this.wave = wave;
    this.spawnQueue = waveRoster(wave);
    this.spawnTimer = 0.4;
    this.bannerUntil = performance.now() + 1800;
  }

  /** A staged state for screenshots: a live wave with a set score and lives. */
  stageForShot(wave, score, lives) {
    this.startRun();
    this.score = score;
    this.lives = lives;
    this.wave = wave;
    this.spawnQueue = [];
    this.enemies = [];
    const kinds = waveRoster(wave);
    for (let i = 0; i < Math.min(kinds.length, 9); i++) {
      const angle = (i / 9) * Math.PI * 2;
      const x = this.arena.width / 2 + Math.cos(angle) * (150 + (i % 3) * 70);
      const y = this.arena.height / 2 - 40 + Math.sin(angle) * (90 + (i % 2) * 60);
      this.enemies.push(new DriftShard(kinds[i], x, y));
    }
    this.motes.drop(this.arena.width / 2 + 120, this.arena.height / 2 + 60, 4);
    this.motes.drop(this.arena.width / 2 - 160, this.arena.height / 2 - 90, 3);
    this.bannerUntil = 0;
  }

  /** A staged game-over screen with a final score, for screenshots. */
  stageGameOver(score, wave, bestCombo, kills) {
    this.score = score;
    this.wave = wave;
    this.bestCombo = bestCombo;
    this.kills = kills;
    this.lives = 0;
    this.state = 'gameover';
  }

  update(dt, input, timeMs) {
    if (input.wasPressed('m')) {
      const muted = this.sounds.toggleMute();
      this.popups.add(this.arena.width / 2, 70, muted ? 'MUTED' : 'SOUND ON', '#94a3b8');
    }

    if (this.state === 'title') {
      this.updateBackground(dt, timeMs);
      if (input.wasPressed('enter') || input.mouseDown) this.startRun();
      return;
    }

    if (this.state === 'gameover') {
      this.updateBackground(dt, timeMs);
      if (input.wasPressed('r') || input.wasPressed('enter')) this.startRun();
      return;
    }

    if (input.wasPressed('p')) {
      this.state = this.state === 'paused' ? 'playing' : 'paused';
      return;
    }
    if (this.state === 'paused') return;
    if (input.wasPressed('r')) {
      this.startRun();
      return;
    }

    this.updateBackground(dt, timeMs);
    this.player.update(dt, input, this.arena);
    const bolt = this.player.tryFire(input);
    if (bolt) {
      this.bolts.add(bolt);
      this.sounds.shootBolt();
    }
    this.bolts.update(dt, this.arena);
    this.bursts.update(dt);
    this.popups.update(dt);
    this.motes.update(dt, this.player);

    // Combo decays if no kill lands within 2 seconds.
    this.comboTimer -= dt;
    if (this.comboTimer <= 0) this.combo = 0;

    this.spawnFromQueue(dt);
    for (const enemy of this.enemies) enemy.update(dt, this.player);
    this.resolveBoltHits();
    this.resolvePlayerHits(timeMs);
    this.collectMotes();

    // Wave cleared: bonus, banner, next wave.
    if (this.enemies.length === 0 && this.spawnQueue.length === 0 && this.state === 'playing') {
      const bonus = 250 + this.wave * 50;
      this.score += bonus;
      this.popups.add(this.arena.width / 2, this.arena.height / 2 - 100, `WAVE BONUS +${bonus}`, '#fef08a');
      this.sounds.waveClear();
      this.beginWave(this.wave + 1);
    }
  }

  updateBackground(dt, timeMs) {
    for (const star of this.stars) {
      star.y += star.speed * dt;
      if (star.y > this.arena.height) {
        star.y = -2;
        star.x = Math.random() * this.arena.width;
      }
    }
    void timeMs;
  }

  spawnFromQueue(dt) {
    if (this.spawnQueue.length === 0) return;
    this.spawnTimer -= dt;
    if (this.spawnTimer > 0) return;
    this.spawnTimer = Math.max(0.25, 0.9 - this.wave * 0.05);
    const kind = this.spawnQueue.shift();
    const point = edgeSpawnPoint(this.arena);
    this.enemies.push(new DriftShard(kind, point.x, point.y));
  }

  resolveBoltHits() {
    for (const bolt of [...this.bolts.bolts]) {
      for (const enemy of [...this.enemies]) {
        const dist = Math.hypot(bolt.x - enemy.x, bolt.y - enemy.y);
        if (dist > bolt.radius + enemy.radius) continue;
        this.bolts.bolts = this.bolts.bolts.filter((b) => b !== bolt);
        this.destroyEnemy(enemy);
        break;
      }
    }
  }

  destroyEnemy(enemy) {
    this.enemies = this.enemies.filter((e) => e !== enemy);
    this.bursts.spawn(enemy.x, enemy.y, enemy.color, 18);
    this.motes.drop(enemy.x, enemy.y, enemy.kind === 'orbiter' ? 3 : 2);
    // Combo: each kill within 2 s of the last raises the multiplier, up to x5.
    this.combo = Math.min(5, this.combo + 1);
    this.comboTimer = 2;
    this.bestCombo = Math.max(this.bestCombo, this.combo);
    this.kills++;
    // Risk pays: a kill within 140 px of the skiff scores double.
    const near = Math.hypot(this.player.x - enemy.x, this.player.y - enemy.y) < 140;
    const points = enemy.score * this.combo * (near ? 2 : 1);
    this.score += points;
    this.popups.add(enemy.x, enemy.y - 18, `+${points}${near ? ' RISK x2' : ''}`, near ? '#fdba74' : '#fef08a');
    this.sounds.shatterShard();
  }

  resolvePlayerHits(timeMs) {
    if (this.player.invulnerable) return;
    for (const enemy of this.enemies) {
      const dist = Math.hypot(this.player.x - enemy.x, this.player.y - enemy.y);
      if (dist > this.player.radius + enemy.radius - 4) continue;
      this.lives--;
      this.combo = 0;
      this.bursts.spawn(this.player.x, this.player.y, '#22d3ee', 26);
      this.sounds.playerHit();
      this.shakeUntil = timeMs + 300;
      this.shakeStrength = 9;
      // The hit shatters the enemy too, but a collision scores nothing,
      // and clears a little breathing room.
      this.enemies = this.enemies.filter((e) => e !== enemy);
      this.bursts.spawn(enemy.x, enemy.y, enemy.color, 18);
      this.enemies = this.enemies.filter(
        (e) => Math.hypot(this.player.x - e.x, this.player.y - e.y) > 170,
      );
      if (this.lives <= 0) {
        this.state = 'gameover';
        this.sounds.gameOver();
      } else {
        this.player.grantInvulnerability(2);
        this.player.reset(this.arena.width / 2, this.arena.height / 2 + 80);
      }
      return;
    }
  }

  collectMotes() {
    const taken = this.motes.collect(this.player);
    if (taken === 0) return;
    const points = taken * 25 * Math.max(1, this.combo);
    this.score += points;
    this.popups.add(this.player.x, this.player.y - 24, `+${points} LUMEN`, '#fde047');
    this.sounds.collectMote();
  }

  draw(timeMs) {
    const ctx = this.ctx;
    ctx.save();
    // Screen shake on a hit.
    if (timeMs < this.shakeUntil) {
      const s = this.shakeStrength * (this.shakeUntil - timeMs) / 300;
      ctx.translate((Math.random() - 0.5) * s * 2, (Math.random() - 0.5) * s * 2);
    }
    // Deep-space backdrop with a slow nebula wash and drifting stars.
    const bg = ctx.createRadialGradient(480, 260, 60, 480, 300, 620);
    bg.addColorStop(0, '#0d1230');
    bg.addColorStop(0.6, '#080a1c');
    bg.addColorStop(1, '#05060f');
    ctx.fillStyle = bg;
    ctx.fillRect(-20, -20, this.arena.width + 40, this.arena.height + 40);
    for (const star of this.stars) {
      const twinkle = 0.45 + Math.sin(timeMs / 400 + star.twinkle) * 0.35;
      ctx.globalAlpha = twinkle;
      ctx.fillStyle = '#c7d2fe';
      ctx.fillRect(star.x, star.y, star.size, star.size);
    }
    ctx.globalAlpha = 1;

    if (this.state === 'title') {
      Hud.drawTitleScreen(ctx, this.arena, timeMs);
      ctx.restore();
      return;
    }

    this.motes.draw(ctx, timeMs);
    for (const enemy of this.enemies) enemy.draw(ctx);
    if (this.state !== 'gameover') this.player.draw(ctx, timeMs);
    this.bolts.draw(ctx);
    this.bursts.draw(ctx);
    this.popups.draw(ctx);
    Hud.drawBar(ctx, this);
    Hud.drawWaveBanner(ctx, this, timeMs);
    if (this.state === 'paused') Hud.drawPausedNote(ctx, this.arena);
    if (this.state === 'gameover') Hud.drawGameOverScreen(ctx, this);
    ctx.restore();
  }
}
