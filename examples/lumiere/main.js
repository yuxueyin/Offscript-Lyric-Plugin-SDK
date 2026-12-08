'use strict';
(() => {
  const defaults = { ink: '#FFF1D6', beam: '#EFB475', spill: '#7EBCCC', intensity: 68, trails: false, spectrum: false };
  function cone(g, fromX, fromY, toX, toY, radius, color, alpha) {
    const gradient = g.createLinearGradient(fromX, fromY, toX, toY);
    gradient.addColorStop(0, 'transparent'); gradient.addColorStop(0.73, color); gradient.addColorStop(1, 'transparent');
    g.fillStyle = gradient; g.globalAlpha = alpha;
    g.beginPath(); g.moveTo(fromX, fromY);
    g.lineTo(toX - radius, toY + radius * 0.55); g.lineTo(toX + radius, toY + radius * 0.55);
    g.closePath(); g.fill();
    g.globalAlpha = 1;
  }
  window.OffscriptStage = createLyricStage(({ g, w, h, t, index, lines, settings, bands, reduced, clamp, ease, color, layout, text, tip, subtitles }) => {
    const u = Math.min(w, h), x = w * 0.5, y = h * 0.53;
    const ink = color(settings.ink, defaults.ink), beam = color(settings.beam, defaults.beam);
    const spill = color(settings.spill, defaults.spill);
    g.fillStyle = '#101117'; g.fillRect(0, 0, w, h);
    const ground = g.createLinearGradient(0, h * 0.54, 0, h);
    ground.addColorStop(0, '#11121A'); ground.addColorStop(1, '#20272C');
    g.fillStyle = ground; g.fillRect(0, h * 0.54, w, h * 0.46);
    g.strokeStyle = '#36343B';
    g.beginPath(); g.moveTo(w * 0.08, h * 0.78); g.lineTo(w * 0.92, h * 0.78); g.stroke();
    const active = Math.max(0, index), line = lines[active];
    if (!line) return;
    const type = layout(line, w * 0.83, u * 0.155, 'sans-serif', 3, h * 0.28);
    const [tx, ty] = tip(type, x, y, t);
    const strength = clamp(settings.intensity / 100) * (1 + (settings.spectrum && !reduced ? bands.bass * 0.34 : 0));
    if (strength > 0) {
      g.globalCompositeOperation = 'screen';
      if (settings.trails && !reduced) {
        // Sample the same timeline instead of keeping a previous-frame buffer.
        for (let j = 3; j >= 1; j--) {
          if (t - j * 0.06 < line.startTime) continue;
          const [px, py] = tip(type, x, y, t - j * 0.06);
          cone(g, w * 0.91, -h * 0.14, px, py, u * 0.18, spill, strength * (4 - j) * 0.039);
        }
      }
      cone(g, w * 0.08, -h * 0.23, tx, ty, u * 0.29, beam, strength * 0.34);
      cone(g, w * 0.92, -h * 0.18, tx, ty, u * 0.2, spill, strength * 0.18);
      const radius = u * 0.25;
      const pool = g.createRadialGradient(tx, ty, 0, tx, ty, radius);
      pool.addColorStop(0, beam); pool.addColorStop(1, 'transparent');
      g.globalAlpha = strength * 0.22; g.fillStyle = pool;
      g.fillRect(tx - radius, ty - radius, radius * 2, radius * 2);
      g.globalAlpha = 1;
      g.globalCompositeOperation = 'source-over';
    }
    for (const offset of [-1, 1]) {
      const neighbor = lines[active + offset];
      if (!neighbor) continue;
      g.globalAlpha = 0.42;
      text(layout(neighbor, w * 0.76, u * 0.057, 'sans-serif', 1), x, h * (offset < 0 ? 0.24 : 0.89), -Infinity, '#D5D7DC', ink);
      g.globalAlpha = 1;
    }
    const bloom = ease((t - line.startTime) / 0.17) * strength;
    g.shadowColor = beam; g.shadowBlur = reduced ? 0 : u * 0.035 * bloom;
    text(type, x, y, t, '#AFABB0', ink);
    g.shadowBlur = 0;
    subtitles(line, x, h * 0.686, w * 0.8);
  }, defaults);
})();
