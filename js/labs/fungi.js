/* BIOSTEAM LAB — «Зең саңырауқұлақ камерасы»: fair-test experiments on mold growth, storage engineering */
(function () {
  const BS = window.BS, T = window.THREE, K3 = BS.K3, I = BS.icon, esc = BS.esc;
  const css = `
  .fun-tb{width:100%;border-collapse:collapse;font-size:12px}.fun-tb th,.fun-tb td{border-bottom:1px solid var(--line);padding:5px 4px;text-align:center}.fun-tb th{color:var(--mute);font-size:11px}
  .fun-tb .ok{color:#17803f;font-weight:700}.fun-tb .bad{color:#c0392b;font-weight:700}
  .fun-day{position:absolute;left:50%;top:14px;transform:translateX(-50%);z-index:2;padding:8px 16px;display:flex;gap:14px;align-items:center;font-weight:700}
  .fun-day b{font-family:var(--fh);font-size:20px}
  .fun-chips{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}.fun-chips button{border:1.5px solid var(--line2);background:#fff;border-radius:999px;padding:6px 11px;font:600 12.5px var(--fb);cursor:pointer;color:var(--ink2)}
  .fun-chips button.on{border-color:var(--leaf);background:#e9f8ef;color:var(--ink)}
  .lab-3d canvas.fun-scope{position:absolute;inset:auto 14px 14px auto;z-index:3;width:240px;height:240px;border-radius:50%;box-shadow:0 0 0 8px #111a24,0 14px 30px rgba(0,0,0,.35);display:none}
  .lab-3d canvas.fun-scope.on{display:block}`;
  const SUBS = { bread: ['Нан', 1.0], apple: ['Алма', .8], cheese: ['Ірімшік', .6] };
  const PRES = { none: ['Жоқ', 1], salt: ['Тұз', .45], vinegar: ['Сірке суы', .3] };
  const rate = p => { const fT = p.T < 6 ? .04 + (p.T - 2) * .01 : Math.exp(-Math.pow((p.T - 25) / 8, 2)); const fH = BS.clamp((p.H - 35) / 55, 0, 1); return 1.25 * fT * fH * SUBS[p.sub][1] * PRES[p.pre][1]; };
  const cover = (p, d) => { const r = rate(p); return d <= 0 ? 0 : 100 / (1 + 199 * Math.exp(-r * d)); };
  function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  /* ---------- a sample: substrate + mold texture + 3D hyphae tufts ---------- */
  function makeSample(sub, seed) {
    const g = new T.Group(); const r = rng(seed); let shape, H, side;
    if (sub === 'bread') { shape = new T.Shape(); shape.moveTo(-.24, -.22); shape.lineTo(.24, -.22); shape.lineTo(.24, .08); shape.bezierCurveTo(.26, .3, .12, .3, 0, .27); shape.bezierCurveTo(-.12, .3, -.26, .3, -.24, .08); shape.closePath(); H = .05; side = K3.mat(0xb86f2c, { roughness: .75, clearcoat: .1 }); }
    else if (sub === 'apple') { shape = new T.Shape(); shape.absarc(0, 0, .23, 0, Math.PI * 2, false); H = .12; side = K3.mat(0xc7322c, { roughness: .35, clearcoat: .9 }); }
    else { shape = new T.Shape(); shape.moveTo(-.17, 0); shape.absarc(-.17, 0, .34, -.5, .5, false); shape.closePath(); H = .14; side = K3.mat(0xf4c84a, { roughness: .5, clearcoat: .3 }); }
    let body;
    if (sub === 'apple') { body = K3.mesh(new T.SphereGeometry(.23, 40, 24, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), side, 0, H * .0, 0, g); body.scale.y = .55; }
    else { const eg = new T.ExtrudeGeometry(shape, { depth: H, bevelEnabled: true, bevelSize: .012, bevelThickness: .012, bevelSegments: 3, curveSegments: 24 }); eg.rotateX(-Math.PI / 2); body = K3.mesh(eg, side, 0, 0, 0, g); }
    const bb = new T.Box2(); shape.getPoints(64).forEach(p => bb.expandByPoint(p)); const w = bb.max.x - bb.min.x, h = bb.max.y - bb.min.y;
    const top = new T.ShapeGeometry(shape, 32); const uv = top.attributes.uv, pp = top.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, (pp.getX(i) - bb.min.x) / w, (pp.getY(i) - bb.min.y) / h); top.rotateX(-Math.PI / 2);
    const cv = document.createElement('canvas'); cv.width = cv.height = 512; const cx = cv.getContext('2d'); const tex = new T.CanvasTexture(cv); tex.encoding = T.sRGBEncoding; tex.anisotropy = 4;
    const topY = sub === 'apple' ? .002 : H + .013; const topM = K3.mesh(top, new T.MeshStandardMaterial({ map: tex, roughness: .8 }), 0, topY, 0, g); topM.castShadow = false;
    const toCv = (x, y) => [(x - bb.min.x) / w * 512, 512 - (y - bb.min.y) / h * 512];
    const path = new Path2D(); shape.getPoints(64).forEach((p, i) => { const [a, b] = toCv(p.x, p.y); i ? path.lineTo(a, b) : path.moveTo(a, b); }); path.closePath();
    // substrate base texture (cached image)
    const base = document.createElement('canvas'); base.width = base.height = 512; const bx = base.getContext('2d'); bx.save(); bx.clip(path);
    if (sub === 'bread') { bx.fillStyle = '#efdcb2'; bx.fillRect(0, 0, 512, 512); for (let i = 0; i < 700; i++) { bx.fillStyle = `rgba(${150 + r() * 40},${110 + r() * 30},${60},${.18 + r() * .25})`; bx.beginPath(); bx.ellipse(r() * 512, r() * 512, 2 + r() * 7, 1.5 + r() * 4, r() * 3, 0, 6.3); bx.fill(); } bx.lineWidth = 22; bx.strokeStyle = '#a5602a'; bx.stroke(path); }
    else if (sub === 'apple') { const gg = bx.createRadialGradient(256, 256, 20, 256, 256, 256); gg.addColorStop(0, '#fff3cf'); gg.addColorStop(1, '#f2dea0'); bx.fillStyle = gg; bx.fillRect(0, 0, 512, 512); bx.strokeStyle = '#d9b874'; bx.lineWidth = 3; bx.beginPath(); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28 - 1.57; bx.moveTo(256, 256); bx.quadraticCurveTo(256 + Math.cos(a + .4) * 60, 256 + Math.sin(a + .4) * 60, 256 + Math.cos(a) * 90, 256 + Math.sin(a) * 90); } bx.stroke(); bx.fillStyle = '#5a3a1e'; for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28 + .3; bx.beginPath(); bx.ellipse(256 + Math.cos(a) * 45, 256 + Math.sin(a) * 45, 9, 5, a, 0, 6.3); bx.fill(); } bx.lineWidth = 10; bx.strokeStyle = '#c7322c'; bx.stroke(path); }
    else { bx.fillStyle = '#f7d469'; bx.fillRect(0, 0, 512, 512); for (let i = 0; i < 14; i++) { bx.fillStyle = 'rgba(214,160,40,.7)'; bx.beginPath(); bx.arc(80 + r() * 380, 80 + r() * 350, 8 + r() * 18, 0, 6.3); bx.fill(); } bx.lineWidth = 14; bx.strokeStyle = '#e6b63a'; bx.stroke(path); }
    bx.restore();
    // colonies
    const cols = []; const ins = (u, v) => cx.isPointInPath(path, u, v);
    cx.drawImage(base, 0, 0);
    for (let i = 0; i < 9; i++) { let u, v, k = 0; do { u = 40 + r() * 432; v = 40 + r() * 432; k++; } while (!ins(u, v) && k < 50); const sp = sub === 'bread' ? (r() < .5 ? 'rh' : 'pen') : sub === 'apple' ? 'pen' : (r() < .7 ? 'pen' : 'asp'); cols.push({ u, v, k: .55 + r() * .7, sp, rot: r() * 6 }); }
    // 3D tufts
    const N = 220; const tuftG = new T.CylinderGeometry(.0018, .0028, 1, 4); tuftG.translate(0, .5, 0);
    const tufts = new T.InstancedMesh(tuftG, new T.MeshStandardMaterial({ color: 0xf4f6f0, roughness: .9 }), N); const heads = new T.InstancedMesh(new T.SphereGeometry(.0038, 6, 4), new T.MeshStandardMaterial({ color: 0xffffff, roughness: .7 }), N);
    const tp = []; for (let i = 0; i < N; i++) { const c = cols[i % cols.length]; const a = r() * 6.28, d = Math.sqrt(r()); tp.push({ c, a, d, h: .015 + r() * .03, tilt: (r() - .5) * .6 }); }
    tufts.count = heads.count = 0; g.add(tufts, heads);
    const m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(); const colHead = { rh: new T.Color(0x1d1f26), pen: new T.Color(0x3f8f86), asp: new T.Color(0x4a5a2a) };
    let lastC = -1;
    function setCover(C) {
      if (Math.abs(C - lastC) < .6 && C !== 0) return; lastC = C;
      cx.clearRect(0, 0, 512, 512); cx.drawImage(base, 0, 0); cx.save(); cx.clip(path);
      const R = Math.sqrt(C / 100) * 210;
      cols.forEach(c => {
        const rr = R * c.k; if (rr < 2) return;
        if (c.sp === 'rh') { const gg = cx.createRadialGradient(c.u, c.v, 0, c.u, c.v, rr); gg.addColorStop(0, 'rgba(70,72,80,.95)'); gg.addColorStop(.6, 'rgba(160,165,170,.85)'); gg.addColorStop(.9, 'rgba(245,245,240,.8)'); gg.addColorStop(1, 'rgba(255,255,255,0)'); cx.fillStyle = gg; cx.beginPath(); cx.arc(c.u, c.v, rr, 0, 6.3); cx.fill(); cx.fillStyle = 'rgba(20,20,25,.8)'; for (let i = 0; i < rr * 1.2; i++) { const a = i * 2.4 + c.rot, d = Math.sqrt(i / (rr * 1.2)) * rr * .75; cx.beginPath(); cx.arc(c.u + Math.cos(a) * d, c.v + Math.sin(a) * d, 1.6, 0, 6.3); cx.fill(); } }
        else { const inner = c.sp === 'pen' ? '41,122,112' : '86,104,40', mid = c.sp === 'pen' ? '96,170,150' : '140,160,70'; const gg = cx.createRadialGradient(c.u, c.v, 0, c.u, c.v, rr); gg.addColorStop(0, `rgba(${inner},.95)`); gg.addColorStop(.7, `rgba(${mid},.92)`); gg.addColorStop(.86, 'rgba(250,250,245,.95)'); gg.addColorStop(1, 'rgba(255,255,255,0)'); cx.fillStyle = gg; cx.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * 6.283; const w2 = 1 + Math.sin(a * 7 + c.rot) * .05; cx.lineTo(c.u + Math.cos(a) * rr * w2, c.v + Math.sin(a) * rr * w2); } cx.fill(); cx.strokeStyle = `rgba(${inner},.35)`; cx.lineWidth = 1.2; for (let k = 1; k < 4; k++) { cx.beginPath(); cx.arc(c.u, c.v, rr * k / 4.5, 0, 6.3); cx.stroke(); } }
      });
      cx.restore(); tex.needsUpdate = true;
      // tufts
      let n = 0; const Rw = R / 512 * Math.max(w, h);
      tp.forEach(t => { const rr = Rw * t.c.k * .85; if (rr < .006) return; const x = bb.min.x + t.c.u / 512 * w + Math.cos(t.a) * t.d * rr, y = bb.min.y + (512 - t.c.v) / 512 * h + Math.sin(t.a) * t.d * rr; const hh = t.h * Math.min(1, C / 40) * (1 - t.d * .5); if (hh < .003) return;
        e.set(t.tilt, 0, t.tilt * .7); q.setFromEuler(e); m4.compose(new T.Vector3(x, topY + .001, -y), q, new T.Vector3(1, hh, 1)); tufts.setMatrixAt(n, m4); const top2 = new T.Vector3(0, hh, 0).applyEuler(e); m4.compose(new T.Vector3(x + top2.x, topY + top2.y, -y + top2.z), q, new T.Vector3(1, 1, 1)); heads.setMatrixAt(n, m4); heads.setColorAt(n, colHead[t.c.sp]); n++; });
      tufts.count = heads.count = n; tufts.instanceMatrix.needsUpdate = heads.instanceMatrix.needsUpdate = true; if (heads.instanceColor) heads.instanceColor.needsUpdate = true;
    }
    setCover(0); return { g, setCover };
  }

  BS.lab.register('fungi', (function () {
    let st, root, side, styleEl, S, disp, dispTex, cur, shelfSlots = [], raf, scopeCv, scopeRaf;
    function stepsHtml() { return ['1 · Жоспар', '2 · Тәжірибелер', '3 · Қорытынды'].map((s, i) => `<i class="${i === S.step ? 'on' : i < S.step ? 'ok' : ''}">${s}</i>`).join(''); }
    function drawDisplay() { const x = disp.getContext('2d'); x.fillStyle = '#0b1622'; x.fillRect(0, 0, 512, 128); x.fillStyle = '#37e0a0'; x.font = '600 52px Inter,monospace'; x.fillText(`${S.p.T.toFixed(0)}°C`, 24, 82); x.fillStyle = '#5fc7ff'; x.fillText(`${S.p.H}%`, 210, 82); x.fillStyle = '#ffd36a'; x.font = '600 34px Inter'; x.fillText(`${S.day.toFixed(1)} күн`, 360, 78); dispTex.needsUpdate = true; }
    function build(host) {
      st = K3.stage(host, { cam: [1.05, 2.15, 3.2], target: [.05, 1.38, 0], ground: false, shadowSize: 4, orbit: { minDist: 1, maxDist: 6, maxPolar: 1.45 }, exposure: 1.0 });
      const sc = st.scene; sc.background = new T.Color(0xdde8ef);
      const room = K3.labRoom(12, 9); room.position.set(0, 0, -1.3); sc.add(room);
      K3.mesh(K3.rb(3.6, .07, 1.3, .03), K3.mat(0x22303e, { roughness: .25, clearcoat: 1, clearcoatRoughness: .1 }), 0, .9, 0, sc);
      K3.mesh(K3.rb(3.5, .86, 1.2, .03), K3.mat(0xf1f5f8, { roughness: .5 }), 0, .43, 0, sc);
      // incubator (open box made of panels so the inside is visible)
      const inc = new T.Group(); inc.position.set(0, .935, -.12); sc.add(inc);
      const W = 1.3, H = 1.05, D = .8, th = .06; const white = K3.mat(0xf7f9fb, { roughness: .28, clearcoat: 1 }), inner = K3.mat(0xd9e2ea, { roughness: .35, metalness: .3 });
      K3.mesh(K3.rb(W, th, D, .02), white, 0, th / 2, 0, inc); K3.mesh(K3.rb(W, th, D, .02), white, 0, H - th / 2, 0, inc);
      K3.mesh(K3.rb(th, H, D, .02), white, -W / 2 + th / 2, H / 2, 0, inc); K3.mesh(K3.rb(th, H, D, .02), white, W / 2 - th / 2, H / 2, 0, inc); K3.mesh(new T.BoxGeometry(W - .1, H - .1, .02), inner, 0, H / 2, -D / 2 + .02, inc);
      const panel = K3.mesh(K3.rb(W, .2, .1, .03), K3.mat(0x1d2a38, { clearcoat: 1 }), 0, H + .1, .3, inc);
      disp = document.createElement('canvas'); disp.width = 512; disp.height = 128; dispTex = new T.CanvasTexture(disp); dispTex.encoding = T.sRGBEncoding;
      K3.mesh(new T.PlaneGeometry(.62, .155), new T.MeshBasicMaterial({ map: dispTex }), -.18, H + .1, .352, inc);
      [0xe04a4a, 0x22a35a].forEach((c, i) => K3.mesh(new T.CylinderGeometry(.03, .03, .02, 20), K3.emis(c, .9), .3 + i * .1, H + .1, .355, inc).rotation.x = Math.PI / 2);
      // shelves
      const shelfM = K3.metal(0xbfc9d2, { roughness: .3 });
      [.08, .56].forEach(y => { for (let i = 0; i < 9; i++) K3.mesh(new T.CylinderGeometry(.006, .006, D - .1, 6), shelfM, -W / 2 + .12 + i * (W - .24) / 8, y, 0, inc).rotation.x = Math.PI / 2; K3.mesh(new T.BoxGeometry(W - .14, .012, .012), shelfM, 0, y, D / 2 - .06, inc); });
      const light = new T.PointLight(0xfff0d8, .7, 2.5); light.position.set(0, H - .15, .1); inc.add(light);
      K3.mesh(new T.BoxGeometry(W - .3, .02, .05), K3.emis(0xfff4dc, 1.2), 0, H - th - .01, 0, inc);
      // door (glass) hinged on left
      const hinge = new T.Group(); hinge.position.set(-W / 2, 0, D / 2); inc.add(hinge); hinge.rotation.y = -1.15;
      K3.mesh(K3.rb(W, H, .03, .015), K3.glass(0xdff4ff, { opacity: .22 }), W / 2, H / 2, .02, hinge);
      const fr = K3.mat(0xf7f9fb, { clearcoat: 1 }); K3.mesh(new T.BoxGeometry(W, .06, .04), fr, W / 2, .03, .02, hinge); K3.mesh(new T.BoxGeometry(W, .06, .04), fr, W / 2, H - .03, .02, hinge); K3.mesh(new T.BoxGeometry(.06, H, .04), fr, W - .03, H / 2, .02, hinge);
      K3.mesh(new T.CylinderGeometry(.012, .012, .3, 10), K3.metal(), W - .08, H / 2, .07, hinge);
      // current sample on lower shelf (in petri dish)
      const dish = K3.petri(.33); dish.position.set(0, .1, .05); dish.userData.lid.visible = false; inc.add(dish); st.dish = dish;
      // previous experiments on upper shelf
      shelfSlots = [[-.4, .575, 0], [0, .575, 0], [.4, .575, 0]].map(p => { const d = K3.petri(.17); d.position.set(...p); inc.add(d); return d; });
      // props: bread loaf on board, salt, vinegar, thermo-hygrometer, magnifier
      const board = K3.mesh(K3.rb(.6, .04, .36, .02), K3.mat(0xc08a52, { roughness: .6 }), 1.15, .955, .15, sc); board.rotation.y = -.3;
      const loaf = K3.mesh(new T.CapsuleGeometry(.13, .3, 8, 20), K3.mat(0xb8702e, { roughness: .6, clearcoat: .3 }), 1.15, 1.06, .15, sc); loaf.rotation.z = Math.PI / 2; loaf.rotation.y = -.3; loaf.scale.set(1, 1, .85);
      const salt = new T.Group(); salt.position.set(-1.05, .935, .3); sc.add(salt); K3.mesh(new T.CylinderGeometry(.05, .055, .16, 24), K3.glass(0xffffff, { opacity: .5 }), 0, .08, 0, salt); K3.mesh(new T.CylinderGeometry(.045, .045, .12, 20), K3.mat(0xffffff, { roughness: .9 }), 0, .065, 0, salt); K3.mesh(new T.CylinderGeometry(.052, .052, .04, 24), K3.metal(), 0, .18, 0, salt);
      const vin = new T.Group(); vin.position.set(-1.3, .935, .05); sc.add(vin); K3.mesh(new T.CylinderGeometry(.07, .07, .3, 24), K3.glass(0xfff3d0, { opacity: .45 }), 0, .15, 0, vin); K3.mesh(new T.CylinderGeometry(.065, .065, .2, 24), K3.mat(0xf5e7b5, { transparent: true, opacity: .7 }), 0, .11, 0, vin); K3.mesh(new T.CylinderGeometry(.03, .05, .08, 16), K3.glass(0xfff3d0, { opacity: .45 }), 0, .34, 0, vin); K3.mesh(new T.CylinderGeometry(.032, .032, .04, 16), K3.mat(0xe04a4a), 0, .39, 0, vin); K3.mesh(new T.PlaneGeometry(.1, .08), K3.mat(0xffffff), 0, .15, .071, vin);
      const hyg = K3.mesh(K3.rb(.2, .26, .04, .02), K3.mat(0xffffff, { clearcoat: 1 }), -.95, 1.07, -.3, sc); K3.mesh(new T.CircleGeometry(.07, 32), K3.mat(0x0ea5b7), -.95, 1.1, -.278, sc);
      const mg = new T.Group(); mg.position.set(.75, .95, .45); mg.rotation.set(-Math.PI / 2, 0, .6); sc.add(mg); K3.mesh(new T.TorusGeometry(.08, .012, 12, 32), K3.mat(0x1d2a38), 0, 0, 0, mg); K3.mesh(new T.CylinderGeometry(.075, .075, .006, 32), K3.glass(0xe8f6ff, { opacity: .35 }), 0, 0, 0, mg).rotation.x = Math.PI / 2; K3.mesh(new T.CylinderGeometry(.014, .014, .18, 10), K3.mat(0x0ea5b7), 0, -.17, 0, mg);
      st.tag('Инкубатор', panel, .2, 'lite');
      setSample();
    }
    function setSample() { if (cur) st.dish.remove(cur.g); cur = makeSample(S.p.sub, 11 + S.runs.length * 7); cur.g.position.y = .01; cur.g.scale.setScalar(1.15); st.dish.add(cur.g); cur.setCover(cover(S.p, S.day)); }
    function refreshShelf() { shelfSlots.forEach((d, i) => { if (d.userData.s) { d.remove(d.userData.s.g); d.userData.s = null; } const run = S.runs[S.runs.length - 1 - i]; if (!run) return; const smp = makeSample(run.p.sub, 101 + i); smp.g.scale.setScalar(.55); smp.g.position.y = .01; d.add(smp.g); smp.setCover(run.c7); d.userData.s = smp; }); }
    function setDay(d) { S.day = d; if (cur) cur.setCover(cover(S.p, d)); drawDisplay(); root.querySelector('.fun-day b').textContent = d.toFixed(1); root.querySelector('.fun-cov').textContent = cover(S.p, d).toFixed(0) + '%'; drawChart(); }
    function drawChart() { const cv = side.querySelector('canvas.chart'); if (!cv) return; const ser = []; const cl = ['#9aa7b4', '#7c4ddb', '#e08a24', '#0ea5b7', '#e0458b']; S.runs.slice(-4).forEach((r, i) => ser.push({ color: cl[i % cl.length], width: 1.6, label: '#' + (S.runs.length - Math.min(4, S.runs.length) + i + 1), data: Array.from({ length: 41 }, (_, k) => [k / 4, cover(r.p, k / 4)]) })); const pts = []; for (let k = 0; k <= S.day * 4; k++) pts.push([k / 4, cover(S.p, k / 4)]); ser.push({ color: '#16a34a', width: 3, label: 'қазір', data: pts, fill: true }); BS.chart(cv, { series: ser, xMin: 0, xMax: 10, yMin: 0, yMax: 100, xLabel: 'күн', yLabel: 'зең жамылғысы, %', marks: [{ x: 7, label: '7-күн' }] }); }
    function changed(a, b) { return ['T', 'H', 'sub', 'pre'].filter(k => a[k] !== b[k]); }
    function run() {
      if (S.running) return; if (S.step === 0) { BS.toast('Алдымен жоспарды бекіт'); return; }
      S.running = true; const t0 = performance.now(); const dur = BS.TEST ? 0 : 5200;
      const tick = now => { const k = dur ? Math.min(1, (now - t0) / dur) : 1; setDay(k * 10); if (k < 1) raf = requestAnimationFrame(tick); else done(); };
      raf = requestAnimationFrame(tick); if (BS.TEST) { cancelAnimationFrame(raf); setDay(10); done(); }
      function done() { S.running = false; const c7 = cover(S.p, 7); const prev = S.runs[S.runs.length - 1]; const ch = prev ? changed(prev.p, S.p) : null; S.runs.push({ p: Object.assign({}, S.p), c7, ch }); refreshShelf(); renderSide(); BS.toast(`Тәжірибе #${S.runs.length}: 7-күні зең ${c7.toFixed(0)}%`); if (S.runs.length === 3) BS.guide.say('fungi_s3'); }
    }
    const VN = { T: 'температура', H: 'ылғалдылық', sub: 'субстрат', pre: 'консервант' };
    const go = el => BS.goHi && BS.goHi(root, el);
    function renderSide() {
      side.querySelector('.steps').innerHTML = stepsHtml(); const task = side.querySelector('.fun-task');
      if (S.step === 0) {
        task.innerHTML = `<h4>${I('target')} 1-қадам: Тәжірибені жоспарла</h4><p class="small">Нан неге тез көгереді? <b>Бір</b> факторды таңда да, болжам жаса.</p>
          <label class="f">Тәуелсіз айнымалы</label><div class="fun-chips" data-k="v">${Object.keys(VN).map(k => `<button data-v="${k}" class="${S.plan.v === k ? 'on' : ''}">${VN[k]}</button>`).join('')}</div>
          <label class="f">Болжам: зең…</label><div class="fun-chips" data-k="h">${[['up', 'жылдам өседі'], ['down', 'баяу өседі'], ['opt', 'бір оңтайлы мәнде жылдам өседі']].map(o => `<button data-v="${o[0]}" class="${S.plan.h === o[0] ? 'on' : ''}">${o[1]}</button>`).join('')}</div>
          <button class="btn sm" data-a="ok" ${S.plan.v && S.plan.h ? '' : 'disabled'} style="margin-top:8px">${I('check')} Жоспарды бекіту</button>${S.plan.v && S.plan.h ? '' : `<span class="bs-hint">${!S.plan.v ? 'Алдымен факторды таңда' : 'Енді болжамды таңда'}</span>`}`;
        task.querySelectorAll('.fun-chips').forEach(g => g.onclick = e => { const b = e.target.closest('button'); if (!b) return; S.plan[g.dataset.k] = b.dataset.v; renderSide(); });
        task.querySelector('[data-a=ok]').onclick = () => { S.step = 1; renderSide(); BS.guide.say('fungi_s2'); };
        go(!S.plan.v ? task.querySelector('[data-k=v]') : !S.plan.h ? task.querySelector('[data-k=h]') : task.querySelector('[data-a=ok]'));
      } else if (S.step === 1) {
        const fair = S.runs.filter(r => r.ch && r.ch.length === 1).length;
        task.innerHTML = `<h4>${I('flask')} 2-қадам: Тәжірибелер жүргіз</h4><p class="small">Тек <b>${VN[S.plan.v]}</b> мәнін өзгерт → <b>«Инкубацияны бастау»</b>. 3 тәжірибе жаса.</p>
          <table class="fun-tb"><tr><th>#</th><th>T</th><th>Ылғ.</th><th>Субстрат</th><th>Конс.</th><th>7-күн</th><th>Әділ?</th></tr>${S.runs.map((r, i) => `<tr><td>${i + 1}</td><td>${r.p.T}°</td><td>${r.p.H}%</td><td>${SUBS[r.p.sub][0]}</td><td>${PRES[r.p.pre][0]}</td><td><b>${r.c7.toFixed(0)}%</b></td><td>${!r.ch ? '—' : r.ch.length === 1 ? `<span class="ok">✓ ${VN[r.ch[0]]}</span>` : `<span class="bad">✗ ${r.ch.length || 0} айн.</span>`}</td></tr>`).join('') || '<tr><td colspan="7" class="mute">Әзірге тәжірибе жоқ</td></tr>'}</table>
          <div class="row small" style="margin-top:8px"><span>Тәжірибе: <b>${S.runs.length}</b>/3 · Әділ: <b>${fair}</b>/2</span><span class="sp"></span><button class="btn sm g" data-a="go" ${S.runs.length >= 3 && fair >= 2 ? '' : 'disabled'}>${I('next')} Қорытынды</button></div>${S.runs.length >= 3 && fair >= 2 ? '' : `<span class="bs-hint">${S.runs.length < 3 ? `Тағы ${3 - S.runs.length} тәжірибе жаса` : 'Тек бір айнымалыны өзгертіп, тағы бір әділ тәжірибе жаса'}</span>`}`;
        task.querySelector('[data-a=go]').onclick = () => { S.step = 2; renderSide(); };
        go(S.runs.length >= 3 && fair >= 2 ? task.querySelector('[data-a=go]') : root.querySelector('[data-a=run]'));
      } else {
        task.innerHTML = `<h4>${I('bulb')} 3-қадам: Қорытынды және инженерлік шешім</h4><p class="small">Зең қай жағдайда жылдам өсті? Нанды қалай сақтаған дұрыс?</p>
          <div class="ctlh"></div>
          <label class="f">Нанды сақтау шешімі (бірнешеуін таңда)</label><div class="fun-chips" data-k="sol">${[['cold', 'Тоңазытқышта (+4 °C)'], ['dry', 'Құрғақ, ылғалсыз жерде'], ['warm', 'Жылы, ылғалды пакетте'], ['vin', 'Сірке/тұз қосылған рецепт'], ['sun', 'Батареяның жанында']].map(o => `<button data-v="${o[0]}" class="${S.sol.includes(o[0]) ? 'on' : ''}">${o[1]}</button>`).join('')}</div>
          <button class="btn g" data-a="fin" style="margin-top:10px">${I('check')} Қорытындыны тексеру</button>`;
        const ch = task.querySelector('.ctlh'); ch.appendChild(BS.ctl('Ең жылдам өсу температурасы', { min: 0, max: 45, value: S.optT, unit: '°C' }, v => S.optT = v)); ch.appendChild(BS.ctl('Ең жылдам өсу ылғалдылығы', { min: 30, max: 100, step: 5, value: S.optH, unit: '%' }, v => S.optH = v));
        task.querySelector('[data-k=sol]').onclick = e => { const b = e.target.closest('button'); if (!b) return; const i = S.sol.indexOf(b.dataset.v); i >= 0 ? S.sol.splice(i, 1) : S.sol.push(b.dataset.v); b.classList.toggle('on'); };
        task.querySelector('[data-a=fin]').onclick = finish; go(task.querySelector('[data-a=fin]'));
      }
      drawChart();
    }
    function finish() {
      const fair = S.runs.filter(r => r.ch && r.ch.length === 1).length; const unfair = S.runs.filter(r => r.ch && r.ch.length > 1).length;
      const tOk = 1 - BS.clamp(Math.abs(S.optT - 25) / 12, 0, 1), hOk = BS.clamp((S.optH - 55) / 35, 0, 1);
      const good = ['cold', 'dry', 'vin'].filter(k => S.sol.includes(k)).length, bad = ['warm', 'sun'].filter(k => S.sol.includes(k)).length;
      const planOk = S.plan.v === 'T' ? S.plan.h === 'opt' : S.plan.v === 'pre' ? S.plan.h === 'down' : S.plan.v === 'H' ? S.plan.h === 'up' : 1;
      const score = Math.round(BS.clamp(30 * Math.min(1, fair / 2) - unfair * 4 + 10 * planOk + 15 * tOk + 15 * hOk + 30 * BS.clamp(good / 2 - bad * .5, 0, 1), 0, 100));
      BS.labDone(side, 'fungi', score, `Әділ тәжірибелер: ${fair}. Оңтайлы жағдай: ≈${S.optT} °C, ${S.optH}% (модельде ≈25 °C, 90%+). Шешім: салқын + құрғақ + қышқыл орта зеңнің өсуін тежейді.`);
    }
    function scopeView() {
      const el = root.querySelector('.fun-scope'); el.classList.toggle('on'); cancelAnimationFrame(scopeRaf); if (!el.classList.contains('on')) return;
      const x = scopeCv.getContext('2d'); const r = rng(5); const hy = []; for (let k = 0; k < 7; k++) { let px = r() * 480, py = r() * 480, a = r() * 6; const pts = [[px, py]]; for (let i = 0; i < 30; i++) { a += (r() - .5) * .5; px += Math.cos(a) * 18; py += Math.sin(a) * 18; pts.push([px, py]); } hy.push(pts); }
      const sp = Array.from({ length: 6 }, () => ({ x: 60 + r() * 360, y: 60 + r() * 360, r: 16 + r() * 10 }));
      const draw = t => { x.fillStyle = '#f2efe6'; x.fillRect(0, 0, 480, 480); x.strokeStyle = '#8a8d84'; x.lineWidth = 5; x.lineCap = 'round'; hy.forEach(p => { x.beginPath(); p.forEach((q, i) => i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1])); x.stroke(); }); sp.forEach(s => { const g = x.createRadialGradient(s.x - 4, s.y - 4, 2, s.x, s.y, s.r); g.addColorStop(0, '#6a6d78'); g.addColorStop(1, '#1d1f26'); x.fillStyle = g; x.beginPath(); x.arc(s.x, s.y, s.r, 0, 6.3); x.fill(); }); x.fillStyle = 'rgba(40,40,50,.6)'; for (let i = 0; i < 40; i++) { const a = i * 2.4, d = ((t * 8 + i * 13) % 200); x.beginPath(); x.arc(240 + Math.cos(a) * d, 240 + Math.sin(a) * d, 3, 0, 6.3); x.fill(); } x.fillStyle = '#0d2238'; x.font = '600 19px Inter'; x.textAlign = 'center'; x.fillText('Гифа · спорангий · спора', 240, 420); x.textAlign = 'left'; scopeRaf = requestAnimationFrame(n => draw(n / 1000)); };
      draw(0);
    }
    return {
      mount(r) {
        root = r; S = { step: 0, plan: {}, p: { T: 22, H: 70, sub: 'bread', pre: 'none' }, day: 0, runs: [], sol: [], optT: 15, optH: 60 };
        styleEl = document.createElement('style'); styleEl.textContent = css; document.head.appendChild(styleEl);
        root.innerHTML = `<div class="lab-grid"><div class="lab-3d"><div class="fun-day glass"><span class="small">Күн</span><b>0.0</b><span class="small">Зең жамылғысы</span><b class="fun-cov">0%</b></div>
          <canvas class="fun-scope" width="480" height="480"></canvas>
          <div class="ov bl row"><button class="btn sm ghost" data-a="scope">${I('micro')} Микроскоппен қарау</button></div></div>
          <aside class="lab-side"><div class="card task"><div class="steps"></div><div class="fun-task"></div></div>
          <div class="card"><h4>${I('thermo')} Инкубатор параметрлері</h4><div class="ctls"></div><label class="f">Субстрат</label><div class="subh"></div><label class="f">Консервант</label><div class="preh"></div>
            <div class="row" style="margin-top:12px"><button class="btn g" data-a="run">${I('play')} Инкубацияны бастау</button></div></div>
          <div class="card"><h4>${I('chart')} Өсу қисығы</h4><canvas class="chart"></canvas></div>
          <div class="card folded"><div class="fold-h"><h4 style="margin:0">${I('book')} Анықтама</h4></div><div class="fold-b small" style="margin-top:8px">Зең — көпжасушалы саңырауқұлақ. Оның денесі жіпше гифалардан (мицелийден) тұрады, спорангийлерде мыңдаған спора түзіледі. Rhizopus (ақ-қара зең) нанда, Penicillium (көкшіл-жасыл) жеміс пен ірімшікте жиі кездеседі. Өсуге жылу, ылғал және қоректік орта қажет.</div></div></aside></div>`;
        side = root.querySelector('.lab-side'); scopeCv = root.querySelector('.fun-scope');
        const cs = root.querySelector('.ctls');
        const onP = () => { if (S.running) return; S.day = 0; setSample(); setDay(0); };
        cs.appendChild(BS.ctl('Температура', { min: 2, max: 40, value: S.p.T, unit: '°C' }, v => { S.p.T = v; onP(); }));
        cs.appendChild(BS.ctl('Ауа ылғалдылығы', { min: 30, max: 100, step: 5, value: S.p.H, unit: '%' }, v => { S.p.H = v; onP(); }));
        root.querySelector('.subh').appendChild(BS.seg(Object.keys(SUBS).map(k => [k, SUBS[k][0]]), S.p.sub, v => { S.p.sub = v; onP(); }));
        root.querySelector('.preh').appendChild(BS.seg(Object.keys(PRES).map(k => [k, PRES[k][0]]), S.p.pre, v => { S.p.pre = v; onP(); }));
        root.querySelector('[data-a=run]').onclick = run; root.querySelector('[data-a=scope]').onclick = scopeView;
        build(root.querySelector('.lab-3d')); renderSide(); setDay(0);
        window.__fun = { S, run, setDay, renderSide, setP(p) { Object.assign(S.p, p); setSample(); setDay(S.day); } };
      },
      unmount() { cancelAnimationFrame(raf); cancelAnimationFrame(scopeRaf); if (st) st.dispose(); st = null; cur = null; if (styleEl) styleEl.remove(); delete window.__fun; }
    };
  })());
})();
