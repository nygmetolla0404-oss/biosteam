/* BIOSTEAM LAB — «Қыстағы құстарға қамқорлық»: design a feeder, observe winter birds (time-lapse), improve their welfare.
   Kind, non-invasive study: we only watch and count — no catching, no disturbing. */
(function () {
  const BS = window.BS, T = window.THREE, K3 = BS.K3, I = BS.icon, esc = BS.esc;
  BS.HOWTO = BS.HOWTO || {};
  BS.HOWTO.birdhouse = {
    goal: 'Құстарға қауіпсіз жемсауыт жаса және оларды зиянсыз бақыла.',
    steps: ['Жемсауыт түрін, биіктігін, орнын және жемін таңда.', 'Күнді баста. Қонған құсты басып, сана (2 күн).', 'Алты қауіпсіздік белгісін жасыл қыл, күнді тексер.']
  };
  if (!document.getElementById('bh-css')) document.head.appendChild(BS.h(`<style id="bh-css">
    .bh-pulse{animation:bhp 1.3s ease-in-out infinite}
    @keyframes bhp{0%,100%{box-shadow:0 0 0 0 rgba(14,143,116,.55)}50%{box-shadow:0 0 0 8px rgba(14,143,116,0)}}
    .bh-chips{display:flex;flex-wrap:wrap;gap:6px}
    .bh-chips button{border:1.5px solid var(--line2);background:#fff;border-radius:10px;padding:6px 9px;font:600 12.5px var(--fb);color:var(--ink2);cursor:pointer;display:flex;gap:6px;align-items:center}
    .bh-chips button.on{border-color:#0e8f74;background:#e6f6f1;color:var(--ink)}
    .bh-chips i{width:10px;height:10px;border-radius:50%;display:inline-block}
    .bh-d label.f{margin-top:8px}
    .bh-d .seg{margin-top:2px}
    .bh-d .seg.off{opacity:.5;pointer-events:none}
    .bh-tally{display:grid;grid-template-columns:1fr 1fr;gap:6px}
    .bh-tally button{display:flex;align-items:center;gap:7px;border:1.5px solid var(--line2);background:#fff;border-radius:12px;padding:8px 9px;font:600 12.5px var(--fb);color:var(--ink);cursor:pointer;text-align:left}
    .bh-tally button:active{transform:scale(.97)}
    .bh-tally button b{margin-left:auto;font:700 17px var(--fh)}
    .bh-tally button[disabled]{opacity:.55;cursor:default}
    .bh-bd{width:20px;height:15px;border-radius:55% 60% 45% 45%;flex:none;border:1px solid rgba(0,0,0,.15)}
    .bh-wf{display:grid;gap:5px;font-size:12.5px}
    .bh-wf div{display:flex;gap:7px;align-items:center}
    .bh-wf div::before{content:'✕';width:18px;height:18px;border-radius:50%;display:grid;place-items:center;font-size:11px;font-weight:700;background:#fde8e8;color:#b4232c;flex:none}
    .bh-wf div.ok::before{content:'✓';background:#e3f6e9;color:#14804a}
    .bh-note{background:#fff6e6;border:1px solid #f6d28b;border-radius:10px;padding:7px 9px;font-size:12px;color:#7a4b00;margin-top:8px}
    .bh-chart{width:100%;height:150px;display:block}
    .bh-kind{display:flex;gap:7px;align-items:center;font-size:12px;color:#0b6b57;background:#e6f6f1;border-radius:10px;padding:6px 9px;margin-top:8px}
    .tag3d.bh-warn{background:rgba(198,47,58,.92)}
  </style>`));

  /* ---------- model ---------- */
  const SP = {
    tit: { n: 'Сарышымшық', back: 0x7d9a4a, belly: 0xf2d22e, head: 0x1b1b1f, wing: 0x6f8fa8, cheek: 0xffffff, beak: 0x222222, sc: 1, base: 5, feed: { seed: 1, salo: 1, millet: .2, bread: .2 }, type: { tray: .7, bottle: 1, house: .9 } },
    sparrow: { n: 'Торғай', back: 0x8a5a33, belly: 0xcdbfa8, head: 0x7a6552, wing: 0x6b4428, beak: 0x3a2f26, bib: 0x2a2420, sc: 1.05, base: 6, feed: { millet: 1, seed: .6, bread: .6, salo: .1 }, type: { tray: 1, bottle: .5, house: .8 } },
    bullf: { n: 'Қызылтөс', back: 0x7f8a96, belly: 0xe2483a, head: 0x151518, wing: 0x1f1f24, beak: 0x151515, sc: 1.15, base: 3, feed: { seed: .8, millet: .3, salo: .1, bread: .1 }, type: { tray: .9, bottle: .4, house: .9 } },
    pigeon: { n: 'Көгершін', back: 0x8f9cb0, belly: 0x9eabbe, head: 0x7f8ba0, wing: 0x8593a8, beak: 0x4a4a4a, neck: 0x4e8a6a, sc: 2.0, base: 4, feed: { bread: 1, millet: .8, seed: .3, salo: 0 }, type: { tray: 1, bottle: .1, house: .3 } }
  };
  const SPK = Object.keys(SP);
  const FEEDS = { seed: { n: 'Күнбағыс дәні', c: 0x2b2b2e }, millet: { n: 'Тары', c: 0xe8c547 }, salo: { n: 'Тұзсыз сало', c: 0xf4e4dc }, bread: { n: 'Нан', c: 0xc8925a } };
  const DAYS = [{ n: '1-күн', T: -12, snow: true }, { n: '2-күн', T: -20, snow: false }, { n: 'Жақсартылған күн', T: -12, snow: true }];
  const WALL = -5, DAYLEN = 30, VIS = 1.45;
  const hex = c => '#' + new T.Color(c).getHexString();
  const catDist = D => Math.hypot(.7, D.d - .55);

  function lambda(k, D, W) {
    const s = SP[k]; let f = 0; Object.keys(D.feed).forEach(x => { if (D.feed[x]) f += s.feed[x] || 0; }); f = Math.min(1.4, f);
    let hf = 1, df = 1; const h = D.h, cd = catDist(D);
    if (k === 'tit') { hf = h >= 1.5 ? 1 : .5; df = D.d >= 2 ? 1 : .6; }
    if (k === 'sparrow') hf = h > 2.5 ? .8 : 1;
    if (k === 'bullf') { hf = h >= 1.5 ? 1 : .3; df = cd >= 4 ? 1 : .2; }
    if (k === 'pigeon') hf = h <= 1.2 ? 1 : .35;
    const roof = D.type === 'house' || D.roof;
    return s.base * f * s.type[D.type] * hf * df * (W.snow && !roof ? .6 : 1) * (D.water ? 1.15 : 1) * (1 + (-W.T - 10) / 30);
  }
  function welfare(D) {
    const roof = D.type === 'house' || D.roof;
    return [
      { ok: !D.feed.bread, t: 'Нан жоқ' },
      { ok: roof, t: 'Төбесі бар (жем қарға көмілмейді)' },
      { ok: D.h >= 1.5, t: 'Биіктігі ≥ 1,5 м' },
      { ok: D.d >= 3, t: 'Терезеден ≥ 3 м (соғылмайды)' },
      { ok: catDist(D) >= 4, t: 'Мысықтан ≥ 4 м' },
      { ok: !!D.water, t: 'Таза су (күн сайын ауыстырылады)' }
    ];
  }
  function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function makeDay(idx, D) {
    const W = DAYS[idx], R = rng(1000 + idx * 77 + Math.round(D.h * 10) + D.d * 3), truth = {}, sched = [];
    SPK.forEach((k, j) => { const l = lambda(k, D, W); const n = Math.max(0, Math.round(l + (l > 1.5 ? (R() * 2 - 1) : 0))); truth[k] = n; for (let i = 0; i < n; i++) sched.push({ sp: k, t: .04 + .84 * R() }); });
    sched.sort((a, b) => a.t - b.t);
    return { idx, W, truth, sched, tally: { tit: 0, sparrow: 0, bullf: 0, pigeon: 0 }, sim: 0, birds: [], running: false, done: false, auto: idx === 2 };
  }
  function accuracy(day) {
    let a = 0; SPK.forEach(k => { const t = day.truth[k], s = day.tally[k], err = Math.abs(s - t), tol = Math.max(2, .3 * t); a += err <= tol ? 1 : Math.max(0, 1 - (err - tol) / Math.max(3, t)); });
    return a / SPK.length;
  }
  const sum = o => SPK.reduce((s, k) => s + (o[k] || 0), 0);

  let st = null, S = null, root = null, timers = [];
  const shared = [];   // geometries/materials used by birds and feeder parts (disposed on unmount)
  const keep = x => { shared.push(x); return x; };
  const mats = {};
  const M = (c, o) => { const key = c + JSON.stringify(o || {}); return mats[key] || (mats[key] = keep(K3.mat(c, Object.assign({ roughness: .5 }, o || {})))); };

  /* ---------- scene ---------- */
  function build(scene) {
    const G = new T.Group(); scene.add(G); const P = { G };
    const snowM = K3.mat(0xf6fafd, { roughness: .8, clearcoat: .15 });
    // school wall with windows
    K3.mesh(new T.BoxGeometry(16, 5.2, .6), K3.mat(0xe9dcc8, { roughness: .85, clearcoat: 0 }), 0, 2.6, WALL - .3, G);
    K3.mesh(new T.BoxGeometry(16.1, .6, .7), K3.mat(0x8e8a86, { roughness: .8 }), 0, .3, WALL - .28, G);
    K3.mesh(new T.BoxGeometry(16.4, .25, .9), K3.mat(0xcfc3b2), 0, 5.25, WALL - .3, G);
    K3.mesh(K3.rb(16.3, .2, .85, .08), snowM, 0, 5.47, WALL - .3, G);
    const glassM = new T.MeshPhysicalMaterial({ color: 0x8fb9da, roughness: .04, metalness: .55, clearcoat: 1, envMapIntensity: 1.8 }), frameM = K3.mat(0xffffff, { clearcoat: .8 });
    P.wins = [];
    [1.75, 3.75].forEach(y => [-6.25, -3.75, -1.25, 1.25, 3.75, 6.25].forEach(x => {
      K3.mesh(new T.BoxGeometry(1.5, 1.3, .08), frameM, x, y, WALL + .02, G);
      const w = K3.mesh(new T.BoxGeometry(1.32, 1.12, .06), glassM, x, y, WALL + .05, G); P.wins.push(w);
      K3.mesh(new T.BoxGeometry(.05, 1.12, .08), frameM, x, y, WALL + .08, G);
      K3.mesh(K3.rb(1.6, .08, .24, .03), snowM, x, y - .7, WALL + .13, G);
    }));
    const sign = K3.canvasTex(512, 96, (x, w, h) => { x.fillStyle = '#0e8f74'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.font = '700 44px Inter,sans-serif'; x.textAlign = 'center'; x.fillText('Мектеп ауласы', w / 2, 63); });
    K3.mesh(new T.PlaneGeometry(1.7, .32), new T.MeshBasicMaterial({ map: sign, toneMapped: false }), 0, 2.75, WALL + .02, G);
    // trees
    const pineM = K3.mat(0x1f5a3c, { roughness: .7, clearcoat: .2, flatShading: true }), barkM = K3.mat(0x5a3b24, { roughness: .9, clearcoat: 0 });
    const pine = (x, z, s) => { const g = new T.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); G.add(g); K3.mesh(new T.CylinderGeometry(.12, .16, 1, 10), barkM, 0, .5, 0, g); for (let i = 0; i < 4; i++) { const r = 1.1 - i * .22, y = .95 + i * .62; K3.mesh(new T.ConeGeometry(r, 1, 9), pineM, 0, y, 0, g).rotation.y = i; const c = K3.mesh(new T.ConeGeometry(r * .72, .42, 9), snowM, 0, y + .32, 0, g); c.rotation.y = i; } return g; };
    const birchTex = K3.canvasTex(64, 256, (x, w, h) => { x.fillStyle = '#f4f2ec'; x.fillRect(0, 0, w, h); x.fillStyle = '#2a2a2a'; for (let i = 0; i < 26; i++) x.fillRect(Math.random() * w, Math.random() * h, 6 + Math.random() * 18, 2 + Math.random() * 4); });
    const birchM = new T.MeshStandardMaterial({ map: birchTex, roughness: .7 }), twigM = K3.mat(0x5b4a3e, { roughness: .8 });
    const birch = (x, z, s) => { const g = new T.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); G.add(g); K3.mesh(new T.CylinderGeometry(.07, .12, 3.4, 10), birchM, 0, 1.7, 0, g); for (let i = 0; i < 9; i++) { const b = new T.Group(); b.position.y = 1.6 + i * .2; b.rotation.y = i * 2.4; g.add(b); const L = 1.2 - i * .07, tl = .7 + (i % 3) * .15; const m = K3.mesh(new T.CylinderGeometry(.012, .028, L, 6), twigM, Math.sin(tl) * L / 2, Math.cos(tl) * L / 2, 0, b); m.rotation.z = -tl; } return g; };
    pine(-4.2, -2.6, 1.25); pine(-6.4, .8, 1.5); pine(6.6, -2.6, 1.3); pine(-7.5, 4.5, 1.2);
    birch(-2.3, -3.7, 1); birch(4.1, -3.9, 1.1); birch(-4.6, 3.6, .95);
    P.trees = [[-4.2, 3.6, -2.6], [-6.4, 4.2, .8], [6.6, 3.8, -2.6], [-2.3, 3.4, -3.7], [4.1, 3.6, -3.9], [-4.6, 3.2, 3.6], [8, 4, 1]];
    // bushes + drifts
    const bushM = K3.mat(0x3a5a3a, { roughness: .8 });
    [[-1.6, WALL + .6], [2.4, WALL + .55], [-5, WALL + .7], [5.6, WALL + .6]].forEach(([x, z]) => { const b = K3.mesh(new T.SphereGeometry(.45, 14, 10), bushM, x, .25, z, G); b.scale.set(1.3, .8, 1); const s = K3.mesh(new T.SphereGeometry(.44, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2.4), snowM, x, .32, z, G); s.scale.set(1.3, .8, 1); });
    for (let i = 0; i < 16; i++) { const a = i * 2.39, r = 3 + (i * 1.7) % 6; const d = K3.mesh(new T.SphereGeometry(.6 + (i % 3) * .25, 16, 10), snowM, Math.cos(a) * r, -.18, Math.sin(a) * r + 1, G); d.scale.set(1.6, .45, 1.1); }
    // bench
    const bench = new T.Group(); bench.position.set(-2.6, 0, 1.2); bench.rotation.y = .5; G.add(bench);
    for (let i = 0; i < 3; i++) K3.mesh(K3.rb(1.4, .05, .12, .02), K3.mat(0x9a6a3c), 0, .45, -.14 + i * .14, bench);
    [-1, 1].forEach(s => K3.mesh(new T.BoxGeometry(.06, .45, .4), K3.metal(0x3a4654), s * .6, .22, 0, bench));
    K3.mesh(K3.rb(1.45, .07, .44, .03), snowM, 0, .5, 0, bench);
    // cat by the wall (sits near the porch bush)
    const cat = new T.Group(); cat.position.set(.7, 0, WALL + .55); cat.scale.setScalar(1.25); G.add(cat); P.cat = cat;
    const cm = K3.mat(0xd9893d, { roughness: .55 }), cw = K3.mat(0xfff3e6, { roughness: .6 });
    const body = K3.mesh(new T.SphereGeometry(.15, 20, 14), cm, 0, .19, 0, cat); body.scale.set(1, 1.3, 1.05);
    K3.mesh(new T.SphereGeometry(.09, 16, 12), cw, 0, .2, .085, cat).scale.set(1, 1.4, .7);
    [-1, 1].forEach(s => K3.mesh(new T.SphereGeometry(.045, 12, 8), cw, s * .06, .03, .11, cat).scale.set(1, .6, 1.3));
    const head = new T.Group(); head.position.set(0, .44, .02); cat.add(head); P.catHead = head;
    K3.mesh(new T.SphereGeometry(.1, 20, 14), cm, 0, 0, 0, head).scale.set(1.05, .92, .95);
    K3.mesh(new T.SphereGeometry(.045, 12, 8), cw, 0, -.03, .075, head);
    [-1, 1].forEach(s => { const e = K3.mesh(new T.ConeGeometry(.038, .08, 4), cm, s * .058, .085, 0, head); e.rotation.z = -s * .25; K3.mesh(new T.SphereGeometry(.016, 10, 8), K3.emis(0x7bd34b, 1.2), s * .036, .012, .085, head); });
    K3.mesh(new T.SphereGeometry(.012, 8, 6), K3.mat(0xe88a9a), 0, -.008, .1, head);
    const tc = new T.CatmullRomCurve3([new T.Vector3(0, .05, -.14), new T.Vector3(.15, .02, -.18), new T.Vector3(.25, .06, -.05), new T.Vector3(.24, .14, .08)]);
    P.catTail = K3.mesh(new T.TubeGeometry(tc, 20, .022, 8), cm, 0, 0, 0, cat);
    // feeder root (moves with distance), pole and water dish
    const fd = new T.Group(); G.add(fd); P.fd = fd;
    P.pole = K3.mesh(new T.CylinderGeometry(.035, .045, 1, 12), K3.mat(0x6b4a2c, { roughness: .7 }), 0, .5, 0, fd);
    K3.mesh(new T.CylinderGeometry(.18, .22, .08, 16), snowM, 0, .02, 0, fd);
    const dish = new T.Group(); dish.position.set(-.6, 0, .15); fd.add(dish); P.dish = dish;
    K3.mesh(new T.CylinderGeometry(.16, .12, .07, 28), K3.mat(0x2f6fb0, { clearcoat: 1 }), 0, .035, 0, dish);
    K3.mesh(new T.CylinderGeometry(.14, .14, .01, 28), new T.MeshPhysicalMaterial({ color: 0x9fdcff, roughness: .02, transmission: 0, clearcoat: 1, emissive: 0x2a7fb0, emissiveIntensity: .25 }), 0, .066, 0, dish);
    // falling snow
    const N = 700, pos = new Float32Array(N * 3); for (let i = 0; i < N; i++) { pos[i * 3] = (Math.random() - .5) * 16; pos[i * 3 + 1] = Math.random() * 7; pos[i * 3 + 2] = -5 + Math.random() * 12; }
    const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(pos, 3));
    const flake = K3.canvasTex(32, 32, (x) => { const g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 32); });
    P.snow = new T.Points(sg, new T.PointsMaterial({ size: .07, map: flake, transparent: true, depthWrite: false, opacity: .9 })); G.add(P.snow);
    return P;
  }

  function disposeTree(o) { o.traverse(x => { if (x.geometry && !shared.includes(x.geometry)) x.geometry.dispose(); if (x.material && !shared.includes(x.material)) { if (x.material.map) x.material.map.dispose(); x.material.dispose(); } }); }

  /* feeder head: rebuilt on type / roof / feed changes; returns perch slots in head-local space */
  function buildFeeder() {
    const P = S.P, D = S.D;
    if (P.fhead) { P.fd.remove(P.fhead); disposeTree(P.fhead); }
    const g = new T.Group(); P.fd.add(g); P.fhead = g;
    const wood = K3.mat(0xb47c45, { roughness: .55, clearcoat: .5 }), roofM = K3.mat(0x2f7d6b, { clearcoat: .9 }), snowM = K3.mat(0xf6fafd, { roughness: .8 });
    const slots = []; const slot = (x, y, z) => slots.push({ p: new T.Vector3(x, y, z), yaw: Math.atan2(-x, -z) });
    const feeds = Object.keys(D.feed).filter(k => D.feed[k]);
    let floorY = .04, fw = .5, fdp = .34;
    const roofOn = D.type === 'house' || D.roof;
    const pitched = (w, d, y) => { [-1, 1].forEach(s => { const r = K3.mesh(K3.rb(w, .025, d / 2 + .06, .01), roofM, 0, y, s * d / 4, g); r.rotation.x = s * .5; const sn = K3.mesh(K3.rb(w * .96, .03, d / 2, .015), snowM, 0, y + .025, s * d / 4 - s * .005, g); sn.rotation.x = s * .5; }); K3.mesh(new T.CylinderGeometry(.015, .015, w + .04, 8), roofM, 0, y + .07, 0, g).rotation.z = Math.PI / 2; };
    if (D.type === 'tray') {
      K3.mesh(K3.rb(.62, .04, .44, .015), wood, 0, .02, 0, g);
      [[0, .2], [0, -.2]].forEach(([x, z]) => K3.mesh(new T.BoxGeometry(.62, .05, .02), wood, x, .05, z, g));
      [-1, 1].forEach(s => K3.mesh(new T.BoxGeometry(.02, .05, .42), wood, s * .3, .05, 0, g));
      slot(.3, .075, .08); slot(-.3, .075, -.08); slot(.12, .075, .2); slot(-.14, .075, -.2); slot(-.1, .075, .2);
      if (roofOn) { [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([a, b]) => K3.mesh(new T.CylinderGeometry(.012, .012, .36, 8), wood, a * .28, .2, b * .19, g)); pitched(.72, .56, .42); }
      fw = .54; fdp = .36;
    } else if (D.type === 'bottle') {
      K3.mesh(new T.CylinderGeometry(.17, .17, .035, 32), wood, 0, .02, 0, g);
      K3.mesh(new T.TorusGeometry(.17, .012, 8, 40), wood, 0, .04, 0, g).rotation.x = Math.PI / 2;
      g.add(new T.Mesh(new T.CylinderGeometry(.075, .075, .36, 28, 1, true), K3.glass(0xe8fff4, { opacity: .38 }))).position.y = .24;
      K3.mesh(new T.CylinderGeometry(.03, .06, .07, 20), K3.glass(0xe8fff4, { opacity: .4 }), 0, .45, 0, g);
      K3.mesh(new T.CylinderGeometry(.033, .033, .04, 16), K3.mat(0x22a35a), 0, .5, 0, g);
      const fc = feeds.filter(k => k !== 'salo')[0];
      if (fc) K3.mesh(new T.CylinderGeometry(.068, .068, .22, 24), K3.mat(FEEDS[fc].c, { roughness: .9, clearcoat: 0 }), 0, .16, 0, g);
      [0, Math.PI / 2].forEach(a => { const p = K3.mesh(new T.CylinderGeometry(.008, .008, .46, 8), wood, 0, .07, 0, g); p.rotation.set(0, a, Math.PI / 2); });
      slot(.21, .075, 0); slot(-.21, .075, 0); slot(0, .075, .21); slot(0, .075, -.21);
      if (roofOn) { K3.mesh(new T.ConeGeometry(.22, .12, 24), roofM, 0, .58, 0, g); K3.mesh(new T.ConeGeometry(.19, .07, 24), snowM, 0, .63, 0, g); }
      fw = .26; fdp = .26;
    } else {
      K3.mesh(K3.rb(.58, .04, .46, .015), wood, 0, .02, 0, g);
      [-1, 1].forEach(s => K3.mesh(new T.BoxGeometry(.58, .04, .02), wood, 0, .05, s * .22, g));
      [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([a, b]) => K3.mesh(K3.rb(.035, .38, .035, .01), wood, a * .26, .21, b * .2, g));
      K3.mesh(new T.BoxGeometry(.56, .2, .015), wood, 0, .29, -.2, g);
      pitched(.7, .6, .44);
      slot(.14, .075, .22); slot(-.14, .075, .22); slot(.29, .045, 0); slot(-.29, .045, 0); slot(.02, .045, -.05);
      fw = .5; fdp = .38;
    }
    // food on the floor
    const R = rng(7);
    if (D.type !== 'bottle' || feeds.length > 1) feeds.forEach(k => {
      if (k === 'salo') { const sl = K3.mesh(K3.rb(.08, .06, .06, .012), K3.mat(0xf6e8e2, { roughness: .35 }), -fw * .25, floorY + .03, -fdp * .15, g); K3.mesh(K3.rb(.08, .012, .062, .004), K3.mat(0xc98472), 0, .033, 0, sl); return; }
      const n = k === 'millet' ? 70 : k === 'seed' ? 34 : 6;
      const geo = k === 'millet' ? new T.SphereGeometry(.007, 6, 5) : k === 'seed' ? new T.SphereGeometry(.011, 8, 6) : K3.rb(.035, .03, .035, .008);
      const im = new T.InstancedMesh(geo, K3.mat(FEEDS[k].c, { roughness: .7, clearcoat: k === 'seed' ? .6 : .1 }), n); im.castShadow = true;
      const m4 = new T.Matrix4(), q = new T.Quaternion(), sc = k === 'seed' ? new T.Vector3(1, .6, 1.7) : new T.Vector3(1, 1, 1);
      for (let i = 0; i < n; i++) { q.setFromEuler(new T.Euler(0, R() * 6.28, 0)); m4.compose(new T.Vector3((R() - .5) * fw * .7, floorY + .008, (R() - .5) * fdp * .6), q, sc); im.setMatrixAt(i, m4); }
      if (D.type === 'bottle') im.scale.setScalar(.9);
      g.add(im);
    });
    P.slots = slots;
    layout();
  }
  // apply height / distance without rebuilding
  function layout() {
    const P = S.P, D = S.D;
    P.fd.position.set(0, 0, WALL + D.d);
    P.pole.scale.y = D.h; P.pole.position.y = D.h / 2;
    P.fhead.position.y = D.h;
    P.dish.visible = !!D.water;
    P.ground = [[.5, .35], [-.35, -.5], [.55, -.35], [.05, .6], [-.4, .55]].map(([x, z]) => ({ p: new T.Vector3(x, 0, z), yaw: Math.atan2(-x, -z) }));
  }
  function camFor(D) { const z = WALL + D.d; return { cam: [2.0, D.h + .7, z + 2.8], target: [0, D.h * .85 + .05, z - .2] }; }
  function follow(snap) { const c = camFor(S.D); st.focus(c.cam, c.target, snap); }

  /* ---------- birds ---------- */
  function makeBird(k) {
    const s = SP[k], g = new T.Group(); g.userData.sp = k;
    const body = new T.Group(); g.add(body);
    const geo = shared.geo || (shared.geo = {
      body: keep(new T.SphereGeometry(.05, 16, 12)), belly: keep(new T.SphereGeometry(.045, 14, 10)), head: keep(new T.SphereGeometry(.032, 14, 10)),
      beak: keep(new T.ConeGeometry(.01, .028, 8)), eye: keep(new T.SphereGeometry(.0065, 8, 6)), cheek: keep(new T.SphereGeometry(.014, 8, 6)),
      tail: keep(new T.SphereGeometry(.03, 10, 8)), wing: keep(new T.SphereGeometry(.032, 12, 8)), leg: keep(new T.CylinderGeometry(.003, .003, .03, 5)),
      ring: keep(new T.TorusGeometry(.07, .005, 8, 32)), stripe: keep(new T.BoxGeometry(.012, .05, .01)), neck: keep(new T.TorusGeometry(.03, .012, 8, 20))
    });
    const mk = (gg, c, x, y, z, p, o) => { const m = new T.Mesh(gg, M(c, o)); m.position.set(x, y, z); m.castShadow = true; (p || body).add(m); return m; };
    mk(geo.body, s.back, 0, .055, -.005).scale.set(.85, .8, 1.25);
    mk(geo.belly, s.belly, 0, .045, .014).scale.set(.82, .78, 1);
    if (k === 'tit') mk(geo.stripe, 0x1b1b1f, 0, .04, .052).rotation.x = -.3;
    if (k === 'sparrow') mk(geo.cheek, s.bib, 0, .07, .05).scale.set(1, 1, .5);
    if (k === 'pigeon') mk(geo.neck, s.neck, 0, .085, .035, null, { metalness: .4, clearcoat: 1 }).rotation.x = Math.PI / 2 - .5;
    const head = new T.Group(); head.position.set(0, .095, .045); body.add(head); g.userData.head = head;
    mk(geo.head, s.head, 0, 0, 0, head);
    if (k === 'tit') [-1, 1].forEach(sx => mk(geo.cheek, s.cheek, sx * .02, -.004, .01, head).scale.set(.5, .9, 1));
    if (k === 'bullf') [-1, 1].forEach(sx => mk(geo.cheek, s.belly, sx * .018, -.012, .012, head).scale.set(.6, .8, 1));
    if (k === 'sparrow') mk(geo.cheek, 0x8a4a2a, 0, .012, -.004, head).scale.set(1.7, .7, 1.6);
    mk(geo.beak, s.beak, 0, -.004, .04, head).rotation.x = Math.PI / 2;
    [-1, 1].forEach(sx => mk(geo.eye, 0x0a0a0a, sx * .021, .008, .022, head, { clearcoat: 1, roughness: .1 }));
    { const tl = mk(geo.tail, s.wing, 0, .062, -.085); tl.scale.set(.65, .14, 1.5); tl.rotation.x = -.35; }
    const wings = [-1, 1].map(sx => { const pv = new T.Group(); pv.position.set(sx * .036, .08, 0); body.add(pv); const w = mk(geo.wing, s.wing, sx * .024, 0, -.014, pv); w.scale.set(.95, .2, 1.6); if (k === 'bullf' || k === 'sparrow') mk(geo.stripe, 0xf2f2f2, sx * .02, .006, .01, pv).rotation.set(Math.PI / 2, 0, 0); return pv; });
    g.userData.wings = wings;
    const legs = [-1, 1].map(sx => mk(geo.leg, 0x5a4a40, sx * .015, .005, .01)); g.userData.legs = legs;
    const ring = new T.Mesh(geo.ring, keep(K3.emis(0x0ea5b7, 1.6))); ring.rotation.x = Math.PI / 2; ring.position.y = .002; g.add(ring); g.userData.ring = ring;
    g.scale.setScalar(s.sc * VIS);
    return g;
  }
  const bez = (a, c, b, t, out) => out.set(0, 0, 0).addScaledVector(a, (1 - t) * (1 - t)).addScaledVector(c, 2 * (1 - t) * t).addScaledVector(b, t * t);
  function freeSlot(list, used) { const free = list.filter(s => !used.includes(s)); return free.length ? free[Math.floor(Math.random() * free.length)] : null; }
  function spawn(day, ev) {
    const P = S.P, D = S.D;
    const lowTray = D.type === 'tray' && D.h <= 1.2;
    const used = day.birds.map(b => b.slot);
    let list = P.slots, onGround = false;
    if (ev.sp === 'pigeon' && !lowTray) { list = P.ground; onGround = true; }
    if (ev.sp === 'sparrow' && Math.random() < .25) { list = P.ground; onGround = true; }
    const sl = freeSlot(list, used); if (!sl) return false;
    const g = makeBird(ev.sp); P.G.add(g);
    const end = sl.p.clone(); (onGround ? P.fd : P.fhead).localToWorld(end);
    const tr = P.trees[Math.floor(Math.random() * P.trees.length)];
    const start = new T.Vector3(tr[0] + (Math.random() - .5), tr[1] + Math.random(), tr[2] + (Math.random() - .5));
    const ctrl = start.clone().lerp(end, .5); ctrl.y = Math.max(start.y, end.y) + 1.2;
    const away = new T.Vector3((Math.random() < .5 ? -1 : 1) * (7 + Math.random() * 3), 4 + Math.random() * 2, -2 + Math.random() * 7);
    const b = { g, sp: ev.sp, slot: sl, start, ctrl, end, away, phase: 'in', t: 0, stay: 3 + Math.random() * 1.6, counted: false, yaw: sl.yaw, seed: Math.random() * 10 };
    g.position.copy(start); g.userData.bird = b;
    day.birds.push(b); return true;
  }
  const tmp = new T.Vector3(), tmp2 = new T.Vector3();
  function stepDay(day, dt) {
    if (!day || !day.running) return;
    const sdt = dt * S.speed; day.sim += sdt; const p = day.sim / DAYLEN;
    day.sched.forEach(ev => { if (!ev.on && p >= ev.t) { if (spawn(day, ev)) ev.on = true; else ev.t += .015; } });
    for (let i = day.birds.length - 1; i >= 0; i--) {
      const b = day.birds[i], g = b.g; b.t += sdt; const u = g.userData;
      if (b.phase === 'in') {
        const k = Math.min(1, b.t / 1.5), e = 1 - Math.pow(1 - k, 2);
        bez(b.start, b.ctrl, b.end, e, tmp); bez(b.start, b.ctrl, b.end, Math.min(1, e + .02), tmp2);
        g.position.copy(tmp); if (k < .97) g.rotation.y = Math.atan2(tmp2.x - tmp.x, tmp2.z - tmp.z);
        u.wings.forEach((w, j) => w.rotation.z = (j ? -1 : 1) * Math.sin(b.t * 32) * 1.1);
        u.legs.forEach(l => l.visible = false); u.ring.visible = false;
        if (k >= 1) { b.phase = 'eat'; b.t = 0; g.rotation.y = b.yaw; if (day.auto) count(b); }
      } else if (b.phase === 'eat') {
        u.wings.forEach((w, j) => w.rotation.z = (j ? -1 : 1) * 1.35); u.legs.forEach(l => l.visible = true);
        u.head.rotation.x = Math.max(0, Math.sin(b.t * 9 + b.seed)) * .8;
        g.position.y = b.end.y + Math.max(0, Math.sin(b.t * 3 + b.seed)) * (Math.sin(b.t * 1.3 + b.seed) > .7 ? .02 : 0);
        u.ring.visible = true; u.ring.material = b.counted ? okRing() : u.ring.material;
        if (!b.counted) u.ring.scale.setScalar(1 + .25 * Math.sin(st.t * 6));
        if (b.t >= b.stay) { b.phase = 'out'; b.t = 0; b.start = b.end.clone(); b.ctrl = b.end.clone().lerp(b.away, .4); b.ctrl.y += 1; }
      } else {
        const k = Math.min(1, b.t / 1.4); bez(b.start, b.ctrl, b.away, k, tmp); bez(b.start, b.ctrl, b.away, Math.min(1, k + .02), tmp2);
        g.position.copy(tmp); g.rotation.y = Math.atan2(tmp2.x - tmp.x, tmp2.z - tmp.z);
        u.wings.forEach((w, j) => w.rotation.z = (j ? -1 : 1) * Math.sin(b.t * 32) * 1.1); u.legs.forEach(l => l.visible = false); u.ring.visible = false;
        if (k >= 1) { S.P.G.remove(g); day.birds.splice(i, 1); }
      }
    }
    // daylight
    const pp = Math.min(1, p); const sun = Math.sin(Math.PI * (.08 + .84 * pp));
    st.sun.intensity = .55 + .75 * sun; st.hemi.intensity = .35 + .25 * sun;
    st.sun.position.set(-8 + 16 * pp, 4 + 8 * sun, 7);
    st.scene.background.setRGB(.62 + .19 * sun, .74 + .15 * sun, .84 + .1 * sun);
    if (st.scene.fog) st.scene.fog.color.copy(st.scene.background);
    updateClock(pp);
    if (p >= 1 && day.birds.length === 0 && day.sched.every(e => e.on)) endDay(day);
    if (!day.auto && day.running) liveTally();
  }
  let okMat = null; const okRing = () => okMat || (okMat = keep(K3.emis(0x22c55e, 1.4)));
  function count(b) { if (b.counted) return; b.counted = true; S.day.tally[b.sp]++; b.g.userData.ring.material = okRing(); b.g.userData.ring.scale.setScalar(1.15); liveTally(); }

  function updateClock(p) {
    const el = root && root.querySelector('.bh-clock'); if (!el) return;
    const min = Math.round(8 * 60 + p * 8.5 * 60), d = S.day;
    el.innerHTML = `${I('sun')} ${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')} · ${d ? d.W.T + '°C · ' + (d.W.snow ? 'қар' : 'ашық') : 'Мектеп ауласы, қыс'}`;
  }

  /* ---------- chart ---------- */
  function drawChart(cv, series) {
    if (!cv) return; const dpr = Math.min(2, window.devicePixelRatio || 1), W = cv.clientWidth || 300, H = cv.clientHeight || 150;
    cv.width = W * dpr; cv.height = H * dpr; const c = cv.getContext('2d'); c.scale(dpr, dpr); c.clearRect(0, 0, W, H);
    const pl = 26, pb = 34, pt = 18, mx = Math.max(4, ...series.flatMap(s => SPK.map(k => s.v[k] || 0)));
    const Y = v => H - pb - (H - pb - pt) * v / mx;
    c.font = '600 10px Inter,sans-serif'; c.fillStyle = '#7a8a9c'; c.strokeStyle = '#e3eaf0';
    for (let i = 0; i <= 4; i++) { const v = Math.round(mx * i / 4); c.beginPath(); c.moveTo(pl, Y(v)); c.lineTo(W - 4, Y(v)); c.stroke(); c.fillText(v, 4, Y(v) + 3); }
    const gw = (W - pl - 8) / SPK.length, bw = Math.min(22, (gw - 10) / series.length);
    SPK.forEach((k, i) => {
      series.forEach((s, j) => { const x = pl + i * gw + (gw - bw * series.length) / 2 + j * bw, v = s.v[k] || 0; c.fillStyle = s.color; const y = Y(v); c.beginPath(); if (c.roundRect) c.roundRect(x + 1, y, bw - 2, H - pb - y, [4, 4, 0, 0]); else c.rect(x + 1, y, bw - 2, H - pb - y); c.fill(); c.fillStyle = '#38506b'; c.textAlign = 'center'; c.fillText(v, x + bw / 2, y - 3); c.textAlign = 'left'; });
      c.fillStyle = '#38506b'; c.textAlign = 'center'; c.fillText(SP[k].n, pl + i * gw + gw / 2, H - pb + 14); c.textAlign = 'left';
    });
    let lx = pl; series.forEach(s => { c.fillStyle = s.color; c.fillRect(lx, H - 10, 10, 6); c.fillStyle = '#38506b'; c.fillText(s.label, lx + 14, H - 4); lx += c.measureText(s.label).width + 28; });
  }

  /* ---------- UI ---------- */
  const birdIcon = k => `<span class="bh-bd" style="background:linear-gradient(180deg,${hex(SP[k].head)} 0 38%,${hex(SP[k].belly)} 38% 100%)"></span>`;
  function setStep(i) { S.step = i; root.querySelectorAll('.steps i').forEach((c, k) => { c.className = k < i ? 'ok' : k === i ? 'on' : ''; }); drawSide(); if (i > 0) BS.guide && BS.guide.say('birdhouse_s' + (i + 1)); }

  function designPanel() {
    const D = S.D, box = BS.h(`<div class="bh-d"></div>`);
    const lab = t => box.appendChild(BS.h(`<label class="f">${t}</label>`));
    lab('Түрі'); box.appendChild(BS.seg([['tray', 'Науа'], ['bottle', 'Бөтелке'], ['house', 'Үйшік']], D.type, v => { D.type = v; changed(true); }));
    lab('Төбесі'); const rs = BS.seg([['1', 'Бар'], ['0', 'Жоқ']], D.type === 'house' || D.roof ? '1' : '0', v => { D.roof = v === '1'; changed(true); }); if (D.type === 'house') rs.classList.add('off'); box.appendChild(rs);
    box.appendChild(BS.ctl('Биіктігі', { min: .5, max: 3, step: .1, value: D.h, unit: 'м', fmt: v => v.toFixed(1) }, v => { D.h = v; changed(false); }));
    box.appendChild(BS.ctl('Терезеден', { min: 1, max: 8, step: .5, value: D.d, unit: 'м', fmt: v => v.toFixed(1) }, v => { D.d = v; changed(false); }));
    box.appendChild(BS.h(`<div class="small mute bh-catd">${I('eye')} Мысыққа дейін: <b>${catDist(D).toFixed(1)} м</b></div>`));
    lab('Жем'); box.appendChild(BS.h(`<div class="bh-chips">${Object.keys(FEEDS).map(k => `<button data-feed="${k}" class="${D.feed[k] ? 'on' : ''}"><i style="background:${hex(FEEDS[k].c)}"></i>${FEEDS[k].n}</button>`).join('')}</div>`));
    if (D.feed.bread) box.appendChild(BS.h(`<div class="bh-note">Нан — құсқа «бос тамақ»: суықта ісініп, асқазанын ауыртады. Дән мен тары әлдеқайда пайдалы.</div>`));
    lab('Су'); box.appendChild(BS.seg([['1', 'Таза су'], ['0', 'Жоқ']], D.water ? '1' : '0', v => { D.water = v === '1'; changed(true); }));
    return box;
  }
  function changed(full) {
    if (full) buildFeeder(); else layout();
    follow(false);
    if (S.step === 2) S.after = null;
    if (full) drawSide(); else { const c = root.querySelector('.bh-catd b'); if (c) c.textContent = catDist(S.D).toFixed(1) + ' м'; refreshWF(); }
  }
  function wfHTML() { return welfare(S.D).map(w => `<div class="${w.ok ? 'ok' : ''}">${esc(w.t)}</div>`).join(''); }
  function refreshWF() { const el = root.querySelector('.bh-wf'); if (el) el.innerHTML = wfHTML(); const n = root.querySelector('.bh-wfn'); if (n) n.textContent = welfare(S.D).filter(w => w.ok).length; const r = root.querySelector('[data-a="after"]'); if (r) r.disabled = false; }

  function drawSide() {
    const side = root.querySelector('.bh-dyn'); side.innerHTML = '';
    const add = html => side.appendChild(BS.h(html));
    const anyFeed = Object.values(S.D.feed).some(Boolean);
    if (S.step === 0) {
      const c = add(`<div class="card task"><h4>${I('bird')} Жемсауытты жобала</h4><p class="small">Құстарға ыңғайлы әрі қауіпсіз болсын.</p><div class="bh-slot"></div>
        <button class="btn g ${anyFeed ? 'bh-pulse' : ''}" data-a="hang" style="margin-top:12px" ${anyFeed ? '' : 'disabled'}>${I('check')} Ілу және бақылау</button>
        ${anyFeed ? '' : '<p class="small mute" style="margin:6px 0 0">Кемінде бір жем таңда.</p>'}</div>`);
      c.querySelector('.bh-slot').appendChild(designPanel());
    } else if (S.step === 1) {
      const d = S.day, done = d && d.done, running = d && d.running;
      const n = S.days.length + (running ? 1 : 0);
      let h = `<div class="card task"><h4>${I('eye')} Бақылау: ${d ? d.W.n : DAYS[S.days.length].n}</h4><p class="small">Қонған құсты басып сана. Құсты ұстамаймыз, үркітпейміз.</p>`;
      if (!running && !done) h += `<button class="btn bh-pulse" data-a="start">${I('play')} Күнді бастау</button>`;
      if (running) h += `<div class="row" style="gap:8px;align-items:center;margin-bottom:8px"><span class="small mute">Жылдамдық</span><span class="bh-speed"></span></div>`;
      if (running || done) h += `<div class="bh-tally">${SPK.map(k => `<button data-tally="${k}" ${done ? 'disabled' : ''}>${birdIcon(k)}${SP[k].n}<b data-n="${k}">${d.tally[k]}</b></button>`).join('')}</div>`;
      if (done) {
        const acc = Math.round(accuracy(d) * 100);
        h += `<canvas class="bh-chart" style="margin-top:10px"></canvas><p class="small" style="margin:6px 0 0"><b>Дәлдік: ${acc}%</b> · барлығы ${sum(d.truth)} келу</p>`;
        h += S.days.length < 2 ? `<button class="btn bh-pulse" data-a="next-day" style="margin-top:10px">${I('next')} 2-күн</button>` : `<button class="btn g bh-pulse" data-a="to3" style="margin-top:10px">Жақсартуға ${I('next')}</button>`;
      }
      h += `<div class="bh-kind">${I('heart')} Бинокльмен алыстан қараймыз, тыныш отырамыз.</div></div>`;
      add(h);
      if (running) side.querySelector('.bh-speed').appendChild(BS.seg([['1', '×1'], ['2', '×2'], ['3', '×3']], String(S.speed), v => { S.speed = +v; }));
      if (done) drawChart(side.querySelector('.bh-chart'), [{ label: 'Менің санағым', color: '#0e8f74', v: d.tally }, { label: 'Шын мәні', color: '#c3ccd6', v: d.truth }]);
    } else if (S.step === 2) {
      const wf = welfare(S.D), ok = wf.filter(w => w.ok).length, a = S.after;
      const c = add(`<div class="card task"><h4>${I('heart')} Жақсарту: <span class="bh-wfn">${ok}</span> / 6</h4><p class="small">Барлық белгіні жасыл қыл, сосын күнді тексер.</p>
        <div class="bh-wf">${wfHTML()}</div><div class="bh-slot"></div>
        ${a && a.done ? '' : `<button class="btn bh-pulse" data-a="after" style="margin-top:12px" ${a && a.running ? 'disabled' : ''}>${I('play')} Жақсартылған күн</button>`}
        ${a && a.done ? `<canvas class="bh-chart" style="margin-top:10px"></canvas><p class="small" style="margin:6px 0 0">Бұрын: <b>${sum(S.before)}</b> келу → қазір: <b>${sum(a.truth)}</b></p>
        <div class="row" style="margin-top:10px"><button class="btn ghost sm" data-a="again">${I('back')} Тағы өзгерту</button><button class="btn g bh-pulse" data-a="fin">${I('award')} Аяқтау</button></div>` : ''}</div>`);
      if (!(a && (a.running || a.done))) c.querySelector('.bh-slot').appendChild(designPanel());
      if (a && a.done) drawChart(c.querySelector('.bh-chart'), [{ label: '1-күн', color: '#c3ccd6', v: S.before }, { label: 'Жақсартылған', color: '#0e8f74', v: a.truth }]);
    }
  }
  function liveTally() { if (!root) return; SPK.forEach(k => { const b = root.querySelector(`[data-n="${k}"]`); if (b && S.day) b.textContent = S.day.tally[k]; }); }

  function startDay(idx) {
    if (S.day && S.day.running) return;
    const d = makeDay(idx, S.D); d.running = true; S.day = d; S.P.snow.visible = d.W.snow;
    if (idx === 2) { S.after = d; S.speed = 3; } else S.speed = Math.max(1, S.speed === 3 ? 1 : S.speed);
    drawSide();
  }
  function endDay(d) {
    d.running = false; d.done = true;
    if (d.idx < 2) S.days.push(d);
    st.sun.intensity = 1.25; st.hemi.intensity = .55; st.sun.position.set(6, 12, 7); st.scene.background.set(0xcfe2ef); if (st.scene.fog) st.scene.fog.color.set(0xcfe2ef);
    drawSide();
    if (d.idx < 2) BS.toast(`${d.W.n} аяқталды · дәлдік ${Math.round(accuracy(d) * 100)}%`);
  }

  function onSide(e) {
    const b = e.target.closest('button'); if (!b || b.disabled) return;
    if (b.dataset.feed) { const k = b.dataset.feed; S.D.feed[k] = !S.D.feed[k]; if (k === 'bread' && S.D.feed[k]) BS.toast('Нан құсқа пайдасыз — дән немесе тары жақсырақ'); changed(true); return; }
    if (b.dataset.tally) { if (S.day && S.day.running) { S.day.tally[b.dataset.tally]++; liveTally(); } return; }
    const a = b.dataset.a;
    if (a === 'hang') { S.design0 = JSON.parse(JSON.stringify(S.D)); setStep(1); }
    if (a === 'start') startDay(S.days.length);
    if (a === 'next-day') { S.day = null; drawSide(); startDay(1); }
    if (a === 'to3') { S.before = S.days[0].truth; S.day = null; setStep(2); }
    if (a === 'after') startDay(2);
    if (a === 'again') { S.after = null; S.day = null; drawSide(); }
    if (a === 'fin') finish();
  }
  function finish() {
    const acc = S.days.length ? S.days.reduce((s, d) => s + accuracy(d), 0) / S.days.length : 0;
    const wf = welfare(S.D).filter(w => w.ok).length, wf0 = welfare(S.design0 || S.D).filter(w => w.ok).length;
    const after = S.after && S.after.done ? sum(S.after.truth) : 0, before = S.before ? sum(S.before) : 0;
    const imp = (after >= before ? 10 : 0) + (wf > wf0 || wf === 6 ? 10 : 0);
    const score = Math.round(acc * 40 + wf / 6 * 40 + imp);
    root.querySelectorAll('.steps i').forEach(c => c.className = 'ok');
    BS.labDone(root.querySelector('.lab-side'), 'birdhouse', score, `Санау дәлдігі: ${Math.round(acc * 100)}%, қауіпсіздік: ${wf}/6, келулер: ${before} → ${after}. Нансыз, төбесі бар, биік әрі терезе мен мысықтан алыс жемсауыт және таза су — құстарға нағыз қамқорлық.`);
  }

  function mount(r) {
    root = r;
    S = { step: 0, D: { type: 'tray', roof: false, h: 1.0, d: 2, feed: {}, water: false }, days: [], day: null, speed: 1, after: null, before: null };
    r.innerHTML = `<div class="lab-grid"><div class="lab-3d bh3"><div class="ov tl glass small bh-clock" style="padding:7px 11px"></div><div class="ov bl glass small" style="padding:7px 11px">${I('hand')} Қонған құсты бас — санаққа қосылады</div></div>
      <aside class="lab-side"><div class="steps"><i class="on">1 · Жобалау</i><i>2 · Бақылау</i><i>3 · Жақсарту</i></div><div class="bh-dyn" style="display:flex;flex-direction:column;gap:12px"></div>
      <div class="card folded"><div class="fold-h"><h4 style="margin:0">${I('book')} Бақылау ережесі</h4></div><div class="fold-b small" style="margin-top:8px">
      <p>Құстарды <b>ұстамаймыз, қолға алмаймыз, үркітпейміз</b>: 5 м-ден алыс тұрып, бинокльмен қараймыз, жарқылсыз суретке түсіреміз.</p>
      <p>Тамақтандыруды бастасаң — көктемге дейін тоқтатпа: құстар саған сенеді. Сало тек <b>тұзсыз</b>, нан мен тұзды тамақ — зиянды. Жемсауытты апта сайын тазала.</p></div></div></aside></div>`;
    st = K3.stage(r.querySelector('.bh3'), Object.assign(camFor(S.D), { fov: 42, bg: 0xcfe2ef, fog: [0xcfe2ef, 16, 42], orbit: { minDist: 1.2, maxDist: 10, maxPolar: 1.45 }, shadowSize: 9, exposure: 1.05, ground: { color: 0xf1f6fa, size: 90 } }));
    const P = S.P = build(st.scene);
    buildFeeder();
    st.tag('Терезе жақын — құс соғылуы мүмкін', P.wins[3], .75, 'bh-warn', () => S.D.d < 3);
    st.tag('Мысық жақын!', P.cat, .78, 'bh-warn', () => catDist(S.D) < 4);
    st.tag('Жемсауыт', P.fd, 0, 'lite', () => S.step === 0);
    updateClock(0);
    const fv = new T.Vector3();
    st.onFrame((dt, t) => {
      stepDay(S.day, dt);
      // snow
      if (P.snow.visible) { const a = P.snow.geometry.attributes.position, arr = a.array; for (let i = 0; i < arr.length; i += 3) { arr[i + 1] -= dt * (.5 + (i % 7) * .05) * (S.day && S.day.running ? S.speed : 1); arr[i] += Math.sin(t + i) * .002; if (arr[i + 1] < 0) arr[i + 1] = 7; } a.needsUpdate = true; }
      // cat watches the feeder; crouches & tail flicks when close
      P.fhead.getWorldPosition(fv); const cp = P.cat.position; P.catHead.rotation.y = BS.clamp(Math.atan2(fv.x - cp.x, fv.z - cp.z), -1, 1);
      const near = catDist(S.D) < 4; P.cat.scale.y = BS.lerp(P.cat.scale.y, near ? 1.05 : 1.25, .08); P.catTail.rotation.y = Math.sin(t * (near ? 6 : 1.5)) * (near ? .35 : .15);
    });
    st.onClick(e => {
      const d = S.day; if (!d || !d.running || d.auto) return;
      const list = d.birds.filter(b => b.phase !== 'out').map(b => b.g);
      const h = st.pick(e, list, true); if (!h) return; let o = h.object; while (o && !o.userData.bird) o = o.parent; if (o) count(o.userData.bird);
    });
    r.querySelector('.lab-side').addEventListener('click', onSide);
    drawSide();
    window.__bh = {
      S, step: setStep, set: o => { Object.assign(S.D, o); changed(true); },
      adv: sec => { for (let i = 0; i < sec * 30; i++) stepDay(S.day, 1 / 30); },
      countAll: () => { const d = S.day; SPK.forEach(k => d.tally[k] = d.truth[k]); liveTally(); },
      start: startDay, finish, cam: (p, t) => st.focus(p, t, true)
    };
  }
  function unmount() {
    timers.forEach(clearTimeout); timers = [];
    if (st) { st.dispose(); st = null; }
    shared.forEach(x => x.dispose && x.dispose()); shared.length = 0; delete shared.geo; okMat = null; for (const k in mats) delete mats[k];
    root = null; S = null; delete window.__bh;
  }
  BS.lab.register('birdhouse', { mount, unmount });
})();
