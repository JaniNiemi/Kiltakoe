(() => {
  const originalPaint = window.paint;

  function polygon(ctx, points, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
    ctx.closePath();
    ctx.fill();
  }

  function glow(ctx, radius, color, alpha) {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    for (let y = -radius; y <= radius; y += 2) {
      const half = radius - Math.abs(y);
      ctx.fillRect(-half, y, half * 2 + 1, 2);
    }
  }

  function sparkle(ctx, x, y, size, alpha) {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#fff3a6';
    ctx.fillRect(x - size, y, size * 2 + 1, 1);
    ctx.fillRect(x, y - size, 1, size * 2 + 1);
    ctx.fillStyle = '#ffc83d';
    ctx.fillRect(x - 1, y - 1, 3, 3);
  }

  function chevron(ctx, y) {
    polygon(ctx, [
      [-8, y - 4], [0, y + 4], [8, y - 4],
      [8, y + 1], [0, y + 9], [-8, y + 1]
    ], '#2a1608');
    polygon(ctx, [
      [-5, y - 3], [0, y + 2], [5, y - 3],
      [5, y], [0, y + 5], [-5, y]
    ], '#ffe58a');
    ctx.fillStyle = '#fff7c2';
    ctx.fillRect(-1, y - 2, 2, 2);
  }

  function drawRelic(ctx, relic, index, time) {
    const phase = index * 1.73;
    const bob = Math.round(Math.sin(time * 3 + phase) * 2);
    const pulse = 0.5 + 0.5 * Math.sin(time * 4 + phase);

    ctx.save();
    ctx.translate(Math.round(relic.x), Math.round(relic.y) + bob);

    glow(ctx, 20, '#ff8a00', 0.05 + pulse * 0.04);
    glow(ctx, 14, '#ffc21a', 0.08 + pulse * 0.06);
    ctx.globalAlpha = 1;

    const bounce = Math.round((Math.sin(time * 5 + phase) + 1) * 1.5);
    chevron(ctx, -25 - bounce);

    polygon(ctx, [
      [0, -12], [10, -6], [12, 3], [6, 12],
      [-6, 12], [-12, 3], [-10, -6]
    ], '#241407');
    polygon(ctx, [
      [0, -9], [7, -4], [8, 2], [4, 8],
      [-4, 8], [-8, 2], [-7, -4]
    ], '#d97706');

    polygon(ctx, [[0, -9], [-7, -4], [0, -1]], '#fff0a0');
    polygon(ctx, [[0, -9], [0, -1], [7, -4]], '#ffc62e');
    polygon(ctx, [[-7, -4], [-8, 2], [0, -1]], '#f59e0b');
    polygon(ctx, [[0, -1], [8, 2], [4, 8], [0, 5]], '#ffad0a');
    polygon(ctx, [[0, -1], [0, 5], [-4, 8], [-8, 2]], '#e8890b');
    polygon(ctx, [[0, 5], [4, 8], [-4, 8]], '#b95308');

    ctx.fillStyle = '#fff8c9';
    ctx.fillRect(-4, -5, 3, 2);
    ctx.fillRect(-6, -3, 2, 2);
    ctx.fillRect(1, -7, 2, 2);
    ctx.fillStyle = '#7c3505';
    ctx.fillRect(-4, 7, 8, 1);

    const twinkle = Math.sin(time * 6 + phase);
    if (twinkle > -0.25) sparkle(ctx, -15, -7, 2, 0.45 + 0.55 * pulse);
    if (twinkle < 0.65) sparkle(ctx, 14, -1, 1, 0.35 + 0.65 * (1 - pulse));
    sparkle(ctx, 10, -14, 1, 0.25 + 0.5 * pulse);

    ctx.restore();
  }

  window.paint = function (ctx, s, seconds) {
    const result = typeof originalPaint === 'function'
      ? originalPaint.call(this, ctx, s, seconds)
      : undefined;

    if (!ctx || !s || !Array.isArray(s.relics)) return result;

    const time = Number.isFinite(seconds) ? seconds : 0;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    for (let i = 0; i < s.relics.length; i++) {
      const relic = s.relics[i];
      if (relic && Number.isFinite(relic.x) && Number.isFinite(relic.y)) {
        drawRelic(ctx, relic, i, time);
      }
    }
    ctx.restore();
    return result;
  };
})();
