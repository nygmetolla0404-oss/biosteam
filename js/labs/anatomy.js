/* BIOSTEAM LAB — «Адам анатомиясы 3D»: glass body, organs, layers, placement puzzle, system paths */
(function () {
  const BS = window.BS, T = window.THREE, K3 = BS.K3, I = BS.icon, esc = BS.esc;
  if (!document.getElementById('anat-css')) document.head.appendChild(BS.h(`<style id="anat-css">
    .anat-tray{display:flex;flex-wrap:wrap;gap:8px}
    .anat-card{display:flex;align-items:center;gap:8px;padding:8px 11px;border-radius:12px;background:#fff;border:1.5px solid var(--line2);font-size:13px;font-weight:600;cursor:grab;user-select:none;touch-action:none;transition:transform .15s}
    .anat-card i{width:14px;height:14px;border-radius:50%;flex:none}
    .anat-card.shake{animation:anatsh .4s}
    @keyframes anatsh{25%{transform:translateX(-6px)}75%{transform:translateX(6px)}}
    .anat-ghost{position:fixed;z-index:100;pointer-events:none;transform:translate(-50%,-50%) scale(1.08);box-shadow:var(--sh2)}
    .anat-info b{font-family:var(--fh)} .anat-info .fact{margin-top:8px;padding:8px 10px;border-radius:10px;background:#fff6e6;font-size:12.5px}
    .anat-layers{display:flex;flex-wrap:wrap;gap:6px}
    .anat-layers label{display:flex;align-items:center;gap:6px;padding:6px 10px;border-radius:10px;background:#eef3f7;font-size:12.5px;font-weight:600;cursor:pointer}
    .anat-seq{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
    .anat-seq span{padding:5px 9px;border-radius:9px;background:#eef3f7;font-size:12px;font-weight:600;color:var(--mute)}
    .anat-seq span.ok{background:#e3f6e9;color:#17803f}
  </style>`));

  const INFO = {
    brain: ['Ми', '#f2a7b5', 'Жүйке жүйесінің орталығы: сезім, қозғалыс, ойлау және есте сақтауды басқарады.', 'Мида шамамен 86 млрд нейрон бар, ол дене энергиясының ~20%-ын жұмсайды.'],
    lungs: ['Өкпе', '#f07f98', 'Газ алмасу: альвеолаларда оттек қанға өтеді, көмірқышқыл газ сыртқа шығарылады.', 'Альвеолалардың жалпы ауданы ~70 м² — теннис кортының жартысындай.'],
    heart: ['Жүрек', '#d0152f', 'Төрт камералы бұлшықетті сорғы: қанды кіші және үлкен қан айналым шеңберлері арқылы айдайды.', 'Тыныштықта минутына ~70 рет соғып, тәулігіне ~7000 литр қан айдайды.'],
    liver: ['Бауыр', '#8a2a2a', 'Ең үлкен без: өт бөледі, улы заттарды залалсыздандырады, гликоген қорын сақтайды.', 'Бауыр 500-ден астам қызмет атқарады және өздігінен қалпына келе алады.'],
    stomach: ['Асқазан', '#f2a07e', 'Тағамды жинап, тұз қышқылы мен пепсин ферментімен ақуыздарды ыдырата бастайды.', 'Асқазан сөлінің pH мәні 1,5–2 — өте қышқыл орта.'],
    smallInt: ['Ащы ішек', '#f3b8a4', 'Қоректік заттардың негізгі қорытылуы мен бүрлер арқылы қанға сіңірілуі жүреді.', 'Ұзындығы 5–6 м, бүрлердің арқасында сіңіру беті ~30 м².'],
    largeInt: ['Тоқ ішек', '#d98c73', 'Суды сіңіреді, нәжіс түзеді; мұнда пайдалы бактериялар — микробиом мекендейді.', 'Ішектегі бактериялар саны дене жасушаларының санымен шамалас.'],
    kidneys: ['Бүйрек', '#9a2638', 'Қанды сүзіп несеп түзеді, су-тұз тепе-теңдігін және қан қысымын реттейді.', 'Әр бүйректе ~1 млн нефрон бар; тәулігіне ~180 л алғашқы несеп сүзіледі.'],
    bladder: ['Қуық', '#f0c66b', 'Несепті жинап сақтайтын бұлшықетті қап.', 'Ересек адамда сыйымдылығы 400–600 мл.'],
    esophagus: ['Өңеш', '#e58f8a', 'Тағамды жұтқыншақтан асқазанға толқынды жиырылу (перистальтика) арқылы өткізеді.', 'Тағам өңештен 5–8 секундта өтеді.'],
    aorta: ['Қолқа (аорта)', '#e0263c', 'Ең ірі артерия: сол қарыншадан оттекке бай қанды бүкіл денеге таратады.', 'Диаметрі ~2,5 см, қан жылдамдығы ~0,5 м/с.'],
    trachea: ['Кеңірдек', '#e9d7c9', 'Ауаны көмейден өкпеге өткізетін шеміршекті түтік.', '16–20 шеміршекті жартылай сақинадан тұрады.']
  };
  const PLACE = ['brain', 'lungs', 'heart', 'liver', 'stomach', 'smallInt', 'largeInt', 'kidneys', 'bladder'];
  const PATHS = {
    food: { name: 'Ас қорыту жолы', col: 0xffc93c, seq: ['esophagus', 'stomach', 'smallInt', 'largeInt'] },
    blood: { name: 'Қан айналым жолы', col: 0xff3b4e, seq: ['heart', 'lungs', 'heart', 'aorta', 'kidneys'] }
  };

  let st = null, timers = [], cleanup = [];
  const V = (x, y, z) => new T.Vector3(x, y, z);
  const tube = (pts, r, mat, seg = 64) => { const m = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), seg, r, 12, false), mat); m.castShadow = true; return m; };

  function buildBody() {
    const body = new T.Group();
    const skin = new T.MeshPhysicalMaterial({ color: 0x8fd6f2, transparent: true, opacity: .26, roughness: .08, clearcoat: 1, clearcoatRoughness: .05, envMapIntensity: 1.6, depthWrite: false, side: T.FrontSide });
    const skinG = new T.Group(); body.add(skinG);
    const add = (geo, x, y, z, rx = 0, rz = 0, sz = 1) => { const m = new T.Mesh(geo, skin); m.position.set(x, y, z); m.rotation.x = rx; m.rotation.z = rz; m.scale.z = sz; m.renderOrder = 5; skinG.add(m); return m; };
    const prof = [[.001, .86], [.14, .87], [.165, .93], [.15, 1.02], [.135, 1.08], [.15, 1.2], [.175, 1.32], [.19, 1.42], [.17, 1.48], [.09, 1.52], [.055, 1.54], [.045, 1.6], [.001, 1.6]].map(p => new T.Vector2(p[0], p[1]));
    add(new T.LatheGeometry(prof, 48), 0, 0, 0, 0, 0, .62);
    const head = add(new T.SphereGeometry(.105, 40, 30), 0, 1.7, 0); head.scale.set(.9, 1.12, 1);
    [-1, 1].forEach(s => {
      add(new T.CapsuleGeometry(.05, .26, 8, 20), s * .225, 1.29, 0, 0, s * .12);
      add(new T.CapsuleGeometry(.042, .24, 8, 20), s * .25, 1.0, .02, -.08, s * .05);
      add(new T.SphereGeometry(.045, 20, 14), s * .262, .81, .03).scale.set(.8, 1.2, .5);
      add(new T.CapsuleGeometry(.07, .34, 8, 20), s * .085, .66, 0, 0, s * -.03);
      add(new T.CapsuleGeometry(.052, .34, 8, 20), s * .09, .27, -.01);
      add(new T.CapsuleGeometry(.035, .12, 6, 14), s * .09, .04, .05, Math.PI / 2);
    });
    // organs
    const organs = new T.Group(); body.add(organs); const O = {};
    const og = id => { const g = new T.Group(); g.userData.id = id; organs.add(g); O[id] = g; return g; };
    const om = (c, o = {}) => K3.mat(c, Object.assign({ roughness: .3, clearcoat: .9, clearcoatRoughness: .2, sheen: .4, sheenColor: new T.Color(0xffffff) }, o));
    // brain with gyri
    { const g = og('brain'); const geo = new T.SphereGeometry(.082, 72, 48); const p = geo.attributes.position, v = new T.Vector3();
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = v.clone().normalize(); const d = .0045 * (Math.sin(v.x * 140 + Math.sin(v.y * 90) * 2) * Math.sin(v.y * 120) + Math.sin(v.z * 130)); v.addScaledVector(n, d - (Math.abs(v.x) < .006 ? .01 : 0)); p.setXYZ(i, v.x, v.y, v.z); }
      geo.computeVertexNormals(); const m = K3.mesh(geo, om(0xf2a7b5), 0, 1.715, 0, g); m.scale.set(.95, .78, 1.15);
      K3.mesh(new T.SphereGeometry(.035, 24, 16), om(0xe58ea0), 0, 1.655, -.06, g).scale.set(1.4, .7, 1); }
    { const g = og('trachea'); K3.mesh(new T.CylinderGeometry(.013, .013, .17, 20), om(0xe9d7c9), 0, 1.47, .025, g); for (let i = 0; i < 9; i++) K3.mesh(new T.TorusGeometry(.014, .003, 6, 20), om(0xf6e9dd), 0, 1.4 + i * .018, .025, g).rotation.x = Math.PI / 2;
      [-1, 1].forEach(s => g.add(tube([V(0, 1.39, .025), V(s * .03, 1.36, .02), V(s * .06, 1.33, .01)], .009, om(0xe9d7c9), 16))); }
    { const g = og('lungs'); [-1, 1].forEach(s => { const m = K3.mesh(new T.SphereGeometry(1, 40, 30), om(0xf07f98, { roughness: .45 }), s * .082, 1.29, 0, g); m.scale.set(.068 - (s > 0 ? .006 : 0), .125, .07); }); }
    { const g = og('heart'); const m = K3.mesh(new T.SphereGeometry(.048, 40, 30), om(0xd0152f, { roughness: .25 }), .022, 1.28, .05, g); m.scale.set(1, 1.15, .85); m.rotation.z = -.5;
      const ap = K3.mesh(new T.ConeGeometry(.035, .06, 30), om(0xd0152f), .04, 1.235, .05, g); ap.rotation.z = Math.PI + .6;
      K3.mesh(new T.SphereGeometry(.026, 24, 16), om(0x7d1f9a), -.012, 1.315, .045, g); K3.mesh(new T.SphereGeometry(.024, 24, 16), om(0xb01030), .045, 1.315, .04, g); g.userData.beat = true; }
    { const g = og('aorta'); g.add(tube([V(.02, 1.31, .05), V(.02, 1.37, .04), V(.0, 1.39, .0), V(-.012, 1.36, -.05), V(-.012, 1.2, -.06), V(-.01, 1.0, -.06), V(-.01, .92, -.05)], .011, om(0xe0263c), 48)); }
    { const g = og('esophagus'); g.add(tube([V(0, 1.56, .0), V(0, 1.45, .0), V(.005, 1.34, -.02), V(.02, 1.24, -.0), V(.045, 1.2, .02)], .009, om(0xe58f8a), 40)); }
    { const g = og('liver'); const m = K3.mesh(new T.SphereGeometry(1, 40, 28), om(0x8a2a2a, { roughness: .35 }), -.045, 1.165, .03, g); m.scale.set(.115, .055, .075); m.rotation.z = .25; }
    { const g = og('stomach'); g.add(tube([V(.045, 1.21, .02), V(.085, 1.18, .035), V(.09, 1.13, .045), V(.06, 1.1, .05), V(.02, 1.105, .045), V(-.01, 1.12, .035)], .027, om(0xf2a07e), 40)); }
    { const g = og('smallInt'); const pts = []; for (let i = 0; i < 46; i++) { const t = i / 45; const row = Math.floor(t * 6); const ph = (t * 6) % 1; const x = (row % 2 ? 1 - ph : ph) * .15 - .075; pts.push(V(x + Math.sin(i * 1.7) * .008, 1.065 - row * .021 + Math.sin(i * 2.3) * .005, .035 + Math.cos(i * 1.3) * .015)); }
      g.add(tube(pts, .011, om(0xf3b8a4), 260)); }
    { const g = og('largeInt'); g.add(tube([V(-.1, .94, .03), V(-.105, 1.02, .035), V(-.1, 1.085, .04), V(0, 1.095, .055), V(.1, 1.085, .04), V(.105, 1.0, .035), V(.09, .93, .03), V(.03, .9, .02), V(0, .88, .0)], .02, om(0xd98c73), 90)); }
    { const g = og('kidneys'); [-1, 1].forEach(s => { const m = K3.mesh(new T.SphereGeometry(1, 30, 20), om(0x9a2638), s * .072, 1.07 - (s < 0 ? .01 : 0), -.055, g); m.scale.set(.026, .045, .022); m.rotation.z = s * .25;
      g.add(tube([V(s * .066, 1.04, -.05), V(s * .05, .97, -.03), V(s * .02, .92, .01)], .0035, om(0xf0d48a), 16)); }); }
    { const g = og('bladder'); K3.mesh(new T.SphereGeometry(.034, 30, 20), om(0xf0c66b, { transparent: true, opacity: .92 }), 0, .9, .04, g).scale.set(1, .85, .9); }
    // skeleton
    const bone = K3.mat(0xf4ecd8, { roughness: .4, clearcoat: .5 }); const skel = new T.Group(); body.add(skel);
    K3.mesh(new T.SphereGeometry(.09, 32, 24), bone, 0, 1.72, -.005, skel).scale.set(.95, 1.05, 1.1);
    K3.mesh(new T.BoxGeometry(.1, .04, .07), bone, 0, 1.62, .03, skel);
    for (let i = 0; i < 24; i++) K3.mesh(new T.CylinderGeometry(.012, .012, .018, 12), bone, 0, .93 + i * .027, -.07 + Math.sin(i / 24 * Math.PI) * .015, skel);
    for (let i = 0; i < 10; i++) { const r = .1 + Math.sin(i / 9 * Math.PI * .9 + .3) * .035; const rib = K3.mesh(new T.TorusGeometry(r, .005, 8, 40, Math.PI * 1.7), bone, 0, 1.44 - i * .028, -.015, skel); rib.rotation.x = Math.PI / 2 + .25; rib.rotation.z = Math.PI * .65; rib.scale.y = .72; }
    K3.mesh(new T.BoxGeometry(.022, .15, .01), bone, 0, 1.36, .075, skel);
    [-1, 1].forEach(s => {
      const cl = K3.mesh(new T.CylinderGeometry(.006, .006, .14, 8), bone, s * .08, 1.47, .04, skel); cl.rotation.z = Math.PI / 2 - s * .1;
      const lb = (x1, y1, z1, x2, y2, z2, r) => { const a = V(x1, y1, z1), b = V(x2, y2, z2); const m = K3.mesh(new T.CylinderGeometry(r, r * .85, a.distanceTo(b), 10), bone, (x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2, skel); m.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()); K3.mesh(new T.SphereGeometry(r * 1.5, 12, 10), bone, x2, y2, z2, skel); };
      lb(s * .2, 1.44, 0, s * .245, 1.15, 0, .012); lb(s * .245, 1.14, .01, s * .26, .87, .03, .009); lb(s * .09, .86, 0, s * .085, .48, 0, .016); lb(s * .088, .47, 0, s * .09, .08, -.01, .012);
    });
    const pel = K3.mesh(new T.TorusGeometry(.085, .022, 12, 40), bone, 0, .89, -.01, skel); pel.rotation.x = Math.PI / 2 - .4; pel.scale.set(1.25, 1, .7);
    // vessels
    const vess = new T.Group(); body.add(vess); const art = om(0xe0263c), vein = om(0x2f5fd0);
    [-1, 1].forEach(s => {
      vess.add(tube([V(-.01, .93, -.04), V(s * .07, .88, 0), V(s * .085, .6, .02), V(s * .09, .25, .01), V(s * .09, .06, .04)], .005, art));
      vess.add(tube([V(.0, 1.38, -.02), V(s * .12, 1.43, 0), V(s * .23, 1.3, .02), V(s * .25, 1.02, .04), V(s * .262, .83, .04)], .004, art));
      vess.add(tube([V(.0, .93, -.02), V(s * .06, .88, .02), V(s * .075, .6, .035), V(s * .08, .25, .025), V(s * .08, .06, .05)], .005, vein));
      vess.add(tube([V(-.02, 1.33, .03), V(s * .11, 1.42, .02), V(s * .215, 1.3, .035), V(s * .24, 1.02, .05), V(s * .25, .83, .05)], .004, vein));
      vess.add(tube([V(.0, 1.39, .0), V(s * .03, 1.5, .03), V(s * .03, 1.6, .02), V(s * .04, 1.7, .0)], .004, art));
    });
    vess.add(tube([V(-.015, 1.3, .03), V(-.03, 1.15, -.03), V(-.025, .95, -.04)], .009, vein));
    vess.visible = false; skel.visible = false;
    return { body, skinG, organs, O, skel, vess };
  }

  function compareHearts() {
    const g = new T.Group(); g.position.set(.6, .95, 0);
    K3.mesh(K3.rb(.62, .03, .26, .012), K3.mat(0xffffff, { clearcoat: 1 }), 0, -.02, 0, g);
    const red = K3.mat(0xd0152f, { clearcoat: 1 }), blue = K3.mat(0x2f5fd0, { clearcoat: 1 }), mix = K3.mat(0x8a3fb0, { clearcoat: 1 });
    const sets = [['Балық · 2 камера', [[0, .1, .03, blue], [0, .04, .04, blue]]], ['Бақа · 3 камера', [[-.025, .1, .028, blue], [.025, .1, .028, red], [0, .04, .042, mix]]], ['Адам · 4 камера', [[-.025, .1, .026, blue], [.025, .1, .026, red], [-.022, .04, .034, blue], [.022, .04, .034, red]]]];
    const labels = [];
    sets.forEach((s, i) => { const h = new T.Group(); h.position.x = (i - 1) * .2; g.add(h); s[1].forEach(c => K3.mesh(new T.SphereGeometry(c[2], 24, 16), c[3], c[0], c[1], 0, h)); labels.push([s[0], h]); });
    return { g, labels };
  }

  BS.lab.register('anatomy', {
    mount(root) {
      root.innerHTML = `<div class="lab-grid"><div class="lab-3d"><div class="ov tl glass" style="padding:8px 10px"><div class="anat-layers"></div></div>
        <div class="ov br glass small" style="padding:6px 10px">Айналдыру — тінтуір · Жақындату — дөңгелек</div></div>
        <aside class="lab-side"><div class="card task"><div class="steps"><i>1 · Зертте</i><i>2 · Орнына қой</i><i>3 · Жүйе жолы</i></div><div class="tb"></div></div>
        <div class="card anat-info"><b>Мүшені басыңыз</b><p class="small mute" style="margin:6px 0 0">3D денедегі кез келген мүшені басып, оның қызметін біліңіз.</p></div></aside></div>`;
      const el3d = root.querySelector('.lab-3d'), side = root.querySelector('.lab-side'), tb = root.querySelector('.tb'), info = root.querySelector('.anat-info'), steps = root.querySelectorAll('.steps i');
      st = K3.stage(el3d, { cam: [0.35, 1.15, 2.75], target: [0, .98, 0], fov: 36, orbit: { minDist: .45, maxDist: 3.5, minPolar: .3, maxPolar: 1.75 }, shadowSize: 3, ground: { color: 0xdfe9f0, size: 8 }, exposure: 1.05 });
      const B = buildBody(); st.scene.add(B.body);
      const plat = K3.mesh(new T.CylinderGeometry(.5, .55, .04, 64), K3.mat(0xffffff, { clearcoat: 1, roughness: .2 }), 0, .0, 0, st.scene); plat.position.y = -.02;
      const ring = K3.mesh(new T.TorusGeometry(.52, .006, 8, 96), K3.emis(0x0ea5b7, 1.6), 0, .0, 0, st.scene); ring.rotation.x = Math.PI / 2;
      const cmp = compareHearts(); cmp.g.visible = false; st.scene.add(cmp.g); cmp.labels.forEach(l => st.tag(l[0], l[1], .16, 'lite', () => cmp.g.visible));
      // centers
      const center = {}; Object.keys(B.O).forEach(k => { const bx = new T.Box3().setFromObject(B.O[k]); center[k] = bx.getCenter(new T.Vector3()); });
      center.aorta = V(.0, 1.36, .0);
      // layers
      const lay = root.querySelector('.anat-layers');
      [['skin', 'Тері', B.skinG, true], ['skel', 'Қаңқа', B.skel, false], ['org', 'Мүшелер', B.organs, true], ['vess', 'Қан тамырлары', B.vess, false], ['cmp', 'Жүрек: балық · бақа · адам', cmp.g, false]].forEach(([k, n, obj, on]) => {
        const l = BS.h(`<label><input type="checkbox" ${on ? 'checked' : ''}> ${n}</label>`); lay.appendChild(l);
        l.querySelector('input').onchange = e => { obj.visible = e.target.checked; if (k === 'cmp' && obj.visible) st.focus([.55, 1.25, 1.9], [.3, 1.05, 0]); };
      });
      // animation: beat + breath + highlight
      let hl = null, hlT = 0;
      st.onFrame((dt, t) => {
        const b = 1 + Math.max(0, Math.sin(t * 7.3)) * .06; B.O.heart.scale.setScalar(b);
        const br = 1 + Math.sin(t * 1.6) * .045; B.O.lungs.children.forEach(m => { m.scale.x = (m.position.x > 0 ? .062 : .068) * br; m.scale.z = .07 * br; });
        ring.material.emissiveIntensity = 1.2 + Math.sin(t * 2) * .5;
        if (hl) { hlT += dt; hl.traverse(m => { if (m.isMesh) m.material.emissive && m.material.emissive.setRGB(.25 + Math.sin(hlT * 6) * .2, .2, .05); }); if (hlT > 1.6) { hl.traverse(m => { if (m.isMesh && m.material.emissive) m.material.emissive.setRGB(0, 0, 0); }); hl = null; } }
      });
      const flash = (g, red) => { if (hl) hl.traverse(m => { if (m.isMesh && m.material.emissive) m.material.emissive.setRGB(0, 0, 0); }); g.traverse(m => { if (m.isMesh) m.material = m.material.clone(); }); hl = g; hlT = red ? .8 : 0; };
      const pickOrgan = e => { const h = st.pick(e, B.organs.children.filter(o => o.visible), true); if (!h) return null; let o = h.object; while (o && !o.userData.id) o = o.parent; return o; };
      const showInfo = id => { const d = INFO[id]; info.innerHTML = `<div class="row"><span style="width:14px;height:14px;border-radius:50%;background:${d[1]}"></span><b>${d[0]}</b></div><p class="small" style="margin:8px 0 0">${d[2]}</p><div class="fact">${I('bulb')} ${d[3]}</div>`; };

      let step = 0; const explored = new Set(); let mistakes = 0, firstOk = 0; const state = { path: null, idx: 0, wrong: 0, donePaths: {} };
      const setStep = s => { step = s; steps.forEach((x, i) => { x.className = i < s ? 'ok' : i === s ? 'on' : ''; }); render(); };
      const go = el => BS.goHi && BS.goHi(side, el);
      function render() {
        if (step === 0) {
          tb.innerHTML = `<h4>${I('search')} 1-қадам: денені зертте</h4><p class="small">3D денеде <b>5 мүшені</b> басып, қызметін оқы.</p>
            <div class="meter"><i style="width:${Math.min(100, explored.size / 5 * 100)}%"></i></div><p class="small mute" style="margin-top:6px">Зерттелді: ${explored.size} / 5</p>
            <button class="btn" ${explored.size < 5 ? 'disabled' : ''} data-a="n">${I('next')} Келесі қадам</button>${explored.size < 5 ? `<span class="bs-hint">Тағы ${5 - explored.size} мүшені денеден бас</span>` : ''}`;
          tb.querySelector('[data-a=n]').onclick = () => setStep2(1);
          go(explored.size >= 5 ? tb.querySelector('[data-a=n]') : null);
        } else if (step === 1) {
          tb.innerHTML = `<h4>${I('hand')} 2-қадам: мүшелерді орнына қой</h4><p class="small">Карточканы сүйреп, денедегі <b>орнына</b> таста.</p><div class="anat-tray"></div><p class="small mute" style="margin-top:8px">Қате: <b class="mi">${mistakes}</b></p>`;
          const tray = tb.querySelector('.anat-tray'); PLACE.filter(k => !B.O[k].visible).sort(() => Math.random() - .5).forEach(k => { const c = BS.h(`<div class="anat-card" data-k="${k}"><i style="background:${INFO[k][1]}"></i>${INFO[k][0]}</div>`); tray.appendChild(c); dragCard(c); }); go(tray.firstElementChild);
        } else if (step === 2) {
          const P = state.path ? PATHS[state.path] : null;
          tb.innerHTML = `<h4>${I('route')} 3-қадам: жүйе жолын із</h4><p class="small">Жолды таңда → мүшелерді <b>ретімен</b> бас.</p><div class="pseg"></div>
            ${P ? `<div class="anat-seq">${P.seq.map((k, i) => `<span class="${i < state.idx ? 'ok' : ''}">${i < state.idx ? INFO[k][0] : '?'}</span>`).join('<span style="background:none">→</span>')}</div>` : ''}
            <p class="small mute" style="margin-top:8px">Аяқталды: ${Object.keys(state.donePaths).length} / 2 · Қате басу: ${state.wrong}</p>`;
          const sg = BS.seg([['food', 'Ас қорыту'], ['blood', 'Қан айналым']], state.path, v => { if (state.donePaths[v]) { BS.toast('Бұл жол аяқталған'); sg.set(state.path); return; } startPath(v); }); tb.querySelector('.pseg').appendChild(sg);
          if (!P || state.idx >= P.seq.length) { go(tb.querySelector('.pseg')); } else { go(null); tb.insertAdjacentHTML('beforeend', `<span class="bs-hint">Келесі «?» мүшесін 3D денеден бас</span>`); }
        }
      }
      // drag & drop
      function dragCard(c) {
        c.onpointerdown = e => {
          e.preventDefault(); const k = c.dataset.k; const gh = c.cloneNode(true); gh.classList.add('anat-ghost'); document.body.appendChild(gh); c.style.opacity = .35;
          const mv = ev => { gh.style.left = ev.clientX + 'px'; gh.style.top = ev.clientY + 'px'; }; mv(e);
          const up = ev => {
            window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); gh.remove(); c.style.opacity = '';
            const r = st.canvas.getBoundingClientRect(); if (ev.clientX < r.left || ev.clientX > r.right || ev.clientY < r.top || ev.clientY > r.bottom) return;
            dropAt(k, ev.clientX - r.left, ev.clientY - r.top, c, r);
          };
          window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
        };
      }
      const tried = new Set();
      function dropAt(k, x, y, card, r) {
        const p = center[k].clone().project(st.camera); const sx = (p.x + 1) / 2 * r.width, sy = (1 - p.y) / 2 * r.height;
        const tol = Math.max(34, r.height * .045);
        if (Math.hypot(sx - x, sy - y) < tol) {
          if (!tried.has(k)) firstOk++; placeOrgan(k); card.remove(); BS.toast(I('check') + ' ' + INFO[k][0] + ' — дұрыс!');
          if (PLACE.every(o => B.O[o].visible)) { BS.guide && BS.guide.say('anatomy_s2'); setTimeout(() => setStep(2), BS.TEST ? 0 : 700); } else render2();
        } else { tried.add(k); mistakes++; card.classList.remove('shake'); void card.offsetWidth; card.classList.add('shake'); const mi = tb.querySelector('.mi'); if (mi) mi.textContent = mistakes; BS.toast('Бұл жер емес — мүшенің қызметін еске түсір'); }
      }
      const render2 = () => { const mi = tb.querySelector('.mi'); if (mi) mi.textContent = mistakes; };
      function placeOrgan(k) { const g = B.O[k]; g.visible = true; if (BS.TEST) return; g.scale.setScalar(.01); let t = 0; const f = st.onFrame(dt => { t += dt * 3; const s = t < 1 ? 1 + Math.sin(t * Math.PI) * .25 * (1 - t) + (t - 1) * 0 : 1; g.scale.setScalar(Math.min(1, t) * s || .01); if (t >= 1) { g.scale.setScalar(1); st.offFrame(f); } }); }
      // particle path
      const part = K3.mesh(new T.SphereGeometry(.014, 20, 14), K3.emis(0xffc93c, 3), 0, 0, 0, st.scene); part.visible = false; part.renderOrder = 10;
      let trail = null, trailPts = [], move = null;
      function startPath(v) {
        state.path = v; state.idx = 0; const P = PATHS[v]; part.material.color.setHex(P.col); part.material.emissive.setHex(P.col); part.visible = false;
        if (trail) { st.scene.remove(trail); trail.geometry.dispose(); } trailPts = [];
        trail = new T.Line(new T.BufferGeometry(), new T.LineBasicMaterial({ color: P.col, transparent: true, opacity: .9 })); trail.renderOrder = 9; st.scene.add(trail);
        B.skinG.visible = true; st.focus([0, 1.2, 1.25], [0, 1.15, 0]); render(); BS.guide && BS.guide.say('anatomy_s3');
      }
      function travel(to) {
        const from = part.visible ? part.position.clone() : (state.path === 'food' ? V(0, 1.62, .06) : center.heart.clone());
        part.visible = true; const ctrl = from.clone().lerp(to, .5).add(V(0, 0, .09)); const curve = new T.QuadraticBezierCurve3(from, ctrl, to.clone());
        if (BS.TEST) { part.position.copy(to); trailPts.push(...curve.getPoints(12)); trail.geometry.setFromPoints(trailPts); return; }
        let t = 0; move = dt => { t = Math.min(1, t + dt * 1.6); part.position.copy(curve.getPoint(t)); trailPts.push(part.position.clone()); trail.geometry.setFromPoints(trailPts); if (t >= 1) { st.offFrame(move); move = null; } }; st.onFrame(move);
      }
      function pathClick(id) {
        const P = PATHS[state.path]; const want = P.seq[state.idx];
        if (id === want) {
          travel(center[id].clone()); state.idx++; showInfo(id);
          if (state.idx >= P.seq.length) { state.donePaths[state.path] = 1; BS.toast(I('check') + ' ' + P.name + ' аяқталды!'); if (Object.keys(state.donePaths).length === 2) return finish(); state.path = null; }
          render();
        } else { state.wrong++; flash(B.O[id], true); BS.toast('Рет дұрыс емес: ' + INFO[id][0] + ' келесі мүше емес'); render(); }
      }
      function finish() {
        const place = Math.round(firstOk / PLACE.length * 50); const path = Math.max(10, 50 - state.wrong * 6); const score = BS.clamp(place + path, 0, 100);
        setStep(3); tb.innerHTML = `<h4>${I('award')} Барлық қадам орындалды</h4><p class="small">Мүшелер: ${firstOk}/9 бірінші әрекетте · Жол қатесі: ${state.wrong}</p>`;
        BS.labDone(side, 'anatomy', score, `Мүшелерді орналастыру: ${place}/50 · Жүйе жолдары: ${path}/50. Ас қорыту және қан айналым жолдарын іздедің.`);
      }
      st.onClick(e => {
        const o = pickOrgan(e); if (!o) return; const id = o.userData.id;
        if (step === 2 && state.path) return pathClick(id);
        showInfo(id); flash(o); const c = center[id]; if (step === 0) st.focus([c.x * .6, c.y + .06, c.z + .55], [c.x, c.y, c.z]);
        if (step === 0 && !explored.has(id)) { explored.add(id); render(); }
      });
      // enter placement: hide organs
      const enterPlace = () => { PLACE.forEach(k => B.O[k].visible = false); B.skinG.visible = true; st.focus([0, 1.2, 1.75], [0, 1.12, 0]); BS.guide && BS.guide.say('anatomy_s1'); };
      const setStep2 = s => { if (s === 1) enterPlace(); setStep(s); };
      setStep(0);
      // test hooks
      window.__anat = {
        explore() { ['brain', 'heart', 'lungs', 'liver', 'kidneys'].forEach(k => explored.add(k)); setStep2(1); return 'place'; },
        place(n = 9) { PLACE.slice(0, n).forEach(k => { if (!B.O[k].visible) { firstOk++; placeOrgan(k); } }); if (PLACE.every(o => B.O[o].visible)) setStep(2); else render(); return 'placed'; },
        path(v) { startPath(v); PATHS[v].seq.forEach(k => pathClick(k)); return 'path ' + v; },
        cmp() { cmp.g.visible = true; B.skel.visible = true; B.vess.visible = true; st.focus([.3, 1.25, 1.6], [.2, 1.1, 0], true); return 'cmp'; }
      };
    },
    unmount() { if (st) { st.dispose(); st = null; } timers.forEach(clearTimeout); timers = []; delete window.__anat; }
  });
})();
