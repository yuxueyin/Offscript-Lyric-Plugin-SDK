'use strict';
(() => {
  const defaults = { scene: 'auto', sign: '#9EFBE2', trim: '#FFAB72', motion: false, motionAmount: 55, pulse: false };
  const scenes = {
    konbini: { sky: '#152D37', wall: '#32505A', road: '#141F23', glow: '#416F62', title: '24H · KONBINI', bay: 4 },
    station: { sky: '#182336', wall: '#34425B', road: '#171F31', glow: '#435F8C', title: '02 · STATION', bay: 6 },
    kowloon: { sky: '#302437', wall: '#4A394D', road: '#251D2D', glow: '#79515A', title: '九龍 · KOWLOON', bay: 5 }
  };
  const names = Object.keys(scenes);
  function polygon(g, color, points) {
    g.fillStyle = color; g.beginPath(); points.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y));
    g.closePath(); g.fill();
  }
  window.OffscriptStage = createLyricStage(({ g, w, h, t, line, track, settings, seed, bands, reduced, clamp, color, hash, layout, text, subtitles }) => {
    const scene = Object.hasOwn(scenes, settings.scene) ? scenes[settings.scene] : scenes[names[seed % names.length]];
    const sign = color(settings.sign, defaults.sign), trim = color(settings.trim, defaults.trim);
    const u = Math.min(w, h);
    const sway = settings.motion && !reduced ? Math.sin(t * 0.68) * clamp(settings.motionAmount / 100) : 0;
    const vp = w * (0.52 + sway * 0.065), horizon = h * 0.53, street = h * 0.76;
    const sky = g.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#101620'); sky.addColorStop(0.62, scene.sky); sky.addColorStop(1, scene.road);
    g.fillStyle = sky; g.fillRect(0, 0, w, h);
    polygon(g, scene.road, [[0, h], [vp, horizon], [w, h]]);
    polygon(g, '#181E29', [[0, 0], [vp, horizon], [0, h]]);
    polygon(g, '#202533', [[w, 0], [vp, horizon], [w, h]]);
    g.strokeStyle = '#A9BCCB'; g.globalAlpha = 0.24;
    for (const [edge, shift] of [[0, 0.25], [w, 0.25]]) {
      g.beginPath();
      g.moveTo(edge + (vp - edge) * shift, h);
      g.lineTo(vp, horizon);
      g.stroke();
    }
    for (let i = 0; i < 9; i++) {
      const k = (i / 9) ** 2;
      const y = horizon + (h - horizon) * k;
      g.beginPath(); g.moveTo(vp * (1 - k), y); g.lineTo(vp + (w - vp) * k, y); g.stroke();
    }
    g.globalAlpha = 1;
    const cx = w * (0.5 + sway * 0.033), left = cx - w * 0.384, top = h * 0.23, front = w * 0.768;
    const depth = w * 0.084;
    polygon(g, '#252C39', [[left, top], [left + depth, top - h * 0.08], [left + front + depth, top - h * 0.08], [left + front, top]]);
    polygon(g, '#26313B', [[left + front, top], [left + front + depth, top - h * 0.08], [left + front + depth, street - h * 0.08], [left + front, street]]);
    g.fillStyle = scene.wall; g.fillRect(left, top, front, street - top);
    const sx = left + front * 0.035, sw = front * 0.93, sy = h * 0.32, sh = h * 0.25;
    g.fillStyle = '#111820'; g.fillRect(sx, sy, sw, sh);
    g.strokeStyle = sign; g.globalAlpha = 0.82; g.strokeRect(sx, sy, sw, sh); g.globalAlpha = 1;
    g.fillStyle = trim; g.fillRect(left, sy + sh + h * 0.026, front, h * 0.018);
    const bay = front / scene.bay;
    for (let i = 0; i < scene.bay; i++) {
      const x = left + i * bay + bay * 0.12;
      g.fillStyle = '#17232B'; g.fillRect(x, h * 0.638, bay * 0.76, h * 0.118);
      g.fillStyle = (hash(scene.title + i) % 4 === 0) ? scene.glow : '#4D776E';
      g.fillRect(x + bay * 0.08, h * 0.648, bay * 0.6, h * 0.086);
      g.fillStyle = scene.wall; g.fillRect(x + bay * 0.34, h * 0.646, bay * 0.065, h * 0.09);
      g.globalAlpha = 0.14;
      polygon(g, sign, [[x, street], [x + bay * 0.76, street], [x + bay, h], [x - bay * 0.25, h]]);
      g.globalAlpha = 1;
    }
    g.fillStyle = trim; g.font = `600 ${clamp(u * 0.043, 8, 17)}px monospace`;
    g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(scene.title, sx, h * 0.279, sw);
    const y = sy + sh * 0.49;
    if (line) {
      if (settings.pulse && bands.bass > 0 && !reduced) { g.shadowBlur = 5 + 12 * bands.bass; g.shadowColor = sign; }
      text(layout(line, sw * 0.89, Math.min(u * 0.115, sh * 0.44), 'sans-serif', 2, sh * 0.94), cx, y, t, '#C1D0D1', sign);
      g.shadowBlur = 0;
      subtitles(line, cx, h * 0.812, w * 0.84);
    } else {
      g.fillStyle = sign; g.textAlign = 'center'; g.fillText(track.title || '町景', cx, y, sw * 0.89);
    }
  }, defaults);
})();
