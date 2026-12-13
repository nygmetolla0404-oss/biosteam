/* BIOSTEAM LAB — «Фотосинтез: элодея»: lamp distance, filter, NaHCO₃, temperature → O₂ bubbles/min */
(function () {
  const BS = window.BS, T = window.THREE, K3 = BS.K3, I = BS.icon, esc = BS.esc;
  const FILT = { white: ['Ақ', 0xfff6e0, 1], red: ['Қызыл', 0xff3b30, .92], blue: ['Көк', 0x3b6bff, .82], green: ['Жасыл', 0x2ecc40, .22] };
  const FACT = {
    dist: { name: 'Шам қашықтығы', unit: 'см', x: r => r.d },
    filt: { name: 'Жарық түсі', unit: '', x: r => ({ blue: 1, green: 2, red: 3, white: 4 })[r.f] },
    co2: { name: 'NaHCO₃ (CO₂ көзі)', unit: '%', x: r => r.c },
    temp: { name: 'Су температурасы', unit: '°C', x: r => r.t }
  };
  const CONC = {
    dist: [['Шам жақындаған сайын көпіршік саны артады: жарық қарқыны қашықтықтың квадратына кері пропорционал (I ~ 1/d²), бірақ өте жақын жерде өсу баяулайды.', 1], ['Шам қашықтығы фотосинтезге әсер етпейді.', 0], ['Шам алыстаған сайын көпіршік көбейеді.', 0]],
    filt: [['Қызыл және көк жарықта көпіршік көп, жасыл жарықта ең аз: хлорофилл жасыл сәулені сіңірмей, шағылыстырады.', 1], ['Жасыл жарықта фотосинтез ең жылдам, себебі өсімдік жасыл.', 0], ['Жарық түсі нәтижеге әсер етпейді.', 0]],
    co2: [['NaHCO₃ артқан сайын жылдамдық өседі, кейін тұрақтанады — енді басқа фактор (жарық) шектеуші болады.', 1], ['NaHCO₃ мөлшері шексіз артқан сайын жылдамдық тура пропорционал өсе береді.', 0], ['CO₂ фотосинтезге қажет емес.', 0]],
    temp: [['Оптимумға (≈25–30 °C) дейін жылдамдық өседі, ал жоғары температурада ферменттер бұзылып, күрт төмендейді.', 1], ['Температура көтерілген сайын жылдамдық әрдайым өседі.', 0], ['Температура әсер етпейді, тек жарық маңызды.', 0]]
  };
  const css = `.ph-tbl{width:100%;font-size:12px;border-collapse:collapse}.ph-tbl td,.ph-tbl th{padding:5px 4px;border-bottom:1px solid var(--line);text-align:left}
  .ph-tbl tr.bad td{color:var(--bad)} .ph-watch{background:rgba(13,34,56,.88);color:#fff;border-radius:16px;padding:10px 16px;display:flex;gap:14px;align-items:center;font-weight:600}
  .ph-watch b{font-family:var(--fh);font-size:26px;color:#7fe3ee} .ph-watch span{font-size:11px;opacity:.75;display:block}
  .ph-conc{display:flex;flex-direction:column;gap:8px}.ph-conc button{text-align:left;border:1.5px solid var(--line2);background:#fff;border-radius:12px;padding:10px;font:500 12.5px var(--fb);cursor:pointer;color:var(--ink)}
  .ph-conc button.sel{border-color:var(--acc2);background:#eef3ff}.ph-conc button.ok{border-color:var(--good);background:#eefaf2}.ph-conc button.no{border-color:var(--bad);background:#fff1f1}`;
  let st = null; const S = {};

  // limiting-factor model: rate = Rmax * min(fL, fC) * fT (Blackman), smoothed
  function rate2(p) {
    const I0 = 100 * Math.pow(10 / p.d, 2) * FILT[p.f][2]; const fL = I0 / (I0 + 30);
    const c = p.c + .04; const fC = c / (c + .25);
    let fT = Math.exp(-Math.pow((p.t - 28) / 10, 2)); if (p.t > 38) fT *= Math.max(0, 1 - (p.t - 38) / 8);
    const m = Math.min(fL, fC), M = Math.max(fL, fC); const smooth = m * (1 - .25 * (1 - M));
    return 80 * smooth * fT;
  }

  function build(el) {
    st = K3.stage(el, { cam: [.4, 1.5, 2.5], target: [.12, 1.12, 0], fov: 38, ground: { color: 0x8796a6, size: 30 }, shadowSize: 3, orbit: { minDist: .8, maxDist: 5, maxPolar: 1.5 }, exposure: 1.0 });
    const sc = st.scene;
    // back wall + board
    const wall = K3.mesh(new T.PlaneGeometry(8, 4), K3.mat(0x6f8fa8, { roughness: .9, clearcoat: 0 }), 0, 2, -1.2, sc);
    const bt = K3.canvasTex(1024, 400, (x, w, h) => {
      x.fillStyle = '#f7fafc'; x.fillRect(0, 0, w, h); x.fillStyle = '#0d2238'; x.font = '700 54px Inter,sans-serif'; x.fillText('Фотосинтез', 40, 80);
      x.font = '600 50px Inter,sans-serif'; x.fillStyle = '#16506f'; x.fillText('6CO₂ + 6H₂O  →  C₆H₁₂O₆ + 6O₂↑', 40, 180);
      x.font = '500 34px Inter,sans-serif'; x.fillStyle = '#22a35a'; x.fillText('жарық, хлорофилл', 380, 240); x.fillStyle = '#38506b'; x.fillText('Шектеуші факторлар: жарық · CO₂ · температура', 40, 330);
    });
    K3.mesh(K3.rb(2.1, .85, .04, .02), K3.mat(0xdfe6ec), -.1, 1.85, -1.17, sc);
    K3.mesh(new T.PlaneGeometry(2, .78), new T.MeshBasicMaterial({ map: bt, toneMapped: false }), -.1, 1.85, -1.145, sc);
    // bench
    K3.mesh(K3.rb(2.6, .07, 1.2, .02), K3.mat(0x7a5236, { roughness: .45, clearcoat: .6 }), 0, .9, 0, sc);
    [[-1.2, -.5], [1.2, -.5], [-1.2, .5], [1.2, .5]].forEach(p => K3.mesh(new T.BoxGeometry(.06, .87, .06), K3.metal(0x5d6b78), p[0], .45, p[1], sc));
    const top = .935;
    // hotplate
    const hp = K3.mesh(K3.rb(.42, .06, .42, .02), K3.mat(0xeef2f5, { clearcoat: 1 }), 0, top + .03, 0, sc);
    S.coil = K3.mesh(new T.TorusGeometry(.13, .012, 8, 48), K3.emis(0x442222, .2), 0, top + .062, 0, sc); S.coil.rotation.x = Math.PI / 2;
    K3.mesh(new T.CylinderGeometry(.025, .025, .02, 16), K3.mat(0xe04a4a), .17, top + .03, .2, sc).rotation.x = Math.PI / 2;
    const by = top + .063;
    // beaker
    const bk = new T.Group(); bk.position.set(0, by, 0); sc.add(bk);
    bk.add(new T.Mesh(new T.CylinderGeometry(.17, .17, .36, 48, 1, true), K3.glass(0xeaf6ff, { opacity: .22 })));
    bk.children[0].position.y = .18;
    K3.mesh(new T.CylinderGeometry(.17, .17, .006, 48), K3.glass(0xeaf6ff, { opacity: .3 }), 0, .003, 0, bk);
    K3.mesh(new T.TorusGeometry(.17, .005, 8, 64), K3.glass(0xffffff, { opacity: .5 }), 0, .36, 0, bk).rotation.x = Math.PI / 2;
    for (let i = 1; i <= 5; i++) K3.mesh(new T.BoxGeometry(.04, .003, .003), K3.basic(0x7d8fa1), -.1, i * .055, .168, bk);
    const water = new T.Mesh(new T.CylinderGeometry(.165, .165, .29, 48), new T.MeshPhysicalMaterial({ color: 0x7cc8e8, transparent: true, opacity: .32, roughness: .05, clearcoat: 1, depthWrite: false })); water.position.y = .148; bk.add(water); S.water = water;
    const surf = new T.Mesh(new T.CircleGeometry(.165, 48), new T.MeshPhysicalMaterial({ color: 0xbfe8f7, transparent: true, opacity: .45, roughness: .02, clearcoat: 1, depthWrite: false })); surf.rotation.x = -Math.PI / 2; surf.position.y = .293; bk.add(surf);
    // elodea strands (instanced leaves)
    const strands = []; const leafG = new T.SphereGeometry(.012, 10, 6); leafG.scale(1, .18, 2.6); leafG.translate(0, 0, .022);
    const leafM = K3.mat(0x2f9a3f, { roughness: .35, clearcoat: .8, sheen: .3 });
    const NL = 3 * 26 * 3; const inst = new T.InstancedMesh(leafG, leafM, NL); inst.castShadow = true; bk.add(inst);
    const dm = new T.Object3D(); let li = 0; S.tips = [];
    for (let s = 0; s < 3; s++) {
      const a = s * 2.1 + .3; const pts = [];
      for (let k = 0; k <= 6; k++) { const t = k / 6; pts.push(new T.Vector3(Math.cos(a) * (.015 + t * .07) + Math.sin(t * 5 + s) * .015, .02 + t * .24, Math.sin(a) * (.015 + t * .07))); }
      const cv = new T.CatmullRomCurve3(pts);
      bk.add(new T.Mesh(new T.TubeGeometry(cv, 40, .004, 6), K3.mat(0x5aa84a)));
      for (let k = 0; k < 26; k++) {
        const t = .04 + k / 26 * .94; const p = cv.getPoint(t), tg = cv.getTangent(t);
        for (let w = 0; w < 3; w++) {
          dm.position.copy(p); dm.lookAt(p.clone().add(tg)); dm.rotateZ(w * 2.09 + k * .6); dm.rotateY(Math.PI / 2 - .5); const sc2 = (1 - t * .45); dm.scale.setScalar(sc2); dm.updateMatrix(); inst.setMatrixAt(li++, dm.matrix);
        }
      }
      S.tips.push(cv.getPoint(.02));
    }
    inst.count = li; inst.instanceMatrix.needsUpdate = true;
    // inverted funnel + collecting tube
    const fp = []; for (let i = 0; i <= 16; i++) { const t = i / 16; fp.push(new T.Vector2(t < .55 ? .13 - t / .55 * .11 : .02, t * .26)); }
    const funnel = new T.Mesh(new T.LatheGeometry(fp, 40), K3.glass(0xf2fbff, { opacity: .28 })); funnel.position.y = .04; bk.add(funnel);
    const tube = new T.Group(); tube.position.y = .42; bk.add(tube);
    tube.add(new T.Mesh(new T.CylinderGeometry(.024, .024, .3, 24, 1, true), K3.glass(0xffffff, { opacity: .3 })));
    const cap = new T.Mesh(new T.SphereGeometry(.024, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), K3.glass(0xffffff, { opacity: .3 })); cap.position.y = .15; tube.add(cap);
    S.tubeWater = new T.Mesh(new T.CylinderGeometry(.021, .021, 1, 20), new T.MeshPhysicalMaterial({ color: 0x7cc8e8, transparent: true, opacity: .45, depthWrite: false })); tube.add(S.tubeWater);
    S.gas = 0; setGas(0);
    for (let i = 0; i < 6; i++) K3.mesh(new T.BoxGeometry(.012, .002, .002), K3.basic(0x56708a), .024, -.1 + i * .045, 0, tube);
    // clamp stand
    K3.mesh(K3.rb(.3, .02, .2, .008), K3.metal(0x3a4b5c), -.35, top + .01, -.2, sc);
    K3.mesh(new T.CylinderGeometry(.01, .01, .9, 12), K3.metal(), -.35, top + .45, -.2, sc);
    const arm = K3.mesh(new T.CylinderGeometry(.007, .007, .37, 10), K3.metal(), -.17, by + .5, -.1, sc); arm.rotation.z = Math.PI / 2; arm.rotation.y = -.5;
    K3.mesh(new T.TorusGeometry(.03, .008, 8, 20), K3.mat(0xe04a4a), 0, by + .5, 0, sc).rotation.x = Math.PI / 2;
    // thermometer
    const th = new T.Group(); th.position.set(.11, by + .05, -.07); th.rotation.z = -.15; sc.add(th);
    th.add(new T.Mesh(new T.CylinderGeometry(.007, .007, .46, 12), K3.glass(0xffffff, { opacity: .45 }))); th.children[0].position.y = .23;
    K3.mesh(new T.SphereGeometry(.011, 12, 8), K3.mat(0xe0301e), 0, 0, 0, th);
    S.thCol = K3.mesh(new T.CylinderGeometry(.0035, .0035, 1, 8), K3.emis(0xe0301e, .4), 0, 0, 0, th);
    // NaHCO3 jar
    const jar = new T.Group(); jar.position.set(.55, top, .25); sc.add(jar);
    K3.mesh(new T.CylinderGeometry(.07, .07, .16, 32), K3.glass(0xffffff, { opacity: .35 }), 0, .08, 0, jar);
    S.powder = K3.mesh(new T.CylinderGeometry(.065, .065, .08, 32), K3.mat(0xf8f8f8, { roughness: .9 }), 0, .04, 0, jar);
    K3.mesh(new T.CylinderGeometry(.074, .074, .03, 32), K3.mat(0x2563eb, { clearcoat: 1 }), 0, .175, 0, jar);
    const lab = K3.canvasTex(256, 96, (x) => { x.fillStyle = '#fff'; x.fillRect(0, 0, 256, 96); x.fillStyle = '#0d2238'; x.font = '700 40px Inter,sans-serif'; x.fillText('NaHCO₃', 30, 62); });
    const lb = new T.Mesh(new T.CylinderGeometry(.0705, .0705, .06, 32, 1, true, -.9, 1.8), new T.MeshBasicMaterial({ map: lab, toneMapped: false })); lb.position.y = .09; jar.add(lb);
    // rail with ruler
    const ruler = K3.canvasTex(1024, 64, (x, w, h) => { x.fillStyle = '#f4e9c8'; x.fillRect(0, 0, w, h); x.fillStyle = '#3a2a10'; x.font = '600 22px Inter,sans-serif'; for (let cm = 0; cm <= 70; cm++) { const px = cm / 70 * w; x.fillRect(px, 0, 2, cm % 5 ? 14 : 28); if (cm % 10 === 0 && cm) x.fillText(cm, px - 12, 54); } });
    const rail = K3.mesh(new T.BoxGeometry(.72, .015, .06), new T.MeshStandardMaterial({ map: ruler, roughness: .6 }), .17 + .36, top + .008, -.02, sc);
    rail.material.map.center.set(.5, .5);
    S.lampG = new T.Group(); sc.add(S.lampG);
    const lp = K3.lamp(0xffffff); lp.scale.setScalar(1.25); lp.rotation.y = -Math.PI / 2; S.lampG.add(lp); S.bulb = lp.userData.bulb;
    S.filter = K3.mesh(new T.CylinderGeometry(.085, .085, .004, 40), new T.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: .5, roughness: .1, clearcoat: 1 }), -.13, .4, 0, S.lampG); S.filter.rotation.z = Math.PI / 2;
    K3.mesh(new T.TorusGeometry(.086, .006, 8, 40), K3.metal(0x334455), -.13, .4, 0, S.lampG).rotation.y = Math.PI / 2;
    S.spot = new T.SpotLight(0xffffff, 2, 2.2, .55, .5, 1.2); S.spot.castShadow = true; S.spot.shadow.mapSize.set(1024, 1024); S.lampG.add(S.spot); S.spot.position.set(-.06, .42, 0);
    S.spotT = new T.Object3D(); sc.add(S.spotT); S.spotT.position.set(0, by + .15, 0); S.spot.target = S.spotT;
    const cone = new T.Mesh(new T.ConeGeometry(.16, 1, 32, 1, true), new T.MeshBasicMaterial({ color: 0xfff3cc, transparent: true, opacity: .035, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); cone.rotation.z = Math.PI / 2; S.lampG.add(cone); S.cone = cone;
    // bubbles
    S.bub = []; const bg = new T.SphereGeometry(.006, 10, 8); const bmat = new T.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: .75, roughness: 0, clearcoat: 1, envMapIntensity: 2 });
    for (let i = 0; i < 80; i++) { const b = new T.Mesh(bg, bmat); b.visible = false; bk.add(b); S.bub.push(b); }
    S.bk = bk; S.by = by;
    st.onFrame(frame);
  }
  function setGas(v) { S.gas = BS.clamp(v, 0, .26); const wl = .28 - S.gas; S.tubeWater.scale.y = wl; S.tubeWater.position.y = -.15 + wl / 2; }
  function applyParams() {
    const p = S.p; const x = .17 + p.d / 100;
    S.lampG.position.set(x, .935, 0);
    const fc = FILT[p.f][1]; S.filter.material.color.setHex(fc); S.spot.color.setHex(fc); S.cone.material.color.setHex(fc); S.bulb.material.emissive.setHex(0xfff6dc);
    S.spot.intensity = 3.2 * Math.pow(.2 / (p.d / 100 + .08), 1.2); S.cone.scale.set(1, x - .02, 1); S.cone.position.set(-(x - .02) / 2, .4, 0);
    S.coil.material.emissive.setHex(p.t > 24 ? 0xff4a1f : 0x442222); S.coil.material.emissiveIntensity = p.t > 24 ? .4 + (p.t - 24) / 14 : .2;
    const tc = BS.clamp(p.t / 50, .05, 1) * .4; S.thCol.scale.y = tc; S.thCol.position.y = tc / 2;
    S.powder.scale.y = .15 + p.c; S.powder.position.y = .04 * (.15 + p.c);
    S.water.material.color.setHex(p.t > 32 ? 0x8cc6df : 0x7cc8e8);
    S.r = rate2(p);
    S.rateEl.innerHTML = `${I('drop')} Көз мөлшерімен: ${S.r > 40 ? 'көпіршік өте көп' : S.r > 18 ? 'көпіршік орташа' : S.r > 5 ? 'көпіршік аз' : 'көпіршік жоқтың қасы'}`;
  }
  let spawnAcc = 0;
  function frame(dt) {
    if (!S.p) return;
    const perSec = S.r / 60 * 10; // 1 sim-minute = 6 s
    spawnAcc += dt * perSec;
    while (spawnAcc >= 1) {
      spawnAcc -= 1; const b = S.bub.find(x => !x.visible); if (!b) break;
      const tp = S.tips[Math.floor(Math.random() * S.tips.length)];
      b.position.set(tp.x * .6 + (Math.random() - .5) * .02, .05, tp.z * .6 + (Math.random() - .5) * .02); b.visible = true; b.userData.v = .12 + Math.random() * .06; b.scale.setScalar(.7 + Math.random() * .7);
      if (S.counting) { S.count++; }
    }
    S.bub.forEach(b => {
      if (!b.visible) return; b.position.y += b.userData.v * dt; const y = b.position.y;
      const rr = y < .18 ? .11 - (y - .04) / .14 * .09 : .012; const r = Math.hypot(b.position.x, b.position.z); if (r > rr) { b.position.x *= rr / r; b.position.z *= rr / r; }
      b.position.x += Math.sin(y * 60 + b.id) * .0004;
      if (y > .56 - S.gas) { b.visible = false; setGas(S.gas + .00035); }
    });
    if (S.counting) {
      S.tleft -= dt; if (S.tleft <= 0) { S.counting = false; recordDone(); }
      S.watch.innerHTML = `<div><span>Секундомер (сим.)</span><b>${Math.max(0, Math.ceil(S.tleft * 10))} с</b></div><div><span>Көпіршік</span><b>${S.count}</b></div>`;
    }
  }

  /* ---------- UI ---------- */
  const STEPS = ['1 · Зерттеу жоспары', '2 · Өлшеу', '3 · Талдау және қорытынды'];
  function setStep(n) {
    S.step = n; S.stepsEl.innerHTML = STEPS.map((s, i) => `<i class="${i === n ? 'on' : i < n ? 'ok' : ''}">${s}</i>`).join('');
    S.cards.forEach(c => c.style.display = c.dataset.step.split(',').includes(String(n)) ? '' : 'none');
    const tx = [
      'Бір факторды таңда, болжамыңды жаз.',
      `Тек <b>${FACT[S.factor].name.toLowerCase()}</b> мәнін өзгерт → <b>«1 минут санау»</b>. 5 өлшеу жина.`,
      'Графикке қара да, дұрыс қорытындыны таңда.'][n];
    S.taskEl.innerHTML = `<h4>${I('target')} Тапсырма</h4><p class="small" style="margin:0">${tx}</p><span class="bs-hint ph-why"></span>`;
    guideNext();
    if (n > 0 && BS.guide) BS.guide.say('photo_s' + n);
    if (n === 2) { drawChart(); drawConc(); }
  }
  function startCount() {
    if (S.counting) return; S.count = 0; S.tleft = 6; S.counting = true; S.noise = 1 + (Math.random() - .5) * .12;
    S.snap = Object.assign({}, S.p);
    if (BS.TEST) { S.counting = false; S.count = Math.round(S.r * S.noise); recordDone(); }
  }
  function recordDone() {
    const p = S.snap; const n = BS.TEST ? S.count : Math.max(0, Math.round(S.count * S.noise));
    S.rows.push({ d: p.d, f: p.f, c: p.c, t: p.t, n }); drawTable(); drawChart();
    S.watch.innerHTML = `<div><span>Нәтиже</span><b>${n}</b></div><div><span>көпіршік/мин</span></div>`;
    S.toStep2.disabled = S.rows.length < 5; guideNext();
  }
  function guideNext() {
    if (!S.side || !S.taskEl) return; const q = x => S.side.querySelector(x); const why = S.taskEl.querySelector('.ph-why'); let el = null, t = '';
    if (S.step === 0) el = q('[data-a=s1]');
    else if (S.step === 1) { if (S.rows.length < 5) { el = q('[data-a=count]'); t = `«Талдауға» өту үшін тағы ${5 - S.rows.length} өлшеу керек`; } else el = q('[data-a=s2]'); }
    else { if (S.concSel == null) { el = S.concEl; t = 'Алдымен қорытындыны таңда'; } else el = S.finBtn; }
    if (why) why.textContent = t; if (BS.goHi) BS.goHi(S.side, el);
  }
  function controlsOk(r) { const b = S.rows[0]; if (!b) return true; const keys = { dist: 'd', filt: 'f', co2: 'c', temp: 't' }; return Object.keys(keys).every(k => k === S.factor || r[keys[k]] === b[keys[k]]); }
  function drawTable() {
    S.tbl.innerHTML = `<table class="ph-tbl"><tr><th>#</th><th>d, см</th><th>Сүзгі</th><th>NaHCO₃</th><th>t°</th><th>O₂/мин</th></tr>${S.rows.map((r, i) => `<tr class="${controlsOk(r) ? '' : 'bad'}"><td>${i + 1}</td><td>${r.d}</td><td>${FILT[r.f][0]}</td><td>${r.c}%</td><td>${r.t}</td><td><b>${r.n}</b></td></tr>`).join('')}</table>
      ${S.rows.some(r => !controlsOk(r)) ? `<div class="note warn small" style="margin-top:6px">Қызыл жолда басқа фактор да өзгерген. Өшіріп, қайта өлше.</div>` : ''}
      ${S.rows.length ? `<button class="btn ghost sm" data-a="del" style="margin-top:6px">Соңғы жолды өшіру</button>` : ''}`;
  }
  function drawChart() {
    const f = FACT[S.factor]; const pts = S.rows.filter(controlsOk).map(r => [f.x(r), r.n]).sort((a, b) => a[0] - b[0]);
    S.charts.forEach(cv => BS.chart(cv, { xMin: S.factor === 'filt' ? .5 : 0, xMax: S.factor === 'filt' ? 4.5 : S.factor === 'dist' ? 70 : S.factor === 'co2' ? 1 : 50, yMax: 80, xLabel: S.factor === 'filt' ? '1 көк · 2 жасыл · 3 қызыл · 4 ақ' : f.name + (f.unit ? ', ' + f.unit : ''), yLabel: 'O₂ көпіршік/мин', series: [{ data: pts, color: '#22a35a', dots: true, width: 2, fill: S.factor !== 'filt' }] }));
  }
  function drawConc() {
    const opts = CONC[S.factor].map((c, i) => [c, i]).sort((a, b) => ((a[1] * 7 + 3) % 5) - ((b[1] * 7 + 3) % 5));
    S.concEl.innerHTML = opts.map(o => `<button data-c="${o[1]}">${esc(o[0][0])}</button>`).join('');
    S.concSel = null; S.finBtn.disabled = true;
  }
  function score() {
    const good = S.rows.filter(controlsOk); const vals = new Set(good.map(r => FACT[S.factor].x(r)));
    let s = Math.min(1, good.length / 5) * 30 + (S.rows.length ? good.length / S.rows.length : 0) * 25 + Math.min(1, vals.size / 4) * 15;
    s += S.concSel != null && CONC[S.factor][S.concSel][1] ? 30 : 0; return Math.round(s);
  }

  function mount(r) {
    Object.keys(S).forEach(k => delete S[k]); spawnAcc = 0;
    if (!document.getElementById('ph-css')) { const s = document.createElement('style'); s.id = 'ph-css'; s.textContent = css; document.head.appendChild(s); }
    S.p = { d: 20, f: 'white', c: .5, t: 25 }; S.rows = []; S.factor = 'dist';
    r.innerHTML = `<div class="lab-grid"><div class="lab-3d ph3"><div class="ov tl ph-watch"><div><span>Секундомер (сим.)</span><b>60 с</b></div><div><span>Көпіршік</span><b>0</b></div></div>
        <div class="ov bl small ph-rate" style="background:rgba(255,255,255,.88);padding:6px 10px;border-radius:10px;color:var(--ink2)"></div></div>
      <aside class="lab-side">
        <div class="card"><div class="steps"></div><div class="task ph-task" style="padding-left:10px"></div></div>
        <div class="card" data-step="0"><h4>${I('bulb')} Зерттеу сұрағы</h4><div class="ph-fac"></div>
          <p class="small ph-q" style="margin:10px 0 6px"></p><label class="f">Болжамым (гипотеза)</label><textarea class="inp ph-hyp" rows="2" placeholder="Мысалы: шам жақын болса, оттек көбірек бөлінеді, себебі…"></textarea>
          <div class="row" style="margin-top:10px"><span class="sp"></span><button class="btn sm g" data-a="s1">${I('next')} Өлшеуге</button></div></div>
        <div class="card" data-step="1"><h4>${I('gear')} Тәжірибе жағдайлары</h4><div class="ph-ctl"></div>
          <div class="row" style="margin-top:10px"><button class="btn" data-a="count">${I('clock')} 1 минут санау</button></div></div>
        <div class="card" data-step="1"><h4>${I('chart')} Деректер кестесі</h4><div class="ph-tbl-w"></div><canvas class="chart" style="margin-top:8px"></canvas>
          <div class="row" style="margin-top:8px"><span class="sp"></span><button class="btn sm g" data-a="s2" disabled>${I('next')} Талдауға</button></div></div>
        <div class="card" data-step="2"><h4>${I('chart')} График</h4><canvas class="chart"></canvas><h4 style="margin-top:12px">${I('bulb')} Қорытынды</h4><div class="ph-conc"></div>
          <div class="note small" style="margin-top:10px">${I('book')} Фотосинтезді ең тапшы фактор шектейді.</div>
          <div class="row" style="margin-top:10px"><button class="btn ghost sm" data-a="back1">${I('back')} Өлшеуді толықтыру</button><span class="sp"></span><button class="btn sm v" data-a="fin" disabled>${I('award')} Зерттеуді тапсыру</button></div></div>
      </aside></div>`;
    const side = r.querySelector('.lab-side'); S.side = side;
    S.stepsEl = r.querySelector('.steps'); S.taskEl = r.querySelector('.ph-task'); S.cards = [...r.querySelectorAll('[data-step]')];
    S.watch = r.querySelector('.ph-watch'); S.rateEl = r.querySelector('.ph-rate'); S.tbl = r.querySelector('.ph-tbl-w'); S.charts = [...r.querySelectorAll('canvas.chart')];
    S.toStep2 = r.querySelector('[data-a=s2]'); S.concEl = r.querySelector('.ph-conc'); S.finBtn = r.querySelector('[data-a=fin]');
    const q = r.querySelector('.ph-q'); const showQ = () => q.innerHTML = `Зерттеу сұрағы: <b>«${FACT[S.factor].name} элодеяның оттек бөлу жылдамдығына қалай әсер етеді?»</b>`;
    r.querySelector('.ph-fac').appendChild(BS.seg(Object.keys(FACT).map(k => [k, FACT[k].name]), S.factor, v => { S.factor = v; showQ(); })); showQ();
    const c = r.querySelector('.ph-ctl'); const P = S.p;
    c.appendChild(BS.ctl('Шамнан стаканға дейін', { min: 10, max: 60, step: 5, value: P.d, unit: 'см' }, v => { P.d = v; applyParams(); }));
    const f = BS.h(`<div class="ctl"><label>Жарық сүзгісі</label></div>`); f.appendChild(BS.seg(Object.keys(FILT).map(k => [k, FILT[k][0]]), P.f, v => { P.f = v; applyParams(); })); c.appendChild(f);
    c.appendChild(BS.ctl('NaHCO₃ ерітіндісі', { min: 0, max: 1, step: .1, value: P.c, unit: '%', fmt: v => v.toFixed(1) }, v => { P.c = +v.toFixed(1); applyParams(); }));
    c.appendChild(BS.ctl('Су температурасы', { min: 5, max: 45, step: 5, value: P.t, unit: '°C' }, v => { P.t = v; applyParams(); }));
    S.ctls = c;
    side.addEventListener('click', e => {
      const cb = e.target.closest('[data-c]'); if (cb && S.step === 2) { S.concSel = +cb.dataset.c; S.concEl.querySelectorAll('button').forEach(b => b.classList.toggle('sel', b === cb)); S.finBtn.disabled = false; guideNext(); return; }
      const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a;
      if (a === 's1') setStep(1); if (a === 's2') setStep(2); if (a === 'back1') setStep(1);
      if (a === 'count') startCount();
      if (a === 'del') { S.rows.pop(); drawTable(); drawChart(); S.toStep2.disabled = S.rows.length < 5; guideNext(); }
      if (a === 'fin') {
        const ok = CONC[S.factor][S.concSel][1]; S.concEl.querySelectorAll('button').forEach(x => { if (+x.dataset.c === S.concSel) x.classList.add(ok ? 'ok' : 'no'); if (!ok && CONC[S.factor][+x.dataset.c][1]) x.classList.add('ok'); });
        b.disabled = true; const good = S.rows.filter(controlsOk).length;
        BS.labDone(side, 'photo', score(), `Зерттелген фактор: ${FACT[S.factor].name.toLowerCase()}. Әділ өлшеулер: ${good}/${S.rows.length}. Қорытынды ${ok ? 'дұрыс' : 'қате — дұрысы жасыл белгіленді'}.`);
      }
    });
    build(r.querySelector('.ph3')); applyParams(); drawTable(); setStep(0);
    window.__ph = { S, step: setStep, set: (k, v) => { S.p[k] = v; applyParams(); }, count: startCount, cam: (p, t) => st.focus(p, t, true), score };
  }
  function unmount() { if (st) { st.dispose(); st = null; } delete window.__ph; }
  BS.lab.register('photo', { mount, unmount });
})();
