/* BIOSTEAM LAB — A: «Табиғат өнері» — phyllotaxis sunflower, symmetric flowers, 3D fractal tree, gallery */
(function () {
  const BS = window.BS, T = window.THREE, K3 = BS.K3, I = BS.icon, esc = BS.esc;
  const GOLD = 137.50776;
  const PAL = {
    sun: { name: 'Күн', p1: '#c85400', p2: '#ffb800', s1: '#7f9a2a', s2: '#3a2210', leaf: '#3f9a3c' },
    fire: { name: 'Лалагүл', p1: '#9e0f1a', p2: '#ff5a3c', s1: '#f7c843', s2: '#2a1206', leaf: '#3c8a43' },
    garden: { name: 'Бақша', p1: '#c2185b', p2: '#ffa3c8', s1: '#ffd34d', s2: '#7a3b12', leaf: '#4aa04a' },
    night: { name: 'Түн', p1: '#3b2a8f', p2: '#a597ff', s1: '#ffe27a', s2: '#141a3c', leaf: '#2e7d6b' },
    frost: { name: 'Ақ гүл', p1: '#e7a3bb', p2: '#ffffff', s1: '#f4d34a', s2: '#6c7f8f', leaf: '#5aa88a' }
  };
  const SHAPES = { round: 'Дөңгелек', pointed: 'Үшкір', notch: 'Ойықты' };
  const ORD = { 3: '3-сәулелі', 4: '4-сәулелі', 5: '5-сәулелі', 6: '6-сәулелі', bi: 'Екі жақты' };
  const CARDS = [
    { name: 'Лалагүл (қызғалдақ)', order: '6', shape: 'pointed', pal: 'fire', txt: 'Гүл серігі 6 бөліктен тұрады: 3+3. Ұштары үшкір, түсі ашық қызыл. Радиалды симметрия, 6-сәулелі.' },
    { name: 'Итмұрын (шиповник)', order: '5', shape: 'notch', pal: 'garden', txt: 'Раушан тұқымдасы: 5 күлте жапырақ, ұшы сәл ойық, қызғылт түсті. 5-сәулелі симметрия.' },
    { name: 'Традесканция', order: '3', shape: 'round', pal: 'night', txt: 'Даражарнақты өсімдік: 3 күлгін күлте, жиегі дөңгелек. 3-сәулелі симметрия.' },
    { name: 'Бұршақ гүлі', order: 'bi', shape: 'round', pal: 'frost', txt: 'Көбелек тәрізді гүл: «желкен», «қанаттар», «қайық» — тек бір симметрия осі бар (екі жақты).' },
    { name: 'Алма гүлі', order: '5', shape: 'round', pal: 'frost', txt: 'Ақ-қызғылт 5 дөңгелек күлте. 5-сәулелі радиалды симметрия, ортасында көп аталық.' }
  ];
  const css = `.ba-gal{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}.ba-gal img{width:100%;aspect-ratio:3/2;object-fit:cover;border-radius:10px;border:1px solid var(--line);cursor:pointer;background:#eef4f6}
  .ba-card{display:flex;gap:12px;align-items:flex-start;padding:12px;border-radius:14px;background:linear-gradient(135deg,#fff5fa,#f3f0ff);border:1px solid #f1d6e6}
  .ba-card .hx{width:46px;height:46px;flex:none;display:grid;place-items:center;color:#fff;background:linear-gradient(135deg,#e0458b,#7c4ddb);clip-path:polygon(25% 3%,75% 3%,100% 50%,75% 97%,25% 97%,0 50%)}
  .ba-big{font-family:var(--fh);font-size:22px}.ba-fib{display:inline-block;min-width:34px;text-align:center;padding:2px 8px;border-radius:8px;font-weight:700;background:#eef3f7}.ba-fib.on{background:#ffe9a8;color:#8a5a00}
  .ba-sw{display:flex;gap:6px;flex-wrap:wrap}.ba-sw button{border:2px solid transparent;width:34px;height:34px;border-radius:10px;cursor:pointer}.ba-sw button.on{border-color:var(--ink)}
  .ba-chk{display:flex;flex-direction:column;gap:4px;font-size:13px;margin-top:8px}.ba-chk span.ok{color:var(--good);font-weight:600}.ba-chk span.no{color:var(--bad)}`;

  /* ---------- geometry ---------- */
  // petal lies along +X (length), width on Z, cup on Y
  function petalGeo(L, W, shape, cup, droop, c1, c2) {
    const NU = 18, NV = 10, pos = [], col = [], idx = []; const A = new T.Color(c1), B = new T.Color(c2), c = new T.Color();
    for (let i = 0; i <= NU; i++) {
      const u = i / NU;
      let w = shape === 'pointed' ? Math.pow(Math.sin(Math.PI * Math.pow(u, .75)), .9) * (1 - .35 * u * u) : Math.pow(Math.sin(Math.PI * Math.pow(u, .62)), .7);
      w *= W;
      for (let j = 0; j <= NV; j++) {
        const v = j / NV * 2 - 1; let uu = u;
        if (shape === 'notch') uu = u * (1 - .16 * Math.exp(-(v * v) / .12) * Math.pow(u, 8));
        if (shape === 'round') uu = u * (1 - .05 * v * v * Math.pow(u, 6));
        const x = uu * L, z = v * w, y = cup * v * v * w * .9 - droop * uu * uu * L + .02 * Math.sin(v * 9) * w * u;
        pos.push(x, y, z);
        c.copy(A).lerp(B, Math.pow(u, .7)); const vein = 1 - .12 * Math.exp(-v * v / .01) * u; c.multiplyScalar(vein); col.push(c.r, c.g, c.b);
      }
    }
    for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) { const a = i * (NV + 1) + j, b = a + NV + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  const petalMat = () => new T.MeshPhysicalMaterial({ vertexColors: true, side: T.DoubleSide, roughness: .5, sheen: .35, sheenRoughness: .5, sheenColor: new T.Color('#fff4e0'), clearcoat: .25, clearcoatRoughness: .35, envMapIntensity: .7 });
  function leafMesh(len, col, parent) {
    const g = petalGeo(len, len * .32, 'pointed', .25, .25, new T.Color(col).multiplyScalar(.7), col);
    const m = new T.Mesh(g, new T.MeshPhysicalMaterial({ vertexColors: true, side: T.DoubleSide, roughness: .5, clearcoat: .5, sheen: .4 })); m.castShadow = true; parent.add(m); return m;
  }

  /* ---------- packing metric + spirals ---------- */
  function seedsXY(ang, N) { const a = ang * Math.PI / 180, P = new Float32Array(N * 2); for (let n = 1; n <= N; n++) { const r = Math.sqrt(n); P[(n - 1) * 2] = r * Math.cos(n * a); P[(n - 1) * 2 + 1] = r * Math.sin(n * a); } return P; }
  function nnInfo(P, N) {
    const G = new Map(), key = (x, y) => (x + 500) * 1000 + (y + 500);
    for (let i = 0; i < N; i++) { const k = key(Math.floor(P[i * 2] / 2), Math.floor(P[i * 2 + 1] / 2)); (G.get(k) || G.set(k, []).get(k)).push(i); }
    const nn = new Float32Array(N), nd = new Int32Array(N * 2);
    for (let i = 0; i < N; i++) {
      const x = P[i * 2], y = P[i * 2 + 1], gx = Math.floor(x / 2), gy = Math.floor(y / 2); let b1 = 99, b2 = 99, j1 = -1, j2 = -1;
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) { const L = G.get(key(gx + dx, gy + dy)); if (L) for (const j of L) { if (j === i) continue; const d = (P[j * 2] - x) ** 2 + (P[j * 2 + 1] - y) ** 2; if (d < b1) { b2 = b1; j2 = j1; b1 = d; j1 = j; } else if (d < b2) { b2 = d; j2 = j; } } }
      nn[i] = Math.sqrt(b1); nd[i * 2] = Math.abs(j1 - i); nd[i * 2 + 1] = Math.abs(j2 - i);
    }
    return { nn, nd };
  }
  function uniformity(ang, N = 400) {
    const P = seedsXY(ang, N), { nn, nd } = nnInfo(P, N); const bands = [[.03, .1], [.1, .2], [.2, .35], [.35, .55], [.55, .8], [.8, 1]];
    let mn = 9; bands.forEach(([a, b]) => { let s = 0, c = 0; for (let i = Math.floor(N * a); i < Math.floor(N * b); i++) { s += nn[i]; c++; } mn = Math.min(mn, s / c / 1.905); });
    const h = {}; for (let i = Math.floor(N * .7); i < N; i++) { h[nd[i * 2]] = (h[nd[i * 2]] || 0) + 1; h[nd[i * 2 + 1]] = (h[nd[i * 2 + 1]] || 0) + .7; }
    const top = Object.entries(h).sort((a, b) => b[1] - a[1]).map(e => +e[0]).filter(v => v > 0);
    const sp = []; for (const v of top) { if (sp.length < 2 && !sp.includes(v)) sp.push(v); }
    return { u: mn, spirals: sp.sort((a, b) => a - b) };
  }
  const U0 = uniformity(GOLD).u;

  /* ---------- lab ---------- */
  let st = null, S = null;
  function mount(root) {
    if (!document.getElementById('ba-css')) { const s = document.createElement('style'); s.id = 'ba-css'; s.textContent = css; document.head.appendChild(s); }
    S = { mode: 'sun', ang: 132.0, rays: 34, pal: 'sun', order: '5', shape: 'round', whorls: 1, depth: 5, bang: 28, ratio: .72, br: 3, spir: true, a: null, b: null, card: CARDS[Math.floor(Math.random() * CARDS.length)], tries: 0 };
    root.innerHTML = `<div class="lab-grid"><div class="lab-3d"><div class="ov tl glass" style="padding:10px 14px"><div class="small mute">Табиғат өнері · A</div><div class="ba-big ba-title">Күнбағыс</div></div>
      <div class="ov tr glass ba-read" style="padding:10px 14px;min-width:190px"></div>
      <div class="ov bc row"><button class="btn v sm ba-snap">${I('palette')} Галереяға қою</button></div></div>
      <aside class="lab-side">
        <div class="card task"><h4>${I('target')} Тапсырма</h4><div class="steps ba-steps"></div><p class="small ba-tx"></p></div>
        <div class="card"><div class="ba-modeh"></div><div class="ba-ctl" style="margin-top:8px"></div></div>
        <div class="card"><h4>${I('palette')} Түстер палитрасы</h4><div class="ba-sw"></div></div>
        <div class="card"><h4>${I('layers')} Менің галереям</h4><p class="small mute">«Галереяға қою» — 3D көріністің астында.</p><div class="ba-gal"></div></div>
        <div class="card"><button class="btn g ba-fin" style="width:100%" disabled>${I('check')} Нәтижені тапсыру</button></div>
      </aside></div>`;
    const q = s => root.querySelector(s); const side = q('.lab-side');
    st = K3.stage(q('.lab-3d'), { cam: [0, 2.3, 3.9], target: [0, 1.3, 0], fov: 38, orbit: { minDist: 2, maxDist: 9, autoRotate: 0 }, ground: { color: 0xe4ecf1, size: 30 }, shadowSize: 4, exposure: 1.05 });
    const art = new T.Group(); st.scene.add(art);
    // pedestal
    K3.mesh(new T.CylinderGeometry(.9, 1, .16, 64), K3.mat(0xffffff, { clearcoat: 1, roughness: .2 }), 0, .08, 0, st.scene);
    K3.mesh(new T.TorusGeometry(.95, .015, 12, 96), K3.emis(0xe0458b, .9), 0, .16, 0, st.scene).rotation.x = Math.PI / 2;
    const pot = K3.mesh(new T.CylinderGeometry(.32, .24, .38, 48), K3.mat(0x253446, { clearcoat: 1, roughness: .25 }), 0, .35, 0, st.scene);
    K3.mesh(new T.CylinderGeometry(.3, .3, .03, 48), K3.mat(0x4a3324, { roughness: 1 }), 0, .53, 0, st.scene);

    let seeds = null, rotT = 0;
    function clear() { while (art.children.length) { const c = art.children.pop(); c.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose && o.material.dispose(); }); } seeds = null; }
    function stemAndLeaves(top, pal) {
      const curve = new T.CatmullRomCurve3([new T.Vector3(0, .53, 0), new T.Vector3(.05, .95, .02), new T.Vector3(-.03, 1.35, .03), top]);
      K3.mesh(new T.TubeGeometry(curve, 40, .035, 12), K3.mat(new T.Color(pal.leaf).multiplyScalar(.85), { clearcoat: .6 }), 0, 0, 0, art);
      [[.85, 0, .45], [1.15, Math.PI * .9, .4]].forEach(([y, a, l]) => { const p = new T.Group(); p.position.set(0, y, 0); p.rotation.y = a; art.add(p); const m = leafMesh(l, pal.leaf, p); m.rotation.z = .35; });
    }
    function buildSun() {
      const pal = PAL[S.pal]; const head = new T.Group(); head.position.set(0, 1.62, .05); head.rotation.x = .8; art.add(head);
      stemAndLeaves(new T.Vector3(0, 1.58, -.02), pal);
      const N = 700, c = .024, R = c * Math.sqrt(N);
      K3.mesh(new T.SphereGeometry(R * 1.04, 48, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), K3.mat(new T.Color(pal.leaf).multiplyScalar(.8), { clearcoat: .4 }), 0, .0, 0, head).scale.y = .35;
      K3.mesh(new T.CylinderGeometry(R * 1.02, R * 1.02, .02, 64), K3.mat(new T.Color(pal.s2).multiplyScalar(.6), { roughness: .8 }), 0, .005, 0, head);
      const geo = new T.SphereGeometry(1, 14, 10); const mat = new T.MeshPhysicalMaterial({ color: 0xffffff, roughness: .32, clearcoat: .9, clearcoatRoughness: .2 });
      seeds = new T.InstancedMesh(geo, mat, N); seeds.castShadow = true; head.add(seeds); seeds.userData = { N, c, R };
      // ray petals: two rows
      const pg = petalGeo(R * 1.05, R * .2, 'pointed', .35, .12, pal.p1, pal.p2), pm = petalMat();
      for (let i = 0; i < S.rays; i++) {
        const row = i % 2, a = i / S.rays * Math.PI * 2 + row * Math.PI / S.rays; const pv = new T.Group(); pv.rotation.y = a; pv.position.y = .01 + row * .006; head.add(pv);
        const m = new T.Mesh(pg, pm); m.position.x = R * .93; m.rotation.z = .18 - row * .1 + Math.sin(i * 7.3) * .06; m.rotation.x = Math.sin(i * 3.1) * .12; m.castShadow = true; pv.add(m);
      }
      placeSeeds();
    }
    function placeSeeds() {
      if (!seeds) return; const { N, c, R } = seeds.userData; const pal = PAL[S.pal]; const a = S.ang * Math.PI / 180;
      const info = uniformity(S.ang); S.info = info; const k = info.spirals[1] || info.spirals[0] || 1;
      const M = new T.Matrix4(), q = new T.Quaternion(), sc = new T.Vector3(), p = new T.Vector3(), col = new T.Color(), A = new T.Color(pal.s1), B = new T.Color(pal.s2), Hc = new T.Color('#f4b400');
      for (let n = 1; n <= N; n++) {
        const r = c * Math.sqrt(n), t = n * a; const f = r / R;
        p.set(r * Math.cos(t), .02 + .09 * (1 - f * f), r * Math.sin(t));
        q.setFromAxisAngle(new T.Vector3(0, 1, 0), -t); const s = c * (.52 + .22 * f); sc.set(s * 1.15, s * .55, s * .85);
        M.compose(p, q, sc); seeds.setMatrixAt(n - 1, M);
        col.copy(A).lerp(B, Math.min(1, f * 1.6));
        if (S.spir && Math.abs(S.ang - GOLD) < 1.5 && ((n % k) % 2 === 0)) col.lerp(Hc, .55);
        seeds.setColorAt(n - 1, col);
      }
      seeds.instanceMatrix.needsUpdate = true; if (seeds.instanceColor) seeds.instanceColor.needsUpdate = true;
    }
    function buildFlower() {
      const pal = PAL[S.pal]; const head = new T.Group(); head.position.set(0, 1.6, .04); head.rotation.x = .55; art.add(head);
      stemAndLeaves(new T.Vector3(0, 1.56, -.02), pal);
      const L = .68, pm = petalMat();
      const shapeG = (l, w) => petalGeo(l, w, S.shape, .45, .05, pal.p1, pal.p2);
      if (S.order === 'bi') {
        // papilionaceous: banner (top), 2 wings, keel — one mirror axis
        const parts = [[Math.PI / 2, 1.35, .62, .55], [Math.PI / 2 + 1.25, .95, .4, .25], [Math.PI / 2 - 1.25, .95, .4, .25], [-Math.PI / 2 + .35, .7, .3, -.1], [-Math.PI / 2 - .35, .7, .3, -.1]];
        parts.forEach(([a, l, w, tilt]) => { const pv = new T.Group(); pv.rotation.y = a; head.add(pv); const m = new T.Mesh(shapeG(L * l, L * w * .9), pm); m.rotation.z = tilt; m.castShadow = true; pv.add(m); });
      } else {
        const n = +S.order;
        for (let w = 0; w < S.whorls; w++) for (let i = 0; i < n; i++) {
          const a = i / n * Math.PI * 2 + w * Math.PI / n; const pv = new T.Group(); pv.rotation.y = a; pv.position.y = w * .012; head.add(pv);
          const sz = w ? .78 : 1; const m = new T.Mesh(shapeG(L * sz, L * (n <= 3 ? .62 : n === 4 ? .5 : n === 5 ? .44 : .36) * sz), pm); m.rotation.z = (S.shape === 'pointed' ? .55 : .22) + w * .3; m.castShadow = true; pv.add(m);
        }
        // sepals between petals
        const sg = petalGeo(L * .45, L * .12, 'pointed', .2, .1, pal.leaf, new T.Color(pal.leaf).multiplyScalar(1.2)); const smat = petalMat();
        for (let i = 0; i < n; i++) { const pv = new T.Group(); pv.rotation.y = (i + .5) / n * Math.PI * 2; pv.position.y = -.03; head.add(pv); const m = new T.Mesh(sg, smat); m.rotation.z = -.3; pv.add(m); }
      }
      // pistil + stamens
      K3.mesh(new T.SphereGeometry(.06, 24, 16), K3.mat(pal.s1, { clearcoat: 1 }), 0, .04, 0, head).scale.y = .7;
      const ns = S.order === 'bi' ? 10 : +S.order * 2; const fil = new T.CylinderGeometry(.004, .004, .12, 6), anth = new T.SphereGeometry(.018, 10, 8);
      const fm = K3.mat(0xfff3c4), am = K3.mat(pal.s1, { clearcoat: 1 });
      for (let i = 0; i < ns; i++) { const a = i / ns * Math.PI * 2; const g = new T.Group(); g.position.set(Math.cos(a) * .07, .05, Math.sin(a) * .07); g.rotation.set(Math.sin(a) * .5, 0, -Math.cos(a) * .5); head.add(g); K3.mesh(fil, fm, 0, .06, 0, g); K3.mesh(anth, am, 0, .125, 0, g); }
    }
    function buildTree() {
      const pal = PAL[S.pal]; const segs = []; const leaves = [];
      const up = new T.Vector3(0, 1, 0);
      (function br(p, dir, len, d, rad, k) {
        const e = p.clone().addScaledVector(dir, len); segs.push([p, e, rad]);
        if (d >= S.depth) { leaves.push([e, dir]); return; }
        const n = S.br; const ref = Math.abs(dir.y) > .9 ? new T.Vector3(1, 0, 0) : up; const side = new T.Vector3().crossVectors(dir, ref).normalize();
        for (let i = 0; i < n; i++) {
          const nd = dir.clone().applyAxisAngle(side, S.bang * Math.PI / 180).applyAxisAngle(dir, (k + i) * GOLD * Math.PI / 180 + i * Math.PI * 2 / n);
          nd.lerp(up, .12).normalize(); br(e, nd, len * S.ratio, d + 1, rad * .66, k + i + 1);
        }
        if (d >= 2 && d < S.depth) leaves.push([e, dir]);
      })(new T.Vector3(0, .53, 0), up.clone(), .62, 1, .05, 0);
      const cg = new T.CylinderGeometry(.7, 1, 1, 8); cg.translate(0, .5, 0);
      const bark = new T.InstancedMesh(cg, K3.mat(0x6b4a33, { roughness: .7, clearcoat: .2 }), segs.length); bark.castShadow = true;
      const M = new T.Matrix4(), q = new T.Quaternion(), s = new T.Vector3();
      segs.forEach(([a, b, r], i) => { const d = b.clone().sub(a); q.setFromUnitVectors(up, d.clone().normalize()); s.set(r, d.length(), r); M.compose(a, q, s); bark.setMatrixAt(i, M); });
      art.add(bark);
      const lg = petalGeo(.12, .045, S.shape, .3, .1, pal.p1, pal.p2); lg.translate(0, 0, 0);
      const lm = new T.InstancedMesh(lg, petalMat(), leaves.length * 3); lm.castShadow = true; let li = 0;
      leaves.forEach(([p, dir], j) => { for (let k = 0; k < 3; k++) { const e = new T.Euler(Math.sin(j * 3.7 + k) * 1.2, j * 2.39996 + k * 2.1, .4 + Math.cos(j * 1.3 + k) * .6); q.setFromEuler(e); const sc = .7 + .5 * ((j * 7 + k * 3) % 5) / 5; s.set(sc, sc, sc); M.compose(p, q, s); lm.setMatrixAt(li++, M); } });
      art.add(lm);
      S.segCount = segs.length; S.leafCount = leaves.length * 3;
    }
    function build() {
      clear();
      if (S.mode === 'sun') buildSun(); else if (S.mode === 'flower') buildFlower(); else buildTree();
      q('.ba-title').textContent = S.mode === 'sun' ? 'Күнбағыс: филлотаксис' : S.mode === 'flower' ? 'Гүл симметриясы' : 'Фрактал ағаш';
      readout();
    }

    /* ---------- side UI ---------- */
    function steps() {
      const M = ['sun', 'flower', 'tree'];
      q('.ba-steps').innerHTML = [['a) Алтын бұрыш', S.a != null], ['b) Симметрия', S.b != null], ['c) Галерея', (BS.store.get('gallery', []).length > 0)]].map(([t, ok], i) => `<i class="${ok ? 'ok' : M[i] === S.mode ? 'on' : ''}">${ok ? '✓ ' : ''}${t}</i>`).join('');
      const tx = { sun: '<b>a)</b> Бұрышты жылжыт: тұқымдар бос орынсыз тұрсын (тығыздық ≥ 96%).', flower: '<b>b)</b> Карточкадағы гүлді құрастыр → <b>«Тексеру»</b>.', tree: '<b>c)</b> Ағашты өзгерт → <b>«Галереяға қою»</b>.' };
      q('.ba-tx').innerHTML = tx[S.mode] + '<span class="bs-hint ba-why"></span>';
      q('.ba-fin').disabled = !(S.a != null && S.b != null);
      let el = null, t = '';
      if (S.mode === 'sun') { if (S.a == null) el = q('.ba-ctl .ctl'); else { el = q('.ba-modeh'); t = 'Табылды! Енді «Гүл» режиміне өт'; } }
      else if (S.mode === 'flower') { if (S.b == null) el = q('.ba-ctl .row .btn'); else if (S.a == null) { el = q('.ba-modeh'); t = 'Енді «Күнбағыс» режимінде алтын бұрышты тап'; } else el = q('.ba-fin'); }
      else { el = BS.store.get('gallery', []).length ? (S.a != null && S.b != null ? q('.ba-fin') : q('.ba-modeh')) : q('.ba-snap'); }
      if (q('.ba-fin').disabled) t = t || `«Тапсыру» үшін: ${[S.a == null ? 'a) алтын бұрыш' : '', S.b == null ? 'b) симметрия' : ''].filter(Boolean).join(', ')}`;
      q('.ba-why').textContent = t; if (BS.goHi) BS.goHi(root, el);
    }
    function readout() {
      let h = '';
      if (S.mode === 'sun') {
        const u = S.info ? S.info.u / U0 * 100 : 0; const sp = S.info ? S.info.spirals : [];
        const fib = [8, 13, 21, 34, 55, 89];
        h = `<div class="small mute">Бұрыш</div><div class="ba-big">${S.ang.toFixed(2)}°</div><div class="small mute" style="margin-top:6px">Тығыздық (біркелкілік)</div><div class="meter" style="margin:4px 0"><i style="width:${Math.min(100, u).toFixed(0)}%;background:${u >= 96 ? 'linear-gradient(90deg,#22a35a,#7fd18b)' : 'linear-gradient(90deg,#f08a24,#ffb45e)'}"></i></div><b>${Math.min(100, u).toFixed(1)}%</b>
          <div class="small mute" style="margin-top:6px">Спиральдар саны</div><div class="row" style="gap:4px">${sp.map(v => `<span class="ba-fib ${fib.includes(v) ? 'on' : ''}">${v}</span>`).join('')}${sp.some(v => fib.includes(v)) ? '<span class="small" style="color:#8a5a00">Фибоначчи!</span>' : ''}</div>`;
      } else if (S.mode === 'flower') {
        h = `<div class="small mute">Симметрия</div><div class="ba-big">${ORD[S.order]}</div><div class="small">${S.order === 'bi' ? 'Бір симметрия осі' : 'Симметрия осі: ' + S.order + ' · бұру бұрышы ' + (360 / +S.order).toFixed(0) + '°'}</div><div class="small mute" style="margin-top:4px">Күлте: ${SHAPES[S.shape]} · ${PAL[S.pal].name}</div>`;
      } else h = `<div class="small mute">L-жүйе</div><div class="ba-big">${S.depth} деңгей</div><div class="small">Бұтақ: ${S.segCount || 0} · Жапырақ: ${S.leafCount || 0}</div><div class="small mute">Әр деңгейде бұтақ ×${S.ratio.toFixed(2)} қысқарады</div>`;
      q('.ba-read').innerHTML = h;
    }
    function controls() {
      const box = q('.ba-ctl'); box.innerHTML = '';
      const modeSeg = BS.seg([['sun', 'Күнбағыс'], ['flower', 'Гүл'], ['tree', 'Фрактал ағаш']], S.mode, v => { S.mode = v; controls(); build(); steps(); camFor(); });
      q('.ba-modeh').innerHTML = ''; q('.ba-modeh').appendChild(modeSeg);
      if (S.mode === 'sun') {
        const c1 = BS.ctl('Тармақталу бұрышы', { min: 90, max: 180, step: .5, value: S.ang, unit: '°', fmt: v => (+v).toFixed(1) }, v => { S.ang = v; c2.set(v); upd(); });
        const c2 = BS.ctl('Дәл баптау', { min: 130, max: 145, step: .01, value: S.ang, unit: '°', fmt: v => (+v).toFixed(2) }, v => { S.ang = v; c1.set(v); upd(); });
        const upd = () => { placeSeeds(); readout(); checkA(); };
        box.append(c1, c2, BS.ctl('Күлте саны', { min: 8, max: 55, value: S.rays }, v => { S.rays = v; clearTimeout(S.tm); S.tm = setTimeout(build, 120); }));
        const sp = BS.h(`<label class="row small" style="margin-top:6px;cursor:pointer"><input type="checkbox" ${S.spir ? 'checked' : ''}> Спираль тізбектерін бояу</label>`); sp.querySelector('input').onchange = e => { S.spir = e.target.checked; placeSeeds(); }; box.append(sp);
        box.append(BS.h(`<div class="note small" style="margin-top:8px">Кеңес: 360° × (1 − 1/φ) = ? Мұндағы φ ≈ 1,618 — алтын қатынас.</div>`));
      } else if (S.mode === 'flower') {
        const C = S.card;
        box.append(BS.h(`<div class="ba-card"><div class="hx">${I('leaf')}</div><div><div class="small mute">Табиғат карточкасы</div><b>${esc(C.name)}</b><div class="small">${esc(C.txt)}</div></div></div>`));
        box.append(BS.h('<label class="f">Симметрия реті</label>'), BS.seg(Object.entries(ORD), S.order, v => { S.order = v; build(); }));
        box.append(BS.h('<label class="f">Күлте пішіні</label>'), BS.seg(Object.entries(SHAPES), S.shape, v => { S.shape = v; build(); }));
        box.append(BS.h('<label class="f">Күлте шеңберлері</label>'), BS.seg([[1, '1 шеңбер'], [2, '2 шеңбер']], S.whorls, v => { S.whorls = +v; build(); }));
        const row = BS.h(`<div class="row" style="margin-top:12px"><button class="btn sm">${I('check')} Тексеру</button><button class="btn ghost sm">${I('refresh')} Басқа карточка</button></div>`); box.append(row);
        const res = BS.h('<div class="ba-chk"></div>'); box.append(res);
        row.children[0].onclick = () => {
          S.tries++; const o = S.order === C.order, sh = S.shape === C.shape, pa = S.pal === C.pal;
          res.innerHTML = `<span class="${o ? 'ok' : 'no'}">${o ? '✓' : '✗'} Симметрия реті</span><span class="${sh ? 'ok' : 'no'}">${sh ? '✓' : '✗'} Күлте пішіні</span><span class="${pa ? 'ok' : 'no'}">${pa ? '✓' : '✗'} Түсі</span>`;
          if (o) { const sc = 60 + (sh ? 25 : 0) + (pa ? 15 : 0) - Math.min(20, (S.tries - 1) * 5); if (S.b == null || sc > S.b) S.b = Math.max(40, sc); BS.toast(I('check') + ` Симметрия сәйкес! Дәлдік: ${S.b}%`); BS.guide.say('bioart_s2'); steps(); }
          else BS.toast('Симметрия реті сәйкес емес: карточкадағы күлте санын қайта санап көр.');
        };
        row.children[1].onclick = () => { S.card = CARDS[(CARDS.indexOf(C) + 1) % CARDS.length]; S.tries = 0; controls(); };
      } else {
        box.append(BS.ctl('Рекурсия тереңдігі', { min: 1, max: 6, value: S.depth }, v => { S.depth = v; reb(); }));
        box.append(BS.ctl('Бұтақ бұрышы', { min: 10, max: 60, value: S.bang, unit: '°' }, v => { S.bang = v; reb(); }));
        box.append(BS.ctl('Қысқару коэффициенті', { min: .55, max: .85, step: .01, value: S.ratio, fmt: v => (+v).toFixed(2) }, v => { S.ratio = v; reb(); }));
        box.append(BS.h('<label class="f">Әр түйіндегі бұтақ</label>'), BS.seg([[2, '2'], [3, '3']], S.br, v => { S.br = +v; reb(); }));
        box.append(BS.h('<label class="f">Жапырақ/гүл пішіні</label>'), BS.seg(Object.entries(SHAPES), S.shape, v => { S.shape = v; reb(); }));
      }
    }
    const reb = () => { clearTimeout(S.tm); S.tm = setTimeout(build, 80); };
    function swatches() {
      const box = q('.ba-sw'); box.innerHTML = Object.entries(PAL).map(([k, p]) => `<button data-k="${k}" title="${p.name}" class="${k === S.pal ? 'on' : ''}" style="background:linear-gradient(135deg,${p.p1},${p.p2})"></button>`).join('');
      box.onclick = e => { const b = e.target.closest('button'); if (!b) return; S.pal = b.dataset.k; swatches(); build(); };
    }
    function checkA() {
      if (S.mode !== 'sun' || !S.info) return; const u = S.info.u / U0 * 100;
      if (u >= 96 && S.a == null) { S.a = Math.round(40 + Math.min(10, (u - 96) * 2.5)); setTimeout(steps, 0); BS.toast(I('star') + ` Алтын бұрыш табылды: ${S.ang.toFixed(2)}°! Тығыздық ${u.toFixed(1)}%`); BS.guide.say('bioart_s1'); steps(); }
    }
    function camFor() { if (S.mode === 'tree') st.focus([0, 2.2, 5.2], [0, 1.4, 0]); else st.focus([0, 2.3, 3.9], [0, 1.3, 0]); }
    function gallery() {
      const g = BS.store.get('gallery', []); const box = q('.ba-gal');
      box.innerHTML = g.length ? g.map((x, i) => `<img data-i="${i}" src="${x.img}" alt="${esc(x.title)}" title="${esc(x.title)}">`).join('') : '<span class="small mute" style="grid-column:1/-1">Әзірге бос.</span>';
      box.onclick = e => { const im = e.target.closest('img'); if (!im) return; const x = g[+im.dataset.i]; BS.modal(`<h3>${esc(x.title)}</h3><img src="${x.img}" style="width:100%;border-radius:14px"><p class="small mute">${new Date(x.t).toLocaleString('kk-KZ')}</p>`); };
    }
    q('.ba-snap').onclick = () => {
      st.renderer.render(st.scene, st.camera); const url = st.canvas.toDataURL('image/png');
      const img = new Image(); img.onload = () => {
        const c = document.createElement('canvas'); c.width = 480; c.height = 320; const x = c.getContext('2d');
        const gr = x.createRadialGradient(240, 120, 20, 240, 160, 360); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#dbe7f1'); x.fillStyle = gr; x.fillRect(0, 0, 480, 320);
        const k = Math.max(480 / img.width, 320 / img.height); x.drawImage(img, (480 - img.width * k) / 2, (320 - img.height * k) / 2, img.width * k, img.height * k);
        x.strokeStyle = '#e0458b'; x.lineWidth = 8; x.strokeRect(4, 4, 472, 312);
        const u = BS.store.cur(); const title = (S.mode === 'sun' ? 'Күнбағыс ' + S.ang.toFixed(1) + '°' : S.mode === 'flower' ? 'Гүл · ' + ORD[S.order] : 'Фрактал ағаш · ' + S.depth) + (u ? ' — ' + u.name : '');
        x.fillStyle = 'rgba(13,34,56,.8)'; x.fillRect(0, 286, 480, 34); x.fillStyle = '#fff'; x.font = '600 15px Inter,sans-serif'; x.fillText(title, 12, 308);
        const g = BS.store.get('gallery', []); g.unshift({ img: c.toDataURL('image/jpeg', .8), t: Date.now(), title }); BS.store.set('gallery', g.slice(0, 6));
        gallery(); steps(); BS.toast(I('palette') + ' Туынды галереяға қойылды');
      }; img.src = url;
    };
    q('.ba-fin').onclick = () => {
      const sc = Math.min(100, (S.a || 0) + (S.b || 0) / 2 + (BS.store.get('gallery', []).length ? 0 : -5));
      const btn = q('.ba-fin'); btn.disabled = true;
      BS.labDone(side, 'bioart', Math.round(sc), `Алтын бұрыш: ${S.ang.toFixed(2)}° (${Math.round(S.info ? S.info.u / U0 * 100 : 0)}% тығыздық). Симметрия карточкасы: «${esc(S.card.name)}». Табиғаттағы пішін — математика мен өнердің тоғысы.`);
    };
    st.onFrame((dt, t) => { art.rotation.y = Math.sin(t * .25) * .25; });
    controls(); swatches(); build(); steps(); gallery();
    window.__bioart = { S, mode: m => { S.mode = m; controls(); build(); steps(); camFor(); return m; }, angle: a => { S.ang = a; placeSeeds(); readout(); checkA(); return (S.info.u / U0 * 100).toFixed(1) + ' ' + S.info.spirals; }, check: () => { S.order = S.card.order; S.shape = S.card.shape; S.pal = S.card.pal; controls(); swatches(); build(); root.querySelector('.ba-ctl .btn').click(); return S.b; } };
  }
  function unmount() { if (st) { st.dispose(); st = null; } if (S) clearTimeout(S.tm); S = null; delete window.__bioart; }
  BS.lab.register('bioart', { mount, unmount });
})();
