/* BIOSTEAM LAB — S: «Жасуша құрастырушы» (drag organelles into a living 3D cell, then switch-off experiments) */
(function () {
  const BS = window.BS, T = window.THREE, K3 = BS.K3, I = BS.icon, esc = BS.esc;

  if (!document.getElementById('cell3d-css')) {
    const s = document.createElement('style'); s.id = 'cell3d-css';
    s.textContent = `.cell3d-tray{display:flex;flex-wrap:wrap;gap:6px}.cell3d-tray span{font-size:11.5px;padding:4px 8px;border-radius:999px;background:#eef3f7;font-weight:600;color:#38506b}
    .cell3d-tray span.ok{background:#e3f6e9;color:#17803f}.cell3d-meters .row{gap:8px;margin:6px 0}.cell3d-meters .row b{width:74px;font-size:12px}.cell3d-meters .meter{flex:1}
    .cell3d-opt{display:block;width:100%;text-align:left;margin-top:6px;padding:9px 11px;border-radius:10px;border:1.5px solid #c8d6e2;background:#fff;cursor:pointer;font:500 13px Inter,sans-serif}
    .cell3d-opt:hover{border-color:#0ea5b7}.cell3d-opt.good{border-color:#1f9d55;background:#eefaf2}.cell3d-opt.bad{border-color:#e04a4a;background:#fff1f1}
    .cell3d-info{font-size:13px}.cell3d-legend{background:rgba(255,255,255,.9);border-radius:12px;padding:8px 12px;font-size:12px;font-weight:600;color:#38506b;box-shadow:0 6px 20px rgba(13,34,56,.12)}`;
    document.head.appendChild(s);
  }

  // id: name, function text, which cell types, why wrong
  const ORG = {
    wall: { n: 'Жасуша қабырғасы', f: 'Целлюлозадан тұрады: жасушаға пішін, беріктік береді, судан жарылып кетуден қорғайды.', only: 'plant', why: 'Жануар жасушасында целлюлозалы қабырға жоқ — оны тек серпімді мембрана қоршайды.' },
    nucleus: { n: 'Ядро + ядрошық', f: 'Тұқым қуалау ақпаратын (ДНҚ) сақтайды, жасушаның барлық процесін басқарады. Ядрошықта рибосомалар түзіледі.' },
    mito: { n: 'Митохондрия', f: 'Жасушаның «энергетикалық станциясы»: тыныс алу кезінде глюкозадан АТФ түзеді. Ішкі қатпарлары — кристалар.' },
    chloro: { n: 'Хлоропласт', f: 'Фотосинтез жүреді: жарық энергиясы арқылы CO₂ мен судан глюкоза түзіледі. Ішінде граналар бар.', only: 'plant', why: 'Жануар жасушасы фотосинтез жасамайды — дайын органикалық затпен қоректенеді, хлоропласт жоқ.' },
    er: { n: 'Эндоплазмалық тор', f: 'Мембраналық каналдар жүйесі: түйіршікті ЭПТ ақуыз, тегіс ЭПТ майлар түзеді және заттарды тасымалдайды.' },
    golgi: { n: 'Гольджи кешені', f: 'Ақуыздар мен майларды «қаптап», көпіршіктерге салып, жасушадан тыс шығарады.' },
    ribo: { n: 'Рибосомалар', f: 'Ақуыз синтезі жүретін ұсақ денешіктер: мРНҚ бойынша амин қышқылдарын тізбектейді.' },
    vacuole: { n: 'Орталық вакуоль', f: 'Жасуша шырынына толы үлкен қуыс: тургор қысымын ұстайды, қор заттар мен қалдықтарды жинайды.', only: 'plant', why: 'Жануар жасушасында үлкен орталық вакуоль болмайды — тек ұсақ ас қорыту, жиырылғыш көпіршіктер.' },
    lyso: { n: 'Лизосома', f: 'Ферменттерге толы көпіршік: қоректік заттарды, ескірген органоидтарды ыдыратады («жасуша асқазаны»).', only: 'animal', why: 'Өсімдік жасушасында бұл қызметті негізінен орталық вакуоль атқарады — оқулық бойынша лизосома жануар жасушасына тән.' },
    centriole: { n: 'Центриоль', f: 'Тоғыз үштік микротүтікшеден тұратын жұп цилиндр: жасуша бөлінгенде бөліну ұршығын түзеді.', only: 'animal', why: 'Жоғары сатыдағы өсімдіктердің жасушасында центриоль жоқ.' }
  };
  const ORDER = ['wall', 'nucleus', 'mito', 'chloro', 'er', 'golgi', 'ribo', 'vacuole', 'lyso', 'centriole'];
  const allowed = (id, type) => !ORG[id].only || ORG[id].only === type;

  // switch-off experiments: prediction options [text, correct], effect on meters
  const EXP = {
    nucleus: { q: 'Ядро «өшсе» не болады?', o: [['Жаңа ақуыз түзілмейді, жасуша біртіндеп тіршілігін тоқтатады', 1], ['Жасуша тезірек бөлінеді', 0], ['Ештеңе өзгермейді', 0]], eff: { prot: 0, atp: .55 } },
    mito: { q: 'Митохондрия жұмысы тоқтаса?', o: [['АТФ азаяды, цитоплазма ағысы баяулап тоқтайды', 1], ['Глюкоза көбірек түзіледі', 0], ['Жасуша ісінеді', 0]], eff: { atp: .08, flow: 0 } },
    chloro: { q: 'Хлоропластар «сөнсе»?', o: [['Глюкоза түзілмейді, кейін АТФ да азаяды', 1], ['Тургор артады', 0], ['Ақуыз синтезі күшейеді', 0]], eff: { glu: .05, atp: .4 } },
    ribo: { q: 'Рибосомасыз жасушада не тоқтайды?', o: [['Ақуыз синтезі', 1], ['Фотосинтез', 0], ['Судың енуі', 0]], eff: { prot: .03 } },
    er: { q: 'ЭПТ бұзылса?', o: [['Ақуыздар мен майлар тасымалданбай, көпіршіктер Гольджиге жетпейді', 1], ['АТФ екі есе артады', 0], ['Жасуша қабырғасы жұқарады', 0]], eff: { prot: .35, ves: 0 } },
    golgi: { q: 'Гольджи кешені жұмыс істемесе?', o: [['Заттар қапталмай, жасушадан сыртқа шығарылмайды', 1], ['Ядро бөлініп кетеді', 0], ['Хлоропласт көбейеді', 0]], eff: { ves: 0, waste: .6 } },
    vacuole: { q: 'Орталық вакуоль суын жоғалтса?', o: [['Тургор төмендейді, цитоплазма қабырғадан ажырайды (плазмолиз)', 1], ['Жасуша жарылады', 0], ['АТФ көбейеді', 0]], eff: { turg: .15, shrink: 1 } },
    wall: { q: 'Целлюлоза қабырғасы болмаса, тұщы суда?', o: [['Жасуша суды сіңіріп, ісініп, жарылуы мүмкін', 1], ['Жасуша кішірейеді', 0], ['Фотосинтез тоқтайды', 0]], eff: { swell: 1, turg: 1 } },
    lyso: { q: 'Лизосома жұмыс істемесе?', o: [['Қалдықтар мен ескі органоидтар ыдырамай жиналады', 1], ['Ақуыз синтезі тоқтайды', 0], ['Жасуша жасыл түске боялады', 0]], eff: { waste: 1 } },
    centriole: { q: 'Центриольдер болмаса?', o: [['Бөліну ұршығы түзілмей, жасуша қалыпты бөліне алмайды', 1], ['АТФ түзілмейді', 0], ['Мембрана ериді', 0]], eff: { div: 0 } }
  };

  let st = null, timers = [], cleanup = [];

  /* ---------- organelle models ---------- */
  function build(id) {
    const g = new T.Group(); g.userData.id = id;
    const add = (geo, mat, x = 0, y = 0, z = 0) => K3.mesh(geo, mat, x, y, z, g);
    if (id === 'nucleus') {
      add(new T.SphereGeometry(.55, 48, 32), K3.glass(0xb9a2ff, { opacity: .42 }));
      add(new T.SphereGeometry(.47, 40, 28), K3.mat(0x7c4ddb, { clearcoat: 1, roughness: .3 }));
      add(new T.SphereGeometry(.17, 24, 16), K3.mat(0x3b1d8f, { clearcoat: 1 }), .12, .1, .3);
      for (let i = 0; i < 26; i++) { const v = new T.Vector3().randomDirection().multiplyScalar(.55); const p = add(new T.TorusGeometry(.03, .01, 6, 12), K3.mat(0xe9e0ff), v.x, v.y, v.z); p.lookAt(0, 0, 0); }
      // chromatin strands
      for (let k = 0; k < 4; k++) { const pts = []; for (let i = 0; i < 8; i++) pts.push(new T.Vector3().randomDirection().multiplyScalar(.25 + Math.random() * .17)); add(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 40, .014, 6), K3.mat(0xd8c8ff)); }
    } else if (id === 'mito') {
      const outer = add(new T.CapsuleGeometry(.17, .5, 12, 24), K3.glass(0xffa65c, { opacity: .5 })); outer.rotation.z = Math.PI / 2;
      const inner = add(new T.CapsuleGeometry(.14, .46, 10, 20), K3.mat(0xf08a24, { clearcoat: .9, roughness: .3, transparent: true, opacity: .55 })); inner.rotation.z = Math.PI / 2;
      for (let i = 0; i < 7; i++) { const c = add(new T.BoxGeometry(.025, .24, .2), K3.mat(0xffd29c, { clearcoat: 1 }), -.3 + i * .1, (i % 2 ? .04 : -.04), 0); c.scale.y = .9; }
    } else if (id === 'chloro') {
      const o = add(new T.SphereGeometry(.32, 40, 24), K3.glass(0x5fd37f, { opacity: .5 })); o.scale.set(1.3, .55, .8);
      const s = add(new T.SphereGeometry(.29, 32, 20), K3.mat(0xb8efc4, { transparent: true, opacity: .4 })); s.scale.set(1.25, .5, .75);
      [-.22, 0, .22].forEach((x, j) => { for (let i = 0; i < 4; i++) add(new T.CylinderGeometry(.075, .075, .025, 24), K3.mat(0x15803d, { clearcoat: 1, roughness: .25 }), x, -.05 + i * .032, (j - 1) * .06); });
      add(new T.BoxGeometry(.6, .008, .03), K3.mat(0x22a35a), 0, .0, 0);
    } else if (id === 'er') {
      for (let l = 0; l < 4; l++) { const pts = []; for (let i = 0; i <= 12; i++) { const t = i / 12; pts.push(new T.Vector3(-.5 + t, Math.sin(t * 9 + l) * .07 + l * .085 - .13, Math.cos(t * 6 + l) * .1)); } const tb = add(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 60, .035, 10), K3.mat(0x5b8cff, { clearcoat: .8, roughness: .3 })); tb.scale.z = 1.6; for (let r = 0; r < 10; r++) { const p = pts[Math.floor(Math.random() * pts.length)]; add(new T.SphereGeometry(.018, 8, 6), K3.mat(0x1e3a8a), p.x, p.y + .04, p.z * 1.6); } }
    } else if (id === 'golgi') {
      for (let i = 0; i < 5; i++) { const d = add(new T.TorusGeometry(.3 - i * .025, .035, 10, 40, Math.PI * .9), K3.mat(0xe0458b, { clearcoat: 1, roughness: .25 }), 0, i * .075 - .15, 0); d.rotation.z = Math.PI * .55; d.rotation.x = Math.PI / 2; d.scale.z = .5; }
      for (let i = 0; i < 5; i++) add(new T.SphereGeometry(.045, 16, 12), K3.mat(0xff9cc8, { clearcoat: 1 }), .25 + Math.random() * .12, (Math.random() - .5) * .3, (Math.random() - .5) * .2);
    } else if (id === 'ribo') {
      for (let i = 0; i < 20; i++) { const v = new T.Vector3().randomDirection().multiplyScalar(Math.random() * .3); const a = add(new T.SphereGeometry(.035, 12, 8), K3.mat(0x1d4ed8, { clearcoat: 1 }), v.x, v.y, v.z); add(new T.SphereGeometry(.025, 10, 8), K3.mat(0x60a5fa), v.x + .03, v.y + .02, v.z); }
    } else if (id === 'vacuole') {
      add(new T.SphereGeometry(.5, 48, 32), K3.glass(0x7dd3fc, { opacity: .38, envMapIntensity: 2 }));
      add(new T.SphereGeometry(.47, 32, 24), new T.MeshPhysicalMaterial({ color: 0xbfe9ff, transparent: true, opacity: .25, roughness: .1, side: T.BackSide }));
    } else if (id === 'lyso') {
      add(new T.SphereGeometry(.2, 32, 24), K3.glass(0xc084fc, { opacity: .5 }));
      for (let i = 0; i < 12; i++) { const v = new T.Vector3().randomDirection().multiplyScalar(Math.random() * .13); add(new T.IcosahedronGeometry(.025, 0), K3.mat(0x6d28d9), v.x, v.y, v.z); }
    } else if (id === 'centriole') {
      [0, 1].forEach(k => { const c = new T.Group(); g.add(c); if (k) { c.rotation.x = Math.PI / 2; c.position.set(.22, 0, 0); } for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; for (let j = 0; j < 3; j++) K3.mesh(new T.CylinderGeometry(.018, .018, .32, 8), K3.mat(0x0ea5b7, { clearcoat: 1 }), Math.cos(a + j * .12) * (.1 + j * .015), 0, Math.sin(a + j * .12) * (.1 + j * .015), c); } });
    } else if (id === 'wall') {
      const w = add(K3.rb(.8, .5, .6, .12), K3.mat(0x4ade80, { transparent: true, opacity: .55, clearcoat: 1 }));
      add(new T.BoxGeometry(.82, .02, .62), K3.mat(0x15803d), 0, .1, 0); add(new T.BoxGeometry(.02, .52, .62), K3.mat(0x15803d), .1, 0, 0);
    }
    return g;
  }
  const glowify = (g, c) => g.traverse(m => { if (m.isMesh && m.material && m.material.emissive) { m.material = m.material.clone(); m.material.emissive = new T.Color(c); m.material.emissiveIntensity = 0; m.userData.glow = 1; } });

  BS.lab.register('cell3d', {
    mount(root) {
      let type = 'plant', step = 0, errors = 0, wrongPred = 0, exps = 0, placed = {}, tray = [], copies = {}, finished = false;
      const meters = { atp: 1, prot: 1, glu: 1, turg: 1, waste: .05 }, target = { atp: 1, prot: 1, glu: 1, turg: 1, waste: .05 };
      const fx = { flow: 1, ves: 1, shrink: 0, swell: 0, div: 1 };
      root.innerHTML = `<div class="lab-grid"><div class="lab-3d c3"><div class="ov tl cell3d-legend"></div><div class="ov cell3d-legend hint" style="top:14px;left:50%;transform:translateX(-50%);max-width:60%;text-align:center">Органоидты науадан (алдыңғы бөлік) тышқанмен ұстап, жасуша ішіне сүйреңіз</div></div>
        <aside class="lab-side"><div class="steps"><i class="on">1 · Жасуша түрі</i><i>2 · Құрастыру</i><i>3 · Функция тексеру</i></div>
        <div class="card task"><h4>${I('cell')} Тапсырма</h4><p class="small c3-tx">Органоидты 3D науадан сүйреп, жасушаға таста.</p><span class="bs-hint c3-why"></span>
        <div class="row"><span class="small"><b>Жасуша:</b></span><span class="tsel"></span></div></div>
        <div class="card"><h4>${I('layers')} Органоидтар</h4><div class="cell3d-tray"></div><div class="row small" style="margin-top:8px"><span>Қате әрекет: <b class="errs">0</b></span><span class="sp"></span><span>Орнатылды: <b class="cnt">0</b></span></div></div>
        <div class="card cell3d-info"><h4>${I('bulb')} Органоид қызметі</h4><div class="info mute small">Органоидты басқанда қызметі осында шығады.</div></div>
        <div class="card exp" style="display:none"><h4>${I('flask')} Функция тексеру</h4><div class="cell3d-meters"></div><p class="small mute expHint">Органоидты таңда → салдарын болжа (2 рет).</p><div class="expBtns row" style="gap:6px"></div><div class="pred"></div></div></aside></div>`;
      const side = root.querySelector('.lab-side'), q = s => root.querySelector(s);
      const legend = q('.ov.tl');
      st = K3.stage(q('.c3'), { cam: [0, 6.8, 10.4], target: [0, 1.2, 1.3], fov: 42, ground: { color: 0xdbe7ef, size: 40 }, orbit: { minDist: 5, maxDist: 15, maxPolar: 1.35 }, exposure: 1.05, shadowSize: 6 });
      st.scene.fog = new T.Fog(0xe4eef4, 14, 30);
      const cell = new T.Group(); cell.position.y = 1.95; st.scene.add(cell);
      let mem = null, cyto = null, wallMesh = null, ghostWall = null, particles = null, vesicles = [], waste = null;
      const pedestal = K3.mesh(new T.CylinderGeometry(2.6, 2.9, .2, 64), K3.mat(0xffffff, { clearcoat: 1, roughness: .2 }), 0, .1, 0, st.scene);
      K3.mesh(new T.TorusGeometry(2.62, .03, 8, 100), K3.emis(0x0ea5b7, 1.2), 0, .21, 0, st.scene).rotation.x = Math.PI / 2;
      const trayMesh = K3.mesh(K3.rb(6.6, .12, 2.5, .06), K3.mat(0x0d2238, { clearcoat: 1, roughness: .2 }), 0, .12, 3.95, st.scene);
      K3.mesh(new T.BoxGeometry(6.4, .02, .04), K3.emis(0x0ea5b7, 1.5), 0, .19, 2.72, st.scene);

      const R = () => type === 'plant' ? [2.15, 1.25, 1.55] : [2.25, 1.4, 1.75];
      const SLOTS = {
        plant: { nucleus: [[-1.3, .25, -.6]], vacuole: [[.45, 0, .05]], mito: [[1.55, .55, .85], [-1.5, -.6, .7], [1.6, -.7, -.9]], chloro: [[1.55, .75, -.6], [-.6, .85, 1.0], [1.6, -.5, .55], [-1.65, .7, .5], [.3, -.95, 1.1]], er: [[-1.2, -.45, .65]], golgi: [[-.4, -.85, -1.0]], ribo: [[-1.6, .1, .2], [1.75, .1, -.1], [-.2, .95, -1.0]], wall: [[0, 0, 0]] },
        animal: { nucleus: [[-.2, .1, -.2]], mito: [[1.3, .35, .5], [-1.3, -.4, .6], [.9, -.5, -.9]], er: [[-.4, -.35, .85]], golgi: [[1.0, .2, -.7]], ribo: [[-1.4, .3, -.3], [.6, .6, .9], [1.5, -.3, .2]], lyso: [[1.4, .55, -.1], [-.9, .6, .7], [.2, -.75, .9]], centriole: [[.7, .55, .15]] }
      };

      function buildCell() {
        [mem, cyto, wallMesh, ghostWall, particles, waste].forEach(o => o && cell.remove(o));
        Object.values(copies).flat().forEach(o => cell.remove(o)); copies = {}; vesicles.forEach(v => cell.remove(v)); vesicles = [];
        const r = R();
        if (type === 'plant') {
          mem = K3.mesh(K3.rb(r[0] * 2, r[1] * 2, r[2] * 2, .45, 4), K3.glass(0xa7f3d0, { opacity: .2, envMapIntensity: 1.8 }), 0, 0, 0, cell);
          cyto = K3.mesh(K3.rb(r[0] * 2 - .1, r[1] * 2 - .1, r[2] * 2 - .1, .4, 3), new T.MeshPhysicalMaterial({ color: 0xe8fbef, transparent: true, opacity: .2, side: T.BackSide, depthWrite: false }), 0, 0, 0, cell);
          ghostWall = new T.Mesh(K3.rb(r[0] * 2 + .3, r[1] * 2 + .3, r[2] * 2 + .3, .55, 2), new T.MeshBasicMaterial({ color: 0x22a35a, wireframe: true, transparent: true, opacity: .12 })); cell.add(ghostWall);
        } else {
          const geo = new T.SphereGeometry(1, 96, 64); const p = geo.attributes.position, v = new T.Vector3();
          for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = 1 + .05 * Math.sin(v.x * 4 + v.y * 3) + .03 * Math.sin(v.z * 7); p.setXYZ(i, v.x * n, v.y * n, v.z * n); } geo.computeVertexNormals();
          mem = new T.Mesh(geo, K3.glass(0xfbcfe8, { opacity: .24, envMapIntensity: 1.8 })); mem.scale.set(...r); cell.add(mem);
          cyto = new T.Mesh(geo, new T.MeshPhysicalMaterial({ color: 0xfff0f6, transparent: true, opacity: .2, side: T.BackSide, depthWrite: false })); cyto.scale.set(r[0] * .97, r[1] * .97, r[2] * .97); cell.add(cyto);
        }
        // cytoplasm particles (cyclosis)
        const N = 420, pos = new Float32Array(N * 3); const ang = new Float32Array(N), rad = new Float32Array(N), hy = new Float32Array(N);
        for (let i = 0; i < N; i++) { ang[i] = Math.random() * 6.28; rad[i] = .3 + Math.random() * .62; hy[i] = (Math.random() - .5) * 1.6; }
        const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(pos, 3));
        particles = new T.Points(pg, new T.PointsMaterial({ color: type === 'plant' ? 0x3fb56a : 0xd9468f, size: .045, transparent: true, opacity: .7 })); particles.userData = { ang, rad, hy }; cell.add(particles);
        const wg = new T.BufferGeometry(); const wp = new Float32Array(150 * 3); for (let i = 0; i < 150; i++) { const v = new T.Vector3().randomDirection().multiplyScalar(Math.random() * .8); wp.set([v.x * r[0], v.y * r[1], v.z * r[2]], i * 3); } wg.setAttribute('position', new T.BufferAttribute(wp, 3));
        waste = new T.Points(wg, new T.PointsMaterial({ color: 0x7a4a1e, size: .09, transparent: true, opacity: 0 })); cell.add(waste);
        [mem, cyto, ghostWall].forEach(o => o && (o.castShadow = false));
        legend.innerHTML = type === 'plant' ? 'Өсімдік жасушасы' : 'Жануар жасушасы';
      }

      function buildTray() {
        tray.forEach(o => st.scene.remove(o)); tray = [];
        const left = ORDER.filter(id => !placed[id]);
        left.forEach((id, i) => { const g = build(id); g.scale.setScalar(.75); g.position.set(-2.6 + (i % 5) * 1.3, .52, 3.35 + Math.floor(i / 5) * 1.15); g.userData.home = g.position.clone(); st.scene.add(g); tray.push(g); });
        trayTags.forEach(t => t.remove2()); trayTags = tray.map(g => st.tag(ORG[g.userData.id].n, g, .42, 'lite'));
        drawTray();
      }
      let trayTags = [];
      function drawTray() {
        q('.cell3d-tray').innerHTML = ORDER.map(id => `<span class="${placed[id] ? 'ok' : ''}">${placed[id] ? '✓ ' : ''}${ORG[id].n}</span>`).join('');
        q('.errs').textContent = errors; const need = ORDER.filter(id => allowed(id, type)); q('.cnt').textContent = need.filter(id => placed[id]).length + ' / ' + need.length; guideNext();
      }
      function info(id, bad) { const o = ORG[id]; q('.info').innerHTML = bad ? `<div class="note warn"><b>${o.n} — бұл жасушаға тән емес.</b><br>${o.why}</div>` : `<b style="color:#1d4ed8">${o.n}</b><br>${o.f}`; q('.info').classList.remove('mute'); }

      function place(id) {
        placed[id] = true; const sl = SLOTS[type][id] || [[0, 0, 0]];
        if (id === 'wall') {
          cell.remove(ghostWall); const r = R();
          wallMesh = K3.mesh(K3.rb(r[0] * 2 + .3, r[1] * 2 + .3, r[2] * 2 + .3, .55, 4), new T.MeshPhysicalMaterial({ color: 0x4ade80, transparent: true, opacity: .2, roughness: .25, clearcoat: 1, envMapIntensity: 1.5, depthWrite: false, side: T.DoubleSide }), 0, 0, 0, cell);
          const edges = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(r[0] * 2 + .3, r[1] * 2 + .3, r[2] * 2 + .3)), new T.LineBasicMaterial({ color: 0x15803d, transparent: true, opacity: .5 })); wallMesh.add(edges); wallMesh.castShadow = false;
          copies.wall = [wallMesh];
        } else {
          copies[id] = sl.map((p, k) => { const g = build(id); g.position.fromArray(p); g.rotation.set(Math.random(), Math.random() * 6, Math.random() * .6); if (id === 'vacuole') g.scale.setScalar(type === 'plant' ? 2.2 : .8); if (id === 'nucleus' && type === 'plant') g.scale.setScalar(.85); glowify(g, 0x7fe7ff); g.userData.pulse = 1; g.userData.ph = k; cell.add(g); return g; });
        }
        info(id); drawTray(); buildTray();
        const need = ORDER.filter(x => allowed(x, type)); if (need.every(x => placed[x])) setTimeout(startExp, BS.TEST ? 0 : 700);
      }
      function reject(id) { errors++; info(id, true); BS.toast(I('close') + ' ' + ORG[id].n + ' бұл жасушаға тән емес'); drawTray(); }

      // ---- drag & drop
      const plane = new T.Plane(new T.Vector3(0, 1, 0), -1.9); const hitP = new T.Vector3(); let drag = null;
      const host = q('.c3');
      const down = e => {
        if (step !== 1 || e.button !== 0) return; const h = st.pick(e, tray, true); if (!h) return;
        let g = h.object; while (g && !tray.includes(g)) g = g.parent; if (!g) return;
        drag = g; st.orbit.enabled = false; info(g.userData.id); g.scale.setScalar(.9); q('.hint').style.opacity = 0;
      };
      const move = e => { if (!drag) return; if (st.ray(e).ray.intersectPlane(plane, hitP)) { drag.position.lerp(new T.Vector3(hitP.x, 2.2, hitP.z), .6); } };
      const up = () => {
        if (!drag) return; const g = drag; drag = null; st.orbit.enabled = true; const id = g.userData.id;
        const lp = cell.worldToLocal(g.position.clone()); const r = R(); const inside = (lp.x / r[0]) ** 2 + (lp.z / r[2]) ** 2 < 1.25;
        if (inside) { if (allowed(id, type)) place(id); else { reject(id); g.position.copy(g.userData.home); g.scale.setScalar(.75); } }
        else { g.position.copy(g.userData.home); g.scale.setScalar(.75); }
      };
      host.addEventListener('pointerdown', down, true); window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
      cleanup.push(() => { host.removeEventListener('pointerdown', down, true); window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); });
      st.onClick(e => { if (step < 2) return; const all = Object.values(copies).flat(); const h = st.pick(e, all, true); if (!h) return; let g = h.object; while (g && !g.userData.id) g = g.parent; if (g) info(g.userData.id); });

      function setSteps() { root.querySelectorAll('.steps i').forEach((s, i) => { s.className = i < step ? 'ok' : i === step ? 'on' : ''; }); guideNext(); }
      function guideNext() {
        const tx = q('.c3-tx'), why = q('.c3-why'); if (!tx) return; let el = null, t = '';
        if (step <= 1) { tx.textContent = 'Органоидты 3D науадан сүйреп, жасушаға таста.'; const need = ORDER.filter(x => allowed(x, type)); const left = need.filter(x => !placed[x]).length; el = q('.cell3d-tray'); t = left ? `Тағы ${left} органоид орнына қой` : ''; }
        else if (step === 2) { tx.textContent = 'Бір органоидты «өшір» де, не болатынын болжа.'; const f = q('[data-fin]'); if (f) el = f; else if (q('.pred .cell3d-opt') && !q('.pred .cell3d-opt.good, .pred .cell3d-opt.bad')) el = q('.pred .note'); else { el = q('.expBtns'); t = exps < 2 ? `Тағы ${2 - exps} тәжірибе` : ''; } }
        else tx.textContent = 'Дайын!';
        if (why) why.textContent = t; if (BS.goHi) BS.goHi(side, el);
      }
      // ---- step 0 → choose type
      const tsel = BS.seg([['plant', 'Өсімдік'], ['animal', 'Жануар']], type, v => { if (step > 1) return; type = v; placed = {}; errors = 0; buildCell(); buildTray(); step = 1; setSteps(); BS.guide && BS.guide.say('cell3d_s1'); });
      q('.tsel').appendChild(tsel);

      // ---- step 2: experiments
      function startExp() {
        step = 2; setSteps(); q('.exp').style.display = ''; q('.hint').textContent = 'Жасуша тірі: цитоплазма ағып тұр. Органоидты «өшіріп» көріңіз.'; q('.hint').style.opacity = 1;
        tray.forEach(o => st.scene.remove(o)); trayTags.forEach(t => t.remove2()); trayTags = []; tray = []; trayMesh.visible = false; st.focus([0, 5.2, 6.4], [0, 1.9, 0]);
        const ids = ORDER.filter(x => allowed(x, type));
        q('.expBtns').innerHTML = ids.map(id => `<button class="btn ghost sm" data-id="${id}">${ORG[id].n}</button>`).join('');
        q('.expBtns').onclick = e => { const b = e.target.closest('button'); if (b && !busy) predict(b.dataset.id); };
        drawMeters(); BS.guide && BS.guide.say('cell3d_s2');
      }
      let busy = false, off = null;
      function drawMeters() {
        const M = [['atp', 'АТФ'], ['prot', 'Ақуыз'], ...(type === 'plant' ? [['glu', 'Глюкоза'], ['turg', 'Тургор']] : []), ['waste', 'Қалдық']];
        q('.cell3d-meters').innerHTML = M.map(([k, n]) => `<div class="row"><b>${n}</b><div class="meter"><i data-k="${k}" style="width:${Math.round(meters[k] * 100)}%;${k === 'waste' ? 'background:linear-gradient(90deg,#c08a3e,#7a4a1e)' : ''}"></i></div></div>`).join('');
      }
      function predict(id) {
        restore(); const E = EXP[id]; const opts = E.o.map((o, i) => ({ o, i })).sort(() => Math.random() - .5);
        q('.pred').innerHTML = `<div class="note" style="margin-top:10px"><b>${E.q}</b>${opts.map(x => `<button class="cell3d-opt" data-c="${x.o[1]}">${x.o[0]}</button>`).join('')}</div>`;
        guideNext();
        q('.pred').onclick = e => {
          const b = e.target.closest('.cell3d-opt'); if (!b || busy) return; busy = true; const ok = b.dataset.c === '1';
          b.classList.add(ok ? 'good' : 'bad'); if (!ok) { wrongPred++; q('.pred .cell3d-opt[data-c="1"]').classList.add('good'); }
          switchOff(id); exps++;
          setTimeout(() => {
            busy = false;
            q('.pred').insertAdjacentHTML('beforeend', `<div class="note ${ok ? 'ok' : 'warn'}" style="margin-top:8px">${ok ? 'Болжамыңыз модельмен расталды!' : 'Модель басқа нәтиже көрсетті — жасыл нұсқаны қараңыз.'} Тәжірибе: ${exps}/2</div>`);
            if (exps >= 2 && !finished) q('.pred').insertAdjacentHTML('beforeend', `<button class="btn g" style="margin-top:10px" data-fin>${I('check')} Нәтижені бекіту</button>`);
            const f = q('[data-fin]'); if (f) f.onclick = finish; guideNext();
          }, BS.TEST ? 0 : 1600);
        };
      }
      function switchOff(id) {
        off = id; const E = EXP[id].eff; Object.assign(target, { atp: 1, prot: 1, glu: 1, turg: 1, waste: .05 });
        ['atp', 'prot', 'glu', 'turg', 'waste'].forEach(k => { if (E[k] != null) target[k] = E[k]; });
        if (E.flow != null) fx.flow = E.flow; if (E.ves != null) fx.ves = E.ves; if (E.shrink) fx.shrink = 1; if (E.swell) fx.swell = 1; if (E.div != null) fx.div = 0;
        (copies[id] || []).forEach(g => g.traverse(m => { if (m.isMesh) { m.userData.mat0 = m.userData.mat0 || m.material; m.material = new T.MeshStandardMaterial({ color: 0x8a95a3, roughness: .8, transparent: true, opacity: .55 }); } }));
        if (id === 'centriole') BS.toast(I('close') + ' Бөліну ұршығы түзілмеді — митоз тоқтады');
      }
      function restore() {
        if (off) (copies[off] || []).forEach(g => g.traverse(m => { if (m.isMesh && m.userData.mat0) m.material = m.userData.mat0; }));
        off = null; Object.assign(target, { atp: 1, prot: 1, glu: 1, turg: 1, waste: .05 }); Object.assign(fx, { flow: 1, ves: 1, shrink: 0, swell: 0, div: 1 });
      }
      function finish() {
        if (finished) return; finished = true; step = 3; setSteps();
        const score = BS.clamp(100 - errors * 10 - wrongPred * 15, 25, 100);
        BS.labDone(side, 'cell3d', score, `${type === 'plant' ? 'Өсімдік' : 'Жануар'} жасушасы құрастырылды. Қате әрекет: ${errors}, болжам қатесі: ${wrongPred}.`);
      }

      // ---- animation
      let flowS = 1;
      st.onFrame((dt, t) => {
        flowS += (fx.flow - flowS) * Math.min(1, dt * 1.5);
        if (particles) {
          const { ang, rad, hy } = particles.userData, p = particles.geometry.attributes.position, r = R();
          for (let i = 0; i < ang.length; i++) { ang[i] += dt * .35 * flowS * (1.2 - rad[i] * .5); const rr = rad[i]; p.setXYZ(i, Math.cos(ang[i]) * rr * r[0] * .92, hy[i] * r[1] * .5 + Math.sin(ang[i] * 3 + i) * .05, Math.sin(ang[i]) * rr * r[2] * .9); }
          p.needsUpdate = true;
        }
        for (const k in meters) meters[k] += (target[k] - meters[k]) * Math.min(1, dt * (BS.TEST ? 30 : 1.2));
        root.querySelectorAll('.cell3d-meters i').forEach(i => { i.style.width = Math.round(meters[i.dataset.k] * 100) + '%'; });
        if (waste) waste.material.opacity = BS.clamp((meters.waste - .1) * 1.1, 0, .9);
        // mitochondria pulse with ATP, glow on fresh placements
        Object.entries(copies).forEach(([id, arr]) => arr.forEach(g => {
          if (id === 'mito' && off !== 'mito') { const s = 1 + Math.sin(t * 4 + g.userData.ph) * .05 * meters.atp; g.scale.setScalar(s); }
          if (id === 'ribo') g.rotation.y += dt * .3 * meters.prot;
          g.traverse(m => { if (m.userData.glow && m.material.emissive) m.material.emissiveIntensity = Math.max(0, .5 * Math.sin(t * 2 + g.userData.ph) - .1) * (off === id ? 0 : .6); });
        }));
        // turgor / swelling
        const k = 1 - .14 * fx.shrink * (1 - meters.turg) + (fx.swell ? .08 + Math.sin(t * 5) * .02 : 0);
        if (mem) { const base = type === 'plant' ? [1, 1, 1] : R(); mem.scale.set(base[0] * k, base[1] * k, base[2] * k); if (cyto) cyto.scale.set(base[0] * k * .97, base[1] * k * .97, base[2] * k * .97); }
        // vesicles ER → Golgi → membrane
        if (step === 2 && copies.golgi && fx.ves > 0 && Math.random() < dt * 1.5) {
          const v = K3.mesh(new T.SphereGeometry(.06, 12, 8), K3.mat(0xff9cc8, { clearcoat: 1 }), 0, 0, 0, cell); v.position.copy(copies.golgi[0].position); v.userData.dir = copies.golgi[0].position.clone().setY(0).normalize().add(new T.Vector3(0, (Math.random() - .5) * .4, 0)); v.userData.life = 0; vesicles.push(v);
        }
        vesicles = vesicles.filter(v => { v.userData.life += dt; v.position.addScaledVector(v.userData.dir, dt * .5); if (v.userData.life > 2.6) { cell.remove(v); return false; } return true; });
        cell.rotation.y = Math.sin(t * .15) * .15;
      });

      buildCell(); buildTray(); step = 1; setSteps();
      // test helpers
      window.__cell3d = { type: v => { tsel.set(v); type = v; placed = {}; buildCell(); buildTray(); }, auto: () => { ORDER.filter(x => allowed(x, type)).forEach(place); return 'placed'; }, reject: id => reject(id), exp: id => { predict(id); const b = q('.pred .cell3d-opt[data-c="1"]'); b && b.click(); return off; }, finish: () => { finish(); return 'done'; } };
    },
    unmount() { if (st) { st.dispose(); st = null; } cleanup.forEach(f => f()); cleanup = []; timers.forEach(clearTimeout); timers = []; delete window.__cell3d; }
  });
})();
