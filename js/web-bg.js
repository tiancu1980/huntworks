// Huntworks animated signal web — shared background for every page.
// Approved design: docs/superpowers/specs/2026-12-06-motion-videos-design.md (Design 1).
// Nodes drift, links form/dissolve, signal pulses travel edges, red alerts ripple,
// and the cursor disperses the web (hunter field). Silent, pointer-transparent.
(() => {
  if (window.WebBG) return;

  // the web always rides the user's chosen accent color, in every theme
  function accentRGB() {
    const v = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim();
    const m = /^#?([0-9a-f]{6})$/i.exec(v);
    if (!m) return '56,189,248';
    const n = parseInt(m[1], 16);
    return `${(n >> 16) & 255},${(n >> 8) & 255},${n & 255}`;
  }

  function mount(opts) {
    opts = opts || window.WEBBG_OPTS || {};
    const N = opts.n || 70, LINK = opts.link || 170, FIELD = 150, PUSH = 90;

    const cv = document.createElement('canvas');
    cv.className = 'webbg';
    document.body.prepend(cv);
    const cx = cv.getContext('2d');
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let W, H, nodes = [], pulses = [], alerts = [], mouse = null;

    function size() {
      W = cv.width = innerWidth * devicePixelRatio;
      H = cv.height = innerHeight * devicePixelRatio;
      cv.style.width = innerWidth + 'px'; cv.style.height = innerHeight + 'px';
      cx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
    }
    size(); addEventListener('resize', size);

    for (let i = 0; i < N; i++) {
      nodes.push({
        x: Math.random() * innerWidth, y: Math.random() * innerHeight,
        a: Math.random() * Math.PI * 2,
        sp: 10 + Math.random() * 14,
        r: 1.4 + Math.random() * 1.4,
        w: Math.random() * Math.PI * 2, dx: 0, dy: 0
      });
    }

    const themeCol = accentRGB;
    new MutationObserver(() => { if (reduce) draw(0); })
      .observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-accent'] });

    addEventListener('mousemove', e => { mouse = { x: e.clientX, y: e.clientY }; });
    addEventListener('mouseleave', () => { mouse = null; });
    addEventListener('mouseout', e => { if (!e.relatedTarget) mouse = null; });

    let last = performance.now(), pulseTimer = 0.4, alertTimer = 3;

    function draw(dt) {
      const t = performance.now() / 1000;
      cx.clearRect(0, 0, innerWidth, innerHeight);
      const col = themeCol();

      for (const n of nodes) {
        n.a += Math.sin(t * 0.13 + n.w) * 0.012;
        n.x += Math.cos(n.a) * n.sp * dt;
        n.y += Math.sin(n.a) * n.sp * dt;
        if (n.x < -20) n.x = innerWidth + 20; if (n.x > innerWidth + 20) n.x = -20;
        if (n.y < -20) n.y = innerHeight + 20; if (n.y > innerHeight + 20) n.y = -20;
      }

      // eased repulsion offsets — nodes flee the cursor, then heal back
      for (const n of nodes) {
        let tx = 0, ty = 0;
        if (mouse) {
          const rx = n.x - mouse.x, ry = n.y - mouse.y, rd = Math.hypot(rx, ry);
          if (rd < FIELD && rd > 0.001) { const f = 1 - rd / FIELD; tx = rx / rd * f * PUSH; ty = ry / rd * f * PUSH; }
        }
        const k = Math.min(1, dt * 8);
        n.dx += (tx - n.dx) * k;
        n.dy += (ty - n.dy) * k;
      }

      cx.lineWidth = 1;
      for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) {
        const dx = (nodes[i].x + nodes[i].dx) - (nodes[j].x + nodes[j].dx);
        const dy = (nodes[i].y + nodes[i].dy) - (nodes[j].y + nodes[j].dy);
        const d = Math.hypot(dx, dy);
        if (d < LINK) {
          const o = (1 - d / LINK);
          cx.strokeStyle = `rgba(${col},${(o * 0.34).toFixed(3)})`;
          cx.beginPath(); cx.moveTo(nodes[i].x + nodes[i].dx, nodes[i].y + nodes[i].dy);
          cx.lineTo(nodes[j].x + nodes[j].dx, nodes[j].y + nodes[j].dy); cx.stroke();
        }
      }

      pulseTimer -= dt;
      if (pulseTimer <= 0 && !reduce) {
        pulseTimer = 0.8 + Math.random() * 1.4;
        const i = Math.floor(Math.random() * N);
        let best = -1, bd = LINK;
        for (let j = 0; j < N; j++) { if (j !== i) { const d = Math.hypot(nodes[i].x - nodes[j].x, nodes[i].y - nodes[j].y); if (d < bd) { bd = d; best = j; } } }
        if (best >= 0) pulses.push({ a: nodes[i], b: nodes[best], p: 0 });
      }
      pulses = pulses.filter(p => (p.p += dt * 0.7) < 1);
      for (const p of pulses) {
        const ax = p.a.x + p.a.dx, ay = p.a.y + p.a.dy, bx = p.b.x + p.b.dx, by = p.b.y + p.b.dy;
        const x = ax + (bx - ax) * p.p, y = ay + (by - ay) * p.p;
        const fade = Math.sin(p.p * Math.PI);
        cx.fillStyle = `rgba(${col},${(0.85 * fade).toFixed(3)})`;
        cx.beginPath(); cx.arc(x, y, 2.4, 0, 7); cx.fill();
      }

      // alert events: a node flashes red and ripples — an attack landing in the web
      alertTimer -= dt;
      if (alertTimer <= 0 && !reduce) {
        alertTimer = 1 + Math.random() * 1.5;
        alerts.push({ n: nodes[Math.floor(Math.random() * N)], p: 0 });
      }
      alerts = alerts.filter(a => (a.p += dt * 0.55) < 1);
      for (const a of alerts) {
        const fade = 1 - a.p, ax = a.n.x + a.n.dx, ay = a.n.y + a.n.dy;
        cx.strokeStyle = `rgba(248,81,73,${(0.7 * fade).toFixed(3)})`;
        cx.lineWidth = 1.2;
        cx.beginPath(); cx.arc(ax, ay, 4 + a.p * 46, 0, 7); cx.stroke();
        cx.fillStyle = `rgba(248,81,73,${(0.95 * fade).toFixed(3)})`;
        cx.beginPath(); cx.arc(ax, ay, 2.6, 0, 7); cx.fill();
      }

      for (const n of nodes) {
        const alerted = alerts.some(a => a.n === n && a.p < 0.5);
        cx.fillStyle = alerted ? 'rgba(248,81,73,0.95)' : `rgba(${col},0.8)`;
        cx.beginPath(); cx.arc(n.x + n.dx, n.y + n.dy, n.r, 0, 7); cx.fill();
      }
    }

    function frame(now) {
      const dt = reduce ? 0 : Math.min(0.05, (now - last) / 1000); last = now;
      draw(dt);
      requestAnimationFrame(frame);
    }
    if (reduce) draw(0); else requestAnimationFrame(frame);
  }

  window.WebBG = { mount };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => mount());
  else mount();
})();