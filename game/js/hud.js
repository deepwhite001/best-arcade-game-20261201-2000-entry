// Hud: every screen the player reads — the in-game bar, the title screen,
// the wave banner, the pause note and the game-over screen with final score.
// The HUD is drawn on the canvas so it is in every screenshot.
export class Hud {
  static drawBar(ctx, state) {
    const { width } = state.arena;
    ctx.save();
    // Top bar backdrop.
    ctx.fillStyle = 'rgba(5, 8, 24, 0.72)';
    ctx.fillRect(0, 0, width, 44);
    ctx.strokeStyle = 'rgba(90, 120, 220, 0.5)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, 44.5);
    ctx.lineTo(width, 44.5);
    ctx.stroke();

    // Lives, top-left: heart pips plus a count.
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 15px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#fda4af';
    let heartX = 16;
    for (let i = 0; i < state.lives; i++) {
      Hud.drawHeart(ctx, heartX + 8, 22, 8);
      heartX += 22;
    }
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText(`x ${state.lives}`, heartX + 6, 23);

    // Score, top-centre, big and yellow.
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 24px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`SCORE ${String(state.score).padStart(6, '0')}`, width / 2, 23);

    // Combo under the score while it is alive.
    if (state.combo > 1) {
      ctx.fillStyle = '#fdba74';
      ctx.font = 'bold 12px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(`COMBO x${state.combo}`, width / 2, 40);
    }

    // Wave, top-right.
    ctx.textAlign = 'right';
    ctx.fillStyle = '#c4b5fd';
    ctx.font = 'bold 16px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`WAVE ${state.wave}`, width - 16, 23);
    ctx.restore();
  }

  static drawHeart(ctx, x, y, size) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size / 10, size / 10);
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.moveTo(0, 3);
    ctx.bezierCurveTo(-8, -5, -4, -10, 0, -5);
    ctx.bezierCurveTo(4, -10, 8, -5, 0, 3);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  static drawWaveBanner(ctx, state, timeMs) {
    if (state.bannerUntil < timeMs) return;
    const alpha = Math.min(1, (state.bannerUntil - timeMs) / 400);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#a5f3fc';
    ctx.font = 'bold 44px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`WAVE ${state.wave}`, state.arena.width / 2, state.arena.height / 2 - 60);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '16px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('Clear every shard to advance', state.arena.width / 2, state.arena.height / 2 - 24);
    ctx.restore();
  }

  static drawTitleScreen(ctx, arena, timeMs) {
    const cx = arena.width / 2;
    const cy = arena.height / 2;
    ctx.save();
    ctx.textAlign = 'center';
    // Title with a slow glow pulse.
    const glow = 0.75 + Math.sin(timeMs / 350) * 0.25;
    ctx.globalAlpha = glow;
    ctx.fillStyle = '#67e8f9';
    ctx.font = 'bold 64px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('LUMEN DRIFT', cx, cy - 110);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 20px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('Harvest the light. Shatter the drift.', cx, cy - 66);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '16px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('Move: WASD / Arrows   ·   Aim: Mouse   ·   Fire: Hold Click / Space', cx, cy - 8);
    ctx.fillText('Shattered shards drop lumen motes — grab them for bonus points.', cx, cy + 22);
    ctx.fillText('Kills chained within 2 seconds build your combo multiplier, up to x5.', cx, cy + 48);
    ctx.fillText('Close-range kills pay double. Three hits and the drift takes you.', cx, cy + 74);
    const blink = Math.floor(timeMs / 500) % 2 === 0;
    if (blink) {
      ctx.fillStyle = '#a5f3fc';
      ctx.font = 'bold 22px "Segoe UI", system-ui, sans-serif';
      ctx.fillText('CLICK OR PRESS ENTER TO START', cx, cy + 132);
    }
    ctx.fillStyle = '#7d8fc9';
    ctx.font = '13px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('P pause · M mute · R instant restart', cx, cy + 170);
    ctx.restore();
  }

  static drawGameOverScreen(ctx, state) {
    const { width, height } = state.arena;
    const cx = width / 2;
    const cy = height / 2;
    ctx.save();
    ctx.fillStyle = 'rgba(5, 6, 15, 0.78)';
    ctx.fillRect(0, 0, width, height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fb7185';
    ctx.font = 'bold 52px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('GAME OVER', cx, cy - 96);
    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 30px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`FINAL SCORE  ${state.score}`, cx, cy - 40);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '18px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`Reached wave ${state.wave}  ·  Best combo x${state.bestCombo}  ·  ${state.kills} shards shattered`, cx, cy + 2);
    ctx.fillStyle = '#a5f3fc';
    ctx.font = 'bold 20px "Segoe UI", system-ui, sans-serif';
    const blink = Math.floor(performance.now() / 500) % 2 === 0;
    if (blink) ctx.fillText('PRESS R OR ENTER TO PLAY AGAIN', cx, cy + 56);
    ctx.restore();
  }

  static drawPausedNote(ctx, arena) {
    ctx.save();
    ctx.fillStyle = 'rgba(5, 6, 15, 0.6)';
    ctx.fillRect(0, 0, arena.width, arena.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 36px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('PAUSED', arena.width / 2, arena.height / 2);
    ctx.font = '16px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('Press P to resume', arena.width / 2, arena.height / 2 + 36);
    ctx.restore();
  }
}
