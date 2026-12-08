'use strict';
(() => {
  const defaults = { paper: '#F1E9D2', accent: '#BA3828', motion: false, amplitude: 65 };
  let plannedFor, shots;
  function plan(lines, seed) {
    let paragraph = 0, shot = 0;
    return lines.map((line, i) => {
      if (i && line.startTime - lines[i - 1].endTime >= 0.85) { paragraph++; shot = 0; }
      return { paragraph, kind: ((seed % 3) + paragraph + shot++) % 3 };
    });
  }
  window.OffscriptStage = createLyricStage(({ g, w, h, t, index, lines, settings, seed, reduced, clamp, ease, color, layout, text, subtitles }) => {
    if (plannedFor !== lines) { plannedFor = lines; shots = plan(lines, seed); }
    const paper = color(settings.paper, defaults.paper), accent = color(settings.accent, defaults.accent);
    const ink = '#202019';
    const margin = Math.min(w, h) * 0.075;
    const scale = Math.min(w, h);
    g.fillStyle = '#F1E9D2'; g.fillRect(0, 0, w, h);
    g.fillStyle = paper; g.fillRect(0, 0, w, h);
    g.strokeStyle = ink; g.globalAlpha = 0.42;
    g.strokeRect(margin, margin, w - 2 * margin, h - 2 * margin);
    g.beginPath(); g.moveTo(margin, h * 0.24); g.lineTo(w - margin, h * 0.24);
    g.moveTo(margin, h * 0.78); g.lineTo(w - margin, h * 0.78); g.stroke();
    g.globalAlpha = 1;
    const label = (s, x, y, align = 'left') => {
      g.font = `${clamp(scale * 0.041, 9, 17)}px monospace`;
      g.fillStyle = ink; g.textAlign = align; g.textBaseline = 'middle'; g.fillText(s, x, y);
    };
    const shot = shots[Math.max(0, index)];
    label('LYRIC STUDIES', margin * 1.35, h * 0.16);
    label(shot ? `${String(shot.paragraph + 1).padStart(2, '0')} / ${String(Math.max(0, index) + 1).padStart(2, '0')}` : '00 / 00', w - margin * 1.35, h * 0.16, 'right');
    const line = lines[Math.max(0, index)];
    if (!line) { label('—', w / 2, h / 2, 'center'); return; }
    const align = shot.kind === 1 ? 'center' : 'left';
    const x = align === 'center' ? w / 2 : margin * 1.55;
    const layoutY = h * 0.5;
    const type = layout(line, w - 3.1 * margin, scale * [0.165, 0.21, 0.14][shot.kind],
      'Georgia, "Noto Serif CJK SC", "Songti SC", SimSun, serif', 3, h * 0.4);
    const entry = settings.motion && !reduced ? (1 - ease((t - line.startTime) / 0.28)) * clamp(settings.amplitude / 100) : 0;
    g.save();
    g.beginPath(); g.rect(margin + 1, h * 0.24 + 1, w - 2 * margin - 2, h * 0.54 - 2); g.clip();
    if (shot.kind === 0) {
      g.fillStyle = accent; g.fillRect(margin + 1, h * 0.25, scale * 0.015, h * 0.52);
    } else if (shot.kind === 2) {
      g.fillStyle = accent; g.globalAlpha = 0.2;
      g.fillRect(w * 0.58, h * 0.31, w * 0.25, h * 0.36); g.globalAlpha = 1;
    }
    g.translate(entry * scale * 0.09, entry * scale * 0.12);
    text(type, x, layoutY, t, ink, accent, align);
    g.restore();
    subtitles(line, x, h * 0.81, w - 3.1 * margin, align, ink);
  }, defaults);
})();
