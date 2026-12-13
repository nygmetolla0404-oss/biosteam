/* BIOSTEAM LAB — «Фермент зертханасы»: catalase + H2O2, temperature/pH/substrate, foam column, glowing splint */
(function () {
  const BS = window.BS, T = window.THREE, K3 = BS.K3, I = BS.icon, esc = BS.esc;
  if (!document.getElementById('enz-css')) document.head.appendChild(BS.h(`<style id="enz-css">
    .enz-eq{font-family:var(--fh);font-size:15px;text-align:center;padding:10px;border-radius:12px;background:linear-gradient(135deg,#fff4e6,#fde7f1);color:#8a3b12;margin:8px 0}
    .enz-tb{max-height:190px;overflow:auto;margin-top:8px} .enz-tb table td,.enz-tb table th{padding:5px 6px;font-size:12.5px}
    .enz-read{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
    .enz-flame{color:#e8590c;font-weight:700} .enz-read .kpi b{font-size:15px;white-space:nowrap}
  </style>`));

  const SRC = { liver: ['Бауыр', 1], potato: ['Картоп', .45], boiled: ['Қайнатылған бауыр', .02] };
  const fT = t => t <= 0 ? 0 : t <= 37 ? Math.exp(-Math.pow((t - 37) / 19, 2)) : Math.exp(-Math.pow((t - 37) / 9.5, 2));
  const fpH = p => Math.exp(-Math.pow((p - 7) / 1.6, 2));
  const fS = s => s * 7.5 / (6 * (s + 1.5));
  const height = (t, p, s, src) => 95 * fT(t) * fpH(p) * fS(s) * SRC[src][1];

  let st = null, alive = false;

  function buildBench(scene) {
    const G = new T.Group(); scene.add(G);
    const top = K3.mesh(K3.rb(3.4, .08, 1.5, .03), K3.mat(0xf7f9fb, { clearcoat: 1, roughness: .18 }), 0, .9, 0, G);
    K3.mesh(K3.rb(3.3, .86, 1.4, .03), K3.mat(0x1f3550, { roughness: .4 }), 0, .45, -.02, G);
    for (let i = 0; i < 4; i++) { K3.mesh(K3.rb(.78, .74, .02, .01), K3.mat(0x2a4767), -1.2 + i * .8, .46, .69, G); K3.mesh(new T.BoxGeometry(.2, .02, .02), K3.metal(), -1.2 + i * .8, .74, .71, G); }
    // back shelf panel
    K3.mesh(K3.rb(3.4, 1.0, .06, .02), K3.mat(0xe9f1f6, { roughness: .6 }), 0, 1.45, -.72, G);
    K3.mesh(new T.BoxGeometry(3.3, .03, .2), K3.mat(0xffffff, { clearcoat: 1 }), 0, 1.65, -.62, G);
    const tex = K3.canvasTex(1024, 160, (x, w, h) => { x.fillStyle = '#e9f1f6'; x.fillRect(0, 0, w, h); x.font = '700 64px Inter,sans-serif'; x.fillStyle = '#f08a24'; x.textAlign = 'center'; x.fillText('2H₂O₂ → 2H₂O + O₂↑', w / 2, 104); });
    const sign = K3.mesh(new T.PlaneGeometry(1.6, .25), new T.MeshBasicMaterial({ map: tex }), -.35, 1.32, -.688, G);
    // water bath
    const bath = new T.Group(); bath.position.set(-1.05, .94, -.05); G.add(bath);
    const steel = K3.metal(0xd6dde4, { roughness: .3 });
    K3.mesh(K3.rb(.78, .34, .5, .03), steel, 0, .17, 0, bath).material = steel;
    const water = K3.mesh(new T.BoxGeometry(.68, .22, .4), new T.MeshPhysicalMaterial({ color: 0x7fd3ff, transparent: true, opacity: .55, roughness: .05, clearcoat: 1, depthWrite: false }), 0, .24, 0, bath);
    const scr = document.createElement('canvas'); scr.width = 256; scr.height = 96; const sctx = scr.getContext('2d'); const stex = new T.CanvasTexture(scr); stex.encoding = T.sRGBEncoding;
    const panel = K3.mesh(K3.rb(.5, .14, .04, .015), K3.mat(0x1b2733), 0, .14, .265, bath);
    const disp = K3.mesh(new T.PlaneGeometry(.3, .1), new T.MeshBasicMaterial({ map: stex }), -.06, .14, .287, bath);
    const led = K3.mesh(new T.SphereGeometry(.014, 12, 8), K3.emis(0xff3b30, 2), .17, .14, .287, bath);
    const drawDisp = t => { sctx.fillStyle = '#0b1a14'; sctx.fillRect(0, 0, 256, 96); sctx.font = '700 64px monospace'; sctx.fillStyle = '#4dff9a'; sctx.fillText(t.toFixed(1) + '°', 14, 72); stex.needsUpdate = true; };
    // thermometer
    const th = new T.Group(); th.position.set(.25, .2, -.1); bath.add(th);
    K3.mesh(new T.CylinderGeometry(.014, .014, .55, 16), K3.glass(0xffffff, { opacity: .45 }), 0, .27, 0, th);
    K3.mesh(new T.SphereGeometry(.02, 16, 12), K3.mat(0xe0263c), 0, 0, 0, th);
    const col = K3.mesh(new T.CylinderGeometry(.006, .006, 1, 10), K3.mat(0xe0263c), 0, 0, 0, th); col.geometry.translate(0, .5, 0);
    // beaker with tube in the bath
    const tb = K3.tube(0xd8f1ff, .26); tb.position.set(-.12, .36, 0); bath.add(tb);
    // steam
    const steam = []; for (let i = 0; i < 14; i++) { const s = K3.mesh(new T.SphereGeometry(.03, 10, 8), new T.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false }), (Math.random() - .5) * .5, .4, (Math.random() - .5) * .3, bath); s.userData.p = Math.random(); steam.push(s); }
    // test tube rack
    const rack = new T.Group(); rack.position.set(-.3, .94, -.25); G.add(rack);
    K3.mesh(K3.rb(.6, .04, .16, .01), K3.mat(0xffffff, { clearcoat: 1 }), 0, .02, 0, rack); K3.mesh(K3.rb(.6, .03, .16, .01), K3.mat(0x0ea5b7), 0, .18, 0, rack);
    [-1, 1].forEach(s => K3.mesh(new T.BoxGeometry(.02, .18, .14), K3.mat(0xffffff), s * .29, .1, 0, rack));
    [0xffe08a, 0xd8f1ff, 0xff9fb5, 0xb7f0c2, 0xd8f1ff].forEach((c, i) => { const t = K3.tube(c, .24); t.position.set(-.22 + i * .11, .16, 0); rack.add(t); });
    // measuring cylinder (reaction vessel)
    const cyl = new T.Group(); cyl.position.set(.3, .94, .1); G.add(cyl);
    const gradTex = K3.canvasTex(256, 512, (x, w, h) => { x.clearRect(0, 0, w, h); x.strokeStyle = 'rgba(20,40,70,.8)'; x.fillStyle = 'rgba(20,40,70,.9)'; x.font = '600 22px Inter'; for (let i = 0; i <= 100; i += 5) { const y = h - 20 - i / 100 * (h - 40); x.lineWidth = i % 10 ? 1.5 : 3; x.beginPath(); x.moveTo(0, y); x.lineTo(i % 10 ? 30 : 55, y); x.stroke(); if (i % 20 === 0) x.fillText(i + '', 62, y + 8); } });
    K3.mesh(new T.CylinderGeometry(.13, .15, .03, 40), K3.mat(0xffffff, { clearcoat: 1 }), 0, .015, 0, cyl);
    const H = .62; K3.mesh(new T.CylinderGeometry(.09, .09, H, 48, 1, true), K3.glass(0xeaf8ff, { opacity: .3 }), 0, .03 + H / 2, 0, cyl);
    const grad = K3.mesh(new T.CylinderGeometry(.0905, .0905, H - .04, 48, 1, true, -.6, 1.2), new T.MeshBasicMaterial({ map: gradTex, transparent: true, depthWrite: false }), 0, .03 + H / 2, 0, cyl);
    const liq = K3.mesh(new T.CylinderGeometry(.084, .084, .08, 40), new T.MeshPhysicalMaterial({ color: 0xc9ecff, transparent: true, opacity: .7, roughness: .05, clearcoat: 1 }), 0, .03 + .04, 0, cyl);
    const foamTex = K3.canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h); for (let i = 0; i < 320; i++) { const r = 3 + Math.random() * 12; x.strokeStyle = `rgba(160,190,210,${.25 + Math.random() * .4})`; x.lineWidth = 1.5; x.beginPath(); x.arc(Math.random() * w, Math.random() * h, r, 0, 7); x.stroke(); } });
    foamTex.wrapS = foamTex.wrapT = T.RepeatWrapping; foamTex.repeat.set(2, 1);
    const foam = K3.mesh(new T.CylinderGeometry(.084, .084, 1, 40), new T.MeshPhysicalMaterial({ map: foamTex, roughness: .7, sheen: 1, sheenColor: new T.Color(0xffffff), clearcoat: .3 }), 0, .11, 0, cyl); foam.geometry.translate(0, .5, 0); foam.scale.y = .001;
    const cap = K3.mesh(new T.SphereGeometry(.084, 32, 12, 0, 6.3, 0, Math.PI / 2), foam.material, 0, .11, 0, cyl); cap.scale.y = .35;
    const bubbles = new T.InstancedMesh(new T.SphereGeometry(.008, 8, 6), new T.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: .8, roughness: .05, clearcoat: 1 }), 60); cyl.add(bubbles); const bub = Array.from({ length: 60 }, () => ({ x: (Math.random() - .5) * .14, z: (Math.random() - .5) * .14, y: Math.random(), s: .5 + Math.random() }));
    // splint
    const spl = new T.Group(); spl.position.set(.3, .94 + H + .12, .1); G.add(spl); spl.rotation.z = .5;
    K3.mesh(new T.CylinderGeometry(.007, .007, .36, 8), K3.mat(0xc8a26b, { roughness: .8 }), .09, .15, 0, spl).rotation.z = 0;
    const ember = K3.mesh(new T.SphereGeometry(.012, 12, 8), K3.emis(0xff5a1f, 1.2), .09, -.03, 0, spl);
    const flame = K3.mesh(new T.ConeGeometry(.025, .09, 16), new T.MeshBasicMaterial({ color: 0xffa62b, transparent: true, opacity: .85 }), .09, -.09, 0, spl); flame.position.y = .015; flame.rotation.z = -.5; flame.visible = false;
    const flameLight = new T.PointLight(0xff8a2b, 0, 1.2); flameLight.position.set(.09, -.08, 0); spl.add(flameLight);
    // pH bottles + H2O2
    const bottles = [];
    [[4, 0xe04a4a], [7, 0x22a35a], [10, 0x2563eb]].forEach(([ph, c], i) => {
      const b = new T.Group(); b.position.set(.85 + i * .2, .94, -.3); G.add(b);
      K3.mesh(new T.CylinderGeometry(.06, .06, .2, 32), K3.glass(0xffffff, { opacity: .45 }), 0, .1, 0, b);
      K3.mesh(new T.CylinderGeometry(.055, .055, .14, 32), K3.mat(c, { transparent: true, opacity: .7 }), 0, .075, 0, b);
      K3.mesh(new T.CylinderGeometry(.03, .03, .05, 20), K3.mat(0x253446), 0, .225, 0, b);
      const lt = K3.canvasTex(128, 64, (x, w, h) => { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.fillStyle = '#0d2238'; x.font = '700 30px Inter'; x.fillText('pH ' + ph, 14, 44); });
      K3.mesh(new T.CylinderGeometry(.0605, .0605, .06, 32, 1, true, -.7, 1.4), new T.MeshBasicMaterial({ map: lt }), 0, .12, 0, b);
      const ring = K3.mesh(new T.TorusGeometry(.075, .006, 8, 40), K3.emis(c, 1.8), 0, .005, 0, b); ring.rotation.x = Math.PI / 2; ring.visible = false; bottles.push({ ph, ring });
    });
    const hb = new T.Group(); hb.position.set(1.3, .94, .15); G.add(hb);
    K3.mesh(new T.CylinderGeometry(.08, .08, .26, 32), K3.mat(0x6b3410, { transparent: true, opacity: .85, clearcoat: 1, roughness: .1 }), 0, .13, 0, hb);
    K3.mesh(new T.CylinderGeometry(.03, .04, .06, 20), K3.mat(0xffffff), 0, .29, 0, hb);
    const hl = K3.canvasTex(256, 96, (x, w, h) => { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.fillStyle = '#0d2238'; x.font = '700 40px Inter'; x.fillText('H₂O₂ 3%', 22, 62); });
    K3.mesh(new T.CylinderGeometry(.0805, .0805, .09, 32, 1, true, -.8, 1.6), new T.MeshBasicMaterial({ map: hl }), 0, .13, 0, hb);
    // samples dish
    const dish = K3.petri(.17); dish.position.set(.85, .955, .3); G.add(dish);
    const pot = [], liv = [];
    for (let i = 0; i < 3; i++) pot.push(K3.mesh(K3.rb(.05, .03, .05, .012), K3.mat(0xf2d77a, { roughness: .5 }), .82 - .06 + i * .045, .985, .24 + (i % 2) * .04, G));
    for (let i = 0; i < 3; i++) { const l = K3.mesh(new T.SphereGeometry(.035, 20, 14), K3.mat(0x7a1c24, { roughness: .25, clearcoat: 1 }), .88 + i * .045 - .04, .98, .36 - (i % 2) * .04, G); l.scale.set(1.2, .45, 1); liv.push(l); }
    return { G, drawDisp, col, water, steam, foam, cap, bubbles, bub, ember, flame, flameLight, bottles, pot, liv, cylH: H, tubeInBath: tb };
  }

  BS.lab.register('enzyme', {
    mount(root) {
      alive = true;
      root.innerHTML = `<div class="lab-grid"><div class="lab-3d"><div class="ov tl glass small" style="padding:8px 12px"><b>Каталаза</b> — бауыр мен картоп жасушаларындағы фермент. Ол улы H₂O₂-ні су мен оттекке ыдыратады.</div>
          <div class="ov br glass small enz-st" style="padding:8px 12px"></div></div>
        <aside class="lab-side"><div class="card task"><div class="steps"><i>1 · Температура</i><i>2 · pH</i><i>3 · Қорытынды</i></div><div class="enz-eq">2H₂O₂ <span style="opacity:.6">—каталаза→</span> 2H₂O + O₂↑</div><div class="tb"></div></div>
          <div class="card"><h4>${I('thermo')} Тәжірибе жағдайы</h4><div class="ctls"></div><p class="small" style="margin:8px 0 4px"><b>Фермент көзі</b></p><div class="srcseg"></div>
            <div class="row" style="margin-top:12px"><button class="btn o" data-a="go">${I('play')} Реакцияны бастау (1 мин)</button></div>
            <div class="enz-read" style="margin-top:12px"><div class="kpi"><span>Уақыт</span><b class="r-t">0 с</b></div><div class="kpi"><span>Көбік</span><b class="r-h">0 мм</b></div><div class="kpi"><span>Шақпа</span><b class="r-s" style="font-size:13px">—</b></div></div></div>
          <div class="card"><div class="row"><h4 style="margin:0">${I('chart')} Деректер</h4><span class="sp"></span><span class="xseg"></span></div><canvas class="chart" style="margin-top:8px"></canvas>
            <div class="enz-tb"><table class="tb"><thead><tr><th>№</th><th>t, °C</th><th>pH</th><th>H₂O₂</th><th>Көзі</th><th>Көбік, мм</th></tr></thead><tbody></tbody></table></div></div></aside></div>`;
      const el3d = root.querySelector('.lab-3d'), side = root.querySelector('.lab-side'), tb = root.querySelector('.tb'), steps = root.querySelectorAll('.steps i');
      st = K3.stage(el3d, { cam: [0, 2.55, 2.75], target: [.05, 1.05, -.05], fov: 44, orbit: { minDist: 1, maxDist: 5, minPolar: .4, maxPolar: 1.45 }, shadowSize: 3, ground: { color: 0xdde7ee, size: 14 }, exposure: 1.05 });
      const B = buildBench(st.scene);
      const S = { t: 25, ph: 7, s: 3, src: 'liver', running: false, trials: [], xaxis: 'T', step: 0, marks: { t: 37, ph: 7, den: 50 }, checked: false };
      const ctls = root.querySelector('.ctls');
      let curT = 25;
      ctls.appendChild(BS.ctl('Су моншасының температурасы', { min: 0, max: 80, step: 5, value: S.t, unit: '°C' }, v => { S.t = v; }));
      ctls.appendChild(BS.ctl('Буфер ерітіндісінің pH мәні', { min: 3, max: 11, step: .5, value: S.ph }, v => { S.ph = v; }));
      ctls.appendChild(BS.ctl('H₂O₂ концентрациясы', { min: 1, max: 6, step: 1, value: S.s, unit: '%' }, v => { S.s = v; }));
      root.querySelector('.srcseg').appendChild(BS.seg(Object.keys(SRC).map(k => [k, SRC[k][0]]), S.src, v => { S.src = v; }));
      const xs = BS.seg([['T', 'Температура'], ['pH', 'pH']], 'T', v => { S.xaxis = v; drawChart(); }); root.querySelector('.xseg').appendChild(xs);
      const rT = root.querySelector('.r-t'), rH = root.querySelector('.r-h'), rS = root.querySelector('.r-s'), stEl = root.querySelector('.enz-st');
      let foamH = 0, react = 0; // react: current production rate visual 0..1
      const dm = new T.Object3D();
      st.onFrame((dt, t) => {
        curT += (S.t - curT) * (BS.TEST ? 1 : Math.min(1, dt * 2.5)); B.drawDisp(curT); B.col.scale.y = .03 + curT / 80 * .45;
        B.water.material.color.setHSL(.55 - curT / 80 * .08, .7, .7);
        B.steam.forEach(s => { s.userData.p = (s.userData.p + dt * .3) % 1; s.position.y = .35 + s.userData.p * .45; s.material.opacity = curT > 55 ? (1 - s.userData.p) * .35 * (curT - 55) / 25 : 0; s.scale.setScalar(.6 + s.userData.p * 1.5); });
        B.bottles.forEach(b => b.ring.visible = Math.abs(b.ph - S.ph) <= 1.5);
        B.pot.forEach(p => p.material.emissive && p.material.emissive.setRGB(S.src === 'potato' ? .15 : 0, S.src === 'potato' ? .12 : 0, 0));
        B.liv.forEach(p => p.material.emissive && p.material.emissive.setRGB(S.src !== 'potato' ? .15 : 0, 0, 0));
        const hh = foamH / 100 * (B.cylH - .12); B.foam.scale.y = Math.max(.001, hh); B.cap.position.y = .11 + hh; B.cap.visible = hh > .005; B.foam.material.map.offset.y -= dt * react * .3;
        for (let i = 0; i < B.bub.length; i++) { const b = B.bub[i]; b.y = (b.y + dt * (.2 + react) * b.s) % 1; dm.position.set(b.x, .04 + b.y * (.07 + hh), b.z); dm.scale.setScalar(react > .02 ? 1 : .001); dm.updateMatrix(); B.bubbles.setMatrixAt(i, dm.matrix); }
        B.bubbles.instanceMatrix.needsUpdate = true;
        const on = foamH > 40; B.flame.visible = on; B.flame.scale.set(1, 1 + Math.sin(t * 25) * .12, 1); B.flameLight.intensity = on ? 1.5 + Math.sin(t * 30) * .3 : 0; B.ember.material.emissiveIntensity = on ? 3 : 1 + Math.sin(t * 4) * .3;
      });
      function run() {
        if (S.running) return; S.running = true; root.querySelector('[data-a=go]').disabled = true;
        const target = BS.clamp(height(S.t, S.ph, S.s, S.src) * (1 + (Math.random() - .5) * .05), 0, 100); foamH = 0; react = 0; let sec = 0;
        const fin = () => { S.running = false; react = 0; foamH = target; root.querySelector('[data-a=go]').disabled = false; record(target); };
        if (BS.TEST) { fin(); upd(60); return; }
        const dur = 4; let el = 0; const f = st.onFrame(dt => { el += dt; const k = Math.min(1, el / dur); sec = k * 60; foamH = target * (1 - Math.pow(1 - k, 2)); react = BS.clamp(target / 100 * (1 - k) * 2, 0, 1); upd(sec); if (k >= 1) { st.offFrame(f); fin(); } });
      }
      const upd = sec => { rT.textContent = Math.round(sec) + ' с'; rH.textContent = Math.round(foamH) + ' мм'; rS.innerHTML = foamH > 40 ? '<span class="enz-flame">тұтанды!</span>' : foamH > 10 ? 'жарқырады' : 'сөнген'; };
      function record(h) {
        S.trials.push({ t: S.t, ph: S.ph, s: S.s, src: S.src, h: +h.toFixed(1) });
        const tbody = root.querySelector('.enz-tb tbody'); tbody.innerHTML = S.trials.map((r, i) => `<tr><td>${i + 1}</td><td>${r.t}</td><td>${r.ph}</td><td>${r.s}%</td><td>${SRC[r.src][0]}</td><td><b>${r.h}</b></td></tr>`).reverse().join('');
        stEl.innerHTML = `Көбік: <b>${Math.round(h)} мм</b> · ${h > 40 ? 'шақпа тұтанды — O₂ көп!' : h > 10 ? 'шақпа жарқырады' : 'реакция әлсіз'}`;
        if (S.src === 'boiled') BS.toast('Қайнатылған бауырда фермент денатурацияланған — белсенділік жоқ!');
        drawChart(); render();
      }
      const tempSet = () => new Set(S.trials.filter(r => Math.abs(r.ph - 7) <= .5 && r.src !== 'boiled').map(r => r.t));
      const phSet = () => new Set(S.trials.filter(r => r.t >= 30 && r.t <= 40 && r.src !== 'boiled').map(r => r.ph));
      let chartCv = root.querySelector('canvas.chart');
      function drawChart() {
        const isT = S.xaxis === 'T'; const pts = S.trials.filter(r => r.src !== 'boiled' && (isT ? Math.abs(r.ph - 7) <= .5 : r.t >= 30 && r.t <= 40));
        const by = {}; pts.forEach(r => { const k = isT ? r.t : r.ph; by[k] = Math.max(by[k] || 0, r.h); });
        const data = Object.keys(by).map(Number).sort((a, b) => a - b).map(k => [k, by[k]]);
        const marks = []; if (S.step >= 2) { if (isT) { marks.push({ x: S.marks.t, label: 'оптимум' }); marks.push({ x: S.marks.den, label: 'денатурация' }); } else marks.push({ x: S.marks.ph, label: 'оптимум' }); }
        BS.chart(chartCv, { series: [{ data, color: isT ? '#f08a24' : '#7c4ddb', label: isT ? 'Көбік (pH≈7), мм' : 'Көбік (t≈37°C), мм', dots: true, fill: true }], xMin: isT ? 0 : 3, xMax: isT ? 80 : 11, yMax: 100, xLabel: isT ? '°C' : 'pH', marks, bands: isT && S.step >= 2 ? [] : [] });
      }
      const setStep = s => { S.step = s; steps.forEach((x, i) => { x.className = i < s ? 'ok' : i === s ? 'on' : ''; }); render(); drawChart(); };
      const go = el => BS.goHi && BS.goHi(root, el);
      function render() {
        const nT = tempSet().size, nP = phSet().size;
        if (S.step === 0) {
          tb.innerHTML = `<h4>${I('thermo')} 1-қадам: температураның әсері</h4><p class="small">Температураны өзгерт → <b>«Реакцияны бастау»</b>. 5 түрлі температура.</p><div class="meter"><i style="width:${Math.min(100, nT / 5 * 100)}%"></i></div><p class="small mute" style="margin-top:6px">Температура нүктелері: ${nT} / 5</p><button class="btn" data-a="n" ${nT < 5 ? 'disabled' : ''}>${I('next')} Келесі қадам</button>${nT < 5 ? `<span class="bs-hint">Тағы ${5 - nT} түрлі температура сына</span>` : ''}`;
          go(nT < 5 ? root.querySelector('[data-a=go]') : tb.querySelector('[data-a=n]'));
          tb.querySelector('[data-a=n]').onclick = () => { setStep(1); xs.set('pH'); S.xaxis = 'pH'; drawChart(); BS.guide && BS.guide.say('enzyme_s1'); };
        } else if (S.step === 1) {
          tb.innerHTML = `<h4>${I('drop')} 2-қадам: pH-тың әсері</h4><p class="small">Температура 35–40 °C. pH-ты өзгертіп, <b>4 түрлі</b> мәнді сына.</p><div class="meter"><i style="width:${Math.min(100, nP / 4 * 100)}%"></i></div><p class="small mute" style="margin-top:6px">pH нүктелері: ${nP} / 4</p><button class="btn" data-a="n" ${nP < 4 ? 'disabled' : ''}>${I('next')} Қорытындыға өту</button>${nP < 4 ? `<span class="bs-hint">Тағы ${4 - nP} түрлі pH сына</span>` : ''}`;
          go(nP < 4 ? root.querySelector('[data-a=go]') : tb.querySelector('[data-a=n]'));
          tb.querySelector('[data-a=n]').onclick = () => { setStep(2); BS.guide && BS.guide.say('enzyme_s2'); };
        } else if (S.step === 2) {
          tb.innerHTML = `<h4>${I('target')} 3-қадам: графиктен қорытынды</h4><p class="small">Графикке қарап, <b>оптимумды</b> және <b>денатурация</b> температурасын белгіле.</p><div class="mk"></div><button class="btn g" data-a="c">${I('check')} Тексеру</button>`;
          go(tb.querySelector('[data-a=c]'));
          const mk = tb.querySelector('.mk');
          mk.appendChild(BS.ctl('Оптимум температура', { min: 0, max: 80, step: 1, value: S.marks.t, unit: '°C' }, v => { S.marks.t = v; xs.set('T'); S.xaxis = 'T'; drawChart(); }));
          mk.appendChild(BS.ctl('Денатурация басталуы', { min: 30, max: 80, step: 1, value: S.marks.den, unit: '°C' }, v => { S.marks.den = v; xs.set('T'); S.xaxis = 'T'; drawChart(); }));
          mk.appendChild(BS.ctl('Оптимум pH', { min: 3, max: 11, step: .5, value: S.marks.ph }, v => { S.marks.ph = v; xs.set('pH'); S.xaxis = 'pH'; drawChart(); }));
          tb.querySelector('[data-a=c]').onclick = finish;
        }
      }
      function finish() {
        const nT = tempSet().size, nP = phSet().size;
        const okT = Math.abs(S.marks.t - 37) <= 6, okP = Math.abs(S.marks.ph - 7) <= 1, okD = S.marks.den >= 42 && S.marks.den <= 60;
        const score = Math.round(Math.min(nT, 5) / 5 * 25 + Math.min(nP, 4) / 4 * 25 + (okT ? 20 : 0) + (okP ? 15 : 0) + (okD ? 15 : 0));
        setStep(3);
        tb.innerHTML = `<h4>${I('award')} Қорытынды</h4>
          <div class="note ${okT ? 'ok' : 'warn'}">Оптимум температура: ${S.marks.t} °C — ${okT ? 'дұрыс (адам денесінің температурасына жақын, ~37 °C)' : 'дәл емес: ең биік көбік ~35–40 °C-та'}</div>
          <div class="note ${okP ? 'ok' : 'warn'}" style="margin-top:6px">Оптимум pH: ${S.marks.ph} — ${okP ? 'дұрыс (бейтарап орта, ~7)' : 'дәл емес: каталаза бейтарап ортада (~7) белсенді'}</div>
          <div class="note ${okD ? 'ok' : 'warn'}" style="margin-top:6px">Денатурация: ${S.marks.den} °C — ${okD ? 'дұрыс' : 'дәл емес'}. 45–50 °C-тан жоғары ақуыздың кеңістіктік құрылымы бұзылады, белсенді орталық субстратты байланыстыра алмайды; бұл қайтымсыз.</div>`;
        BS.labDone(side, 'enzyme', score, `${S.trials.length} тәжірибе жасадың. Каталаза оптимумы ~37 °C және pH ~7; жоғары температурада фермент денатурацияланады.`);
      }
      root.querySelector('[data-a=go]').onclick = run;
      setStep(0); upd(0); stEl.textContent = 'Жағдайды таңдап, реакцияны баста';
      window.__enz = {
        trial(t, ph, s, src) { S.t = t; S.ph = ph; if (s) S.s = s; if (src) S.src = src; run(); return Math.round(foamH); },
        sweep() { [0, 20, 37, 50, 70].forEach(t => this.trial(t, 7)); tb.querySelector('[data-a=n]').click(); [4, 6, 7, 9, 11].forEach(p => this.trial(37, p)); tb.querySelector('[data-a=n]').click(); return S.trials.length; },
        finish(t, ph, d) { S.marks = { t, ph, den: d }; finish(); return 'fin'; }
      };
    },
    unmount() { alive = false; if (st) { st.dispose(); st = null; } delete window.__enz; }
  });
})();
