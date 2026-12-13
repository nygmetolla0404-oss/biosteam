/* BIOSTEAM LAB — «Цифрлық микроскоп»: focus, mark structures, detect plasmolysis problem */
(function () {
  const BS = window.BS, T = window.THREE, K3 = BS.K3, I = BS.icon;
  const css = `
  .mic-eye{position:absolute;right:16px;top:16px;width:min(48%,430px);aspect-ratio:1;z-index:2}
  .mic-eye canvas{position:absolute!important;inset:0;width:100%;height:100%;border-radius:50%;box-shadow:0 0 0 10px #111a24,0 0 0 13px #2b3a4a,0 20px 50px rgba(0,0,0,.35);cursor:crosshair;background:#000}
  .mic-eye .lb{position:absolute;left:50%;bottom:-34px;transform:translateX(-50%);background:rgba(13,34,56,.88);color:#fff;font-size:12px;font-weight:600;padding:5px 12px;border-radius:999px;white-space:nowrap}
  .mic-sharp{position:absolute;left:14px;bottom:14px;z-index:2;min-width:220px;padding:10px 14px}
  .mic-tg{display:flex;flex-wrap:wrap;gap:6px}
  .mic-tg button{border:1.5px solid var(--line2);background:#fff;border-radius:10px;padding:6px 10px;font:600 12.5px var(--fb);cursor:pointer;color:var(--ink2)}
  .mic-tg button.on{border-color:var(--acc2);background:#eef3ff;color:var(--ink)}
  .mic-tg button.ok{border-color:#9bdcb3;background:#e9f8ef;color:#17803f}
  .mic-slot{display:flex;flex-direction:column;gap:5px;margin:8px 0}
  .mic-slot>b{font-size:12px;color:var(--mute)}
  .mic-slot select{padding:8px 10px;border-radius:10px;border:1px solid var(--line2);font-size:13px}`;
  const SLIDES = [
    ['onion', 'Пияз эпидермисі'], ['elodea', 'Элодея жапырағы'], ['stoma', 'Лептесік (устьица)'],
    ['blood', 'Қан жағындысы'], ['pond', 'Тоған суы'], ['mold', 'Зең мицелийі']
  ];
  const TARGETS = [
    { s: 'onion', t: 'nucleus', n: 'Ядро' }, { s: 'onion', t: 'wall', n: 'Жасуша қабырғасы' }, { s: 'elodea', t: 'chloro', n: 'Хлоропласт' },
    { s: 'stoma', t: 'stoma', n: 'Лептесік саңылауы' }, { s: 'blood', t: 'wbc', n: 'Лейкоцит' }, { s: 'pond', t: 'para', n: 'Инфузория-кебісше' }, { s: 'mold', t: 'sporang', n: 'Спорангий' }
  ];
  const SLIDE_COL = { onion: 0xe8c87a, elodea: 0x6cc36b, stoma: 0x9fd58a, blood: 0xe06a7a, pond: 0x9ad3d8, mold: 0x8a8f9a };
  function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const segDist = (px, py, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay; const l = dx * dx + dy * dy || 1; let t = ((px - ax) * dx + (py - ay) * dy) / l; t = Math.max(0, Math.min(1, t)); return Math.hypot(px - ax - t * dx, py - ay - t * dy); };

  /* ---------- specimen generators (world units 0..1000) ---------- */
  function genOnion(salt) {
    const r = rng(salt ? 77 : 11), cells = []; let y = 30;
    while (y < 980) {
      const h = 46 + r() * 14; let x = -r() * 120;
      while (x < 1000) { const w = 150 + r() * 120; const cx = x + w / 2, cy = y + h / 2;
        const c = { x: cx, y: cy, w, h, nx: cx + (r() - .5) * w * .6, ny: cy + (r() - .5) * h * .35, plasmo: salt && r() < .72, sh: .55 + r() * .2, ph: r() * 6 };
        if (c.plasmo) { c.nx = cx + (r() - .5) * w * .2; c.ny = cy; } cells.push(c); x += w; }
      y += h;
    }
    return { cells };
  }
  function genElodea() {
    const r = rng(23), cells = []; let y = 20;
    while (y < 990) { const h = 50 + r() * 12; let x = -r() * 100; while (x < 1000) { const w = 120 + r() * 70; const ch = []; const n = 14 + (r() * 8 | 0); for (let i = 0; i < n; i++) ch.push({ p: i / n + r() * .03, o: 5 + r() * 4 }); cells.push({ x: x + w / 2, y: y + h / 2, w, h, ch, sp: .025 + r() * .02 }); x += w; } y += h; }
    return { cells };
  }
  function genStoma() {
    const r = rng(31), st = [], lines = [];
    for (let i = 0; i < 46; i++) st.push({ x: 40 + r() * 920, y: 40 + r() * 920, a: r() * Math.PI, open: .5 + r() * .5 });
    for (let k = 0; k < 2; k++) for (let i = -1; i < 14; i++) { const pts = []; for (let j = 0; j <= 40; j++) { const t = j / 40 * 1050 - 25; const base = i * 78 + 20; pts.push(k ? [base + Math.sin(t * .09 + i) * 9 + Math.sin(t * .23) * 4, t] : [t, base + Math.sin(t * .08 + i * 2) * 10 + Math.sin(t * .21 + i) * 4]); } lines.push(pts); }
    return { st, lines };
  }
  function genBlood() {
    const r = rng(41), rbc = [], wbc = [], plt = [], G = {};
    for (let i = 0; i < 9; i++) wbc.push({ x: 60 + r() * 880, y: 60 + r() * 880, r: 13 + r() * 4, l: 2 + (r() * 3 | 0), a: r() * 6 });
    for (let i = 0; i < 9000 && rbc.length < 2600; i++) { const x = r() * 1000, y = r() * 1000; if (wbc.some(w => Math.hypot(w.x - x, w.y - y) < 22)) continue; const gx = x / 13 | 0, gy = y / 13 | 0; let bad = false; for (let a = -1; a <= 1 && !bad; a++) for (let b = -1; b <= 1 && !bad; b++) { const q = G[(gx + a) + ',' + (gy + b)]; if (q && Math.hypot(q.x - x, q.y - y) < 13) bad = true; } if (bad) continue; const c = { x, y, r: 6.2 + r() * 1.2 }; G[gx + ',' + gy] = c; rbc.push(c); }
    for (let i = 0; i < 50; i++) plt.push({ x: r() * 1000, y: r() * 1000, r: 1.8 + r() });
    return { rbc, wbc, plt };
  }
  function genPond() {
    const r = rng(53), para = [], eug = [], alga = [], deb = [];
    for (let i = 0; i < 18; i++) para.push({ x: r() * 1000, y: r() * 1000, a: r() * 6, v: 22 + r() * 18, w: .5 + r() });
    for (let i = 0; i < 20; i++) eug.push({ x: r() * 1000, y: r() * 1000, a: r() * 6, v: 14 + r() * 10, w: 1 + r() });
    for (let i = 0; i < 12; i++) { const x = r() * 1000, y = r() * 1000, a = r() * 6, n = 6 + (r() * 8 | 0); alga.push({ x, y, a, n }); }
    for (let i = 0; i < 160; i++) deb.push({ x: r() * 1000, y: r() * 1000, r: 1 + r() * 5, c: r() });
    return { para, eug, alga, deb };
  }
  function genMold() {
    const r = rng(67), hy = [], sp = [], spores = [];
    for (let k = 0; k < 9; k++) { let x = r() * 1000, y = r() * 1000, a = r() * 6; const grow = (x, y, a, len, d) => { const pts = [[x, y]]; for (let i = 0; i < len; i++) { a += (r() - .5) * .5; x += Math.cos(a) * 14; y += Math.sin(a) * 14; pts.push([x, y]); if (d < 3 && r() < .12) grow(x, y, a + (r() < .5 ? 1 : -1) * (.6 + r() * .6), len * .6 | 0, d + 1); if (r() < .035) sp.push({ x: x + Math.cos(a + 1.5) * 34, y: y + Math.sin(a + 1.5) * 34, bx: x, by: y, r: 9 + r() * 5 }); } hy.push(pts); }; grow(x, y, a, 40, 0); }
    for (let i = 0; i < 160; i++) spores.push({ x: r() * 1000, y: r() * 1000 });
    return { hy, sp, spores };
  }

  BS.lab.register('microscope', (function () {
    let st, raf, root, side, eyeCv, eyeCtx, off, offCtx, timers = [], styleEl, state;
    const S = {};
    function specimen() {
      const k = state.slide + (state.slide === 'onion' && state.salt ? '_s' : '');
      if (!S[k]) S[k] = state.slide === 'onion' ? genOnion(state.salt) : state.slide === 'elodea' ? genElodea() : state.slide === 'stoma' ? genStoma() : state.slide === 'blood' ? genBlood() : state.slide === 'pond' ? genPond() : genMold();
      return S[k];
    }
    const viewDiam = () => ({ 40: 950, 100: 420, 400: 180 })[state.mag];
    function focusErr() { return Math.abs(state.coarse + state.fine * .1 - state.target - ({ 40: 0, 100: 1.2, 400: -.8 })[state.mag]); }
    function blurPx() { return Math.min(16, focusErr() * Math.sqrt(state.mag / 40) * .55); }
    function sharpness() { return Math.max(0, Math.round(100 - blurPx() * 9)); }

    /* --- draw eyepiece --- */
    function draw(t) {
      const W = eyeCv.width, sc = W / viewDiam(); const sp = specimen(); const c = offCtx;
      c.setTransform(1, 0, 0, 1, 0, 0);
      const bgc = { onion: ['#fbf3dc', '#ead8a8'], elodea: ['#f3faee', '#d9ecd0'], stoma: ['#f2f9ea', '#d8ebc8'], blood: ['#fdf1f1', '#f0d6d8'], pond: ['#eef8f8', '#cfe6e8'], mold: ['#f6f4ee', '#e1ddd2'] }[state.slide];
      const g = c.createRadialGradient(W / 2, W / 2, W * .1, W / 2, W / 2, W * .6); g.addColorStop(0, bgc[0]); g.addColorStop(1, bgc[1]); c.fillStyle = g; c.fillRect(0, 0, W, W);
      c.setTransform(sc, 0, 0, sc, W / 2 - state.cx * sc, W / 2 - state.cy * sc);
      const lw = 1 / sc;
      if (state.slide === 'onion') {
        sp.cells.forEach(cl => {
          const x0 = cl.x - cl.w / 2, y0 = cl.y - cl.h / 2;
          c.fillStyle = state.salt ? 'rgba(240,226,190,.55)' : 'rgba(236,206,130,.5)'; c.fillRect(x0, y0, cl.w, cl.h);
          c.strokeStyle = '#a77d2f'; c.lineWidth = Math.max(2.2, 1.6 * lw); c.strokeRect(x0, y0, cl.w, cl.h);
          c.strokeStyle = 'rgba(255,250,230,.6)'; c.lineWidth = Math.max(.8, .6 * lw); c.strokeRect(x0 + 2, y0 + 2, cl.w - 4, cl.h - 4);
          if (cl.plasmo) {
            c.fillStyle = 'rgba(214,160,62,.85)'; c.strokeStyle = '#8f6420'; c.lineWidth = Math.max(1, lw);
            c.beginPath(); const rx = cl.w * cl.sh * .42, ry = cl.h * .3; for (let i = 0; i <= 28; i++) { const a = i / 28 * 6.283; const wob = 1 + Math.sin(a * 3 + cl.ph) * .08; const px = cl.x + Math.cos(a) * rx * wob, py = cl.y + Math.sin(a) * ry * wob; i ? c.lineTo(px, py) : c.moveTo(px, py); } c.fill(); c.stroke();
          } else { c.fillStyle = 'rgba(214,170,80,.35)'; c.fillRect(x0 + 3, y0 + 3, cl.w - 6, cl.h - 6); }
          c.fillStyle = '#7b4f18'; c.beginPath(); c.ellipse(cl.nx, cl.ny, 8, 6.5, 0, 0, 6.283); c.fill();
          c.fillStyle = '#4a2e0c'; c.beginPath(); c.arc(cl.nx + 1.5, cl.ny - 1, 2.2, 0, 6.283); c.fill();
        });
      } else if (state.slide === 'elodea') {
        sp.cells.forEach(cl => {
          const x0 = cl.x - cl.w / 2, y0 = cl.y - cl.h / 2; c.fillStyle = 'rgba(190,230,170,.45)'; c.fillRect(x0, y0, cl.w, cl.h);
          c.strokeStyle = '#4f8f3a'; c.lineWidth = Math.max(2, 1.5 * lw); c.strokeRect(x0, y0, cl.w, cl.h);
          cl.chp = cl.ch.map(ch => { const p = (ch.p + t * cl.sp) % 1; const per = 2 * (cl.w + cl.h) - 8 * ch.o; let d = p * per; const iw = cl.w - 2 * ch.o, ih = cl.h - 2 * ch.o; let x, y; if (d < iw) { x = x0 + ch.o + d; y = y0 + ch.o; } else if ((d -= iw) < ih) { x = x0 + cl.w - ch.o; y = y0 + ch.o + d; } else if ((d -= ih) < iw) { x = x0 + cl.w - ch.o - d; y = y0 + cl.h - ch.o; } else { d -= iw; x = x0 + ch.o; y = y0 + cl.h - ch.o - Math.min(d, ih); } return [x, y]; });
          cl.chp.forEach(([x, y]) => { const gg = c.createRadialGradient(x - 1, y - 1, .5, x, y, 5); gg.addColorStop(0, '#9fe07a'); gg.addColorStop(1, '#2f7d22'); c.fillStyle = gg; c.beginPath(); c.ellipse(x, y, 5, 3.6, 0, 0, 6.283); c.fill(); });
        });
      } else if (state.slide === 'stoma') {
        c.strokeStyle = '#7fae5c'; c.lineWidth = Math.max(1.6, 1.4 * lw); sp.lines.forEach(pts => { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke(); });
        sp.st.forEach(s => {
          c.save(); c.translate(s.x, s.y); c.rotate(s.a);
          c.fillStyle = 'rgba(210,236,190,.9)'; c.beginPath(); c.ellipse(0, 0, 24, 19, 0, 0, 6.283); c.fill();
          [-1, 1].forEach(k => { const gg = c.createLinearGradient(0, k * 12, 0, 0); gg.addColorStop(0, '#4f9a3a'); gg.addColorStop(1, '#8fd36e'); c.fillStyle = gg; c.beginPath(); c.ellipse(0, k * 6.5 * (1 + s.open * .25), 16, 6.5, 0, 0, 6.283); c.fill(); c.strokeStyle = '#2f6a22'; c.lineWidth = Math.max(1, lw); c.stroke();
            for (let i = -2; i <= 2; i++) { c.fillStyle = '#2f7d22'; c.beginPath(); c.arc(i * 5, k * 7 * (1 + s.open * .25), 1.6, 0, 6.283); c.fill(); } });
          c.fillStyle = '#3d4a33'; c.beginPath(); c.ellipse(0, 0, 11, 1.2 + s.open * 2.6, 0, 0, 6.283); c.fill(); c.restore();
        });
      } else if (state.slide === 'blood') {
        sp.rbc.forEach(b => { const gg = c.createRadialGradient(b.x, b.y, b.r * .2, b.x, b.y, b.r); gg.addColorStop(0, '#f6b3b6'); gg.addColorStop(.55, '#e07c84'); gg.addColorStop(1, '#c2525e'); c.fillStyle = gg; c.beginPath(); c.arc(b.x, b.y, b.r, 0, 6.283); c.fill(); });
        sp.wbc.forEach(w => { c.fillStyle = 'rgba(225,215,240,.95)'; c.beginPath(); c.arc(w.x, w.y, w.r, 0, 6.283); c.fill(); c.fillStyle = '#5b3c9e'; for (let i = 0; i < w.l; i++) { const a = w.a + i * 6.283 / w.l; c.beginPath(); c.arc(w.x + Math.cos(a) * w.r * .35, w.y + Math.sin(a) * w.r * .35, w.r * .4, 0, 6.283); c.fill(); } });
        c.fillStyle = '#7d5fb8'; sp.plt.forEach(p => { c.beginPath(); c.arc(p.x, p.y, p.r, 0, 6.283); c.fill(); });
      } else if (state.slide === 'pond') {
        sp.deb.forEach(d => { c.fillStyle = d.c < .5 ? 'rgba(120,110,80,.35)' : 'rgba(90,140,120,.3)'; c.beginPath(); c.arc(d.x, d.y, d.r, 0, 6.283); c.fill(); });
        sp.alga.forEach(a => { c.save(); c.translate(a.x, a.y); c.rotate(a.a); for (let i = 0; i < a.n; i++) { c.fillStyle = 'rgba(150,215,140,.7)'; c.fillRect(i * 22, -6, 21, 12); c.strokeStyle = '#3f8f3a'; c.lineWidth = Math.max(1, lw); c.strokeRect(i * 22, -6, 21, 12); c.beginPath(); for (let k = 0; k <= 10; k++) { const xx = i * 22 + k * 2.1, yy = Math.sin(k * .9 + i) * 4.5; k ? c.lineTo(xx, yy) : c.moveTo(xx, yy); } c.strokeStyle = '#2b7a26'; c.lineWidth = Math.max(1.6, 1.2 * lw); c.stroke(); } c.restore(); });
        const pos = (o) => { const a = o.a + Math.sin(t * .3 * o.w) * 1.2; let x = o.x + Math.cos(o.a) * o.v * t + Math.sin(t * o.w) * 20, y = o.y + Math.sin(o.a) * o.v * t; x = ((x % 1000) + 1000) % 1000; y = ((y % 1000) + 1000) % 1000; return [x, y, a + Math.atan2(Math.sin(o.a), Math.cos(o.a)) * 0]; };
        sp.para.forEach(o => { const [x, y] = pos(o); o.px = x; o.py = y; c.save(); c.translate(x, y); c.rotate(o.a); c.fillStyle = 'rgba(200,210,190,.75)'; c.strokeStyle = '#5c6d55'; c.lineWidth = Math.max(1.2, lw); c.beginPath(); c.ellipse(0, 0, 30, 11, 0, 0, 6.283); c.fill(); c.stroke(); c.fillStyle = 'rgba(110,120,150,.6)'; c.beginPath(); c.ellipse(-2, 1, 7, 4, 0, 0, 6.283); c.fill(); c.strokeStyle = 'rgba(92,109,85,.5)'; for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283; const ww = Math.sin(t * 12 + i) * 2; c.beginPath(); c.moveTo(Math.cos(a) * 30, Math.sin(a) * 11); c.lineTo(Math.cos(a) * (34 + ww), Math.sin(a) * (14 + ww)); c.stroke(); } c.restore(); });
        sp.eug.forEach(o => { const [x, y] = pos(o); o.px = x; o.py = y; c.save(); c.translate(x, y); c.rotate(o.a); const gg = c.createLinearGradient(-20, 0, 20, 0); gg.addColorStop(0, '#3e9a3a'); gg.addColorStop(1, '#8fd46a'); c.fillStyle = gg; c.beginPath(); c.ellipse(0, 0, 20, 6, 0, 0, 6.283); c.fill(); c.fillStyle = '#e03a2a'; c.beginPath(); c.arc(14, -1, 1.8, 0, 6.283); c.fill(); c.strokeStyle = '#3e7a30'; c.lineWidth = Math.max(1, lw * .8); c.beginPath(); c.moveTo(20, 0); for (let k = 0; k < 10; k++) c.lineTo(22 + k * 3, Math.sin(t * 14 + k) * 3); c.stroke(); c.restore(); });
      } else if (state.slide === 'mold') {
        c.fillStyle = 'rgba(80,80,90,.4)'; sp.spores.forEach(s => { c.beginPath(); c.arc(s.x, s.y, 2, 0, 6.283); c.fill(); });
        c.strokeStyle = 'rgba(170,175,160,.9)'; c.lineWidth = Math.max(2.4, 1.2 * lw); c.lineCap = 'round'; sp.hy.forEach(pts => { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke(); });
        c.strokeStyle = 'rgba(110,112,105,.9)'; c.lineWidth = Math.max(1.4, lw); sp.hy.forEach(pts => { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke(); });
        sp.sp.forEach(s => { c.strokeStyle = '#8c8f86'; c.lineWidth = Math.max(1.6, lw); c.beginPath(); c.moveTo(s.bx, s.by); c.lineTo(s.x, s.y); c.stroke(); const gg = c.createRadialGradient(s.x - 3, s.y - 3, 1, s.x, s.y, s.r); gg.addColorStop(0, '#6a6d78'); gg.addColorStop(1, '#1d1f26'); c.fillStyle = gg; c.beginPath(); c.arc(s.x, s.y, s.r, 0, 6.283); c.fill(); c.fillStyle = 'rgba(255,255,255,.25)'; for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(s.x + Math.cos(i) * s.r * .55, s.y + Math.sin(i * 1.7) * s.r * .55, 1.2, 0, 6.283); c.fill(); } });
      }
      // marks
      state.marks.filter(m => m.slide === state.slide && (!!m.salt) === (state.slide === 'onion' && !!state.salt)).forEach(m => {
        c.strokeStyle = m.ok ? '#16a34a' : '#e04a4a'; c.lineWidth = 2.5 / sc; c.beginPath(); c.arc(m.x, m.y, 11 / sc + 3, 0, 6.283); c.stroke();
        c.fillStyle = m.ok ? '#16a34a' : '#e04a4a'; c.beginPath(); c.arc(m.x, m.y, 2.5 / sc, 0, 6.283); c.fill();
      });
      // compose: blur + light
      const e = eyeCtx; e.setTransform(1, 0, 0, 1, 0, 0); e.fillStyle = '#000'; e.fillRect(0, 0, W, W);
      e.save(); e.beginPath(); e.arc(W / 2, W / 2, W / 2, 0, 6.283); e.clip();
      const bl = blurPx(); e.filter = bl > .3 ? `blur(${bl.toFixed(1)}px)` : 'none';
      e.drawImage(off, 0, 0); e.filter = 'none';
      const L = state.light; if (L < 45) { e.fillStyle = `rgba(0,0,0,${(45 - L) / 50})`; e.fillRect(0, 0, W, W); } else if (L > 80) { e.fillStyle = `rgba(255,255,250,${(L - 80) / 26})`; e.fillRect(0, 0, W, W); }
      const vg = e.createRadialGradient(W / 2, W / 2, W * .36, W / 2, W / 2, W / 2); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.55)'); e.fillStyle = vg; e.fillRect(0, 0, W, W);
      // scale bar
      const um = { 40: 100, 100: 50, 400: 20 }[state.mag]; const umPerUnit = { 40: 1, 100: 1, 400: 1 }[state.mag] * .5; const len = um / umPerUnit * sc;
      e.strokeStyle = 'rgba(20,30,40,.8)'; e.lineWidth = 3; e.beginPath(); e.moveTo(W * .5 - len / 2, W * .88); e.lineTo(W * .5 + len / 2, W * .88); e.stroke(); e.fillStyle = 'rgba(20,30,40,.85)'; e.font = `600 ${Math.round(W / 30)}px Inter`; e.textAlign = 'center'; e.fillText(um + ' мкм', W / 2, W * .86);
      e.restore();
    }

    /* --- hit testing in world coords --- */
    function hit(type, x, y) {
      const sp = specimen(); const sc = eyeCv.width / viewDiam(); const tol = Math.max(5, 12 / sc);
      if (state.slide === 'onion') {
        const cl = sp.cells.find(c => Math.abs(x - c.x) <= c.w / 2 + tol * .5 && Math.abs(y - c.y) <= c.h / 2 + tol * .5); if (!cl) return null;
        const dWall = Math.min(Math.abs(x - (cl.x - cl.w / 2)), Math.abs(x - (cl.x + cl.w / 2)), Math.abs(y - (cl.y - cl.h / 2)), Math.abs(y - (cl.y + cl.h / 2)));
        const dN = Math.hypot(x - cl.nx, y - cl.ny);
        if (type === 'nucleus') return dN < Math.max(11, tol) ? { cl } : false;
        if (type === 'wall') return dWall < Math.max(5, tol * .7) ? { cl } : false;
        if (type === 'cell') return Math.abs(x - cl.x) <= cl.w / 2 && Math.abs(y - cl.y) <= cl.h / 2 ? { cl } : null;
      }
      if (state.slide === 'elodea' && type === 'chloro') { for (const cl of sp.cells) if (cl.chp) for (const p of cl.chp) if (Math.hypot(p[0] - x, p[1] - y) < Math.max(7, tol)) return {}; return false; }
      if (state.slide === 'stoma' && type === 'stoma') return sp.st.some(s => Math.hypot(s.x - x, s.y - y) < Math.max(9, tol)) ? {} : false;
      if (state.slide === 'blood' && type === 'wbc') return sp.wbc.some(w => Math.hypot(w.x - x, w.y - y) < w.r + tol * .4) ? {} : false;
      if (state.slide === 'pond' && type === 'para') return sp.para.some(o => Math.hypot(o.px - x, o.py - y) < 30 + tol * .4) ? {} : false;
      if (state.slide === 'mold' && type === 'sporang') return sp.sp.some(s => Math.hypot(s.x - x, s.y - y) < s.r + tol * .5) ? {} : false;
      return false;
    }

    /* --- UI --- */
    function stepsHtml() { return ['1 · Фокус', '2 · Құрылымдар', '3 · Мәселе'].map((s, i) => `<i class="${i === state.step ? 'on' : i < state.step ? 'ok' : ''}">${s}</i>`).join(''); }
    const go = el => BS.goHi && BS.goHi(root, el);
    function renderTask() {
      const box = side.querySelector('.mic-task'); side.querySelector('.steps').innerHTML = stepsHtml();
      if (state.step === 0) {
        box.innerHTML = `<h4>${I('target')} 1-қадам: Анық кескін</h4><p class="small">Объективті <b>10×</b> қой, винттермен фокусты түзет.</p><div class="note small">Мақсат: анықтық ≥ 92%, жарық 45–80%.</div>`;
        go(state.mag < 100 ? '.mag-h' : '.ctls');
      } else if (state.step === 1) {
        const n = state.found.length;
        box.innerHTML = `<h4>${I('search')} 2-қадам: Құрылымды тауып белгіле</h4><p class="small">Тізімнен құрылымды таңда да, окулярда оны бас. Кемінде <b>5</b> тап.</p>
          <div class="mic-tg">${TARGETS.map((tg, i) => `<button data-t="${i}" class="${state.found.includes(i) ? 'ok' : state.sel === i ? 'on' : ''}">${state.found.includes(i) ? '✓ ' : ''}${tg.n}</button>`).join('')}</div>
          <div class="row small" style="margin-top:10px"><span>Табылды: <b>${n}</b>/5</span><span class="sp"></span><span class="mute">Қате басу: ${state.miss}</span></div>
          ${n >= 5 ? `<button class="btn sm" data-a="to3" style="margin-top:10px">${I('next')} 3-қадамға өту</button>` : `<span class="bs-hint">Келесі қадам ашылуы үшін тағы ${5 - n} құрылым тап.</span>`}`;
        box.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { const i = +b.dataset.t; if (state.found.includes(i)) return; state.sel = i; const tg = TARGETS[i]; if (state.slide !== tg.s) setSlide(tg.s); renderTask(); });
        go(n >= 5 ? box.querySelector('[data-a=to3]') : state.sel == null ? box.querySelector('.mic-tg') : root.querySelector('.mic-eye'));
        const b3 = box.querySelector('[data-a=to3]'); if (b3) b3.onclick = () => { state.step = 2; setSlide('onion'); state.salt = false; syncSalt(); renderTask(); BS.guide.say('microscope_s3'); };
      } else {
        const mk = state.marks.filter(m => m.salt && m.kind === 'plasmo'); const tp = mk.filter(m => m.ok).length;
        box.innerHTML = `<h4>${I('bulb')} 3-қадам: Мәселені анықта</h4><p class="small">Ерітіндіні <b>5% NaCl</b> қой. Цитоплазмасы қабырғадан ажыраған жасушаларды бас, сосын үш жолды толтыр.</p>
          <div class="row small"><span>Белгіленді: <b>${mk.length}</b></span><span>Көру өрісінде жасуша: <b>${visibleCells().length}</b></span></div>
          <div class="mic-slot"><b>Бақылау</b><select data-s="obs"><option value="">— таңда —</option><option value="a">Тұзды ерітіндіде цитоплазма сығылып, жасуша қабырғасынан ажырады</option><option value="b">Тұзды ерітіндіде жасушалар ісініп, жарылды</option><option value="c">Екі препаратта айырмашылық жоқ</option></select></div>
          <div class="mic-slot"><b>Себебі (түсіндіру)</b><select data-s="why"><option value="">— таңда —</option><option value="a">Осмос: су жасушадан концентрациясы жоғары сыртқы ерітіндіге шықты</option><option value="b">Тұз жасуша ядросын бұзды</option><option value="c">Жарық тым күшті болды</option></select></div>
          <div class="mic-slot"><b>Биологиялық мәселе</b><select data-s="prob"><option value="">— таңда —</option><option value="a">Топырақтың тұздануы өсімдік тамыр жасушаларын сусыздандырып, өнімді азайтады</option><option value="b">Пияз тұзды жақсы көреді</option><option value="c">Микроскоп препаратты бояйды</option></select></div>
          <label class="f">Өз зерттеу сұрағың (міндетті емес)</label><input class="inp" data-s="q" placeholder="Мысалы: NaCl концентрациясы плазмолиз үлесіне қалай әсер етеді?">
          <button class="btn g" data-a="fin" style="margin-top:10px">${I('check')} Қорытындыны тексеру</button>`;
        box.querySelectorAll('select,input').forEach(s => { s.value = state.ans[s.dataset.s] || ''; s.onchange = s.oninput = () => state.ans[s.dataset.s] = s.value; });
        box.querySelector('[data-a=fin]').onclick = finish;
        go(!state.salt ? root.querySelector('.mic-salt') : mk.length < 3 ? root.querySelector('.mic-eye') : box.querySelector('[data-a=fin]'));
      }
    }
    function visibleCells() { const sp = specimen(); if (state.slide !== 'onion') return []; const R = viewDiam() / 2; return sp.cells.filter(c => Math.hypot(c.x - state.cx, c.y - state.cy) < R); }
    function finish() {
      if (!state.salt) { BS.toast('Алдымен «5% NaCl» препаратын қойып, плазмолизді белгіле'); return; }
      const mk = state.marks.filter(m => m.salt && m.kind === 'plasmo'); const tp = mk.filter(m => m.ok).length, fp = mk.length - tp;
      if (tp < 6) { BS.toast('Плазмолизге ұшыраған кемінде 6 жасушаны белгіле'); return; }
      const prec = tp / Math.max(1, mk.length);
      const builder = (state.ans.obs === 'a') + (state.ans.why === 'a') + (state.ans.prob === 'a');
      const A = 20, B = 40 * Math.max(0, state.found.length / 5 - state.miss * .04), C = 40 * (prec * .45 + builder / 3 * .55);
      const score = Math.round(Math.min(100, A + Math.min(40, B) + C));
      const vis = visibleCells(); const pl = vis.filter(c => c.plasmo).length;
      BS.labDone(side, 'microscope', score, `Плазмолиз: белгілеу дәлдігі ${Math.round(prec * 100)}%, көру өрісіндегі плазмолиз үлесі ≈ ${vis.length ? Math.round(pl / vis.length * 100) : 0}%. Қорытынды: ${builder}/3 дұрыс.`);
    }
    function syncSalt() { const s = side.querySelector('.mic-salt'); if (s) { s.style.display = state.slide === 'onion' ? '' : 'none'; s.querySelector('.seg').set(state.salt ? 'salt' : 'water'); } }
    function setSlide(id) { state.slide = id; state.target = 30 + ((id.charCodeAt(0) * 37 + id.length * 13) % 40); state.cx = 500; state.cy = 500; side.querySelector('.mic-slides').set(id); syncSalt(); if (st && st.slideMesh) st.slideMesh.material.color.setHex(SLIDE_COL[id]); }

    function build3D(host) {
      st = K3.stage(host, { cam: [-1.75, 1.95, 2.55], target: [0.62, 1.22, -.05], ground: false, shadowSize: 4, orbit: { minDist: 1.2, maxDist: 6, maxPolar: 1.45 }, exposure: 1.0 });
      const sc = st.scene; sc.background = new T.Color(0xdfe9f0);
      const room = K3.labRoom(12, 9); room.position.set(0, 0, -1.2); sc.add(room);
      // bench: dark epoxy top + white cabinets
      const top = K3.mesh(K3.rb(3.4, .07, 1.3, .03), K3.mat(0x22303e, { roughness: .25, clearcoat: 1, clearcoatRoughness: .1 }), 0, .9, 0, sc);
      K3.mesh(K3.rb(3.3, .86, 1.2, .03), K3.mat(0xf1f5f8, { roughness: .5 }), 0, .43, 0, sc);
      for (let i = -1; i <= 1; i++) { K3.mesh(K3.rb(1.02, .78, .02, .01), K3.mat(0xffffff, { roughness: .35 }), i * 1.08, .45, .61, sc); K3.mesh(K3.rb(.3, .03, .03, .012), K3.metal(), i * 1.08, .78, .63, sc); }
      const mic = K3.microscope(2.2, 0x0ea5b7); mic.position.set(0, .935, 0); mic.rotation.y = -.25; sc.add(mic); st.mic = mic;
      st.slideMesh = mic.children.find(c => c.geometry && c.geometry.type === 'BoxGeometry' && c.position.y > .23 && c.position.y < .24);
      if (st.slideMesh) { st.slideMesh.material = K3.mat(SLIDE_COL[state.slide], { transparent: true, opacity: .85 }); }
      // light beam
      const beam = new T.Mesh(new T.CylinderGeometry(.012, .03, .15, 24, 1, true), new T.MeshBasicMaterial({ color: 0xfff3c4, transparent: true, opacity: .35, depthWrite: false, blending: T.AdditiveBlending })); beam.position.set(0, .145, .03); mic.add(beam); st.beam = beam;
      // slide box with coloured slides
      const box = K3.mesh(K3.rb(.42, .06, .3, .015), K3.mat(0x2563eb, { clearcoat: 1 }), .95, .965, .1, sc);
      SLIDES.forEach((s, i) => { const sl = K3.mesh(new T.BoxGeometry(.05, .012, .26), K3.glass(0xffffff, { opacity: .55 }), .78 + i * .065, 1.0, .1, sc); K3.mesh(new T.BoxGeometry(.045, .013, .05), K3.mat(SLIDE_COL[s[0]]), .78 + i * .065, 1.001, .03, sc); });
      // flasks, tubes, lamp, notebook
      const f1 = K3.flask(0x6ecbe0, .45); f1.position.set(-1.1, .935, -.15); f1.scale.setScalar(1.6); sc.add(f1);
      const f2 = K3.flask(0xe0458b, .35); f2.position.set(-1.35, .935, .2); f2.scale.setScalar(1.2); sc.add(f2);
      const rack = K3.mesh(K3.rb(.5, .05, .12, .01), K3.mat(0xf2f5f7), -.75, 1.06, -.35, sc);
      [0xf2c94c, 0x22a35a, 0x2563eb, 0xe04a4a].forEach((c, i) => { const tb = K3.tube(c, .22); tb.position.set(-.93 + i * .12, 1.06, -.35); sc.add(tb); });
      K3.mesh(new T.BoxGeometry(.05, .14, .02), K3.mat(0xf2f5f7), -.98, 1.0, -.35, sc); K3.mesh(new T.BoxGeometry(.05, .14, .02), K3.mat(0xf2f5f7), -.52, 1.0, -.35, sc);
      const lamp = K3.lamp(0xfff2cc); lamp.position.set(1.25, .935, -.4); lamp.scale.setScalar(1.4); lamp.rotation.y = -2.2; sc.add(lamp);
      const nb = K3.mesh(K3.rb(.42, .02, .3, .006), K3.mat(0xffffff, { roughness: .7 }), .55, .945, .42, sc); nb.rotation.y = .2;
      K3.mesh(new T.BoxGeometry(.44, .012, .32), K3.mat(0x0ea5b7), .55, .935, .42, sc).rotation.y = .2;
      const pen = K3.mesh(new T.CylinderGeometry(.008, .008, .26, 8), K3.mat(0x1d4ed8), .7, .96, .35, sc); pen.rotation.z = Math.PI / 2; pen.rotation.y = .6;
      // back shelves with jars
      const shelf = K3.mesh(K3.rb(3.2, .05, .35, .01), K3.mat(0xffffff), 0, 2.0, -1.0, sc);
      for (let i = 0; i < 9; i++) { const j = K3.mesh(new T.CylinderGeometry(.07, .07, .2 + (i % 3) * .05, 24), K3.glass([0xbfe9f0, 0xd9f2c9, 0xffe1b8][i % 3], { opacity: .5 }), -1.4 + i * .35, 2.14, -1.0, sc); K3.mesh(new T.CylinderGeometry(.072, .072, .03, 24), K3.mat([0x0ea5b7, 0x22a35a, 0xf08a24][i % 3]), j.position.x, j.position.y + .11 + (i % 3) * .025, -1.0, sc); }
      const pl = new T.PointLight(0xfff1d6, .6, 4); pl.position.set(1.2, 1.6, -.2); sc.add(pl);
      st.tag('Окулярға қара', mic, .95, 'lite');
      st.onFrame((dt) => {
        const tur = mic.userData.turret; const want = { 40: 0, 100: 2.1, 400: 4.2 }[state.mag]; tur.rotation.y += (want - tur.rotation.y) * Math.min(1, dt * 6);
        mic.userData.knob.rotation.x = (state.coarse + state.fine * .1) * .12;
        mic.userData.stage.position.y = .22 + (state.coarse - 50) * .0004;
        const L = state.light / 100; mic.userData.light.material.emissiveIntensity = .3 + L * 2.2; beam.material.opacity = .08 + L * .45;
      });
      st.onClick(e => { const h = st.pick(e, [mic]); if (h) st.focus([-.35, 1.75, .9], [0, 1.45, 0]); });
    }

    function onEye() {
      let down = null;
      const toWorld = (e) => { const r = eyeCv.getBoundingClientRect(); const px = (e.clientX - r.left) / r.width * eyeCv.width, py = (e.clientY - r.top) / r.height * eyeCv.width; const sc = eyeCv.width / viewDiam(); return [state.cx + (px - eyeCv.width / 2) / sc, state.cy + (py - eyeCv.width / 2) / sc, px, py]; };
      eyeCv.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, cx: state.cx, cy: state.cy, m: 0 }; eyeCv.setPointerCapture(e.pointerId); });
      eyeCv.addEventListener('pointermove', e => { if (!down) return; const r = eyeCv.getBoundingClientRect(); const sc = eyeCv.width / viewDiam() * r.width / eyeCv.width; const dx = e.clientX - down.x, dy = e.clientY - down.y; down.m = Math.abs(dx) + Math.abs(dy); state.cx = BS.clamp(down.cx - dx / sc, 0, 1000); state.cy = BS.clamp(down.cy - dy / sc, 0, 1000); });
      eyeCv.addEventListener('pointerup', e => { const d = down; down = null; if (!d || d.m > 6) return; const [x, y, px, py] = toWorld(e); if (Math.hypot(px - eyeCv.width / 2, py - eyeCv.width / 2) > eyeCv.width / 2) return; clickAt(x, y); });
    }
    function clickAt(x, y) {
      if (state.step === 0) { BS.toast('Алдымен фокусты түзет (1-қадам)'); return; }
      if (sharpness() < 80) { BS.toast('Кескін бұлыңғыр — фокусты түзет'); return; }
      if (state.step === 1) {
        if (state.sel == null) { BS.toast('Алдымен оң жақтан құрылымды таңда'); return; }
        const tg = TARGETS[state.sel]; if (state.slide !== tg.s) { BS.toast('Бұл құрылым үшін басқа препарат керек'); return; }
        const h = hit(tg.t, x, y); const ok = !!h;
        state.marks.push({ slide: state.slide, salt: false, x, y, ok, kind: 'tg' });
        if (ok) { state.found.push(state.sel); state.sel = null; BS.toast(I('check') + ` Дұрыс: ${tg.n}`); } else { state.miss++; BS.toast('Бұл жерде ол құрылым жоқ — тағы байқап көр'); }
        renderTask();
      } else if (state.step === 2) {
        if (state.slide !== 'onion' || !state.salt) { BS.toast('«5% NaCl» пияз препаратын қой'); return; }
        const h = hit('cell', x, y); if (!h) return; const cl = h.cl;
        const ex = state.marks.findIndex(m => m.kind === 'plasmo' && m.cl === cl); if (ex >= 0) { state.marks.splice(ex, 1); renderTask(); return; }
        state.marks.push({ slide: 'onion', salt: true, x: cl.x, y: cl.y, ok: cl.plasmo, kind: 'plasmo', cl }); renderTask();
      }
    }

    return {
      mount(r) {
        root = r; timers = []; state = { step: 0, slide: 'onion', salt: false, mag: 40, coarse: 12, fine: 0, light: 30, target: 50, cx: 500, cy: 500, marks: [], found: [], miss: 0, sel: null, ans: {}, sharpT: 0 };
        styleEl = document.createElement('style'); styleEl.textContent = css; document.head.appendChild(styleEl);
        root.innerHTML = `<div class="lab-grid"><div class="lab-3d"><div class="mic-eye"><canvas width="640" height="640"></canvas><span class="lb">Окуляр · 40×</span></div>
          <div class="ov bl glass mic-sharp"><div class="row small"><b>Анықтық</b><span class="sp"></span><b class="v-sh">0%</b></div><div class="meter" style="margin:5px 0 8px"><i class="m-sh"></i></div><div class="row small"><b>Жарық</b><span class="sp"></span><b class="v-li"></b></div></div></div>
          <aside class="lab-side"><div class="card task"><div class="steps"></div><div class="mic-task"></div></div>
          <div class="card ctlcard"><h4>${I('micro')} Микроскопты басқару</h4><label class="f">Препарат</label><div class="slides-h"></div>
            <div class="mic-salt" style="margin-top:8px"><label class="f">Ерітінді</label></div><label class="f">Объектив</label><div class="mag-h"></div><div class="ctls"></div></div>
          <div class="card folded"><div class="fold-h"><h4 style="margin:0">${I('book')} Анықтама</h4></div><div class="fold-b small" style="margin-top:8px">Жалпы үлкейту = окуляр (10×) × объектив (4×, 10×, 40×). Плазмолиз — гипертониялық ерітіндіде су осмос арқылы жасушадан шығып, протопласт қабырғадан ажырауы. Тұзданған топырақта өсімдіктер дәл осылай «шөлдейді».</div></div></aside></div>`;
        side = root.querySelector('.lab-side'); eyeCv = root.querySelector('.mic-eye canvas'); eyeCtx = eyeCv.getContext('2d');
        off = document.createElement('canvas'); off.width = off.height = 640; offCtx = off.getContext('2d');
        const slides = BS.seg(SLIDES.map(s => [s[0], s[1]]), 'onion', v => { setSlide(v); }); slides.classList.add('mic-slides'); root.querySelector('.slides-h').appendChild(slides);
        const saltSeg = BS.seg([['water', 'Таза су'], ['salt', '5% NaCl']], 'water', v => { state.salt = v === 'salt'; if (state.step === 2) renderTask(); }); root.querySelector('.mic-salt').appendChild(saltSeg);
        root.querySelector('.mag-h').appendChild(BS.seg([['40', '4× (40×)'], ['100', '10× (100×)'], ['400', '40× (400×)']], '40', v => { state.mag = +v; root.querySelector('.mic-eye .lb').textContent = 'Окуляр · ' + v + '×'; if (state.step === 0) renderTask(); }));
        const cs = root.querySelector('.ctls');
        cs.appendChild(BS.ctl('Макровинт (дөрекі фокус)', { min: 0, max: 100, step: 1, value: state.coarse }, v => state.coarse = v));
        cs.appendChild(BS.ctl('Микровинт (нәзік фокус)', { min: -30, max: 30, step: 1, value: 0 }, v => state.fine = v));
        cs.appendChild(BS.ctl('Жарық (диафрагма)', { min: 0, max: 100, step: 1, value: state.light, unit: '%' }, v => state.light = v));
        root.querySelector('.steps') || 0;
        setSlide('onion');
        renderTask(); build3D(root.querySelector('.lab-3d')); onEye();
        const shV = root.querySelector('.v-sh'), shM = root.querySelector('.m-sh'), liV = root.querySelector('.v-li');
        let t0 = performance.now(), lastUi = 0;
        const loop = (now) => {
          raf = requestAnimationFrame(loop); const t = BS.TEST ? 3 : (now - t0) / 1000; draw(t);
          if (now - lastUi > 120) { lastUi = now; const s = sharpness(); shV.textContent = s + '%'; shM.style.width = s + '%'; shM.style.background = s > 90 ? '' : 'linear-gradient(90deg,#f2b01e,#f08a24)'; liV.textContent = state.light < 45 ? 'тым күңгірт' : state.light > 80 ? 'тым жарық' : 'қалыпты';
            if (state.step === 0) { if (s >= 92 && state.mag >= 100 && state.slide === 'onion' && state.light >= 45 && state.light <= 80) { state.sharpT += .12; if (state.sharpT > .6) { state.step = 1; BS.toast(I('check') + ' Кескін анық! 2-қадам ашылды'); renderTask(); BS.guide.say('microscope_s2'); } } else state.sharpT = 0; } }
        };
        raf = requestAnimationFrame(loop);
        window.__mic = { collage() { const C = document.createElement('canvas'); C.width = 1290; C.height = 860; C.style.cssText = 'position:fixed;left:0;top:0;z-index:999;width:1290px;height:860px;background:#222'; document.body.appendChild(C); const x = C.getContext('2d'); const L = [['onion', 0, 100], ['onion', 1, 100], ['elodea', 0, 400], ['stoma', 0, 100], ['blood', 0, 400], ['pond', 0, 100], ['mold', 0, 100], ['onion', 0, 400]]; L.forEach((l, i) => { state.salt = !!l[1]; setSlide(l[0]); state.salt = !!l[1]; state.mag = l[2]; state.light = 60; this.focusNow(); draw(3); x.drawImage(eyeCv, (i % 4) * 322, (i / 4 | 0) * 430, 320, 320); x.fillStyle = '#fff'; x.font = '16px sans-serif'; x.fillText(l.join(' '), (i % 4) * 322 + 10, (i / 4 | 0) * 430 + 345); }); return 1; }, state, setSlide, renderTask, sharpness, clickAt, hit, specimen, focusNow() { state.coarse = Math.round(state.target + ({ 40: 0, 100: 1.2, 400: -.8 })[state.mag]); state.fine = 0; } };
      },
      unmount() { cancelAnimationFrame(raf); timers.forEach(clearTimeout); if (st) st.dispose(); st = null; if (styleEl) styleEl.remove(); delete window.__mic; }
    };
  })());
})();
