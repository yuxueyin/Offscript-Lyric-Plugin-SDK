(() => {
  'use strict';

  const stage = document.querySelector('#stage');
  const previous = document.querySelector('#previous');
  const current = document.querySelector('#current');
  const next = document.querySelector('#next');
  const signal = document.querySelector('.signal');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const segmenter = typeof Intl.Segmenter === 'function'
    ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;
  const eastAsian = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u;
  const idleClock = { position: 0, duration: 0, speed: 0, animate: false };
  const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

  let lines = [];
  let preview = false;
  let clock = idleClock;
  let clockReceivedAt = 0;
  let depth = .76;
  let fontScale = 1;
  let lineIndex = -2;
  let glyphs = [];
  let frame = null;
  let ready = 0;
  let error = null;

  function splitTiming({ text, startTime, endTime }) {
    if (typeof text !== 'string' || !text.length) return [];
    // 保留英文单词与复合表情；仅细分共享同一时间戳的东亚字形。
    const clusters = segmenter && eastAsian.test(text)
      ? Array.from(segmenter.segment(text), part => part.segment) : [text];
    const span = endTime - startTime;
    const visible = clusters.filter(cluster => /\S/u.test(cluster)).length;
    let index = 0;
    return clusters.map(cluster => {
      if (!/\S/u.test(cluster)) return { text: cluster };
      const start = startTime + span * index / visible;
      const end = ++index === visible ? endTime : startTime + span * index / visible;
      return { text: cluster, start, end };
    });
  }

  function prepareTrack(track) {
    preview = track.preview === true;
    lines = (track.lines || []).filter(line => line && Number.isFinite(line.startTime)).map(line => {
      const words = Array.isArray(line.words) ? line.words : [];
      const timed = words.some(word => Number.isFinite(word.startTime) && word.endTime > word.startTime);
      return {
        text: line.fullText || words.map(word => word.text).join(''),
        start: line.startTime,
        end: Number.isFinite(line.endTime) ? line.endTime : line.startTime,
        parts: timed ? words.flatMap(splitTiming) : []
      };
    }).sort((a, b) => a.start - b.start);
    lineIndex = -2;
  }

  function cssColor(value) {
    if (typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value)) return value;
    if (typeof value !== 'string' || !/^#[0-9a-f]{8}$/i.test(value)) return '#FFCF89';
    // Offscript 的八位色值为 Android #AARRGGBB，不是 CSS #RRGGBBAA。
    return `#${value.slice(3)}${value.slice(1, 3)}`;
  }

  function applyLook(look) {
    const settings = look.settings || {};
    const rawDepth = Number(settings.depth ?? 76);
    depth = Number.isFinite(rawDepth) ? clamp(rawDepth, 0, 100) / 100 : .76;
    fontScale = Number.isFinite(look.fontScale) ? clamp(look.fontScale, .5, 3) : 1;
    stage.style.setProperty('--accent', cssColor(settings.accent));
    stage.style.fontFamily = look.fontFamily || '';
    current.style.fontWeight = look.fontWeight || '';
    stage.classList.toggle('spectral', settings.spectral === true);
    stage.classList.toggle('hide-neighbors', settings.neighbors === false);
  }

  function fitLine() {
    if (!lines[lineIndex]) return;
    const width = stage.clientWidth;
    const height = stage.clientHeight;
    if (!width || !height) return;
    const base = clamp(width * .083, 19, 56) * fontScale;
    const limit = height * .58;
    // 换行优先，窄卡片才缩字；测量仅发生在换行、调参或容器变化时。
    let size = base;
    current.style.fontSize = `${size}px`;
    while ((current.offsetHeight > limit || current.scrollWidth > current.clientWidth + 1) && size > 10) {
      size = Math.max(10, size * .86);
      current.style.fontSize = `${size}px`;
    }
  }

  function label(node, text) {
    node.setAttribute('aria-label', text);
    node.textContent = text;
  }

  function renderLine(index) {
    lineIndex = index;
    glyphs = [];
    const line = lines[index];
    label(previous, lines[index - 1]?.text || '');
    label(next, lines[index + 1]?.text || '');
    label(current, line?.text || '');
    stage.classList.toggle('has-lyrics', lines.length > 0);
    if (!line?.parts.length) {
      fitLine();
      return;
    }

    const fragment = document.createDocumentFragment();
    for (const part of line.parts) {
      if (!Number.isFinite(part.start) || !Number.isFinite(part.end)) {
        fragment.append(document.createTextNode(part.text));
        continue;
      }
      const glyph = document.createElement('span');
      glyph.className = 'glyph';
      glyph.dir = 'auto';
      glyph.setAttribute('aria-hidden', 'true');
      glyph.textContent = part.text;
      const face = document.createElement('span');
      face.className = 'face';
      face.textContent = part.text;
      glyph.append(face);
      fragment.append(glyph);
      glyphs.push({ node: glyph, start: part.start, end: part.end, phase: '' });
    }
    current.replaceChildren(fragment);
    fitLine();
  }

  function setClock(nextClock) {
    clock = nextClock;
    clockReceivedAt = performance.now();
  }

  function positionAt(now) {
    const elapsed = clock.animate ? Math.max(0, now - clockReceivedAt) * clock.speed / 1000 : 0;
    const position = Math.max(0, clock.position + elapsed);
    if (clock.duration > 0) return Math.min(position, clock.duration);
    if (preview && clock.animate && lines.length) {
      const loopEnd = lines[lines.length - 1].end + .9;
      if (loopEnd > 0) return position % loopEnd;
    }
    return position;
  }

  function findLine(position) {
    let low = 0, high = lines.length;
    while (low < high) {
      const mid = (low + high) >>> 1;
      if (lines[mid].start <= position) low = mid + 1;
      else high = mid;
    }
    return low - 1;
  }

  function draw(now) {
    const position = positionAt(now);
    const index = findLine(position);
    if (index !== lineIndex) renderLine(index);
    const line = lines[index];
    const lineProgress = line && line.end > line.start ? clamp((position - line.start) / (line.end - line.start), 0, 1) : 0;
    signal.style.setProperty('--rail-progress', lineProgress.toFixed(4));
    const motion = reducedMotion.matches ? 0 : depth;

    for (const glyph of glyphs) {
      const phase = position < glyph.start ? 'waiting' : position < glyph.end ? 'singing' : 'sung';
      if (phase !== glyph.phase) {
        glyph.node.dataset.phase = phase;
        glyph.phase = phase;
      }
      if (phase !== 'singing') continue;
      const progress = (position - glyph.start) / (glyph.end - glyph.start);
      // 字面扫亮与透视姿态都由播放位置驱动，拖动、暂停不会留下独立动画。
      const jump = Math.sin(progress * Math.PI) * motion;
      const style = glyph.node.style;
      style.setProperty('--fill', `${(progress * 100).toFixed(2)}%`);
      style.setProperty('--lift', `${(-9 * jump).toFixed(2)}px`);
      style.setProperty('--z', `${(68 * jump).toFixed(2)}px`);
      style.setProperty('--rx', `${(-19 * jump).toFixed(2)}deg`);
      style.setProperty('--ry', `${((1 - 2 * progress) * 26 * jump).toFixed(2)}deg`);
      style.setProperty('--edge', `${(2.4 * jump).toFixed(2)}px`);
    }

    if (!lines.length || !clock.animate || clock.speed <= 0 ||
        (clock.duration > 0 && position >= clock.duration)) return;
    frame = requestAnimationFrame(tick);
  }

  function render(now) {
    try {
      draw(now);
      return true;
    } catch (cause) {
      error = String(cause.message || cause);
      return false;
    }
  }

  function tick(now) {
    frame = null;
    render(now);
  }

  function redraw() {
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null;
    return render(performance.now());
  }

  window.OffscriptStage = {
    apply(track, look, nextClock, revision) {
      error = null;
      if (track) prepareTrack(track);
      if (look) {
        applyLook(look);
        fitLine();
      }
      if (nextClock) setClock(nextClock);
      // 同步提交这一版 DOM，包括暂停/熄屏时，不额外启动帧循环等待确认。
      if (redraw()) ready = revision;
    },
    setClock(nextClock) {
      setClock(nextClock);
      redraw();
    },
    state() { return { ready, error }; }
  };

  window.addEventListener('resize', () => { fitLine(); redraw(); });
  reducedMotion.addEventListener('change', redraw);
})();
