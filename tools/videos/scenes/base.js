// Shared deterministic helpers for Huntworks scene videos. No rAF/setTimeout:
// everything is a pure function of renderAtTime(seconds).
window.HW = (function () {
  const W = 1920, H = 1080;

  function web(canvas, seed) {
    let s = seed || 42;
    const rnd = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
    const N = 26, nodes = [];
    for (let i = 0; i < N; i++) nodes.push({ x: rnd() * W, y: rnd() * H, vx: (rnd() - .5) * 26, vy: (rnd() - .5) * 26 });
    const cx = canvas.getContext('2d');
    return function (t) {
      cx.clearRect(0, 0, W, H);
      const px = nodes.map(n => [(((n.x + n.vx * t) % W) + W) % W, (((n.y + n.vy * t) % H) + H) % H]);
      cx.lineWidth = 1;
      for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) {
        const dx = px[i][0] - px[j][0], dy = px[i][1] - px[j][1], d = Math.hypot(dx, dy);
        if (d < 260) {
          cx.strokeStyle = 'rgba(56,189,248,' + (0.16 * (1 - d / 260)).toFixed(3) + ')';
          cx.beginPath(); cx.moveTo(px[i][0], px[i][1]); cx.lineTo(px[j][0], px[j][1]); cx.stroke();
        }
      }
      for (const [x, y] of px) { cx.fillStyle = 'rgba(56,189,248,.5)'; cx.beginPath(); cx.arc(x, y, 3, 0, 7); cx.fill(); }
    };
  }

  const c01 = x => Math.max(0, Math.min(1, x));
  const ease = x => { x = c01(x); return 1 - Math.pow(1 - x, 3); };
  const seg = (t, a, b) => c01((t - a) / (b - a));
  // fade in over [a,b], hold, fade out over [c,d]
  const fade = (t, a, b, c, d) => ease(seg(t, a, b)) * (1 - ease(seg(t, c, d)));
  const type = (t, start, cps, text) => text.slice(0, Math.max(0, Math.floor((t - start) * cps)));
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

  function set(el, o, dy) {
    el.style.opacity = o;
    el.style.transform = 'translateY(' + ((1 - o) * (dy === undefined ? 26 : dy)) + 'px)';
  }
  // typewriter into a .box; `end` is when typing finishes (caret disappears, box goes 'done')
  function fill(el, txt, t, start, end) {
    if (!txt) { el.textContent = ''; el.className = el.className.replace(/ ?(typed|done)/g, ''); return; }
    el.innerHTML = esc(txt) + (t < end ? '<span class="caret">▍</span>' : '');
    el.className = 'box ' + (t < end ? 'typed' : 'done');
  }
  // status pill lighting up at `at` in colour `col`, with a short pop
  function pill(el, t, at, col) {
    const on = t >= at;
    el.classList.toggle('on', on);
    el.style.borderColor = on ? col : 'var(--border)';
    el.style.boxShadow = on ? '0 0 24px color-mix(in srgb, ' + col + ' 30%, transparent)' : 'none';
    el.style.color = on ? col : 'var(--muted)';
    el.style.transform = 'scale(' + (on ? 1 + 0.04 * Math.max(0, 1 - (t - at) * 2) : 1) + ')';
  }
  // expanding sonar ring element, period p seconds
  function ring(el, t, size, grow, period, maxOp, startAt) {
    if (t < (startAt || 0)) { el.style.opacity = '0'; return; }
    const p = ((t - (startAt || 0)) % period) / period;
    el.style.width = el.style.height = (size + p * grow) + 'px';
    el.style.opacity = String(maxOp * (1 - p));
  }

  return { W, H, web, c01, ease, seg, fade, type, $, esc, set, fill, pill, ring };
})();