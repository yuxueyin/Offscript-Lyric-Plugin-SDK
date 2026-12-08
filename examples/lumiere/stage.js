'use strict';
// Keep this helper identical in the three standalone packages.
window.createLyricStage = function (draw, defaults) {
  const canvas = document.querySelector('canvas');
  const g = canvas.getContext('2d');
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const num = (x, fallback) => Number.isFinite(x) ? x : fallback;
  const ease = x => { x = clamp(x); return x * x * (3 - 2 * x); };
  const color = (hex, fallback = '#FFFFFF') => /^#[\da-f]{8}$/i.test(hex)
    ? '#' + hex.slice(3) + hex.slice(1, 3) : /^#[\da-f]{6}$/i.test(hex) ? hex : fallback;
  const hash = str => {
    let h = 2166136261;
    for (const c of str) h = Math.imul(h ^ c.codePointAt(0), 16777619);
    return h >>> 0;
  };
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const segmenter = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;
  const units = s => segmenter ? Array.from(segmenter.segment(s), v => v.segment) : Array.from(s);
  const cache = new Map();
  const silence = { power: 0, bass: 0, treble: 0, mid: 0 };
  let track = { seed: '', lines: [] }, seed = 0, look = {}, settings = defaults;
  let clock = { position: 0, duration: 0, speed: 0, animate: false }, received = 0;
  let audio = silence, audioAt = -Infinity;
  let ready = 0, pending = 0, error = g ? null : 'Canvas 2D unavailable', frame = null, w = 0, h = 0;

  function normalize(line) {
    const startTime = Math.max(0, num(line.startTime, 0));
    const endTime = Math.max(startTime, num(line.endTime, startTime));
    const words = (Array.isArray(line.words) ? line.words : []).filter(v => v && typeof v.text === 'string' && v.text).map(v => {
      const start = num(v.startTime, startTime);
      return { text: v.text, startTime: start, endTime: Math.max(start, num(v.endTime, endTime)) };
    });
    const text = line.fullText || words.map(v => v.text).join('');
    return { ...line, text, startTime, endTime, words: words.length && words.map(v => v.text).join('') === text
      ? words : [{ text, startTime, endTime }] };
  }

  function findLine(t) {
    let lo = 0, hi = track.lines.length;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (track.lines[mid].startTime <= t) lo = mid + 1;
      else hi = mid;
    }
    return lo - 1;
  }

  function split(word, parts) {
    let offset = 0;
    const dt = (word.endTime - word.startTime) / word.text.length;
    return parts.map(text => {
      const startTime = word.startTime + dt * offset;
      offset += text.length;
      return { text, startTime, endTime: word.startTime + dt * offset };
    });
  }

  function layout(line, width, size, fallback = 'sans-serif', maxRows = 3, maxHeight = Infinity) {
    const scale = clamp(num(look.fontScale, 1), 0.65, 1.6);
    const weight = clamp(num(look.fontWeight, 700), 100, 900);
    const family = look.fontFamily && look.fontFamily !== 'sans-serif' ? look.fontFamily : fallback;
    const key = JSON.stringify([line.index, width, size, family, maxRows, maxHeight]);
    if (cache.has(key)) return cache.get(key);
    const words = line.words.flatMap(word => split(word, word.text.match(/\s+|\S+/gu) || []));
    function measure(px) {
      const font = `${weight} ${px}px ${family}`;
      g.font = font;
      const rows = [{ width: 0, words: [] }];
      for (const word of words.flatMap(v => g.measureText(v.text).width > width ? split(v, units(v.text)) : [v])) {
        const span = g.measureText(word.text).width;
        let row = rows.at(-1);
        const space = !word.text.trim();
        if (row.width + span > width && row.words.length && !space) {
          row = { width: 0, words: [] }; rows.push(row);
        }
        if (space && (!row.words.length || row.width + span > width)) continue;
        row.words.push({ ...word, x: row.width, width: span });
        row.width += span;
      }
      for (const row of rows) {
        const tail = row.words.at(-1);
        if (tail && !tail.text.trim()) row.width = tail.x;
      }
      return { rows, font, size: px, lineHeight: px * 1.16 };
    }
    let result = measure(size * scale);
    while ((result.rows.length > maxRows || result.rows.length * result.lineHeight > maxHeight) && result.size > 3) result = measure(result.size * 0.85);
    if (cache.size >= 48) cache.delete(cache.keys().next().value);
    cache.set(key, result);
    return result;
  }

  const progress = (word, t) => word.endTime > word.startTime
    ? clamp((t - word.startTime) / (word.endTime - word.startTime)) : Number(t >= word.startTime);

  function visit(layout, x, y, t, align, cb) {
    layout.rows.forEach((row, i) => {
      const left = align === 'left' ? x : x - row.width / 2;
      const baseline = y + (i - (layout.rows.length - 1) / 2) * layout.lineHeight;
      for (const word of row.words) if (word.text.trim()) cb(word, left + word.x, baseline, progress(word, t));
    });
  }

  function tip(layout, x, y, t, align = 'center') {
    let last = [x, y];
    let found = false;
    visit(layout, x, y, t, align, (word, left, baseline, p) => {
      if (!found || p > 0) last = [left + word.width * p, baseline];
      found = true;
    });
    return last;
  }

  function text(layout, x, y, t, base, ink, align = 'center') {
    g.font = layout.font;
    g.textAlign = 'left';
    g.textBaseline = 'middle';
    visit(layout, x, y, t, align, (word, left, baseline, p) => {
      g.fillStyle = p === 1 ? ink : base;
      g.fillText(word.text, left, baseline);
      if (p <= 0 || p >= 1) return;
      const pad = layout.size * 0.15;
      g.save();
      g.beginPath();
      g.rect(left - pad, baseline - layout.size, word.width * p + pad, layout.size * 2);
      g.clip();
      g.fillStyle = ink;
      g.fillText(word.text, left, baseline);
      g.restore();
    });
  }

  function subtitles(line, x, y, width, align = 'center', ink = '#D8DDE9') {
    const mode = look.inlineSubtitles;
    const values = [mode === 'both' || mode === 'translation' ? line.translation : null,
      mode === 'both' || mode === 'romanization' ? line.romanization : null];
    g.font = `${clamp(h * 0.035, 9, 17)}px sans-serif`;
    g.textAlign = align;
    g.textBaseline = 'top';
    g.fillStyle = ink;
    values.filter(v => typeof v === 'string' && v.trim()).forEach((v, i) => {
      g.fillText(v, x, y + i * clamp(h * 0.052, 11, 22), width);
    });
  }

  function resize() {
    const box = canvas.getBoundingClientRect();
    if (!box.width || !box.height) return false;
    const ratio = Math.min(devicePixelRatio || 1, 2, Math.sqrt(1_750_000 / (box.width * box.height)));
    const pw = Math.max(1, Math.round(box.width * ratio)), ph = Math.max(1, Math.round(box.height * ratio));
    if (canvas.width !== pw || canvas.height !== ph || w !== box.width || h !== box.height) {
      canvas.width = pw; canvas.height = ph; w = box.width; h = box.height;
      cache.clear();
    }
    g.setTransform(pw / w, 0, 0, ph / h, 0, 0);
    return true;
  }

  const positionAt = now => clamp(clock.position + (clock.animate ? (now - received) / 1000 * clock.speed : 0),
    0, clock.duration || Infinity);

  function render(now) {
    if (!pending || error) return;
    try {
      if (!resize()) return;
      const t = positionAt(now), index = findLine(t);
      g.clearRect(0, 0, w, h);
      g.save();
      try {
        draw({ g, w, h, t, index, line: track.lines[index], lines: track.lines, track, look, settings, seed,
          bands: now - audioAt < 250 ? audio : silence, reduced: motion.matches, clamp, ease, color, hash, layout, text, tip, subtitles });
      } finally { g.restore(); }
      ready = pending;
    } catch (err) { error = String(err.message || err); }
  }

  function schedule(now) {
    const pos = positionAt(now);
    if (pending && !error && !document.hidden && clock.animate &&
        (clock.speed > 0 ? !clock.duration || pos < clock.duration : clock.speed < 0 && pos > 0)) {
      if (frame === null) frame = requestAnimationFrame(tick);
    } else if (frame !== null) {
      cancelAnimationFrame(frame);
      frame = null;
    }
  }

  function tick(now) { frame = null; render(now); schedule(now); }
  function refresh() { const now = performance.now(); render(now); schedule(now); }
  function updateClock(next = {}) {
    clock = { position: Math.max(0, num(next.position, 0)), speed: num(next.speed, 0),
      duration: Math.max(0, num(next.duration, 0)), animate: next.animate === true };
    received = performance.now();
    if (!clock.animate || !clock.speed) audioAt = -Infinity;
    refresh();
  }

  const api = {
    apply(nextTrack, nextLook, nextClock, revision) {
      pending = revision;
      if (nextTrack !== null) {
        const next = nextTrack || {};
        const lines = (Array.isArray(next.lines) ? next.lines : []).filter(v => v && typeof v === 'object').map(normalize)
          .filter(v => typeof v.text === 'string' && v.text.trim()).sort((a, b) => a.startTime - b.startTime);
        lines.forEach((line, i) => { line.index = i; });
        track = { ...next, lines };
        seed = hash(String(track.seed ?? ''));
        audioAt = -Infinity;
      }
      look = nextLook || {};
      settings = { ...defaults, ...look.settings };
      cache.clear();
      updateClock(nextClock);
    },
    setClock: updateClock,
    setAudio(audioSeed, power, bass, treble, mid) {
      if (String(audioSeed) !== String(track.seed) || !clock.animate || !clock.speed) return;
      audio = { power: clamp(num(power, 0)), bass: clamp(num(bass, 0)), treble: clamp(num(treble, 0)), mid: clamp(num(mid, 0)) };
      audioAt = performance.now();
    },
    state() { return { ready, error }; }
  };
  new ResizeObserver(refresh).observe(canvas);
  document.addEventListener('visibilitychange', () => document.hidden ? schedule(performance.now()) : refresh());
  motion.addEventListener('change', refresh);
  return api;
};
