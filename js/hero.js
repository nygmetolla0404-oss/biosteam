/* BIOSTEAM LAB — title page: 3D "bio-island" (DNA helix, module pedestals, drifting cells) */
(function () {
  const BS = window.BS, T = window.THREE, K3 = BS.K3, I = BS.icon, esc = BS.esc;
  let st = null;
  const STEAMC = [0x2563eb, 0x0ea5b7, 0xf08a24, 0xe0458b, 0x7c4ddb];

  function hexPlatform(r, h, color, edge) {
    const g = new T.Group();
    K3.mesh(new T.CylinderGeometry(r, r * 1.02, h, 6), K3.mat(color, { clearcoat: 1, clearcoatRoughness: .12, roughness: .3 }), 0, h / 2, 0, g).rotation.y = Math.PI / 6;
    const e = K3.mesh(new T.CylinderGeometry(r * 1.025, r * 1.025, h * .18, 6, 1, true), K3.emis(edge, 1.1), 0, h * .82, 0, g); e.rotation.y = Math.PI / 6; e.castShadow = false;
    return g;
  }
  function helix(H = 4.2) {
    const g = new T.Group(); const turns = 2.6, n = 46, R = .62;
    const pA = [], pB = [];
    for (let i = 0; i <= 160; i++) { const t = i / 160, a = t * turns * Math.PI * 2, y = t * H; pA.push(new T.Vector3(Math.cos(a) * R, y, Math.sin(a) * R)); pB.push(new T.Vector3(Math.cos(a + Math.PI) * R, y, Math.sin(a + Math.PI) * R)); }
    const sm = K3.mat(0xeef6ff, { clearcoat: 1, roughness: .15, metalness: .1 });
    g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pA), 300, .07, 12), sm));
    g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pB), 300, .07, 12), K3.mat(0xd9f3f7, { clearcoat: 1, roughness: .15 })));
    const rung = new T.CylinderGeometry(.035, .035, 1, 10), ball = new T.SphereGeometry(.1, 20, 14);
    for (let i = 0; i < n; i++) {
      const t = (i + .5) / n, a = t * turns * Math.PI * 2, y = t * H; const c = STEAMC[i % 5]; const c2 = STEAMC[(i + 2) % 5];
      const A = new T.Vector3(Math.cos(a) * R, y, Math.sin(a) * R), B = new T.Vector3(Math.cos(a + Math.PI) * R, y, Math.sin(a + Math.PI) * R), M = A.clone().lerp(B, .5);
      const h1 = new T.Mesh(rung, K3.mat(c, { clearcoat: 1 })); h1.position.copy(A.clone().lerp(M, .5)); h1.scale.y = R; h1.lookAt(M); h1.rotateX(Math.PI / 2); g.add(h1);
      const h2 = new T.Mesh(rung, K3.mat(c2, { clearcoat: 1 })); h2.position.copy(B.clone().lerp(M, .5)); h2.scale.y = R; h2.lookAt(M); h2.rotateX(Math.PI / 2); g.add(h2);
      const b1 = new T.Mesh(ball, sm); b1.position.copy(A); g.add(b1); const b2 = new T.Mesh(ball, sm); b2.position.copy(B); g.add(b2);
    }
    g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    return g;
  }
  function cellBlob(col) {
    const g = new T.Group();
    g.add(new T.Mesh(new T.SphereGeometry(.34, 40, 28), K3.glass(col, { opacity: .3, envMapIntensity: 2 })));
    const nu = new T.Mesh(new T.SphereGeometry(.12, 24, 16), K3.mat(0x7c4ddb, { clearcoat: 1 })); nu.position.set(.05, .02, .03); g.add(nu);
    for (let i = 0; i < 5; i++) { const m = new T.Mesh(new T.CapsuleGeometry(.025, .07, 4, 8), K3.mat(0xf08a24)); m.position.set((Math.random() - .5) * .4, (Math.random() - .5) * .3, (Math.random() - .5) * .4); m.rotation.set(Math.random() * 3, Math.random() * 3, 0); g.add(m); }
    return g;
  }
  function miniGreenhouse() {
    const g = new T.Group();
    const dome = new T.Mesh(new T.SphereGeometry(.85, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), K3.glass(0xdff7ee, { opacity: .22 })); dome.position.y = .02; g.add(dome);
    const ribs = new T.MeshStandardMaterial({ color: 0xffffff, roughness: .3, metalness: .4 });
    for (let i = 0; i < 6; i++) { const r = new T.Mesh(new T.TorusGeometry(.85, .012, 6, 48, Math.PI), ribs); r.rotation.y = i / 6 * Math.PI; g.add(r); }
    K3.mesh(new T.CylinderGeometry(.75, .75, .08, 40), K3.mat(0x5b3d2b, { roughness: .95, clearcoat: 0 }), 0, .04, 0, g);
    for (let i = 0; i < 7; i++) {
      const a = i / 7 * Math.PI * 2, r = i ? .42 : 0; const p = new T.Group(); p.position.set(Math.cos(a) * r, .08, Math.sin(a) * r); g.add(p);
      const hgt = .25 + Math.random() * .25; K3.mesh(new T.CylinderGeometry(.012, .018, hgt, 6), K3.mat(0x2f8f46), 0, hgt / 2, 0, p);
      for (let k = 0; k < 5; k++) { const lf = new T.Mesh(new T.SphereGeometry(.08, 14, 8), K3.mat(k % 2 ? 0x34b35a : 0x47c46a, { sheen: .6, sheenColor: new T.Color(0xeaffd0) })); lf.scale.set(1, .18, .5); const b = k * 2.4; lf.position.set(Math.cos(b) * .06, hgt * (.35 + k * .13), Math.sin(b) * .06); lf.rotation.y = -b; lf.rotation.z = .5; lf.castShadow = true; p.add(lf); }
      if (i % 2) { const fr = K3.mesh(new T.SphereGeometry(.045, 16, 12), K3.mat(0xe8402f, { clearcoat: 1 }), .05, hgt * .6, 0, p); }
    }
    const led = K3.mesh(new T.BoxGeometry(.9, .03, .08), K3.emis(0xff4fa0, 1.6), 0, .72, 0, g);
    return g;
  }
  function steamCluster() {
    const g = new T.Group(); const L = 'STEAM';
    STEAMC.forEach((c, i) => {
      const a = i / 5 * Math.PI * 2; const h = new T.Group(); h.position.set(Math.cos(a) * .55, .45 + (i % 2) * .25, Math.sin(a) * .55); g.add(h);
      K3.mesh(new T.CylinderGeometry(.26, .26, .12, 6), K3.mat(c, { clearcoat: 1, clearcoatRoughness: .08 }), 0, 0, 0, h).rotation.x = Math.PI / 2;
      const s = K3.textSprite(L[i], { bg: 'rgba(0,0,0,0)', size: 90, h: .3 }); s.position.z = .08; h.add(s); h.userData.i = i; h.lookAt(0, h.position.y, 0); h.rotateY(Math.PI);
    });
    const core = K3.mesh(new T.IcosahedronGeometry(.22, 4), K3.mat(0xffffff, { clearcoat: 1, roughness: .05, metalness: .2 }), 0, .55, 0, g); g.userData.core = core;
    return g;
  }

  function build(host) {
    const s = K3.stage(host, { cam: [8.5, 7.2, 13.5], target: [-3.4, 0.5, 1.2], fov: 34, ground: false, orbit: { autoRotate: .08, minDist: 9, maxDist: 24, maxPolar: 1.35, pan: false }, shadowSize: 8, exposure: 1.05 });
    const W = new T.Group(); W.position.x = 1.4; s.scene.add(W);
    // island base: big hex with water-glass ring
    const base = hexPlatform(4.4, .5, 0xf6fafc, 0x19c2d4); base.position.y = -.5; W.add(base);
    const ring = new T.Mesh(new T.RingGeometry(4.6, 6.2, 6, 1), new T.MeshPhysicalMaterial({ color: 0x9fe1ea, transparent: true, opacity: .35, roughness: .05, clearcoat: 1 })); ring.rotation.x = -Math.PI / 2; ring.rotation.z = Math.PI / 6; ring.position.y = -.48; W.add(ring);
    const shadowP = new T.Mesh(new T.CircleGeometry(4.3, 64), new T.ShadowMaterial({ opacity: .16 })); shadowP.rotation.x = -Math.PI / 2; shadowP.position.y = .005; shadowP.receiveShadow = true; W.add(shadowP);
    // hex tile pattern on the base top
    const tileG = new T.CylinderGeometry(.42, .42, .04, 6); const tm = [K3.mat(0xe9f3f7, { clearcoat: .6 }), K3.mat(0xdff0f4, { clearcoat: .6 })];
    for (let q = -5; q <= 5; q++) for (let r = -5; r <= 5; r++) { const x = (q + r / 2) * .8, z = r * .693; if (Math.hypot(x, z) > 3.7) continue; const t = new T.Mesh(tileG, tm[(q + r + 20) % 2]); t.position.set(x, .02, z); t.receiveShadow = true; W.add(t); }
    // DNA
    const dna = helix(); dna.position.set(0, .1, 0); W.add(dna);
    const pod = hexPlatform(.95, .2, 0xffffff, 0x7c4ddb); W.add(pod);
    // pedestals
    const peds = [];
    const ped = (x, z, col, edge, obj, go, label) => { const p = hexPlatform(1.05, .35, col, edge); p.position.set(x, 0, z); W.add(p); obj.position.y = .35; p.add(obj); p.userData.go = go; peds.push(p); s.tag(label, p, 1.75, "lite"); return p; };
    ped(-2.4, 1.3, 0xffffff, 0x2563eb, K3.microscope(2.6, 0x2563eb), 'm1', '1 · BIOSTEAM тәсілі');
    ped(2.5, 1.2, 0xffffff, 0x22a35a, miniGreenhouse(), 'm2', '2 · «Жасыл болашақ»');
    const sc = steamCluster(); ped(.1, 2.7, 0xffffff, 0xe0458b, sc, 'm3', '3 · STEAM байланысы');
    const atlas = new T.Group(); const globe = K3.mesh(new T.SphereGeometry(.45, 40, 28), K3.mat(0x3aa0d8, { clearcoat: 1 }), 0, .6, 0, atlas);
    const land = K3.mesh(new T.IcosahedronGeometry(.46, 2), new T.MeshPhysicalMaterial({ color: 0x48b86a, roughness: .6, flatShading: true }), 0, .6, 0, atlas); land.scale.set(1, 1, 1); land.geometry.attributes.position.array.forEach((v, i, a) => { }); land.material.transparent = true; land.material.opacity = .9;
    { const p = land.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const v = new T.Vector3().fromBufferAttribute(p, i); const n = Math.sin(v.x * 9) * Math.cos(v.z * 7) + Math.sin(v.y * 11); v.multiplyScalar(n > .5 ? 1.0 : .9); p.setXYZ(i, v.x, v.y, v.z); } land.geometry.computeVertexNormals(); }
    ped(-.2, -2.6, 0xffffff, 0x7c4ddb, atlas, 'x', 'BioAtlas 3D');
    // drifting cells & spores
    const cells = []; [0x9fe7f0, 0xc7b8ff, 0xb8f0c8, 0xffd3e6, 0xbfe0ff, 0xd6f5ff].forEach((c, i) => { const cb = cellBlob(c); const a = i / 6 * Math.PI * 2; cb.userData = { a, r: 2.6 + (i % 3) * .6, y: 1.6 + (i % 3) * .7, sp: .12 + i * .02 }; cb.scale.setScalar(.8 + (i % 3) * .3); W.add(cb); cells.push(cb); });
    const pg = new T.BufferGeometry(); const N = 260, pp = new Float32Array(N * 3); for (let i = 0; i < N; i++) { pp[i * 3] = (Math.random() - .5) * 12; pp[i * 3 + 1] = Math.random() * 6; pp[i * 3 + 2] = (Math.random() - .5) * 12; } pg.setAttribute('position', new T.BufferAttribute(pp, 3));
    const spr = K3.canvasTex(64, 64, (x, w, h) => { const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.4, 'rgba(160,230,240,.5)'); gr.addColorStop(1, 'rgba(160,230,240,0)'); x.fillStyle = gr; x.fillRect(0, 0, w, h); });
    const pts = new T.Points(pg, new T.PointsMaterial({ size: .12, map: spr, transparent: true, depthWrite: false, color: 0xffffff })); W.add(pts);
    s.onFrame((dt, t) => {
      dna.rotation.y = t * .35;
      cells.forEach(c => { const u = c.userData; c.position.set(Math.cos(u.a + t * u.sp) * u.r, u.y + Math.sin(t * .8 + u.a) * .25, Math.sin(u.a + t * u.sp) * u.r); c.rotation.y = t * .3; });
      sc.children.forEach(h => { if (h.userData.i != null) h.position.y = .45 + (h.userData.i % 2) * .25 + Math.sin(t * 1.5 + h.userData.i) * .06; }); sc.userData.core.rotation.y = t;
      globe.rotation.y = land.rotation.y = t * .3; pts.rotation.y = t * .02;
      peds.forEach(p => { p.position.y = p.userData.hov ? Math.min(.15, p.position.y + dt) : Math.max(0, p.position.y - dt); });
    });
    s.canvas.addEventListener('pointermove', e => { const h = s.pick(e, peds, true); let p = h && h.object; while (p && !p.userData.go) p = p.parent; peds.forEach(q => q.userData.hov = q === p); s.canvas.style.cursor = p ? 'pointer' : 'grab'; });
    s.onClick(e => { const h = s.pick(e, peds, true); let p = h && h.object; while (p && !p.userData.go) p = p.parent; if (p) BS.go(p.userData.go); });
    return s;
  }

  BS.view('home', {
    enter(a, el) {
      const A = BS.AUTHOR; const u = BS.store.cur();
      el.innerHTML = `<div class="hero"><div class="hc3" style="position:absolute;inset:0"></div>
        <div class="hint3d">${I('hand')} Айналдыру — тышқанмен · Тұғырды басып бөлімге өт</div>
        <div class="txt"><div class="title-top">BIOSTEAM<br>LAB</div>
          <div class="steam-word"><b>S</b><b>T</b><b>E</b><b>A</b><b>M</b></div>
          <div class="sub">Биологияны зерттеуден инженерлік шешімге дейін: бақыла, өлше, зертте, жобала — 3D зертханада.</div>
          <div class="cta">${u ? `<a class="btn" href="#route">${I('route')} Менің траекториям</a>` : `<a class="btn" href="#reg">${I('user')} Тіркеліп бастау</a>`}<button class="btn ghost" data-a="hello">${I('sound')} Гидті тыңдау</button><a class="btn ghost" href="#classroom">${I('users')} Онлайн зертхана</a></div></div>
        <div class="qrcard glass${BS.store.get('qrfold', false) ? ' qf' : ''}"><div class="qh">${I('grid')}<span>Сайтқа QR арқылы кіру</span><i></i></div>
          <div class="qb"><img src="assets/qr.png" alt="QR" title="Үлкейту"><div class="small">Телефон камерасымен сканерле<br><b>nygmetolla0404-oss<br>.github.io/biosteam</b></div></div></div>
        <div class="authorcard glass"><img src="${A.photo}" alt=""><div><b>${A.name}</b><span>${A.role}<br>${A.school}</span></div></div>
        <div class="tiles">${['m1', 'm2', 'm3'].map(m => `<a class="tile glass" href="#${m}" style="text-decoration:none;color:inherit"><small>${BS.MODULES[m].kind}</small><b>${BS.MODULES[m].no}. ${esc(BS.MODULES[m].title)}</b></a>`).join('')}</div></div>
        <div class="grid g3" style="margin-top:20px">
          <div class="card"><h3>${I('micro')} Зерттеу</h3><p class="small">Цифрлық микроскоп, көл детективі, зең камерасы: мәселені анықтап, бақылау жүргізіп, зерттеу сұрағын құрастыр.</p></div>
          <div class="card"><h3>${I('sprout')} Инженерлік шешім</h3><p class="small">Ақылды жылыжайды автоматтандыр, элодеямен фотосинтезді өлше, суды био-сүзгімен тазарт.</p></div>
          <div class="card"><h3>${I('award')} Жеке траектория</h3><p class="small">Кіріс бақылау → жеке маршрут → XP, белгілер, органоидтар → шығыс бақылау және сертификат.</p></div></div>`;
      st = build(el.querySelector('.hc3'));
      const qc = el.querySelector('.qrcard');
      qc.querySelector('.qh').onclick = () => { qc.classList.toggle('qf'); BS.store.set('qrfold', qc.classList.contains('qf')); };
      qc.querySelector('img').onclick = () => BS.modal(`<div style="text-align:center"><h2>BIOSTEAM LAB</h2><img src="assets/qr.png" style="width:min(70vh,420px);image-rendering:pixelated"><p style="margin-top:8px"><b>https://nygmetolla0404-oss.github.io/biosteam/</b></p></div>`);
      el.querySelector('[data-a=hello]').onclick = () => BS.guide.say(['hello', 'hello2'], { force: true });
      // гид сайт ашылғанда өзі сәлемдеседі (бір сессияда бір рет)
      if (!BS.TEST && !sessionStorage.getItem('bs_hi')) { sessionStorage.setItem('bs_hi', '1'); setTimeout(() => { if (location.hash.replace('#', '') in { '': 1, home: 1 }) BS.guide.say(['hello', 'hello2'], { force: true }); }, 700); }
    },
    leave() { if (st) { st.dispose(); st = null; } }
  });
})();
