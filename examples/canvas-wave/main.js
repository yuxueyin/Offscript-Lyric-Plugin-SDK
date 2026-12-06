(() => {
  const canvas = document.getElementById('canvas');
  const ctx = canvas.getContext('2d');

  let track = null;
  let look = {};
  let clock = { position: 0, speed: 0, duration: 0, animate: false };
  let clockReceivedAt = performance.now();
  let audio = { power: 0, bass: 0, mid: 0, treble: 0 };
  let smoothed = { power: 0, bass: 0, mid: 0, treble: 0 };
  let readyRevision = 0;
  let rafId = 0;
  let width = 1;
  let height = 1;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = Math.max(1, window.innerWidth);
    height = Math.max(1, window.innerHeight);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', () => { resize(); renderFrame(); });
  resize();

  function currentPosition() {
    if (!clock.animate || !clock.speed) return clock.position;
    const dt = (performance.now() - clockReceivedAt) / 1000;
    const pos = clock.position + dt * clock.speed;
    return clock.duration > 0 ? Math.min(pos, clock.duration) : pos;
  }

  function renderFrame(now = performance.now()) {
    rafId = 0;
    ctx.clearRect(0, 0, width, height);

    smoothed.power += (audio.power - smoothed.power) * 0.25;
    smoothed.bass += (audio.bass - smoothed.bass) * 0.25;
    smoothed.mid += (audio.mid - smoothed.mid) * 0.25;
    smoothed.treble += (audio.treble - smoothed.treble) * 0.25;

    const s = look.settings || {};
    const waveColor = s.waveColor || '#A78BFA';
    const barCount = Math.max(12, Math.min(48, Number(s.barCount) || 28));
    const amp = (Number(s.amplitude) || 70) / 100;

    // 1. 绘制底部频谱声波
    const barGap = 4;
    const totalW = Math.min(width - 40, barCount * 10);
    const barW = Math.max(3, (totalW - barGap * (barCount - 1)) / barCount);
    const startX = (width - totalW) / 2;
    const baseY = height * 0.78;
    const maxH = height * 0.22 * amp;

    ctx.save();
    ctx.fillStyle = waveColor;
    ctx.globalAlpha = 0.55;
    for (let i = 0; i < barCount; i++) {
      const ratio = i / (barCount - 1);
      const band = ratio < 0.33 ? smoothed.bass : ratio < 0.66 ? smoothed.mid : smoothed.treble;
      const ripple = 0.5 + 0.5 * Math.sin(now * 0.004 + i * 0.55);
      const h = Math.max(4, maxH * (0.18 + band * 0.82 * ripple));
      const x = startX + i * (barW + barGap);
      ctx.beginPath();
      ctx.roundRect(x, baseY - h, barW, h, barW / 2);
      ctx.fill();
    }
    ctx.restore();

    // 2. 绘制当前逐字歌词（带平滑进度填充）
    if (track && Array.isArray(track.lines) && track.lines.length > 0) {
      const pos = currentPosition();
      let idx = -1;
      for (let i = 0; i < track.lines.length; i++) {
        if (track.lines[i].startTime <= pos) idx = i;
        else break;
      }
      if (idx >= 0) {
        const line = track.lines[idx];
        const fontSize = Math.round(28 * (look.fontScale || 1));
        const family = look.fontFamily || 'sans-serif';
        const weight = look.fontWeight || 700;
        ctx.font = `${weight} ${fontSize}px ${family}`;
        ctx.textBaseline = 'middle';

        const widths = line.words.map(w => ctx.measureText(w.text).width);
        const lineW = widths.reduce((a, b) => a + b, 0);
        const scaleFit = lineW > width - 40 ? (width - 40) / lineW : 1;
        const y = height * 0.44;

        ctx.save();
        ctx.translate(width / 2, y);
        ctx.scale(scaleFit, scaleFit);
        let cursor = -lineW / 2;

        for (let i = 0; i < line.words.length; i++) {
          const w = line.words[i];
          const wWidth = widths[i];
          const p = w.endTime > w.startTime
            ? Math.max(0, Math.min(1, (pos - w.startTime) / (w.endTime - w.startTime)))
            : (pos >= w.startTime ? 1 : 0);

          // 未唱底色
          ctx.fillStyle = 'rgba(255, 255, 255, 0.30)';
          ctx.fillText(w.text, cursor, 0);

          // 已唱裁剪填充
          if (p > 0) {
            ctx.save();
            ctx.beginPath();
            ctx.rect(cursor - 1, -fontSize, wWidth * p + 2, fontSize * 2);
            ctx.clip();
            ctx.fillStyle = p < 1 ? waveColor : '#FFFFFF';
            ctx.fillText(w.text, cursor, 0);
            ctx.restore();
          }
          cursor += wWidth;
        }
        ctx.restore();
      }
    }

    if (clock.animate && clock.speed > 0) {
      rafId = requestAnimationFrame(renderFrame);
    }
  }

  function stop() {
    if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
  }

  window.OffscriptStage = {
    apply(nextTrack, nextLook, nextClock, revision) {
      if (nextTrack) track = nextTrack;
      if (nextLook) look = nextLook;
      if (nextClock) { clock = nextClock; clockReceivedAt = performance.now(); }
      stop();
      renderFrame();
      requestAnimationFrame(() => { readyRevision = revision; });
    },
    setClock(nextClock) {
      clock = nextClock;
      clockReceivedAt = performance.now();
      stop();
      renderFrame();
      if (clock.animate && clock.speed > 0) rafId = requestAnimationFrame(renderFrame);
    },
    setAudio(_seed, power, bass, treble, mid) {
      audio = {
        power: Number(power) || 0,
        bass: Number(bass) || 0,
        mid: Number(mid) || 0,
        treble: Number(treble) || 0
      };
    },
    state() {
      return { ready: readyRevision, error: null };
    }
  };
})();
