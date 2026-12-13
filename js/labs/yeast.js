/* BIOSTEAM LAB — «Ашытқы және ашу реакциясы»: 4 flasks + balloons, sugar & temperature, CO₂ measured by balloon circumference, lime-water test */
(function () {
  const BS = window.BS, T = window.THREE, K3 = BS.K3, I = BS.icon;
  BS.HOWTO = BS.HOWTO || {};
  BS.HOWTO.yeast = {
    goal: 'Ашытқының CO₂ бөлуіне не әсер ететінін анықта.',
    steps: ['Бір факторды таңда, тек соны өзгерт, бақылау колбасын қос.', '«60 минут» бас, шарларды басып, шеңберін өлше.', 'Әк суы сынағын жаса, қорытындыны таңда.']
  };
  const css = `.ys-glow{animation:ysp 1.1s ease-in-out infinite}
  @keyframes ysp{0%,100%{box-shadow:0 0 0 0 rgba(124,77,219,.55)}50%{box-shadow:0 0 0 10px rgba(124,77,219,0)}}
  .ys-row{display:grid;grid-template-columns:26px 1fr;gap:4px 8px;align-items:center;padding:7px 0;border-top:1px dashed #e3e8f0}
  .ys-row:first-of-type{border-top:0}.ys-row .seg{font-size:12px;flex:1}.ys-l{display:flex;align-items:center;gap:6px}.ys-l>span{width:34px;font-size:11.5px;color:#6b7c90;font-weight:600}.ys-row .seg button{padding:4px 8px}
  .ys-dot{width:24px;height:24px;border-radius:50%;display:grid;place-items:center;color:#fff;font-weight:800;font-size:12px;grid-row:span 3}
  .ys-yb{justify-self:start;font-size:12px;padding:3px 10px;border-radius:999px;border:1.5px solid #cdd6e2;background:#fff;cursor:pointer;font-weight:600}
  .ys-yb.on{background:#f2c94c;border-color:#e0b02a;color:#5b4300}
  .ys-chk{display:flex;flex-direction:column;gap:5px}.ys-chk div{display:flex;gap:7px;align-items:center;font-size:12.5px;font-weight:600;padding:6px 9px;border-radius:10px;background:#fff1f1;color:#a33}
  .ys-chk div.ok{background:#eefaf2;color:#17803f}.ys-chk i{width:9px;height:9px;border-radius:50%;background:currentColor;flex:none}
  .ys-tbl{width:100%;border-collapse:collapse;font-size:12.5px}.ys-tbl th,.ys-tbl td{padding:5px 4px;text-align:center;border-bottom:1px solid #edf1f6}.ys-tbl th{color:#6b7c90;font-weight:600}
  .ys-tbl input{width:58px;padding:4px;border:1.5px solid #cdd6e2;border-radius:8px;text-align:center;font:inherit}
  .ys-tbl tr.cur td{background:#f4efff}
  .ys-eq{padding:8px 14px;font-weight:700;font-size:15px;font-family:var(--fh)}
  .ys-tape{display:block;width:100%;height:64px;border-radius:10px;margin:6px 0}
  .ys-q button{display:block;width:100%;text-align:left;margin-top:6px}`;
  const COLS = [0xe04a4a, 0x2f7cf6, 0xf2c94c, 0x22a35a], HEX = ['#e04a4a', '#2f7cf6', '#e0a800', '#22a35a'], NM = ['A', 'B', 'C', 'D'];
  const TEMPS = [10, 25, 37, 60], BATH = { 10: 0x9fd8ff, 25: 0xbfe6f5, 37: 0xffd6a0, 60: 0xff9a7a };
  let st = null, side = null; const S = {};

  /* ---------- model ---------- */
  function tf(T) { return T >= 55 ? 0 : Math.exp(-Math.pow((T - 36) / 13, 2)); }
  function co2(f, min) { // mL of CO₂ after `min` minutes
    if (!f.yeast) return 0; const s = f.sugar ? f.sugar : .08;
    return 260 * s * (1 - Math.exp(-tf(f.temp) * min / 45));
  }
  const V0 = 30; // deflated balloon, mL
  function circ(v) { const r = Math.cbrt(3 * (V0 + v) / (4 * Math.PI)); return 2 * Math.PI * r; } // cm
  function design() {
    const F = S.f, v = S.var, other = v === 'sugar' ? 'temp' : 'sugar';
    const y = F.filter(f => f.yeast);
    const same = y.length >= 2 && y.every(f => f[other] === y[0][other]);
    const vals = new Set(y.map(f => f[v])).size;
    const ctrl = F.some(f => !f.yeast) || (v === 'sugar' && y.some(f => f.sugar === 0));
    return [['Тек «' + (v === 'sugar' ? 'қант' : 'температура') + '» өзгереді', same], ['Кемінде 3 түрлі мән', vals >= 3], ['Бақылау колбасы бар', ctrl]];
  }

  /* ---------- 3D ---------- */
  function balloonMesh(col) {
    const g = new T.Group();
    const b = new T.Mesh(new T.SphereGeometry(1, 32, 24), K3.mat(col, { clearcoat: 1, clearcoatRoughness: .08, roughness: .25, sheen: .3, transparent: true, opacity: .93 })); b.castShadow = true; g.add(b);
    const neck = new T.Mesh(new T.CylinderGeometry(.012, .027, .04, 20), K3.mat(col, { clearcoat: 1 })); neck.position.y = .02; g.add(neck);
    const tape = new T.Mesh(new T.TorusGeometry(1, .035, 8, 48), K3.emis(0xffd23d, .7)); tape.rotation.x = Math.PI / 2; tape.visible = false; g.add(tape);
    g.userData = { b, tape, neck }; return g;
  }
  function build(host) {
    st = K3.stage(host, { cam: [0, 1.66, 2.2], target: [0, 1.12, 0], fov: 40, ground: { color: 0x8796a6, size: 30 }, shadowSize: 3, orbit: { minDist: .7, maxDist: 4, maxPolar: 1.5 }, exposure: 1.0 });
    const sc = st.scene;
    K3.mesh(new T.PlaneGeometry(8, 4), K3.mat(0x6f8fa8, { roughness: .9, clearcoat: 0 }), 0, 2, -.75, sc);
    const board = K3.canvasTex(1024, 256, (x, w, h) => { x.fillStyle = '#1f3a2e'; x.fillRect(0, 0, w, h); x.fillStyle = '#eaf7ee'; x.font = 'bold 74px Inter,sans-serif'; x.textAlign = 'center'; x.fillText('C₆H₁₂O₆ → 2C₂H₅OH + 2CO₂↑', w / 2, 120); x.font = '40px Inter,sans-serif'; x.fillStyle = '#bfe3cc'; x.fillText('глюкоза  →  этил спирті  +  көмірқышқыл газы', w / 2, 200); });
    K3.mesh(new T.PlaneGeometry(1.1, .275), new T.MeshBasicMaterial({ map: board }), 0, 1.62, -.74, sc);
    K3.mesh(K3.rb(1.9, .07, 1.0, .02), K3.mat(0x7a5236, { clearcoat: .6, roughness: .45 }), 0, .9, 0, sc).receiveShadow = true;
    [[-.88, -.42], [.88, -.42], [-.88, .42], [.88, .42]].forEach(p => K3.mesh(new T.CylinderGeometry(.025, .025, .87, 12), K3.metal(0x9aa6b2), p[0], .435, p[1], sc));
    S.fl = [];
    for (let i = 0; i < 4; i++) {
      const x = -.45 + i * .3, o = {};
      const bath = new T.Group(); bath.position.set(x, .935, 0); sc.add(bath);
      bath.add(new T.Mesh(new T.CylinderGeometry(.135, .13, .13, 40, 1, true), K3.glass(0xeaf8ff, { opacity: .2 })));
      K3.mesh(new T.CylinderGeometry(.13, .13, .006, 40), K3.glass(0xeaf8ff, { opacity: .3 }), 0, -.064, 0, bath);
      o.water = K3.mesh(new T.CylinderGeometry(.128, .126, .1, 40), new T.MeshPhysicalMaterial({ color: 0xbfe6f5, transparent: true, opacity: .4, roughness: .05, depthWrite: false }), 0, -.015, 0, bath);
      o.ice = new T.Group(); bath.add(o.ice);
      for (let k = 0; k < 5; k++) { const c = K3.mesh(K3.rb(.035, .03, .035, .006), K3.glass(0xffffff, { opacity: .55 }), Math.cos(k * 1.3) * .1, .03, Math.sin(k * 1.3) * .1, o.ice); c.rotation.y = k; }
      o.steam = []; for (let k = 0; k < 6; k++) { const s = new T.Mesh(new T.SphereGeometry(.025, 10, 8), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .25, depthWrite: false })); s.userData.ph = k / 6; sc.add(s); s.position.set(x, 1.0, 0); o.steam.push(s); }
      const fl = K3.flask(0xf0e0b0, .55); fl.position.set(x, .88 + .02, 0); fl.scale.setScalar(.95); sc.add(fl); o.flask = fl; o.liq = fl.userData.liquid;
      o.foam = K3.mesh(new T.CylinderGeometry(.06, .075, .02, 24), K3.mat(0xfff6e0, { roughness: .8, clearcoat: 0 }), x, .97, 0, sc);
      const bal = balloonMesh(COLS[i]); bal.position.set(x, .88 + .02 + .24 * .95, 0); sc.add(bal); o.bal = bal;
      const lbl = K3.textSprite(NM[i], { bg: HEX[i], size: 64, h: .06 }); lbl.position.set(x - .06, 1.0, .15); sc.add(lbl);
      o.tLbl = K3.textSprite('25 °C', { bg: 'rgba(20,30,45,.85)', size: 44, h: .045 }); o.tLbl.position.set(x + .06, 1.0, .15); sc.add(o.tLbl); o.tText = '25 °C';
      o.bub = []; for (let k = 0; k < 10; k++) { const b = new T.Mesh(new T.SphereGeometry(.004, 6, 4), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .8 })); b.userData.ph = Math.random(); sc.add(b); o.bub.push(b); }
      S.fl.push(o);
    }
    // lime water rack
    const rack = K3.mesh(K3.rb(.16, .04, .08, .01), K3.mat(0xeef2f5, { clearcoat: 1 }), .66, .955, .25, sc);
    S.lime = K3.tube(0xdff4ff, .2); S.lime.position.set(.66, 1.05, .25); sc.add(S.lime);
    S.limeLiq = S.lime.userData.liquid; S.limeLiq.material.opacity = .35;
    const ll = K3.textSprite('Әк суы', { bg: 'rgba(20,30,45,.85)', size: 40, h: .04 }); ll.position.set(.66, 1.19, .25); sc.add(ll);
    S.pipe = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(.45, 1.3, 0), new T.Vector3(.58, 1.35, .12), new T.Vector3(.66, 1.2, .25), new T.Vector3(.66, 1.0, .25)]), 40, .004, 6), K3.glass(0xd0f0ff, { opacity: .6 })); S.pipe.visible = false; sc.add(S.pipe);
    S.lb = []; for (let k = 0; k < 8; k++) { const b = new T.Mesh(new T.SphereGeometry(.004, 6, 4), new T.MeshBasicMaterial({ color: 0xffffff })); b.visible = false; b.userData.ph = k / 8; sc.add(b); S.lb.push(b); }
    // timer clock
    S.clock = K3.textSprite('0 мин', { bg: 'rgba(124,77,219,.92)', size: 52, h: .07 }); S.clock.position.set(-.62, 1.0, .3); sc.add(S.clock); S.clockT = '0 мин';

    st.onClick(e => {
      if (S.step !== 1 || !S.ranDone) return;
      const h = st.pick(e, S.fl.map(o => o.bal.userData.b), false); if (!h) return;
      const i = S.fl.findIndex(o => o.bal.userData.b === h.object); measure(i);
    });

    st.onFrame((dt, t) => {
      if (S.running) { S.min = Math.min(60, S.min + dt * 60 / 7); if (S.min >= 60) { S.running = false; S.ranDone = true; afterRun(); } }
      const ct = Math.round(S.min) + ' мин'; if (ct !== S.clockT) { setSprite(S.clock, ct, 'rgba(124,77,219,.92)', 52, .07); S.clockT = ct; }
      S.fl.forEach((o, i) => {
        const f = S.f[i], v = co2(f, S.min), C = circ(v), r = C / (2 * Math.PI) / 100; // m
        const rr = r * 1.15, fill = BS.clamp(v / 120, 0, 1);
        o.bal.userData.b.scale.set(rr * (.75 + .25 * fill), rr * (1.5 - .45 * fill), rr * (.75 + .25 * fill));
        o.bal.userData.b.position.y = .03 + rr * (1.4 - .4 * fill) * .95;
        o.bal.userData.b.position.x = (1 - fill) * .02 * Math.sin(t + i);
        o.bal.userData.tape.position.y = o.bal.userData.b.position.y; o.bal.userData.tape.scale.set(rr * (.75 + .25 * fill) * 1.01, rr * (.75 + .25 * fill) * 1.01, rr * .4);
        o.bal.userData.tape.visible = S.meas[i] != null || S.measCur === i;
        o.bal.userData.b.material.emissive.set(S.step === 1 && S.ranDone && S.meas[i] == null ? COLS[i] : 0x000000); o.bal.userData.b.material.emissiveIntensity = .25 + .2 * Math.sin(t * 5);
        o.water.material.color.set(BATH[f.temp]); o.ice.visible = f.temp === 10;
        o.steam.forEach(s => { s.visible = f.temp === 60; const p = (t * .25 + s.userData.ph) % 1; s.position.y = 1.0 + p * .18; s.position.x = -.45 + i * .3 + Math.sin(p * 9 + i) * .03; s.material.opacity = .28 * (1 - p); s.scale.setScalar(.6 + p); });
        const tt = f.temp + ' °C'; if (tt !== o.tText) { setSprite(o.tLbl, tt, 'rgba(20,30,45,.85)', 44, .045); o.tText = tt; }
        o.liq.material.color.set(f.yeast ? 0xe8cf95 : 0xf3efe2);
        const rate = f.yeast ? (co2(f, S.min + 1) - v) : 0; // mL/min
        o.foam.visible = f.yeast && v > 3; o.foam.scale.y = 1 + BS.clamp(rate, 0, 8) * .6; o.foam.position.y = .975 + o.foam.scale.y * .01;
        o.bub.forEach((b, k) => { const on = rate > .05 && k < 2 + rate * 1.5; b.visible = on; if (!on) return; const p = (t * (.6 + rate * .1) + b.userData.ph) % 1; b.position.set(-.45 + i * .3 + Math.cos(k * 2.3) * .05 * (1 - p * .5), .92 + p * .07, Math.sin(k * 2.3) * .05 * (1 - p * .5)); });
      });
      // lime test animation
      if (S.limeOn) {
        S.limeK = Math.min(1, S.limeK + dt / 3); S.pipe.visible = true;
        S.limeLiq.material.color.set(0xdff4ff).lerp(new T.Color(0xf6f4ec), S.limeK); S.limeLiq.material.opacity = .35 + .6 * S.limeK;
        S.lb.forEach(b => { b.visible = S.limeK < 1; const p = (t * .9 + b.userData.ph) % 1; b.position.set(.66 + Math.sin(p * 20) * .004, .97 + p * .09, .25); });
        if (S.limeK >= 1 && !S.limeDone) { S.limeDone = true; limeDone(); }
      }
    });
  }
  function setSprite(sp, text, bg, size, h) { const n = K3.textSprite(text, { bg, size, h }); sp.material.map && sp.material.map.dispose(); sp.material.map = n.material.map; sp.scale.copy(n.scale); sp.material.needsUpdate = true; }

  /* ---------- UI ---------- */
  const STEPS = ['Жоспар', 'Өлшеу', 'Әк суы'];
  function setStep(n) {
    S.step = n; side.querySelectorAll('.steps i').forEach((c, i) => { c.className = i < n ? 'ok' : i === n ? 'on' : ''; });
    const task = side.querySelector('.ys-task'), act = side.querySelector('.ys-act');
    if (n === 0) {
      task.innerHTML = `<h4>${I('target')} Тапсырма</h4><p class="small">Бір факторды таңда. Тек соны өзгерт, қалғанын бірдей қалдыр.</p>`;
      act.innerHTML = `<h4>${I('flask')} Жоспар</h4><div class="ys-var"></div><div class="ys-rows" style="margin-top:8px"></div><div class="ys-chk" style="margin-top:8px"></div><button class="btn v" style="margin-top:10px" data-a="ok">${I('check')} Жоспарды бекіту</button>`;
      act.querySelector('.ys-var').appendChild(BS.seg([['sugar', 'Қант мөлшері'], ['temp', 'Температура']], S.var, v => { S.var = v; drawPlan(); }));
      drawPlan();
      act.querySelector('[data-a=ok]').onclick = () => { if (design().every(c => c[1])) { if (S.fair == null) S.fair = true; setStep(1); BS.guide && BS.guide.say('yeast_s2'); } else { S.fair = false; BS.toast('Қызыл шарттарды түзет'); } };
    }
    if (n === 1) {
      S.min = 0; S.ranDone = false; S.meas = [null, null, null, null]; S.measCur = null;
      task.innerHTML = `<h4>${I('clock')} Тапсырма</h4><p class="small">60 минутты іске қос. Сосын әр шарды басып, шеңберін өлше.</p>`;
      act.innerHTML = `<button class="btn v ys-glow" data-a="run">${I('play')} 60 минут</button><div class="ys-mz"></div><table class="ys-tbl" style="margin-top:8px"><thead><tr><th></th><th>Қант</th><th>°C</th><th>Ашытқы</th><th>Шеңбер, см</th></tr></thead><tbody></tbody></table><canvas class="chart" style="margin-top:8px;display:none"></canvas>`;
      act.querySelector('[data-a=run]').onclick = e => { e.target.closest('button').disabled = true; e.target.closest('button').classList.remove('ys-glow'); S.running = true; if (BS.TEST) { S.min = 60; S.running = false; S.ranDone = true; afterRun(); } };
      drawTable();
    }
    if (n === 2) {
      S.limeOn = false; S.limeK = 0; S.limeDone = false;
      task.innerHTML = `<h4>${I('drop')} Тапсырма</h4><p class="small">Ең үлкен шардың газын әк суынан өткіз. Сосын қорытынды жаса.</p>`;
      act.innerHTML = `<button class="btn v ys-glow" data-a="lime">${I('drop')} Газды әк суына жіберу</button><div class="ys-lr"></div>`;
      act.querySelector('[data-a=lime]').onclick = e => { e.target.closest('button').disabled = true; e.target.closest('button').classList.remove('ys-glow'); S.limeOn = true; if (BS.TEST) { S.limeK = 1; S.limeDone = true; S.limeLiq.material.color.set(0xf6f4ec); S.limeLiq.material.opacity = .95; S.pipe.visible = true; limeDone(); } };
    }
  }
  function drawPlan() {
    const box = side.querySelector('.ys-rows'); if (!box) return; box.innerHTML = '';
    S.f.forEach((f, i) => {
      const row = BS.h(`<div class="ys-row"><div class="ys-dot" style="background:${HEX[i]}">${NM[i]}</div></div>`);
      const l1 = BS.h(`<div class="ys-l"><span>Қант</span></div>`); l1.appendChild(BS.seg([0, 1, 2, 3].map(s => [s, s]), f.sugar, v => { f.sugar = +v; check(); })); row.appendChild(l1);
      const l2 = BS.h(`<div class="ys-l"><span>°C</span></div>`); l2.appendChild(BS.seg(TEMPS.map(x => [x, x]), f.temp, v => { f.temp = +v; check(); })); row.appendChild(l2);
      const yb = BS.h(`<button class="ys-yb ${f.yeast ? 'on' : ''}">${f.yeast ? 'Ашытқы бар' : 'Ашытқысыз'}</button>`);
      yb.onclick = () => { f.yeast = !f.yeast; yb.classList.toggle('on', f.yeast); yb.textContent = f.yeast ? 'Ашытқы бар' : 'Ашытқысыз'; check(); };
      row.appendChild(yb); box.appendChild(row);
    });
    check();
  }
  function check() {
    const c = design(); const box = side.querySelector('.ys-chk'); if (!box) return;
    box.innerHTML = c.map(x => `<div class="${x[1] ? 'ok' : ''}"><i></i>${x[0]}</div>`).join('');
    const b = side.querySelector('[data-a=ok]'); if (b) b.classList.toggle('ys-glow', c.every(x => x[1]));
  }
  function afterRun() {
    const mz = side.querySelector('.ys-mz'); if (mz) mz.innerHTML = `<div class="note" style="margin-top:8px">${I('eye')} Енді 3D-дағы жарқыраған шарды бас.</div>`;
    BS.toast('60 минут өтті — шарларды өлше');
  }
  function measure(i) {
    S.measCur = i; const f = S.f[i]; const C = circ(co2(f, 60)); S.trueC = S.trueC || []; S.trueC[i] = C;
    const mz = side.querySelector('.ys-mz');
    mz.innerHTML = `<div class="card" style="margin:8px 0 0;padding:10px;box-shadow:none;border:1.5px solid #e6dcff"><b style="color:${HEX[i]}">${NM[i]} шары</b> — таспадан оқы:<canvas class="ys-tape"></canvas><div class="row" style="gap:6px"><input type="number" step="0.5" min="0" placeholder="см" style="width:80px;padding:6px;border:1.5px solid #cdd6e2;border-radius:8px;font:inherit"><button class="btn sm v">${I('check')} Жазу</button></div></div>`;
    drawTape(mz.querySelector('canvas'), C);
    const inp = mz.querySelector('input'); inp.focus && !BS.TEST && inp.focus();
    mz.querySelector('button').onclick = () => { const v = parseFloat(inp.value); if (!(v > 0)) { BS.toast('Санды енгіз'); return; } S.meas[i] = v; S.measCur = null; mz.innerHTML = ''; drawTable();
      if (S.meas.every(x => x != null)) finishMeasure(); else afterRun(); };
  }
  function drawTape(cv, C) {
    const dpr = 2, W = cv.clientWidth || 300, H = 64; cv.width = W * dpr; cv.height = H * dpr; const x = cv.getContext('2d'); x.scale(dpr, dpr);
    const lo = Math.max(0, Math.floor(C) - 6), hi = lo + 12, X = v => 10 + (v - lo) / (hi - lo) * (W - 20);
    x.fillStyle = '#ffd23d'; x.fillRect(0, 10, W, 44); x.fillStyle = '#5b4300'; x.font = 'bold 11px Inter,sans-serif'; x.textAlign = 'center';
    for (let v = lo; v <= hi; v += .5) { const whole = v % 1 === 0; x.fillRect(X(v), 10, 1, whole ? 16 : 9); if (whole) x.fillText(v, X(v), 38); }
    x.fillStyle = 'rgba(224,74,74,.95)'; x.fillRect(X(C) - 1.5, 4, 3, 56); x.beginPath(); x.moveTo(X(C) - 6, 2); x.lineTo(X(C) + 6, 2); x.lineTo(X(C), 9); x.fill();
    x.fillStyle = '#5b4300'; x.textAlign = 'left'; x.font = '10px Inter,sans-serif'; x.fillText('см', 4, 50);
  }
  function drawTable() {
    const tb = side.querySelector('.ys-tbl tbody'); if (!tb) return;
    tb.innerHTML = S.f.map((f, i) => `<tr class="${S.measCur === i ? 'cur' : ''}"><td><b style="color:${HEX[i]}">${NM[i]}</b></td><td>${f.sugar}</td><td>${f.temp}</td><td>${f.yeast ? '✓' : '—'}</td><td><b>${S.meas[i] != null ? S.meas[i] : '…'}</b></td></tr>`).join('');
    const cv = side.querySelector('.ys-act canvas.chart'); const pts = S.f.map((f, i) => [f[S.var], S.meas[i], f.yeast]).filter(p => p[1] != null && p[2]).sort((a, b) => a[0] - b[0]);
    if (cv && pts.length) { cv.style.display = ''; BS.chart(cv, { xLabel: S.var === 'sugar' ? 'қант, қ.қ.' : 'температура, °C', yLabel: 'шеңбер, см', xMin: S.var === 'sugar' ? 0 : 0, xMax: S.var === 'sugar' ? 3 : 65, yMin: 10, series: [{ data: pts.map(p => [p[0], p[1]]), color: '#7c4ddb', dots: true, label: 'Ашытқы бар' }] }); }
  }
  function finishMeasure() {
    const err = S.meas.map((m, i) => Math.abs(m - S.trueC[i])); S.acc = err.filter(e => e <= .6).length / 4;
    const act = side.querySelector('.ys-act');
    act.insertAdjacentHTML('beforeend', `<div class="note ${S.acc >= .75 ? 'ok' : 'warn'}" style="margin-top:8px">Дәл өлшем: <b>${Math.round(S.acc * 4)}/4</b>.</div><button class="btn v ys-glow" style="margin-top:8px" data-a="nx">${I('next')} Әк суы сынағы</button>`);
    act.querySelector('[data-a=nx]').onclick = () => { setStep(2); BS.guide && BS.guide.say('yeast_s3'); };
  }
  function limeDone() {
    const lr = side.querySelector('.ys-lr'); if (!lr) return;
    const opts = S.var === 'sugar'
      ? [['Қант көп болса, ашытқы CO₂-ні көбірек бөледі.', 1], ['Қант мөлшері CO₂-ге әсер етпейді.', 0], ['Қантсыз ашытқы ең көп газ береді.', 0]]
      : [['37 °C маңында CO₂ ең көп; 60 °C ашытқыны өлтіреді.', 1], ['Температура неғұрлым жоғары болса, соғұрлым газ көп.', 0], ['Суықта ашытқы ең белсенді.', 0]];
    const sh = opts.slice().sort(() => Math.random() - .5);
    lr.innerHTML = `<div class="note ok" style="margin-top:8px">${I('drop')} Әк суы <b>лайланды</b> — бұл CO₂ бар екенін дәлелдейді: Ca(OH)₂ + CO₂ → CaCO₃↓ + H₂O</div><div class="ys-q" style="margin-top:8px"><b class="small">Қорытынды:</b>${sh.map(o => `<button class="btn ghost sm" data-c="${o[1]}">${o[0]}</button>`).join('')}</div>`;
    lr.querySelectorAll('[data-c]').forEach(b => b.onclick = () => {
      if (S.done) return; const ok = b.dataset.c === '1'; S.tries = (S.tries || 0) + 1;
      if (!ok) { b.disabled = true; BS.toast('Кестеге тағы қара'); return; }
      b.classList.remove('ghost'); b.classList.add('g'); S.done = true;
      const score = (S.fair ? 35 : 20) + Math.round(35 * (S.acc || 0)) + (S.tries === 1 ? 30 : 15);
      BS.labDone(side, 'yeast', score, `Зерттелген фактор: ${S.var === 'sugar' ? 'қант' : 'температура'}. Өлшем дәлдігі ${Math.round((S.acc || 0) * 4)}/4. Ашытқы қантты ашытып, CO₂ бөледі — әк суы оны дәлелдеді.`);
    });
  }

  function mount(r) {
    if (!document.getElementById('ys-css')) { const s = document.createElement('style'); s.id = 'ys-css'; s.textContent = css; document.head.appendChild(s); }
    Object.keys(S).forEach(k => delete S[k]);
    S.var = 'sugar'; S.f = [{ sugar: 1, temp: 25, yeast: true }, { sugar: 2, temp: 37, yeast: true }, { sugar: 3, temp: 25, yeast: true }, { sugar: 2, temp: 25, yeast: true }];
    S.min = 0; S.meas = [null, null, null, null]; S.step = 0;
    r.innerHTML = `<div class="lab-grid"><div class="lab-3d ys3"><div class="ov bl glass small" style="padding:6px 10px">${I('eye')} Шарды басып өлше</div></div>
      <aside class="lab-side"><div class="card"><div class="steps">${STEPS.map((s, i) => `<i>${i + 1} · ${s}</i>`).join('')}</div><div class="ys-task task" style="padding-left:10px"></div></div>
      <div class="card ys-act"></div>
      <div class="card folded"><div class="fold-h"><h4 style="margin:0">${I('book')} Ашу дегеніміз не?</h4></div><div class="fold-b small" style="margin-top:8px">Ашытқы — бір жасушалы саңырауқұлақ. Оттексіз ортада ол глюкозаны спирт пен көмірқышқыл газына ыдыратады. Бұл — ашу. Нанның көпшуі де осыдан. 37 °C маңында ферменттер ең белсенді, ал 60 °C-та ашытқы өледі. Бақылау колбасы (ашытқысыз) газды ашытқы бөлетінін дәлелдейді.</div></div></aside></div>`;
    side = r.querySelector('.lab-side');
    build(r.querySelector('.ys3'));
    setStep(0);
    window.__ys = { S, step: setStep, measure, good: () => { S.var = 'sugar'; S.f = [{ sugar: 0, temp: 37, yeast: true }, { sugar: 1, temp: 37, yeast: true }, { sugar: 2, temp: 37, yeast: true }, { sugar: 3, temp: 37, yeast: true }]; setStep(0); }, trueC: i => circ(co2(S.f[i], 60)), cam: (p, t) => st.focus(p, t, true) };
  }
  function unmount() { if (st) { st.dispose(); st = null; } S.running = false; side = null; delete window.__ys; }
  BS.lab.register('yeast', { mount, unmount });
})();
