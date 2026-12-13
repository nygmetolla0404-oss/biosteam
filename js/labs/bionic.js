/* BIOSTEAM LAB — E: «Бионикалық қол» (design tendons/pulleys/pads/springs, then test grasps) */
(function () {
  const BS = window.BS, T = window.THREE, K3 = BS.K3, I = BS.icon;
  if (!document.getElementById('bionic-css')) {
    const s = document.createElement('style'); s.id = 'bionic-css';
    s.textContent = `.bionic-f{display:grid;grid-template-columns:110px 1fr;gap:8px 10px;align-items:center;font-size:12.5px;font-weight:600;color:#38506b}
    .bionic-gauge{position:relative;height:16px;border-radius:9px;background:#e8eff4;overflow:hidden;margin-top:6px}.bionic-gauge i{position:absolute;top:0;bottom:0;left:0;border-radius:9px;background:linear-gradient(90deg,#29b866,#f08a24)}
    .bionic-gauge b{position:absolute;top:-2px;bottom:-2px;width:3px;background:#e04a4a}.bionic-gauge u{position:absolute;top:-2px;bottom:-2px;width:3px;background:#1d4ed8}
    .bionic-res{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-top:8px}.bionic-res div{text-align:center;font-size:11.5px;padding:6px 2px;border-radius:10px;background:#eef3f7;font-weight:600}
    .bionic-res div.ok{background:#e3f6e9;color:#17803f}.bionic-res div.bad{background:#fff1f1;color:#c03030}
    .bionic-hud{background:rgba(255,255,255,.92);border-radius:14px;padding:10px 14px;font-size:12px;box-shadow:0 6px 20px rgba(13,34,56,.12);min-width:190px}.bionic-hud b{font-family:Unbounded,Inter,sans-serif;font-size:20px;color:#f08a24}`;
    document.head.appendChild(s);
  }
  const PAD = { rubber: ['Резеңке', .9, 0x2b3a4d], plastic: ['Пластик', .45, 0xf4f6f8], metal: ['Металл', .2, 0xc9d3dc] };
  const SPRING = { weak: ['Әлсіз', .25], mid: ['Орташа', .6], strong: ['Күшті', 1.3] };
  const OBJ = {
    egg: { n: 'Жұмыртқа', m: .06, brk: 6, c: .47, tip: false, h: .56 },
    ball: { n: 'Теннис добы', m: .058, brk: 99, c: .4, tip: false, h: .66 },
    pencil: { n: 'Қарындаш', m: .007, brk: 99, c: .86, tip: true, h: .08 },
    cup: { n: 'Су құйылған стақан', m: .32, brk: 99, c: .3, tip: false, h: .95 }
  };
  let st = null, alive = false;

  BS.lab.register('bionic', {
    mount(root) {
      alive = true;
      const D = { attach: 'distal', pulley: 'small', pad: 'rubber', spring: 'mid' };
      let obj = 'egg', g = 0, gShown = 0, lifting = 0, broken = false, lastF = 0, finished = false, step = 0;
      const res = { egg: null, ball: null, pencil: null, cup: null }; let breaks = 0, tries = 0;
      root.innerHTML = `<div class="lab-grid"><div class="lab-3d b3"><div class="ov tl bionic-hud"><div>Ұстау күші (бір саусақ)</div><b class="hF">0.0</b> Н<div class="small hMsg" style="margin-top:4px;color:#38506b">Нысанды таңдап, сервоны қос</div></div></div>
        <aside class="lab-side"><div class="steps"><i class="on">1 · Жобалау</i><i>2 · Сынақ</i><i>3 · Қорытынды</i></div>
        <div class="card task"><h4>${I('hand')} Тапсырма</h4><p class="small bn-tx">Қолды жобала, сосын 4 затты көтер. Жұмыртқа сынбасын!</p><span class="bs-hint bn-why"></span></div>
        <div class="card"><h4>${I('gear')} Конструкция</h4><div class="bionic-f">
          <span>Сіңір бекітілетін жер</span><div class="dA"></div><span>Серво шкиві</span><div class="dP"></div><span>Жастықша</span><div class="dM"></div><span>Қайтару серіппесі</span><div class="dS"></div></div>
          <p class="small mute dInfo" style="margin:8px 0 0"></p></div>
        <div class="card"><h4>${I('target')} Сынақ</h4><div class="oSel"></div><div class="gripC"></div>
          <div class="small" style="margin-top:2px">Күш: <b class="fTxt">0</b> Н · қажет ≥ <b class="fNeed">0</b> Н${''} · <span class="fBrk"></span></div>
          <div class="bionic-gauge"><i class="gI"></i><u class="gN"></u><b class="gB"></b></div>
          <div class="row" style="margin-top:10px"><button class="btn o lift">${I('upload')} Көтеру</button><button class="btn ghost sm rst">${I('refresh')} Қайта қою</button></div>
          <div class="bionic-res"></div><div class="tmsg small" style="margin-top:8px"></div></div>
        <div class="card"><div class="fold-h"><h4 style="margin:0">${I('bone')} Биологиямен байланыс</h4></div><div class="fold-b small" style="margin-top:8px">
          Адам қолында саусақты <b>терең бүккіш</b> бұлшықеттің сіңірі ұштық фалангаға, <b>беткей бүккіштің</b> сіңірі ортаңғы фалангаға бекиді. Бұлшықеттер білекте орналасқан — біздің сервоқозғалтқыштар сияқты. Саусақты жазатын <b>жазғыш сіңірлер</b> — серіппенің табиғи аналогы. Тері өрнегі мен майлы жастықшалар үйкелісті арттырады — резеңке жастықша соны қайталайды.</div></div>
        <div class="fin"></div></aside></div>`;
      const q = s => root.querySelector(s), side = root.querySelector('.lab-side');
      const setSteps = () => { root.querySelectorAll('.steps i').forEach((s, i) => s.className = i < step ? 'ok' : i === step ? 'on' : ''); guideNext(); };
      function guideNext() {
        const tx = q('.bn-tx'), why = q('.bn-why'); if (!tx) return; let el = null, t = '';
        const okN = Object.values(res).filter(v => v === 'ok').length;
        if (step === 0) { tx.innerHTML = 'Конструкцияны таңда, сосын <b>серво</b> жүгірткісін жылжыт.'; el = q('.gripC'); }
        else if (step === 1) { tx.innerHTML = 'Затты таңда → күшті қой → <b>«Көтеру»</b>.'; if (res[obj] === 'ok') { el = q('.oSel'); t = 'Бұл зат дайын — келесі затты таңда'; } else { el = q('.lift'); t = `Аяқтау үшін тағы ${Math.max(0, 3 - okN)} зат көтер`; } }
        else if (step === 2) { tx.innerHTML = 'Сынақ сәтті! Нәтижені бекіт.'; el = q('.fin .btn'); }
        else tx.innerHTML = 'Дайын!';
        if (why) why.textContent = t; if (BS.goHi) BS.goHi(side, el);
      }
      const segA = BS.seg([['distal', 'Ұштық фаланга'], ['middle', 'Ортаңғы']], D.attach, v => { D.attach = v; design(); });
      const segP = BS.seg([['small', '8 мм (күш)'], ['large', '15 мм (жылдам)']], D.pulley, v => { D.pulley = v; design(); });
      const segM = BS.seg(Object.keys(PAD).map(k => [k, PAD[k][0]]), D.pad, v => { D.pad = v; design(); });
      const segS = BS.seg(Object.keys(SPRING).map(k => [k, SPRING[k][0]]), D.spring, v => { D.spring = v; design(); });
      q('.dA').appendChild(segA); q('.dP').appendChild(segP); q('.dM').appendChild(segM); q('.dS').appendChild(segS);
      const segO = BS.seg(Object.keys(OBJ).map(k => [k, OBJ[k].n.split(' ')[0]]), obj, v => { obj = v; placeObj(); guideNext(); }); q('.oSel').appendChild(segO);
      const grip = BS.ctl('Серво командасы (ұстау)', { min: 0, max: 100, value: 0, unit: '%' }, v => { g = v / 100; if (step === 0) { step = 1; setSteps(); } }); q('.gripC').appendChild(grip);

      /* ---------- physics ---------- */
      const TAU = .55; // servo torque, N·m
      const Fmax = () => TAU / (D.pulley === 'small' ? .008 : .015) * .12 * (D.attach === 'middle' ? 1.25 : 1);
      const contact = () => { const o = OBJ[obj]; return o.tip && D.attach === 'middle' ? 1.01 : o.c; };
      function force(gg) { const c = contact(); if (gg <= c) return 0; return Math.max(0, (gg - c) / (1 - c) * Fmax() - SPRING[D.spring][1]); }
      const need = () => OBJ[obj].m * 9.8 / (2 * PAD[D.pad][1]);
      function design() {
        q('.dInfo').innerHTML = `Максимал күш ≈ <b>${Fmax().toFixed(1)} Н</b> · жабылу уақыты ≈ <b>${D.pulley === 'small' ? '0.9' : '0.5'} с</b> · үйкеліс μ = <b>${PAD[D.pad][1]}</b>`;
        pads.forEach(p => { p.material.color.set(PAD[D.pad][2]); p.material.metalness = D.pad === 'metal' ? .9 : 0; p.material.roughness = D.pad === 'rubber' ? .8 : D.pad === 'metal' ? .25 : .35; });
        springs.forEach(s => s.scale.set(1, 1, D.spring === 'strong' ? 1.8 : D.spring === 'weak' ? .7 : 1.2));
        tendDirty = true;
      }

      /* ---------- 3D ---------- */
      st = K3.stage(q('.b3'), { cam: [2.0, 2.6, 4.6], target: [-.35, 1.15, 0], fov: 40, ground: { color: 0xdbe6ee, size: 30 }, orbit: { minDist: 1.6, maxDist: 9, maxPolar: 1.5 }, shadowSize: 4 });
      const wood = K3.canvasTex(512, 256, (x, w, h) => { const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#e9d3b3'); gr.addColorStop(1, '#d9bd96'); x.fillStyle = gr; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(140,100,60,.18)'; for (let i = 0; i < 40; i++) { x.beginPath(); const y = Math.random() * h; x.moveTo(0, y); x.bezierCurveTo(w / 3, y + 8, w * 2 / 3, y - 8, w, y + 3); x.stroke(); } });
      K3.mesh(K3.rb(4.2, .08, 2.4, .03), new T.MeshPhysicalMaterial({ map: wood, roughness: .45, clearcoat: .6 }), -.4, .71, 0, st.scene);
      [[-2.3, -1.0], [1.5, -1.0], [-2.3, 1.0], [1.5, 1.0]].forEach(p => K3.mesh(new T.CylinderGeometry(.05, .05, .7, 12), K3.metal(), p[0], .35, p[1], st.scene));
      K3.mesh(new T.CylinderGeometry(.5, .55, .04, 48), K3.mat(0x0d2238, { clearcoat: 1 }), .42, .77, 0, st.scene);
      K3.mesh(new T.TorusGeometry(.5, .012, 8, 64), K3.emis(0xf08a24, 1.2), .42, .79, 0, st.scene).rotation.x = Math.PI / 2;

      const rig = new T.Group(); st.scene.add(rig); // lifts during the test
      const hand = new T.Group(); rig.add(hand);
      const shell = K3.mat(0xf7f9fb, { clearcoat: 1, roughness: .18 }), teal = K3.mat(0x0ea5b7, { clearcoat: 1, roughness: .2 }), chrome = K3.metal(), darkM = K3.mat(0x1c2633, { roughness: .35, clearcoat: .7 });
      // forearm with transparent cover and servos
      const arm = new T.Group(); arm.position.x = -1.35; hand.add(arm);
      K3.mesh(K3.rb(1.7, .34, .62, .12), darkM, 0, -.02, 0, arm);
      const cover = K3.mesh(K3.rb(1.72, .44, .66, .16), K3.glass(0xd9f3ff, { opacity: .22 }), 0, .02, 0, arm); cover.castShadow = false;
      const pulleys = [];
      for (let i = 0; i < 5; i++) {
        const sv = new T.Group(); sv.position.set(-.6 + i * .3, .16, (i % 2 ? .12 : -.12)); arm.add(sv);
        K3.mesh(K3.rb(.2, .14, .12, .02), K3.mat(0x2563eb, { clearcoat: 1 }), 0, 0, 0, sv);
        const pl = K3.mesh(new T.CylinderGeometry(.06, .06, .03, 24), chrome, 0, .09, 0, sv); pulleys.push(pl);
        K3.mesh(new T.BoxGeometry(.1, .01, .015), K3.mat(0xf08a24), 0, .107, 0, pl.parent === sv ? sv : sv).userData.horn = 1;
      }
      K3.mesh(new T.CylinderGeometry(.24, .26, .5, 32), K3.metal(0x8b98a6), -1.0, -.02, 0, arm).rotation.z = Math.PI / 2; // mount
      const stand = K3.mesh(new T.CylinderGeometry(.06, .06, 1, 16), K3.metal(), -1.15, -.5, 0, arm);
      // palm
      K3.mesh(K3.rb(.95, .24, .86, .1), shell, 0, 0, 0, hand);
      K3.mesh(K3.rb(.6, .02, .5, .01), teal, -.05, .125, 0, hand);
      K3.mesh(new T.CylinderGeometry(.2, .22, .3, 32), chrome, -.55, 0, 0, hand).rotation.z = Math.PI / 2; // wrist
      // fingers
      const FING = [{ z: -.31, L: [.36, .24, .19] }, { z: -.1, L: [.42, .27, .21] }, { z: .11, L: [.44, .28, .22] }, { z: .31, L: [.38, .25, .2] }];
      const fingers = [], pads = [], springs = [];
      function makeChain(parent, L, w, pos, baseRotZ, sign) {
        const segs = []; let p = parent;
        L.forEach((len, k) => {
          const s = new T.Group(); if (k === 0) { s.position.copy(pos); } else s.position.x = L[k - 1]; p.add(s);
          K3.mesh(new T.CylinderGeometry(w * .62, w * .62, w * 1.15, 20), chrome, 0, 0, 0, s).rotation.x = Math.PI / 2; // joint
          K3.mesh(K3.rb(len - .03, w * 1.05, w * 1.05, w * .4), shell, len / 2, 0, 0, s);
          K3.mesh(K3.rb(len * .55, .012, w * .7, .005), teal, len / 2, w * .54 * -sign * -1, 0, s);
          const gd = new T.Object3D(); gd.position.set(len * .55, -w * .62 * sign, 0); s.add(gd); s.userData.guide = gd;
          const gd0 = new T.Object3D(); gd0.position.set(.04, -w * .62 * sign, 0); s.add(gd0); s.userData.guide0 = gd0;
          // extensor spring on the back side
          const sp = K3.mesh(new T.CylinderGeometry(.012, .012, len * .7, 8), K3.mat(0x7c4ddb, { clearcoat: 1 }), len / 2, w * .6 * sign, 0, s); sp.rotation.z = Math.PI / 2; springs.push(sp);
          if (k === L.length - 1) { const pd = K3.mesh(K3.rb(len * .7, w * .35, w * .95, w * .15), new T.MeshPhysicalMaterial({ color: PAD.rubber[2], roughness: .8 }), len * .55, -w * .55 * sign, 0, s); pads.push(pd); s.userData.tip = pd; }
          segs.push(s); p = s;
        });
        segs[0].rotation.z = baseRotZ; segs[0].userData.base = baseRotZ; return segs;
      }
      FING.forEach(f => fingers.push(makeChain(hand, f.L, .1, new T.Vector3(.47, -.02, f.z), 0, 1)));
      const thumb = makeChain(hand, [.34, .26, .2], .11, new T.Vector3(.02, -.1, -.05), -Math.PI / 2 - .35, -1);
      // tendons
      const tendMat = K3.mat(0xf08a24, { clearcoat: 1, roughness: .3 }); const tendons = []; let tendDirty = true;
      const wristG = new T.Object3D(); wristG.position.set(-.5, -.14, 0); hand.add(wristG);
      function rebuildTendons() {
        tendons.forEach(t => { st.scene.remove(t); t.geometry.dispose(); }); tendons.length = 0;
        [...fingers, thumb].forEach((ch, i) => {
          const pts = []; const v = () => new T.Vector3();
          pts.push(pulleys[i].getWorldPosition(v()).add(new T.Vector3(0, .02, 0)));
          pts.push(wristG.getWorldPosition(v()).add(new T.Vector3(0, 0, (i - 2) * .12)));
          const last = D.attach === 'middle' ? 1 : 2;
          for (let k = 0; k <= last; k++) { pts.push(ch[k].userData.guide0.getWorldPosition(v())); pts.push(ch[k].userData.guide.getWorldPosition(v())); }
          const m = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts, false, 'centripetal'), 80, .014, 6), tendMat); m.castShadow = true; st.scene.add(m); tendons.push(m);
          const anchor = K3.mesh(new T.SphereGeometry(.03, 12, 8), K3.mat(0xe04a4a), 0, 0, 0); anchor.position.copy(pts[pts.length - 1]); st.scene.add(anchor); tendons.push(anchor);
        });
      }
      function pose(f) {
        const A = D.attach === 'distal' ? [1.15, 1.6, 1.15] : [1.35, 1.7, .22];
        fingers.forEach(ch => ch.forEach((s, k) => s.rotation.z = (s.userData.base || 0) - A[k] * f));
        thumb.forEach((s, k) => s.rotation.z = (s.userData.base || 0) + [.9, 1.0, .8][k] * f * 1.05);
      }
      /* objects */
      const objG = new T.Group(); st.scene.add(objG); let objMesh = null, shards = [];
      function buildObj() {
        const g2 = new T.Group();
        if (obj === 'egg') { const pts = []; for (let i = 0; i <= 32; i++) { const a = i / 32 * Math.PI; const y = -Math.cos(a) * .28; const r = Math.sin(a) * .2 * (1 - .18 * (y / .28)); pts.push(new T.Vector2(Math.max(.0001, r), y)); } K3.mesh(new T.LatheGeometry(pts, 48), K3.mat(0xf3e2c8, { roughness: .45, clearcoat: .3 }), 0, .28, 0, g2); }
        if (obj === 'ball') { K3.mesh(new T.SphereGeometry(.33, 48, 32), new T.MeshPhysicalMaterial({ color: 0xd4f04a, roughness: .95, sheen: 1, sheenColor: new T.Color(0xffffff) }), 0, .33, 0, g2); const sm = K3.mesh(new T.TorusGeometry(.33, .012, 8, 80), K3.mat(0xffffff), 0, .33, 0, g2); sm.rotation.set(.6, 0, .4); }
        if (obj === 'pencil') { const p = K3.mesh(new T.CylinderGeometry(.045, .045, 1.3, 6), K3.mat(0xf2c94c, { clearcoat: 1 }), 0, .05, 0, g2); p.rotation.x = Math.PI / 2; const tip = K3.mesh(new T.ConeGeometry(.045, .14, 6), K3.mat(0xe6c9a0), 0, .05, .72, g2); tip.rotation.x = Math.PI / 2; K3.mesh(new T.CylinderGeometry(.047, .047, .08, 12), K3.mat(0xe0458b), 0, .05, -.67, g2).rotation.x = Math.PI / 2; }
        if (obj === 'cup') { K3.mesh(new T.CylinderGeometry(.34, .3, .95, 48, 1, true), K3.glass(0xe8f7ff, { opacity: .3 }), 0, .475, 0, g2); K3.mesh(new T.CylinderGeometry(.3, .3, .02, 40), K3.glass(), 0, .01, 0, g2); K3.mesh(new T.CylinderGeometry(.32, .29, .62, 40), K3.mat(0x5ec8f2, { transparent: true, opacity: .55, roughness: .05 }), 0, .33, 0, g2); }
        return g2;
      }
      function placeObj() {
        if (objMesh) objG.remove(objMesh); shards.forEach(s => st.scene.remove(s)); shards = [];
        objMesh = buildObj(); objG.add(objMesh); objG.position.set(.42, .79, 0); broken = false; lifting = 0; g = 0; grip.set(0); gShown = 0;
        const o = OBJ[obj]; rig.position.set(0, .79 + o.h + .17, 0); if (obj === 'cup') rig.position.y = .79 + .78;
        q('.fNeed').textContent = need().toFixed(2); q('.fBrk').textContent = o.brk < 50 ? `сыну шегі ${o.brk} Н` : '';
        q('.hMsg').textContent = o.n + ': сервоны біртіндеп қос'; q('.tmsg').innerHTML = ''; tendDirty = true;
      }
      function crackEgg() {
        broken = true; breaks++; objMesh.visible = false;
        const sh = new T.SphereGeometry(.2, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2);
        [0, 1].forEach(k => { const m = K3.mesh(sh, K3.mat(0xf3e2c8, { side: T.DoubleSide }), .42 + (k ? .18 : -.18), .86, 0); m.rotation.z = k ? -2.2 : 2.2; st.scene.add(m); shards.push(m); });
        const yolk = K3.mesh(new T.SphereGeometry(.13, 24, 16), K3.mat(0xf6a821, { clearcoat: 1, roughness: .1 }), .42, .8, 0); yolk.scale.y = .45; st.scene.add(yolk); shards.push(yolk);
        const white = K3.mesh(new T.CircleGeometry(.36, 32), K3.mat(0xffffff, { transparent: true, opacity: .75, clearcoat: 1 }), .42, .792, 0); white.rotation.x = -Math.PI / 2; st.scene.add(white); shards.push(white);
        q('.hMsg').innerHTML = '<b style="color:#e04a4a">Жұмыртқа сынды!</b> Күш тым үлкен'; mark('egg', false); BS.toast(I('close') + ' Жұмыртқа сынды — күшті азайт немесе үлкен шкив таңда');
      }
      function mark(k, ok) { res[k] = ok ? 'ok' : (res[k] === 'ok' ? 'ok' : 'bad'); drawRes(); }
      function drawRes() {
        q('.bionic-res').innerHTML = Object.keys(OBJ).map(k => `<div class="${res[k] || ''}">${OBJ[k].n.split(' ')[0]}<br>${res[k] === 'ok' ? '✓' : res[k] === 'bad' ? '✗' : '—'}</div>`).join('');
        const okN = Object.values(res).filter(v => v === 'ok').length;
        if (!finished && (okN >= 3 || Object.values(res).every(Boolean)) && !q('.fin .btn')) { q('.fin').innerHTML = `<button class="btn g">${I('check')} Сынақты аяқтау (${okN}/4)</button>`; q('.fin .btn').onclick = finish; }
        else if (q('.fin .btn')) q('.fin .btn').innerHTML = `${I('check')} Сынақты аяқтау (${okN}/4)`;
        if (!finished && q('.fin .btn') && step < 2) { step = 2; setSteps(); } else if (typeof guideNext === 'function') guideNext();
      }
      function lift() {
        if (lifting || broken) return; tries++; step = Math.max(step, 1); setSteps();
        const F = force(g), o = OBJ[obj]; const hold = F > 0 && 2 * PAD[D.pad][1] * F >= o.m * 9.8;
        lifting = .001;
        let why = '';
        if (!hold) why = F <= 0 ? (o.tip && D.attach === 'middle' ? 'Ұштық фалангалар бүгілмейді — жіңішке қарындашқа саусақ ұшы жетпейді. Сіңірді ұштық фалангаға бекіт.' : 'Саусақтар затқа жетпеді немесе серіппе күшін жеңе алмады — серво командасын арттыр.') : `Үйкеліс күші жетпеді: ${(2 * PAD[D.pad][1] * F).toFixed(2)} Н < ${(o.m * 9.8).toFixed(2)} Н салмақ. Жастықшаны ауыстыр немесе күшті арттыр.`;
        q('.tmsg').innerHTML = hold ? `<div class="note ok">✓ ${o.n} сәтті көтерілді! Үйкеліс ${(2 * PAD[D.pad][1] * F).toFixed(2)} Н ≥ салмақ ${(o.m * 9.8).toFixed(2)} Н</div>` : `<div class="note warn">✗ ${why}</div>`;
        objG.userData.hold = hold; mark(obj, hold);
        if (BS.TEST) lifting = 1;
      }
      function finish() {
        if (finished) return; finished = true; step = 3; setSteps();
        const okN = Object.values(res).filter(v => v === 'ok').length;
        const score = BS.clamp(Math.round(okN * 25 - breaks * 8 - Math.max(0, tries - 6) * 2), 20, 100);
        BS.labDone(side, 'bionic', score, `Сәтті ұсталды: ${okN}/4 зат · сынған жұмыртқа: ${breaks} · жоба: ${D.attach === 'distal' ? 'ұштық' : 'ортаңғы'} фаланга, ${D.pulley === 'small' ? '8' : '15'} мм шкив, ${PAD[D.pad][0].toLowerCase()} жастықша.`);
      }
      q('.lift').onclick = lift; q('.rst').onclick = placeObj;

      st.onFrame((dt, t) => {
        const prev = gShown; const rate = D.pulley === 'small' ? 1.1 : 2.0; gShown += BS.clamp(g - gShown, -rate * dt, rate * dt); if (BS.TEST) gShown = g;
        const c = contact(); const f = broken ? gShown : Math.min(gShown, c > 1 ? gShown : c);
        pose(f); hand.updateMatrixWorld(true);
        pulleys.forEach(p => p.rotation.y = -gShown * 4);
        if (Math.abs(prev - gShown) > 1e-4 || tendDirty || rig.position.y !== rig.userData.lastY) { rebuildTendons(); tendDirty = false; rig.userData.lastY = rig.position.y; }
        const F = broken ? 0 : force(gShown); lastF = F;
        q('.hF').textContent = F.toFixed(1); q('.fTxt').textContent = F.toFixed(1);
        const sc = 12; q('.gI').style.width = Math.min(100, F / sc * 100) + '%'; q('.gN').style.left = Math.min(99, need() / sc * 100) + '%'; const brk = OBJ[obj].brk; q('.gB').style.display = brk < 50 ? '' : 'none'; q('.gB').style.left = Math.min(99, brk / sc * 100) + '%';
        if (obj === 'egg' && !broken && F > OBJ.egg.brk) crackEgg();
        if (lifting) { tendDirty = true;
          lifting = Math.min(1, lifting + dt * .8); const y = Math.sin(lifting * Math.PI / 2) * .55; rig.userData.base = rig.userData.base || rig.position.y;
          rig.position.y = rig.userData.base + y; if (objG.userData.hold) objG.position.y = .79 + y;
          if (lifting >= 1 && !BS.TEST) { setTimeout(() => { if (!alive) return; lifting = 0; rig.position.y = rig.userData.base; objG.position.y = .79; rig.userData.base = 0; }, 1400); lifting = 0; }
        }
      });
      design(); placeObj(); drawRes(); pose(0); hand.updateMatrixWorld(true); rebuildTendons();
      window.__bionic = { grip: v => { g = v; grip.set(v * 100); return force(v).toFixed(2); }, obj: k => { segO.set(k); obj = k; placeObj(); return k; }, set: (k, v) => { D[k] = v; design(); return v; }, lift: () => { lift(); return objG.userData.hold; }, finish: () => { finish(); return 'ok'; } };
    },
    unmount() { alive = false; if (st) { st.dispose(); st = null; } delete window.__bionic; }
  });
})();
