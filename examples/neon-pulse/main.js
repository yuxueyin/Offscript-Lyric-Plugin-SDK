(() => {
  const stage = document.getElementById('stage');
  const cover = document.getElementById('cover');
  const lineEl = document.getElementById('line');
  const nextEl = document.getElementById('next');

  let track = null;
  let look = {};
  let clock = { position: 0, speed: 0, duration: 0, animate: false };
  let clockReceivedAt = performance.now();
  let bass = 0;
  let readyRevision = 0;
  let lastLineIndex = -2;
  let rafId = 0;

  function currentPosition() {
    if (!clock.animate || !clock.speed) return clock.position;
    const elapsed = (performance.now() - clockReceivedAt) / 1000;
    const pos = clock.position + elapsed * clock.speed;
    return clock.duration > 0 ? Math.min(pos, clock.duration) : pos;
  }

  function applyLook() {
    const s = look.settings || {};
    const alignLeft = s.align === 'left';
    stage.style.alignItems = alignLeft ? 'flex-start' : 'center';
    lineEl.style.justifyContent = alignLeft ? 'flex-start' : 'center';
    nextEl.style.textAlign = alignLeft ? 'left' : 'center';

    const scale = typeof look.fontScale === 'number' ? look.fontScale : 1;
    lineEl.style.fontSize = `${Math.round(28 * scale)}px`;
    lineEl.style.fontWeight = String(look.fontWeight || 700);
    if (look.fontFamily) lineEl.style.fontFamily = look.fontFamily;

    document.documentElement.style.setProperty('--accent', s.accent || '#7DD3FC');

    if (s.showCover !== false && look.stageCover) {
      if (cover.src !== look.stageCover) cover.src = look.stageCover;
      cover.style.display = 'block';
    } else {
      cover.style.display = 'none';
    }
  }

  function renderFrame() {
    rafId = 0;
    if (!track || !Array.isArray(track.lines) || track.lines.length === 0) return;

    const pos = currentPosition();
    const lines = track.lines;
    let idx = -1;
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].startTime <= pos) idx = i;
      else break;
    }

    if (idx !== lastLineIndex) {
      lastLineIndex = idx;
      lineEl.innerHTML = '';
      if (idx >= 0) {
        for (const w of lines[idx].words) {
          const span = document.createElement('span');
          span.className = 'word';
          span.textContent = w.text;
          lineEl.appendChild(span);
        }
        nextEl.textContent = lines[idx + 1]?.fullText || '';
      } else {
        nextEl.textContent = lines[0]?.fullText || '';
      }
    }

    if (idx >= 0) {
      const words = lines[idx].words;
      const nodes = lineEl.children;
      for (let i = 0; i < words.length && i < nodes.length; i++) {
        const w = words[i];
        nodes[i].className = pos >= w.endTime ? 'word done'
          : pos >= w.startTime ? 'word active' : 'word';
      }
    }

    const baseGlow = ((look.settings?.glow ?? 65) / 100) * 20;
    const pulse = baseGlow * (1 + bass * 0.9);
    document.documentElement.style.setProperty('--glow', `${pulse.toFixed(1)}px`);
    if (cover.style.display === 'block') {
      cover.style.transform = `scale(${(1 + bass * 0.08).toFixed(3)})`;
    }

    if (clock.animate && clock.speed > 0) {
      rafId = requestAnimationFrame(renderFrame);
    }
  }

  function schedule() {
    if (!rafId) rafId = requestAnimationFrame(renderFrame);
  }

  function stop() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  window.OffscriptStage = {
    apply(nextTrack, nextLook, nextClock, revision) {
      if (nextTrack) {
        track = nextTrack;
        lastLineIndex = -2;
      }
      if (nextLook) {
        look = nextLook;
        applyLook();
      }
      if (nextClock) {
        clock = nextClock;
        clockReceivedAt = performance.now();
      }
      stop();
      renderFrame();
      requestAnimationFrame(() => {
        readyRevision = revision;
      });
    },
    setClock(nextClock) {
      clock = nextClock;
      clockReceivedAt = performance.now();
      stop();
      renderFrame();
      if (clock.animate && clock.speed > 0) schedule();
    },
    setAudio(_seed, _power, nextBass) {
      bass = Math.max(0, Math.min(1, Number(nextBass) || 0));
    },
    state() {
      return { ready: readyRevision, error: null };
    }
  };
})();
