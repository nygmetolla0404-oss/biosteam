/* BIOSTEAM LAB — «Ақылды жылыжай»: plant, tune climate, write automation rules, harvest */
(function () {
  const BS = window.BS, T = window.THREE, K3 = BS.K3, I = BS.icon, esc = BS.esc;
  const CROPS = {
    tomato: { name: 'Қызанақ', T: 24, L: 80, W: [55, 80], pH: 6.4, kg: 2.4, spec: { rb: 1, white: .86, red: .82, blue: .72 }, maxPh: 18 },
    cucumber: { name: 'Қияр', T: 26, L: 75, W: [65, 85], pH: 6.6, kg: 3.0, spec: { rb: 1, white: .86, red: .84, blue: .74 }, maxPh: 18 },
    wheat: { name: 'Бидай', T: 20, L: 70, W: [40, 70], pH: 6.8, kg: .25, spec: { rb: 1, white: .9, red: .8, blue: .78 }, maxPh: 22 },
    greens: { name: 'Жасыл желек', T: 19, L: 50, W: [60, 80], pH: 6.2, kg: .45, spec: { rb: 1, white: .88, red: .72, blue: .94 }, maxPh: 20 }
  };
  const SPEC = { rb: ['Қызыл+көк', 0xff4fd8], white: ['Ақ', 0xfff3df], red: ['Қызыл', 0xff3b3b], blue: ['Көк', 0x4b6bff] };
  const SENS = { moist: 'Топырақ ылғалы, %', temp: 'Температура, °C', light: 'Табиғи жарық, %', hour: 'Сағат' };
  const DEV = { pump: 'Сорғы', heater: 'Жылытқыш', vent: 'Желдеткіш (терезе)', led: 'LED шамдар' };
  const css = `
  .gh-rules{display:flex;flex-direction:column;gap:6px}
  .gh-rule{display:flex;flex-wrap:wrap;gap:4px;align-items:center;padding:7px;border-radius:10px;background:#f4f8fb;border:1px solid var(--line);font-size:12px;font-weight:600}
  .gh-rule select,.gh-rule input{font:600 12px var(--fb);padding:4px 5px;border-radius:7px;border:1px solid var(--line2);background:#fff}
  .gh-rule input{width:52px}
  .gh-rule .x{border:0;background:transparent;cursor:pointer;color:var(--bad);margin-left:auto;font-weight:800}
  .gh-kpis{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
  .gh-kpis .kpi b{font-size:14px}
  .gh-dev{display:flex;flex-direction:column;gap:5px}
  .gh-dev span{display:flex;align-items:center;gap:6px;background:rgba(255,255,255,.9);border-radius:999px;padding:4px 10px;font-size:12px;font-weight:600;box-shadow:var(--sh)}
  .gh-dev i{width:9px;height:9px;border-radius:50%;background:#c3ced8;display:inline-block}
  .gh-dev i.on{background:#22c55e;box-shadow:0 0 0 3px rgba(34,197,94,.25)}
  .gh-clock{background:rgba(13,34,56,.86);color:#fff;border-radius:14px;padding:8px 14px;font-weight:600;font-size:13px;display:flex;gap:8px;align-items:center}
  .gh-lim{font-size:12px;padding:6px 10px;border-radius:10px;background:#fff8e8;border:1px solid #f5e0ad;margin-top:6px}
  table.gh-res{width:100%;font-size:12px;border-collapse:collapse} table.gh-res td,table.gh-res th{padding:5px;border-bottom:1px solid var(--line);text-align:left}`;

  let st = null, root = null, timers = [];
  const S = {};

  function build3D(el) {
    st = K3.stage(el, { cam: [4.3, 3.0, 5.2], target: [-.2, .8, 0], fov: 42, ground: { color: 0x7f9c72, size: 70 }, shadowSize: 7, orbit: { minDist: 3, maxDist: 16, maxPolar: 1.45 }, exposure: 1.05 });
    const sc = st.scene; const W = 5.4, D = 3.6, H = 1.9, R = 2.9;
    const g = new T.Group(); sc.add(g);
    // base + floor
    K3.mesh(new T.BoxGeometry(W + .3, .18, D + .3), K3.mat(0xb9c2c9, { roughness: .8, clearcoat: 0 }), 0, .09, 0, g);
    const fl = K3.mesh(new T.PlaneGeometry(W, D), K3.mat(0x8b939b, { roughness: .9, clearcoat: 0 }), 0, .185, 0, g); fl.rotation.x = -Math.PI / 2;
    // aluminium frame
    const al = K3.mat(0xeef3f7, { metalness: .35, roughness: .25, clearcoat: .8 }); const bar = (x, y, z, sx, sy, sz) => K3.mesh(new T.BoxGeometry(sx, sy, sz), al, x, y, z, g);
    for (let i = 0; i <= 6; i++) { const x = -W / 2 + i * W / 6; bar(x, .18 + H / 2, -D / 2, .05, H, .05); bar(x, .18 + H / 2, D / 2, .05, H, .05); }
    for (let i = 0; i <= 3; i++) { const z = -D / 2 + i * D / 3; bar(-W / 2, .18 + H / 2, z, .05, H, .05); bar(W / 2, .18 + H / 2, z, .05, H, .05); }
    [-D / 2, D / 2].forEach(z => { bar(0, .18 + H, z, W, .06, .06); bar(0, .18 + H * .5, z, W, .03, .03); });
    [-W / 2, W / 2].forEach(x => bar(x, .18 + H, 0, .06, .06, D));
    const rl = Math.hypot(D / 2, R - H), ang = Math.atan2(R - H, D / 2);
    for (let i = 0; i <= 6; i++) { const x = -W / 2 + i * W / 6; [-1, 1].forEach(s => { const b = bar(x, .18 + (H + R) / 2, s * D / 4, .05, .05, rl); b.rotation.x = s * ang; }); }
    bar(0, .18 + R, 0, W + .1, .08, .08);
    // glass
    const gl = K3.glass(0xe6f7ff, { opacity: .16 });
    [-D / 2, D / 2].forEach(z => K3.mesh(new T.PlaneGeometry(W, H), gl, 0, .18 + H / 2, z, g));
    [-W / 2, W / 2].forEach(x => { const p = K3.mesh(new T.PlaneGeometry(D, H), gl, x, .18 + H / 2, 0, g); p.rotation.y = Math.PI / 2; });
    const gab = new T.Shape(); gab.moveTo(-D / 2, 0); gab.lineTo(D / 2, 0); gab.lineTo(0, R - H); gab.closePath();
    [-W / 2, W / 2].forEach(x => { const p = K3.mesh(new T.ShapeGeometry(gab), gl, x, .18 + H, 0, g); p.rotation.y = Math.PI / 2; });
    [-1, 1].forEach(s => { const p = K3.mesh(new T.PlaneGeometry(W, rl), gl, 0, .18 + (H + R) / 2, s * D / 4, g); p.rotation.x = -Math.PI / 2 + s * (Math.PI / 2 - ang) * -1; p.rotation.x = s > 0 ? -(Math.PI / 2 - ang) : (Math.PI / 2 - ang); });
    // vent window (hinged at ridge)
    const vent = new T.Group(); vent.position.set(1.2, .18 + R - .02, 0); g.add(vent);
    const vp = K3.mesh(new T.BoxGeometry(1.4, .03, rl * .5), K3.glass(0xbfe9ff, { opacity: .35 }), 0, 0, rl * .25, vent); vp.position.y = -Math.sin(ang) * rl * .25; vp.position.z = Math.cos(ang) * rl * .25; vp.rotation.x = ang;
    K3.mesh(new T.BoxGeometry(1.44, .05, .05), al, 0, 0, 0, vent);
    S.vent = vent;
    // raised beds
    S.cells = []; S.plants = [];
    const wood = K3.mat(0x9a6a43, { roughness: .6, clearcoat: .3 }), soil = K3.mat(0x4a3324, { roughness: .95, clearcoat: 0 });
    [-.78, .78].forEach((z, bi) => {
      K3.mesh(K3.rb(3.9, .34, 1.05, .04), wood, -.3, .36, z, g);
      K3.mesh(new T.BoxGeometry(3.75, .04, .92), soil, -.3, .52, z, g);
      // drip pipe
      const pipe = K3.mesh(new T.CylinderGeometry(.018, .018, 3.7, 10), K3.mat(0x1f5fbf, { clearcoat: .8 }), -.3, .56, z, g); pipe.rotation.z = Math.PI / 2;
      for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
        const x = -1.78 + i * .94, zz = z - .22 + j * .44;
        const m = new T.Mesh(new T.PlaneGeometry(.8, .38), new T.MeshBasicMaterial({ color: 0x7ee0a0, transparent: true, opacity: 0, depthWrite: false }));
        m.rotation.x = -Math.PI / 2; m.position.set(x, .545, zz); g.add(m);
        m.userData.idx = S.cells.length; S.cells.push(m);
        K3.mesh(new T.SphereGeometry(.022, 10, 8), K3.mat(0x0b3d91), m.position.x, .565, z, g);
      }
    });
    // pump + tank
    K3.mesh(new T.CylinderGeometry(.32, .32, .8, 32), K3.mat(0x2f7fd6, { clearcoat: 1, transparent: true, opacity: .85 }), -2.35, .58, 1.3, g);
    S.pump = K3.mesh(K3.rb(.32, .26, .26, .04), K3.mat(0x3a4b5e), -2.35, .32, .78, g);
    S.pumpLed = K3.mesh(new T.SphereGeometry(.03, 12, 8), K3.emis(0x445566, .3), -2.35, .47, .78, g);
    // heater
    S.heater = K3.mesh(K3.rb(.5, .55, .18, .04), K3.mat(0xe9edf1, { clearcoat: .8 }), 2.3, .5, 1.5, g);
    S.heatGlow = K3.mesh(new T.PlaneGeometry(.38, .3), K3.emis(0x553322, .3), 2.3, .52, 1.41, g); S.heatGlow.rotation.y = Math.PI;
    for (let i = 0; i < 5; i++) K3.mesh(new T.BoxGeometry(.36, .015, .01), K3.metal(0x99a3ad), 2.3, .4 + i * .055, 1.405, g);
    // LED bars
    S.leds = [];
    [-.78, .78].forEach(z => {
      [-1.3, .7].forEach(x => {
        K3.mesh(new T.CylinderGeometry(.005, .005, .5, 6), al, x, 1.9, z, g);
        K3.mesh(K3.rb(1.6, .06, .16, .02), K3.mat(0x2b3542, { clearcoat: .8 }), x, 1.65, z, g);
        const e = K3.mesh(new T.BoxGeometry(1.5, .015, .1), K3.emis(0xff4fd8, 1.5), x, 1.615, z, g); S.leds.push(e);
      });
    });
    S.ledLights = [-.78, .78].map(z => { const p = new T.PointLight(0xff4fd8, .8, 3.2, 1.6); p.position.set(-.3, 1.4, z); g.add(p); return p; });
    // sensor pole with live screen
    K3.mesh(new T.CylinderGeometry(.02, .02, 1.1, 10), al, 1.9, .73, 0, g);
    S.scrTex = K3.canvasTex(256, 160, () => { });
    const scr = K3.mesh(K3.rb(.5, .32, .05, .02), K3.mat(0x1d2a38), 1.9, 1.38, 0, g);
    const face = new T.Mesh(new T.PlaneGeometry(.46, .28), new T.MeshBasicMaterial({ map: S.scrTex, toneMapped: false })); face.position.set(1.9, 1.38, .03); g.add(face);
    K3.mesh(new T.SphereGeometry(.045, 16, 12), K3.mat(0xf2f5f8), 1.9, .2, .25, g); // soil probe
    // droplets
    S.drops = new T.Group(); g.add(S.drops);
    for (let i = 0; i < 40; i++) { const d = K3.mesh(new T.SphereGeometry(.012, 8, 6), K3.mat(0x7fd0ff, { transparent: true, opacity: .85 }), 0, 0, 0, S.drops); d.castShadow = false; d.userData.reset = () => { d.position.set(-2 + Math.random() * 3.4, .56, (Math.random() < .5 ? -.78 : .78) + (Math.random() - .5) * .04); d.userData.v = 0; }; d.userData.reset(); }
    S.drops.visible = false;
    // surroundings: shrubs, path
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + .3, r = 6 + (i % 3); const tr = new T.Group(); tr.position.set(Math.cos(a) * r, 0, Math.sin(a) * r - 1); sc.add(tr); K3.mesh(new T.CylinderGeometry(.06, .09, .7, 8), K3.mat(0x6b4a33), 0, .35, 0, tr); K3.mesh(new T.IcosahedronGeometry(.55 + (i % 2) * .15, 1), K3.mat(0x3f8f4e, { roughness: .7, flatShading: true }), 0, 1, 0, tr); }
    const path = K3.mesh(new T.PlaneGeometry(1.1, 5), K3.mat(0xc9b79c, { roughness: .9, clearcoat: 0 }), 0, .01, 4.3, sc); path.rotation.x = -Math.PI / 2;
    S.sunLight = st.sun;
    // cell hover/click
    st.canvas.addEventListener('pointermove', onMove);
    st.onClick(e => {
      if (S.step !== 0) return; const h = st.pick(e, S.cells, false); if (!h) return;
      const i = h.object.userData.idx; if (S.plants[i]) { removePlant(i); } else addPlant(i); refreshPlantUI();
    });
    st.onFrame(frame);
  }
  function onMove(e) {
    if (!st || S.step !== 0) return; const h = st.pick(e, S.cells, false);
    S.cells.forEach(c => c.material.opacity = S.plants[c.userData.idx] ? 0 : .12);
    if (h) h.object.material.opacity = .45; st.canvas.style.cursor = h ? 'pointer' : '';
  }

  /* ---------- procedural plants ---------- */
  function leafGeo() {
    const sh = new T.Shape(); sh.moveTo(0, 0); sh.bezierCurveTo(.035, .055, .12, .05, .17, 0); sh.bezierCurveTo(.12, -.05, .035, -.055, 0, 0);
    const g = new T.ShapeGeometry(sh, 10); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, Math.abs(z) * .35 - x * x * 1.6); }
    g.computeVertexNormals(); return g;
  }
  const LG = { leaf: null };
  function addPlant(i) {
    const c = S.cells[i]; const crop = S.crop; const grp = new T.Group(); grp.position.set(c.position.x, .54, c.position.z); st.scene.add(grp);
    const leafMat = K3.mat(0x2f8f3a, { sheen: .25, sheenColor: new T.Color(0xc8ffc0), roughness: .45, clearcoat: .5, side: T.DoubleSide });
    const stemMat = K3.mat(0x3d8a3e, { roughness: .5 });
    const P = { grp, leafMat, stemMat, leaves: [], flowers: [], fruits: [], parts: [], g: .02, h: 1, crop };
    if (!LG.leaf) LG.leaf = leafGeo();
    if (crop === 'wheat') {
      for (let k = 0; k < 9; k++) {
        const s = new T.Group(); s.position.set((k % 3 - 1) * .1 + (Math.random() - .5) * .04, 0, (Math.floor(k / 3) - 1) * .1); s.rotation.z = (Math.random() - .5) * .15; grp.add(s);
        const stalk = K3.mesh(new T.CylinderGeometry(.006, .009, .9, 6), stemMat, 0, .45, 0, s);
        const ear = K3.mesh(new T.CapsuleGeometry(.018, .09, 4, 8), K3.mat(0x7fb24a, { roughness: .5 }), 0, .93, 0, s);
        const bl = K3.mesh(LG.leaf, leafMat, 0, .3, 0, s); bl.scale.set(1.6, 1, .35); bl.rotation.set(0, k, .6);
        P.parts.push({ s, stalk, ear }); P.leaves.push(bl);
      }
    } else if (crop === 'greens') {
      for (let k = 0; k < 14; k++) { const l = K3.mesh(LG.leaf, leafMat, 0, .02 + k * .006, 0, grp); l.rotation.set(0, k * 2.4, -.5 - (k % 3) * .25); l.scale.set(1.2, 2, 1.6); P.leaves.push(l); }
    } else {
      const H = crop === 'cucumber' ? 1.15 : .95;
      const stem = K3.mesh(new T.CylinderGeometry(.012, .02, H, 8), stemMat, 0, H / 2, 0, grp); P.stem = stem; P.H = H;
      if (crop === 'cucumber') K3.mesh(new T.CylinderGeometry(.003, .003, 1.25, 4), K3.mat(0xeeeeee), 0, .62, 0, grp);
      const n = 10; for (let k = 0; k < n; k++) {
        const l = K3.mesh(LG.leaf, leafMat, 0, (k + 1) / (n + 1) * H, 0, grp); l.rotation.set(0, k * 2.4, -.35); l.scale.setScalar(crop === 'cucumber' ? 1.6 : 1.15); l.userData.k = k / n; P.leaves.push(l);
        if (crop === 'tomato' && k % 2 === 0) { const l2 = K3.mesh(LG.leaf, leafMat, 0, l.position.y, 0, grp); l2.rotation.set(0, k * 2.4 + .6, -.5); l2.scale.setScalar(.7); l2.userData.k = k / n; P.leaves.push(l2); }
      }
      for (let k = 0; k < 4; k++) {
        const y = (.45 + k * .12) * H, a = k * 1.9;
        const f = K3.mesh(new T.ConeGeometry(.025, .02, 6), K3.emis(0xffd23f, .35), Math.cos(a) * .07, y, Math.sin(a) * .07, grp); P.flowers.push(f);
        const fr = crop === 'tomato' ? K3.mesh(new T.SphereGeometry(.045, 20, 14), K3.mat(0x3fa34d, { clearcoat: 1, clearcoatRoughness: .1, roughness: .2 }), Math.cos(a) * .09, y - .04, Math.sin(a) * .09, grp)
          : K3.mesh(new T.CapsuleGeometry(.022, .12, 6, 12), K3.mat(0x2e7d32, { clearcoat: .8, roughness: .35 }), Math.cos(a) * .09, y - .08, Math.sin(a) * .09, grp);
        fr.userData.t = .7 + k * .06; P.fruits.push(fr);
      }
    }
    S.plants[i] = P; drawPlant(P);
  }
  function removePlant(i) { const P = S.plants[i]; if (!P) return; st.scene.remove(P.grp); P.grp.traverse(o => { if (o.material && o.material !== P.leafMat) { } }); S.plants[i] = null; }
  const cG = new T.Color(0x2f8f3a), cY = new T.Color(0xc9b13a), cB = new T.Color(0x7a6a3a), tmpC = new T.Color();
  function drawPlant(P) {
    const g = BS.clamp(P.g, .02, 1.15), h = P.h; const s = Math.min(1, g);
    tmpC.copy(cG).lerp(h > .45 ? cY : cB, BS.clamp(1 - h, 0, 1) * (h > .45 ? 1.3 : 1)); P.leafMat.color.copy(tmpC);
    const droop = (1 - h) * 1.1;
    if (P.crop === 'wheat') {
      P.parts.forEach(p => { p.s.scale.set(1, .08 + .92 * s, 1); p.ear.visible = g > .45; p.ear.material.color.set(g > .9 ? 0xd9b44a : 0x7fb24a); p.s.rotation.x = droop * .3; });
      P.leaves.forEach(l => l.visible = g > .1);
    } else if (P.crop === 'greens') {
      P.grp.scale.setScalar(.15 + .85 * s); P.leaves.forEach((l, k) => { l.visible = g > k / 18; l.rotation.z = -.5 - (k % 3) * .25 - droop; });
    } else {
      P.stem.scale.set(1, .06 + .94 * s, 1); P.stem.position.y = P.H * (.06 + .94 * s) / 2;
      P.leaves.forEach(l => { const k = l.userData.k; l.visible = g > k * .85; l.position.y = (.06 + .94 * s) * P.H * (k * .9 + .08); l.rotation.z = -.35 - droop; });
      P.flowers.forEach((f, k) => { f.visible = g > .5 + k * .04 && g < .85 + k * .05; f.position.y = (.06 + .94 * s) * P.H * (.45 + k * .12); });
      P.fruits.forEach((f, k) => { const t = BS.clamp((g - f.userData.t) / .3, 0, 1); f.visible = t > 0; f.scale.setScalar(.3 + .7 * t); f.position.y = (.06 + .94 * s) * P.H * (.45 + k * .12) - .05; if (P.crop === 'tomato') f.material.color.copy(new T.Color(0x3fa34d).lerp(new T.Color(0xe0301e), BS.clamp((g - .78) / .2, 0, 1) * Math.min(1, h * 1.2))); });
    }
  }

  /* ---------- simulation (hour ticks) ---------- */
  function resetSim() {
    const crop = CROPS[S.crop];
    S.sim = { hour: 0, moist: 60, temp: 18, water: 0, energy: 0, dev: { pump: false, heater: false, vent: false, led: false }, hist: [], lim: '', done: false, light: 0, lightAcc: 0 };
    S.plants.forEach(p => { if (p) { p.g = .02; p.h = 1; drawPlant(p); } });
    S.running = false;
    drawDash(); drawChart();
  }
  const passiveT = h => 15 + 7 * Math.sin(((h % 24) - 9) / 24 * Math.PI * 2);
  const sunL = h => Math.max(0, Math.sin(((h % 24) - 8) / 9 * Math.PI)) * 32; // December: short weak day 8..17
  function tick() {
    const s = S.sim, c = CROPS[S.crop], p = S.par, auto = S.mode === 'auto'; const hr = s.hour % 24;
    const P = passiveT(s.hour), sun = hr >= 8 && hr <= 17 ? sunL(s.hour) : 0;
    if (auto) {
      const sens = { moist: s.moist, temp: s.temp, light: sun, hour: hr };
      S.rules.forEach(r => { const v = sens[r.s]; if (v == null) return; if (r.op === '<' ? v < r.v : v > r.v) s.dev[r.d] = r.on; });
      s.temp += (P + (s.dev.heater ? 12 : 0) - (s.dev.vent ? 7 : 0) + sun * .12 - s.temp) * .3;
      if (s.dev.heater) s.energy += 1.2; if (s.dev.vent) s.energy += .05;
      if (s.dev.pump) { s.moist += 1.8; s.water += 1.5; s.energy += .2; }
      if (s.dev.led) s.energy += p.led / 100 * 1.5;
      s.light = sun + (s.dev.led ? p.led : 0);
    } else {
      const tgt = p.temp; const pas = P + sun * .12; s.temp = Math.max(tgt, pas - 6);
      if (tgt > pas) { s.energy += (tgt - pas) / 10 * 1.2; s.dev.heater = true; s.dev.vent = false; } else { s.dev.heater = false; s.dev.vent = tgt < pas - .5; s.energy += .05; }
      const lit = ((hr - 6 + 24) % 24) < p.photo; s.dev.led = lit && p.led > 0; if (s.dev.led) s.energy += p.led / 100 * 1.5;
      s.light = sun + (s.dev.led ? p.led : 0);
      const w = p.water / 24; s.moist += w * 1.2; s.water += w; s.dev.pump = p.water > 0;
    }
    const nPl = S.plants.filter(Boolean).length, bio = S.plants.reduce((a, q) => a + (q ? q.g : 0), 0) / Math.max(1, nPl);
    s.moist -= (.12 + .012 * Math.max(0, s.temp - 15)) * (1 + bio * .6) * Math.max(.15, s.moist / 60);
    s.moist = BS.clamp(s.moist, 0, 100);
    const co2 = p.co2; if (co2 > 400) s.energy += (co2 - 400) / 1000 * .3;
    // factors
    const fT = Math.exp(-Math.pow((s.temp - c.T) / 7, 2));
    const fL = Math.min(1, s.light / c.L) * (s.light > c.L + 40 ? .85 : 1);
    const dW = s.moist < c.W[0] ? c.W[0] - s.moist : s.moist > c.W[1] ? s.moist - c.W[1] : 0; const fW = BS.clamp(1 - dW / 30, 0, 1);
    const fC = co2 > 1500 ? .7 : BS.clamp(.75 + (co2 - 400) / 1600, .75, 1);
    const fP = Math.exp(-Math.pow((p.ph - c.pH) / 1.1, 2));
    const spec = c.spec[p.spec] || .85;
    const litH = s.light > 5;
    const F = { 'Температура': fT, 'Су': fW, 'CO₂': fC, 'pH': fP }; if (litH) F['Жарық'] = fL;
    let lk = null, lv = 2; for (const k in F) if (F[k] < lv) { lv = F[k]; lk = k; }
    if (litH) { s.limAcc = s.limAcc || {}; const kk = lv < .9 ? lk : 'жоқ — бәрі қалыпты'; s.limAcc[kk] = (s.limAcc[kk] || 0) + 1; }
    const stress = Math.min(fT * 1.1, fW, fP * 1.05, s.moist < 20 ? .2 : 1);
    const photoLong = !auto && p.photo > c.maxPh;
    const darkStress = (photoLong ? .85 : 1);
    S.plants.forEach(q => {
      if (!q) return;
      q.h += ((Math.min(1, stress * darkStress + .05)) - q.h) * .02;
      if (litH) q.g += .00225 * fL * fT * fW * fC * fP * spec * (.5 + .5 * q.h);
      else q.g -= .00004;
      q.g = BS.clamp(q.g, .02, 1.2);
    });
    s.hour++;
    if (s.hour % 24 === 0) {
      const y = yieldPct(); s.hist.push({ d: s.hour / 24, y, m: s.moist, w: s.water, e: s.energy });
    }
    if (s.hour >= 720) s.done = true;
  }
  function yieldPct() { const ps = S.plants.filter(Boolean); if (!ps.length) return 0; return ps.reduce((a, q) => a + Math.min(1, q.g) * q.h, 0) / ps.length * 100; }
  function kg() { const c = CROPS[S.crop]; return S.plants.filter(Boolean).reduce((a, q) => a + Math.max(0, (q.g - .6) / .5) * q.h * c.kg, 0); }
  function limName() { const a = S.sim.limAcc || {}; let k = '—', v = 0; for (const x in a) if (a[x] > v) { v = a[x]; k = x; } return k; }

  /* ---------- frame ---------- */
  function frame(dt, t) {
    const s = S.sim; if (!s) return;
    if (S.running && !s.done) {
      S.acc = (S.acc || 0) + dt * S.speed * 16; let n = Math.floor(S.acc); S.acc -= n;
      while (n-- > 0 && !s.done) tick();
      S.plants.forEach(p => p && drawPlant(p));
      if (s.done) finishRun();
      S.dashT = (S.dashT || 0) + dt; if (S.dashT > .15) { S.dashT = 0; drawDash(); drawChart(); }
    }
    // devices visuals
    const d = s.dev; const hr = s.hour % 24; const night = hr < 8 || hr > 17;
    S.leds.forEach(e => { e.material.emissive.setHex(SPEC[S.par.spec][1]); e.material.color.setHex(SPEC[S.par.spec][1]); e.material.emissiveIntensity = d.led ? 1.6 : .05; });
    S.ledLights.forEach(l => { l.color.setHex(SPEC[S.par.spec][1]); l.intensity = d.led ? .5 + S.par.led / 100 * 1.2 : 0; });
    S.vent.rotation.x = BS.lerp(S.vent.rotation.x, d.vent ? -.5 : 0, .1);
    S.heatGlow.material.emissive.setHex(d.heater ? 0xff5a1f : 0x553322); S.heatGlow.material.emissiveIntensity = d.heater ? 1.6 : .2;
    S.pumpLed.material.emissive.setHex(d.pump ? 0x22ff66 : 0x445566);
    S.drops.visible = d.pump && S.running;
    if (S.drops.visible) S.drops.children.forEach(o => { o.userData.v += dt * 3; o.position.y -= o.userData.v * dt; if (o.position.y < .53) o.userData.reset(); });
    const sunK = night ? .25 : 1; st.sun.intensity = BS.lerp(st.sun.intensity, 1.25 * sunK, .05); st.hemi.intensity = BS.lerp(st.hemi.intensity, .55 * (night ? .55 : 1), .05);
    // overlays
    S.devEl.innerHTML = Object.keys(DEV).map(k => `<span><i class="${d[k] ? 'on' : ''}"></i>${DEV[k]}</span>`).join('');
    S.clockEl.innerHTML = `${I(night ? 'clock' : 'sun')} ${Math.floor(s.hour / 24) + 1 > 30 ? 30 : Math.floor(s.hour / 24) + 1}-күн · ${String(hr).padStart(2, '0')}:00`;
    S.scrT = (S.scrT || 0) + dt; if (S.scrT > .4) { S.scrT = 0; drawScreen(); }
  }
  function drawScreen() {
    const s = S.sim, c = S.scrTex.image.getContext('2d');
    c.fillStyle = '#0b1a2a'; c.fillRect(0, 0, 256, 160); c.fillStyle = '#4fd6e3'; c.font = '600 20px Inter,sans-serif'; c.fillText('SMART GREENHOUSE', 14, 30);
    c.font = '600 22px Inter,sans-serif'; c.fillStyle = '#fff';
    c.fillText(`T  ${s.temp.toFixed(1)} °C`, 14, 66); c.fillText(`💧 ${s.moist.toFixed(0)} %`, 14, 98); c.fillText(`☀ ${s.light.toFixed(0)} %`, 14, 130);
    c.fillStyle = '#7fd18b'; c.fillText(`${yieldPct().toFixed(0)}%`, 170, 98);
    S.scrTex.needsUpdate = true;
  }
  function drawDash() {
    const s = S.sim; if (!s || !S.dash) return;
    S.dash.innerHTML = `<div class="gh-kpis">
      <div class="kpi"><span>Күн</span><b>${Math.min(30, Math.floor(s.hour / 24))}/30</b></div>
      <div class="kpi"><span>Температура</span><b>${s.temp.toFixed(1)}°</b></div>
      <div class="kpi"><span>Ылғал</span><b>${s.moist.toFixed(0)}%</b></div>
      <div class="kpi"><span>Өнім</span><b style="color:var(--good)">${yieldPct().toFixed(0)}%</b></div>
      <div class="kpi"><span>Су</span><b>${s.water.toFixed(0)} л</b></div>
      <div class="kpi"><span>Энергия</span><b>${s.energy.toFixed(0)} кВт·с</b></div></div>
      <div class="gh-lim">Шектеуші фактор (Либих заңы): <b>${limName()}</b></div>`;
  }
  function drawChart() {
    if (!S.chart) return; const h = S.sim ? S.sim.hist : [];
    BS.chart(S.chart, { xMax: 30, yMax: 110, xLabel: 'күн', yLabel: '%', series: [{ data: h.map(p => [p.d, p.y]), color: '#22a35a', label: 'Өнім', fill: true }, { data: h.map(p => [p.d, p.m]), color: '#2563eb', label: 'Ылғал' }], bands: [{ from: CROPS[S.crop].W[0], to: CROPS[S.crop].W[1], color: 'rgba(37,99,235,.07)' }] });
  }

  /* ---------- UI ---------- */
  const STEPS = ['1 · Отырғызу', '2 · Қолмен баптау', '3 · Автоматика', '4 · Қорытынды'];
  function setStep(n) {
    S.step = n; S.stepsEl.innerHTML = STEPS.map((s, i) => `<i class="${i === n ? 'on' : i < n ? 'ok' : ''}">${s}</i>`).join('');
    S.cards.forEach((c, i) => c.style.display = c.dataset.step.split(',').includes(String(n)) ? '' : 'none');
    S.cells.forEach(c => c.material.opacity = n === 0 && !S.plants[c.userData.idx] ? .12 : 0);
    const tx = [
      'Дақыл таңда, ұяшықтарды басып <b>8 тұқым</b> ек.',
      'Жүгірткілерді қой → <b>«30 күнді бастау»</b>. Мақсат: өнім ≥ 80%.',
      'Қолмен емес — <b>ережелермен</b> басқар: датчик → шарт → құрылғы.',
      'Екі режимді салыстыр да, жобаны тапсыр.'][n];
    S.taskEl.innerHTML = `<h4>${I('target')} Тапсырма</h4><p class="small" style="margin:0">${tx}</p><span class="bs-hint gh-why"></span>`;
    guideNext();
    if (n > 0 && BS.guide) BS.guide.say('greenhouse_s' + n);
    if (n === 1 || n === 2) { S.mode = n === 2 ? 'auto' : 'manual'; resetSim(); updateRunBtn(); }
    if (n === 3) drawResults();
  }
  function refreshPlantUI() { const n = S.plants.filter(Boolean).length; S.plantCnt.textContent = n; S.toStep1.disabled = n < 8; guideNext(); }
  function guideNext() {
    if (!S.side || !S.taskEl) return; const why = S.taskEl.querySelector('.gh-why'); const q = sel => S.side.querySelector(sel);
    let el = null, t = '';
    if (S.step === 0) { const n = S.plants.filter(Boolean).length; if (n < 8) { el = q('[data-a=all]'); t = `Тағы ${8 - n} тұқым ек (немесе «Барлығын»)`; } else el = q('[data-a=s1]'); }
    else if (S.step === 1) { const m = S.runs.manual; if (S.running) el = null; else if (!m || m.y < 40) { el = S.runBtn; t = m ? 'Өнім аз — параметрді өзгертіп, қайта іске қос' : '«Автоматикаға» өту үшін алдымен 30 күнді іске қос'; } else el = q('[data-a=s2]'); }
    else if (S.step === 2) { const a = S.runs.auto; if (!S.ruleOk) { el = q('[data-a=addr]'); t = 'Сорғы, LED және жылытқыш/желдеткіш ережесін қос'; } else if (S.running) el = null; else if (!a || a.y < 40) { el = S.runBtn; t = a ? 'Өнім аз — ережелерді түзеп, қайта іске қос' : 'Енді автоматикамен 30 күнді іске қос'; } else el = q('[data-a=s3]'); }
    else el = q('[data-a=fin]');
    if (why) why.textContent = t; if (BS.goHi) BS.goHi(S.side, el);
  }
  function updateRunBtn() { S.runBtn.innerHTML = S.running ? `${I('pause')} Кідірту` : (S.sim && S.sim.done ? `${I('refresh')} Қайта бастау` : `${I('play')} 30 күнді бастау`); guideNext(); }
  function finishRun() {
    S.running = false; updateRunBtn(); drawDash(); drawChart();
    const s = S.sim; const r = { mode: S.mode, y: yieldPct(), kg: kg(), w: s.water, e: s.energy, lim: limName() };
    S.runs[S.mode] = r;
    BS.toast(I('sprout') + ` ${S.mode === 'auto' ? 'Автоматика' : 'Қолмен'}: өнім ${r.y.toFixed(0)}%, су ${r.w.toFixed(0)} л, энергия ${r.e.toFixed(0)} кВт·с`);
    if (S.mode === 'manual') S.next1.disabled = r.y < 40; else S.next2.disabled = r.y < 40;
    if (r.y < 40) S.runMsg.innerHTML = `<div class="note warn small">Өнім тым аз (${r.y.toFixed(0)}%). Шектеуші фактор: <b>${r.lim}</b>. Параметрлерді өзгертіп, қайта көр.</div>`;
    else S.runMsg.innerHTML = `<div class="note ok small">Жақсы! Өнім ${r.y.toFixed(0)}% (≈${r.kg.toFixed(1)} кг). ${S.mode === 'manual' ? 'Енді автоматикаға өт.' : 'Қорытындыға өт.'}</div>`;
    guideNext();
  }
  const pct = (n, m, a) => { const v = Math.round((1 - a / Math.max(1, m)) * 100); return v >= 0 ? `${n} үнемі: <b style="color:var(--good)">${v}%</b>` : `${n}: <b style="color:var(--bad)">${-v}% артық</b>`; };
  function drawResults() {
    const m = S.runs.manual, a = S.runs.auto; const row = (n, r) => r ? `<tr><td>${n}</td><td>${r.y.toFixed(0)}%</td><td>${r.w.toFixed(0)} л</td><td>${r.e.toFixed(0)}</td><td>${r.lim}</td></tr>` : '';
    S.resEl.innerHTML = `<table class="gh-res"><tr><th>Режим</th><th>Өнім</th><th>Су</th><th>кВт·с</th><th>Шектеуші</th></tr>${row('Қолмен', m)}${row('Автоматика', a)}</table>
      ${m && a ? `<p class="small" style="margin-top:8px">${pct('Су', m.w, a.w)} · ${pct('Энергия', m.e, a.e)}</p>` : ''}`;
  }
  function bestRun() { const a = S.runs.auto, m = S.runs.manual; if (a && (!m || a.y >= m.y - 10)) return a; return m || a; }
  function score() {
    const best = bestRun(); if (!best) return 0;
    const sy = Math.min(1, best.y / 85) * 60;
    const sw = BS.clamp(170 / Math.max(1, best.w), 0, 1) * 15;
    const se = BS.clamp(900 / Math.max(1, best.e), 0, 1) * 15;
    const sr = best.mode === 'auto' ? 10 : 0;
    return Math.round(sy + sw + se + sr);
  }
  function ruleRow(r, i) {
    const opt = (o, v) => Object.keys(o).map(k => `<option value="${k}" ${k === v ? 'selected' : ''}>${o[k]}</option>`).join('');
    return `<div class="gh-rule" data-i="${i}">ЕГЕР <select data-f="s">${opt(SENS, r.s)}</select><select data-f="op"><option ${r.op === '<' ? 'selected' : ''}>&lt;</option><option ${r.op === '>' ? 'selected' : ''}>&gt;</option></select>
      <input data-f="v" type="number" value="${r.v}"> → <select data-f="d">${opt(DEV, r.d)}</select><select data-f="on"><option value="1" ${r.on ? 'selected' : ''}>ҚОС</option><option value="0" ${!r.on ? 'selected' : ''}>СӨНДІР</option></select><button class="x" title="Өшіру">✕</button></div>`;
  }
  function drawRules() {
    S.rulesEl.innerHTML = S.rules.map(ruleRow).join('');
    const need = ['pump', 'led'].every(d => S.rules.some(r => r.d === d && r.on)) && S.rules.some(r => (r.d === 'heater' || r.d === 'vent'));
    S.ruleHint.innerHTML = need ? `<span style="color:var(--good)">${I('check')} Ережелер жеткілікті: сорғы, температура, жарық.</span>` : 'Керек: сорғы, LED, жылытқыш/желдеткіш ережелері. Мысалы: «< 55 → ҚОС».';
    S.ruleOk = need; S.runBtn.disabled = S.mode === 'auto' && !need; guideNext();
  }

  function mount(r) {
    root = r; Object.keys(S).forEach(k => delete S[k]);
    if (!document.getElementById('gh-css')) { const s = document.createElement('style'); s.id = 'gh-css'; s.textContent = css; document.head.appendChild(s); }
    S.crop = 'tomato'; S.par = { temp: 22, led: 60, spec: 'rb', photo: 16, water: 8, co2: 600, ph: 6.4 }; S.speed = 3; S.runs = {}; S.mode = 'manual';
    S.rules = [{ s: 'moist', op: '<', v: 55, d: 'pump', on: true }, { s: 'temp', op: '<', v: 20, d: 'heater', on: true }];
    r.innerHTML = `<div class="lab-grid"><div class="lab-3d gh3">
        <div class="ov tl gh-clock"></div><div class="ov tr gh-dev"></div>
        <div class="ov bl small" style="background:rgba(255,255,255,.85);padding:6px 10px;border-radius:10px;color:var(--ink2)">${I('eye')} Айналдыру: тышқанмен сүйре · Масштаб: дөңгелек</div></div>
      <aside class="lab-side">
        <div class="card"><div class="steps"></div><div class="task gh-task" style="padding-left:10px"></div></div>
        <div class="card" data-step="0"><h4>${I('sprout')} Дақыл және отырғызу</h4><div class="gh-crop"></div>
          <p class="small" style="margin:10px 0 6px">Отырғызылды: <b class="gh-n">0</b> / 16</p>
          <div class="row"><button class="btn ghost sm" data-a="all">Барлығын</button><button class="btn ghost sm" data-a="clear">Тазалау</button><span class="sp"></span><button class="btn sm g" data-a="s1" disabled>${I('next')} Әрі қарай</button></div></div>
        <div class="card" data-step="1"><h4>${I('gear')} Климат параметрлері</h4><div class="gh-par"></div></div>
        <div class="card" data-step="2"><h4>${I('gear')} Автоматика ережелері</h4><div class="gh-rules"></div>
          <div class="row" style="margin-top:8px"><button class="btn ghost sm" data-a="addr">${I('plus')} Ереже қосу</button></div><p class="small mute gh-rhint" style="margin:8px 0 0"></p><div class="gh-led2"></div></div>
        <div class="card" data-step="1,2"><div class="row"><button class="btn gh-run">${I('play')}</button><span class="sp"></span><span class="small mute">Жылдамдық</span><div class="gh-speed"></div></div>
          <div class="gh-dash" style="margin-top:10px"></div><canvas class="chart" style="margin-top:8px"></canvas><div class="gh-msg" style="margin-top:8px"></div>
          <div class="row" style="margin-top:8px"><span class="sp"></span><button class="btn sm g" data-a="s2" disabled data-step-btn="1">${I('next')} Автоматикаға</button><button class="btn sm g" data-a="s3" disabled data-step-btn="2">${I('next')} Қорытынды</button></div></div>
        <div class="card" data-step="3"><h4>${I('chart')} Нәтижелерді салыстыру</h4><div class="gh-resT"></div>
          <div class="note small" style="margin-top:8px">${I('bulb')} Датчик + ереже = су мен энергия үнемі, өнім сақталады.</div>
          <div class="row" style="margin-top:10px"><button class="btn ghost sm" data-a="back2">${I('back')} Автоматиканы жақсарту</button><span class="sp"></span><button class="btn sm v" data-a="fin">${I('award')} Жобаны тапсыру</button></div></div>
      </aside></div>`;
    const side = r.querySelector('.lab-side'); S.side = side;
    S.stepsEl = r.querySelector('.steps'); S.taskEl = r.querySelector('.gh-task'); S.cards = [...r.querySelectorAll('[data-step]')];
    S.devEl = r.querySelector('.gh-dev'); S.clockEl = r.querySelector('.gh-clock'); S.dash = r.querySelector('.gh-dash'); S.chart = r.querySelector('canvas.chart');
    S.plantCnt = r.querySelector('.gh-n'); S.toStep1 = r.querySelector('[data-a=s1]'); S.next1 = r.querySelector('[data-a=s2]'); S.next2 = r.querySelector('[data-a=s3]');
    S.runBtn = r.querySelector('.gh-run'); S.runMsg = r.querySelector('.gh-msg'); S.rulesEl = r.querySelector('.gh-rules'); S.ruleHint = r.querySelector('.gh-rhint'); S.resEl = r.querySelector('.gh-resT');
    r.querySelector('.gh-crop').appendChild(BS.seg(Object.keys(CROPS).map(k => [k, CROPS[k].name]), S.crop, v => { S.crop = v; const idx = S.plants.map((p, i) => p ? i : -1).filter(i => i >= 0); idx.forEach(i => { removePlant(i); addPlant(i); }); S.par.ph = CROPS[v].pH; }));
    const par = r.querySelector('.gh-par'); const P = S.par;
    par.appendChild(BS.ctl('Температура (жылыту)', { min: 12, max: 34, value: P.temp, unit: '°C' }, v => P.temp = v));
    par.appendChild(BS.ctl('LED жарық қарқыны', { min: 0, max: 100, step: 5, value: P.led, unit: '%' }, v => P.led = v));
    par.appendChild(BS.ctl('Жарық ұзақтығы (фотопериод)', { min: 6, max: 24, value: P.photo, unit: 'сағ' }, v => P.photo = v));
    const sp = BS.h(`<div class="ctl"><label>Жарық спектрі</label></div>`); sp.appendChild(BS.seg(Object.keys(SPEC).map(k => [k, SPEC[k][0]]), P.spec, v => P.spec = v)); par.appendChild(sp);
    par.appendChild(BS.ctl('Суару', { min: 0, max: 20, step: .5, value: P.water, unit: 'л/тәул' }, v => P.water = v));
    par.appendChild(BS.ctl('CO₂ концентрациясы', { min: 400, max: 1800, step: 50, value: P.co2, unit: 'ppm' }, v => P.co2 = v));
    S.phCtl = BS.ctl('Топырақ pH', { min: 4.5, max: 8.5, step: .1, value: P.ph, fmt: v => v.toFixed(1) }, v => P.ph = v); par.appendChild(S.phCtl);
    const led2 = r.querySelector('.gh-led2'); led2.appendChild(BS.ctl('LED қарқыны (қосылғанда)', { min: 20, max: 100, step: 5, value: P.led, unit: '%' }, v => P.led = v));
    const sp2 = BS.h(`<div class="ctl"><label>Спектр</label></div>`); sp2.appendChild(BS.seg(Object.keys(SPEC).map(k => [k, SPEC[k][0]]), P.spec, v => P.spec = v)); led2.appendChild(sp2);
    r.querySelector('.gh-speed').appendChild(BS.seg([[1, '1×'], [3, '3×'], [10, '10×']], S.speed, v => S.speed = +v));
    S.rulesEl.addEventListener('change', e => { const row = e.target.closest('.gh-rule'); if (!row) return; const ru = S.rules[+row.dataset.i]; const f = e.target.dataset.f; ru[f] = f === 'v' ? +e.target.value : f === 'on' ? e.target.value === '1' : e.target.value; drawRules(); });
    S.rulesEl.addEventListener('click', e => { if (!e.target.classList.contains('x')) return; S.rules.splice(+e.target.closest('.gh-rule').dataset.i, 1); drawRules(); });
    side.addEventListener('click', e => {
      const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a;
      if (a === 'all') { S.cells.forEach((c, i) => { if (!S.plants[i]) addPlant(i); }); refreshPlantUI(); setStep(0); }
      if (a === 'clear') { S.plants.forEach((p, i) => p && removePlant(i)); refreshPlantUI(); setStep(0); }
      if (a === 's1') setStep(1);
      if (a === 's2') setStep(2);
      if (a === 's3') setStep(3);
      if (a === 'back2') setStep(2);
      if (a === 'addr') { S.rules.push({ s: 'moist', op: '>', v: 75, d: 'pump', on: false }); drawRules(); }
      if (a === 'fin') { const sc = score(); const best = bestRun(); b.disabled = true; BS.labDone(side, 'greenhouse', sc, `${CROPS[S.crop].name}: өнім ${best ? best.y.toFixed(0) : 0}%, су ${best ? best.w.toFixed(0) : 0} л, энергия ${best ? best.e.toFixed(0) : 0} кВт·с.${best && best.mode === 'auto' ? ' Автоматика ережелері қолданылды.' : ''}`); }
    });
    S.runBtn.onclick = () => {
      if (S.sim.done) { resetSim(); S.runMsg.innerHTML = ''; }
      S.running = !S.running; updateRunBtn();
      if (BS.TEST && S.running) runAll();
    };
    build3D(r.querySelector('.gh3'));
    resetSim(); drawRules(); setStep(0); refreshPlantUI();
    // test hooks
    window.__gh = { S, plantAll: () => r.querySelector('[data-a=all]').click(), step: setStep, runAll, tick, cam: (p, t) => st.focus(p, t, true) };
  }
  function runAll() { while (!S.sim.done) tick(); S.plants.forEach(p => p && drawPlant(p)); finishRun(); }
  function unmount() { if (st) { st.canvas.removeEventListener('pointermove', onMove); st.dispose(); st = null; } timers.forEach(clearInterval); timers = []; root = null; LG.leaf = null; delete window.__gh; }
  BS.lab.register('greenhouse', { mount, unmount });
})();
