/* BIOSTEAM LAB — «Био-сүзгі: таза су»: stack filter layers, pour dirty water, test with reagents vs drinking-water norms */
(function () {
  const BS = window.BS, T = window.THREE, K3 = BS.K3, I = BS.icon, esc = BS.esc;
  const LAY = {
    plants: { name: 'Су өсімдіктері (камыш, су гиацинті)', short: 'Өсімдіктер', col: 0x3f9a52, cost: 80, k: .6, max: 12 },
    gravel: { name: 'Қиыршық тас', short: 'Қиыршық тас', col: 0x8d949b, cost: 20, k: .1, max: 15 },
    sand: { name: 'Құм', short: 'Құм', col: 0xd9c08a, cost: 15, k: .5, max: 15 },
    carbon: { name: 'Белсендірілген көмір', short: 'Көмір', col: 0x23262b, cost: 120, k: .35, max: 12 },
    cotton: { name: 'Мақта (тығын)', short: 'Мақта', col: 0xf4f4f0, cost: 40, k: .3, max: 6 }
  };
  const NORM = { tur: [2.6, 'NTU', 'Лайлылық', v => v <= 2.6], ph: [[6, 9], '', 'pH', v => v >= 6 && v <= 9], no3: [45, 'мг/л', 'Нитраттар', v => v <= 45], org: [5, 'мгO₂/л', 'Перманганат тотығушылық (органика)', v => v <= 5], odor: [2, 'балл', 'Иіс', v => v <= 2] };
  const RG = {
    tur: ['Турбидиметр', 'Сынаманың лайлылығы жарықтың шашырауымен өлшенеді.'],
    ph: ['Әмбебап индикатор', 'Индикатор түсі pH шкаласымен салыстырылады.'],
    no3: ['Нитрат сынағы (Грисс реактиві)', 'Нитрат көп болса, ерітінді қызғылт-қызыл түске боялады.'],
    org: ['KMnO₄ ерітіндісі', 'Органика көп болса, күлгін перманганат түссізденеді (MnO₄⁻ тотықсызданады).'],
    odor: ['Органолептика (иіскеу)', 'Иіс 0–5 балл шкаласымен бағаланады.']
  };
  const RAW = { tur: 120, ph: 8.7, no3: 92, org: 16, odor: 4 };
  const css = `.bf-stack{display:flex;flex-direction:column;gap:6px}.bf-l{display:grid;grid-template-columns:16px 1fr auto;gap:8px;align-items:center;padding:7px 8px;border-radius:10px;background:#f4f8fb;border:1px solid var(--line);font-size:12.5px;font-weight:600}
  .bf-l i{width:16px;height:16px;border-radius:5px;display:block;border:1px solid rgba(0,0,0,.15)} .bf-l .ctl{margin:2px 0 0;grid-column:1/4} .bf-l .ctl label{font-size:11.5px}
  .bf-l button{border:0;background:#fff;border-radius:7px;width:24px;height:24px;cursor:pointer;font-weight:800;color:var(--ink2);box-shadow:0 1px 3px rgba(0,0,0,.1)}
  .bf-add{display:flex;flex-wrap:wrap;gap:5px}.bf-add button{border:1px dashed var(--line2);background:#fff;border-radius:9px;padding:6px 9px;font:600 12px var(--fb);cursor:pointer}
  .bf-add button:hover{border-color:var(--t)} .bf-rg{display:grid;grid-template-columns:1fr 1fr;gap:6px}.bf-rg button{border:1.5px solid var(--line2);background:#fff;border-radius:11px;padding:9px;font:600 12px var(--fb);cursor:pointer;text-align:left}
  .bf-rg button.done{border-color:var(--good);background:#eefaf2} table.bf-t{width:100%;font-size:12px;border-collapse:collapse} table.bf-t td,table.bf-t th{padding:5px 4px;border-bottom:1px solid var(--line);text-align:left}
  .bf-ok{color:var(--good);font-weight:800}.bf-no{color:var(--bad);font-weight:800}`;
  let st = null; const S = {};

  /* ---------- water chemistry model ---------- */
  function run(stack) {
    const w = Object.assign({}, RAW); const log = []; let time = 0, cost = 0; const notes = [];
    let first = true; let carbonSeen = false, sandAbove = false;
    stack.forEach((L, idx) => {
      const h = L.h; if (h <= 0) return; time += h * LAY[L.k].k; cost += h * LAY[L.k].cost;
      if (L.k === 'plants') { if (!first) notes.push('Су өсімдіктері ең жоғарғы қабатта (ашық су бетінде) болуы керек — тереңде жарық жоқ.'); const e = first ? 1 : .3; w.no3 *= Math.exp(-.085 * h * e); w.org *= Math.exp(-.035 * h * e); w.ph += (7.2 - w.ph) * (1 - Math.exp(-.12 * h * e)); w.odor -= .08 * h * e; }
      if (L.k === 'gravel') { w.tur *= Math.exp(-.06 * h); }
      if (L.k === 'sand') { w.tur *= Math.exp(-.28 * h); w.org *= Math.exp(-.02 * h); sandAbove = true; }
      if (L.k === 'carbon') { let e = 1; if (w.tur > 40) { e = .45; notes.push('Көмір кеуектері лайдан бітелді: көмірдің үстіне құм/қиыршық тас қой.'); } w.org *= Math.exp(-.17 * h * e); w.odor -= .45 * h * e; w.no3 *= Math.exp(-.006 * h); w.ph += (7.4 - w.ph) * (1 - Math.exp(-.05 * h)); w.tur *= Math.exp(-.05 * h); carbonSeen = true; }
      if (L.k === 'cotton') { w.tur *= Math.exp(-.3 * h); }
      first = false; log.push({ k: L.k, w: Object.assign({}, w) });
    });
    const last = stack.filter(l => l.h > 0).slice(-1)[0];
    if (stack.some(l => (l.k === 'sand' || l.k === 'carbon') && l.h > 0) && (!last || last.k !== 'cotton')) { w.tur += 9; w.odor += .3; notes.push('Ең төменгі қабатта мақта жоқ — ұсақ құм мен көмір бөлшектері суға шайылды.'); }
    if (time > 20) notes.push('Сүзу тым баяу (' + time.toFixed(0) + ' мин). Қабаттарды жұқартып көр.');
    w.odor = BS.clamp(Math.round(w.odor), 0, 5); w.ph = +w.ph.toFixed(1); w.tur = +w.tur.toFixed(1); w.no3 = Math.round(w.no3); w.org = +w.org.toFixed(1);
    return { w, log, time, cost, notes };
  }
  const C = (h) => new T.Color(h);
  function waterColor(w) { const t = BS.clamp(Math.log10(1 + w.tur) / Math.log10(121), 0, 1), o = BS.clamp(w.org / 16, 0, 1); return C(0xcdeefb).lerp(C(0x9b8a4a), BS.clamp(o * .6 + t * .2, 0, 1)).lerp(C(0x6e4d26), t * .85); }

  /* ---------- 3D ---------- */
  function build(el) {
    st = K3.stage(el, { cam: [.25, 1.6, 2.9], target: [-.05, 1.3, 0], fov: 38, ground: { color: 0x7d8e9e, size: 30 }, shadowSize: 3, orbit: { minDist: .8, maxDist: 5, maxPolar: 1.5 } });
    const sc = st.scene;
    K3.mesh(new T.PlaneGeometry(8, 4), K3.mat(0x5f7f8f, { roughness: .9, clearcoat: 0 }), 0, 2, -1.2, sc);
    const pt = K3.canvasTex(1024, 560, (x, w, h) => { x.fillStyle = '#f7fafc'; x.fillRect(0, 0, w, h); x.fillStyle = '#0d2238'; x.font = '700 52px Inter,sans-serif'; x.fillText('Ауыз су нормалары (ШРК)', 40, 80);
      x.font = '500 38px Inter,sans-serif'; [['Лайлылық', '≤ 2,6 NTU'], ['pH', '6 – 9'], ['Нитраттар NO₃⁻', '≤ 45 мг/л'], ['Перманганат тотығ.', '≤ 5 мгO₂/л'], ['Иіс', '≤ 2 балл']].forEach((r, i) => { x.fillStyle = i % 2 ? '#eef4f8' : '#fff'; x.fillRect(30, 110 + i * 84, w - 60, 80); x.fillStyle = '#38506b'; x.fillText(r[0], 50, 162 + i * 84); x.fillStyle = '#0e7d8c'; x.fillText(r[1], 640, 162 + i * 84); }); });
    K3.mesh(K3.rb(1.3, .74, .03, .015), K3.mat(0xdfe6ec), -.9, 1.85, -1.17, sc);
    K3.mesh(new T.PlaneGeometry(1.24, .68), new T.MeshBasicMaterial({ map: pt, toneMapped: false }), -.9, 1.85, -1.15, sc);
    K3.mesh(K3.rb(2.6, .07, 1.2, .02), K3.mat(0x41566b, { roughness: .3, clearcoat: 1 }), 0, .9, 0, sc);
    [[-1.2, -.5], [1.2, -.5], [-1.2, .5], [1.2, .5]].forEach(p => K3.mesh(new T.BoxGeometry(.06, .87, .06), K3.metal(0x5d6b78), p[0], .45, p[1], sc));
    const top = .935; S.top = top;
    // stand + column
    K3.mesh(K3.rb(.36, .025, .3, .01), K3.metal(0x2f3e4d), 0, top + .012, -.08, sc);
    K3.mesh(new T.CylinderGeometry(.012, .012, 1.05, 12), K3.metal(), 0, top + .52, -.2, sc);
    [.45, .98].forEach(y => { K3.mesh(new T.TorusGeometry(.13, .01, 10, 40), K3.metal(0x8a96a2), 0, top + y, 0, sc).rotation.x = Math.PI / 2; K3.mesh(new T.CylinderGeometry(.006, .006, .2, 8), K3.metal(), 0, top + y, -.1, sc).rotation.x = Math.PI / 2; });
    S.colY = top + .42; S.colH = .58; S.colR = .118;
    const col = new T.Mesh(new T.CylinderGeometry(.122, .122, S.colH, 48, 1, true), K3.glass(0xeaf6ff, { opacity: .2 })); col.position.y = S.colY + S.colH / 2; sc.add(col);
    const fun = new T.Mesh(new T.CylinderGeometry(.122, .015, .1, 48, 1, true), K3.glass(0xeaf6ff, { opacity: .28 })); fun.position.y = S.colY - .05; sc.add(fun);
    K3.mesh(new T.CylinderGeometry(.012, .012, .06, 12), K3.mat(0x2563eb), 0, S.colY - .12, 0, sc);
    K3.mesh(new T.BoxGeometry(.05, .012, .012), K3.mat(0xe04a4a), .03, S.colY - .12, 0, sc);
    // collection beaker
    const cb = new T.Group(); cb.position.set(0, top, 0); sc.add(cb); S.cb = cb;
    cb.add(new T.Mesh(new T.CylinderGeometry(.1, .1, .22, 40, 1, true), K3.glass(0xffffff, { opacity: .25 }))); cb.children[0].position.y = .11;
    K3.mesh(new T.CylinderGeometry(.1, .1, .005, 40), K3.glass(0xffffff, { opacity: .3 }), 0, .003, 0, cb);
    S.out = new T.Mesh(new T.CylinderGeometry(.096, .096, 1, 40), new T.MeshPhysicalMaterial({ color: 0xcdeefb, transparent: true, opacity: .75, roughness: .05, clearcoat: 1 })); cb.add(S.out); setOut(0);
    S.drip = K3.mesh(new T.CylinderGeometry(.004, .004, 1, 8), new T.MeshPhysicalMaterial({ color: 0xcdeefb, transparent: true, opacity: .7 }), 0, 0, 0, sc); S.drip.visible = false;
    // dirty water source beaker (pours)
    const sb = new T.Group(); sb.position.set(.42, top, .1); sc.add(sb); S.src = sb;
    const sbi = new T.Group(); sb.add(sbi); S.srcI = sbi;
    sbi.add(new T.Mesh(new T.CylinderGeometry(.09, .08, .22, 40, 1, true), K3.glass(0xffffff, { opacity: .25 }))); sbi.children[0].position.y = .11;
    K3.mesh(new T.TorusGeometry(.03, .008, 8, 20, Math.PI), K3.glass(0xffffff, { opacity: .4 }), .09, .14, 0, sbi).rotation.z = -Math.PI / 2;
    S.dirty = K3.mesh(new T.CylinderGeometry(.085, .078, .16, 40), new T.MeshPhysicalMaterial({ color: 0x6e4d26, transparent: true, opacity: .88, roughness: .1, clearcoat: 1 }), 0, .085, 0, sbi);
    S.stream = K3.mesh(new T.CylinderGeometry(.007, .007, 1, 8), new T.MeshPhysicalMaterial({ color: 0x6e4d26, transparent: true, opacity: .85 }), 0, 0, 0, sc); S.stream.visible = false;
    // label on source
    const lt = K3.canvasTex(256, 80, x => { x.fillStyle = '#fff'; x.fillRect(0, 0, 256, 80); x.fillStyle = '#7a3e12'; x.font = '700 30px Inter,sans-serif'; x.fillText('Лас су', 60, 52); });
    const lm = new T.Mesh(new T.CylinderGeometry(.0855, .081, .05, 32, 1, true, -.9, 1.8), new T.MeshBasicMaterial({ map: lt, toneMapped: false })); lm.position.y = .12; sbi.add(lm);
    // test tube rack
    const rack = new T.Group(); rack.position.set(-.5, top, .15); sc.add(rack);
    K3.mesh(K3.rb(.5, .02, .12, .006), K3.mat(0xf2f5f8, { clearcoat: .8 }), 0, .01, 0, rack);
    K3.mesh(K3.rb(.5, .02, .12, .006), K3.mat(0xf2f5f8, { clearcoat: .8 }), 0, .12, 0, rack);
    [-.24, .24].forEach(x => K3.mesh(new T.BoxGeometry(.015, .12, .1), K3.mat(0xf2f5f8), x, .065, 0, rack));
    S.tubes = {}; Object.keys(RG).forEach((k, i) => { const t = K3.tube(0xffffff, .2); t.position.set(-.18 + i * .09, .12, 0); rack.add(t); t.userData.liquid.visible = false; S.tubes[k] = t; st.tag(['Лай', 'pH', 'NO₃⁻', 'KMnO₄', 'Иіс'][i], t, i % 2 ? .22 : .14, 'lite', () => S.step === 2); });
    // reagent bottles
    [[0x8e44ad, 'KMnO₄'], [0x2ecc71, 'Индикатор'], [0xe0458b, 'Грисс']].forEach((b, i) => { const g = new T.Group(); g.position.set(-.85 + i * .12, top, -.15); sc.add(g); K3.mesh(new T.CylinderGeometry(.035, .035, .11, 24), K3.mat(0x5b3a1a, { transparent: true, opacity: .8, clearcoat: 1 }), 0, .055, 0, g); K3.mesh(new T.CylinderGeometry(.015, .025, .04, 16), K3.mat(b[0]), 0, .13, 0, g); });
    S.layerG = new T.Group(); sc.add(S.layerG);
    S.front = new T.Mesh(new T.CylinderGeometry(S.colR - .003, S.colR - .003, 1, 40), new T.MeshPhysicalMaterial({ color: 0x6e4d26, transparent: true, opacity: .35, depthWrite: false, roughness: .1 })); sc.add(S.front); S.front.visible = false;
    st.onFrame(frame);
  }
  function setOut(f) { const h = Math.max(.001, f * .17); S.out.scale.y = h; S.out.position.y = h / 2 + .005; S.out.visible = f > 0.001; }
  function layerMesh(k, h, y0) {
    const g = new T.Group(); g.position.y = y0; const r = S.colR; const H = h;
    if (k === 'gravel' || k === 'carbon') {
      K3.mesh(new T.CylinderGeometry(r, r, H, 40), K3.mat(k === 'gravel' ? 0x6f767d : 0x15171a, { roughness: .7 }), 0, H / 2, 0, g);
      const n = Math.round(H * (k === 'gravel' ? 2600 : 5200)); const geo = new T.IcosahedronGeometry(k === 'gravel' ? .014 : .007, 0);
      const im = new T.InstancedMesh(geo, k === 'gravel' ? K3.mat(0xa5acb3, { roughness: .5, flatShading: true }) : K3.mat(0x2a2d33, { roughness: .2, clearcoat: 1, flatShading: true }), n); const d = new T.Object3D();
      for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, rr = r * (.85 + Math.random() * .14); d.position.set(Math.cos(a) * rr, Math.random() * H, Math.sin(a) * rr); d.rotation.set(Math.random() * 3, Math.random() * 3, 0); d.scale.setScalar(.6 + Math.random() * .8); d.updateMatrix(); im.setMatrixAt(i, d.matrix); }
      im.castShadow = true; g.add(im);
    } else if (k === 'sand') {
      const tx = K3.canvasTex(256, 128, (x, w, hh) => { x.fillStyle = '#d6bd85'; x.fillRect(0, 0, w, hh); for (let i = 0; i < 3500; i++) { x.fillStyle = ['#b89a5e', '#e9d6a6', '#c9ad70', '#f3e6c2'][i % 4]; x.fillRect(Math.random() * w, Math.random() * hh, 1.5, 1.5); } });
      K3.mesh(new T.CylinderGeometry(r, r, H, 48), new T.MeshStandardMaterial({ map: tx, roughness: .95 }), 0, H / 2, 0, g);
    } else if (k === 'cotton') {
      K3.mesh(new T.CylinderGeometry(r, r, H, 40), K3.mat(0xf6f6f2, { roughness: .9, sheen: 1, sheenColor: C(0xffffff) }), 0, H / 2, 0, g);
      for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; K3.mesh(new T.SphereGeometry(.03, 12, 8), K3.mat(0xffffff, { roughness: .95, sheen: 1 }), Math.cos(a) * r * .8, H * (.3 + Math.random() * .5), Math.sin(a) * r * .8, g).scale.set(1, .6, 1); }
    } else if (k === 'plants') {
      K3.mesh(new T.CylinderGeometry(r, r, H, 40), new T.MeshPhysicalMaterial({ color: 0x5aa0a8, transparent: true, opacity: .4, roughness: .05, clearcoat: 1, depthWrite: false }), 0, H / 2, 0, g);
      const leaf = K3.mat(0x2f9a3f, { clearcoat: .8, roughness: .3, side: T.DoubleSide });
      for (let i = 0; i < 3; i++) { // water hyacinth rosettes
        const a = i * 2.1, ro = new T.Group(); ro.position.set(Math.cos(a) * .05, H, Math.sin(a) * .05); g.add(ro);
        for (let j = 0; j < 6; j++) { const lf = K3.mesh(new T.SphereGeometry(.025, 16, 10), leaf, 0, .025, 0, ro); lf.scale.set(1, .25, .8); lf.rotation.y = j * 1.05; lf.position.set(Math.cos(j * 1.05) * .02, .02, Math.sin(j * 1.05) * .02); lf.rotation.z = .6; }
        if (i === 0) { K3.mesh(new T.CylinderGeometry(.003, .003, .1, 6), K3.mat(0x3d8a3e), 0, .07, 0, ro); for (let f = 0; f < 5; f++) K3.mesh(new T.SphereGeometry(.009, 10, 8), K3.mat(0x9b6bf0, { clearcoat: 1 }), (Math.random() - .5) * .015, .09 + f * .012, (Math.random() - .5) * .015, ro); }
        for (let j = 0; j < 6; j++) { const rt = K3.mesh(new T.CylinderGeometry(.0015, .0008, H * .8, 4), K3.mat(0x5a3d28), (Math.random() - .5) * .03, -H * .4, (Math.random() - .5) * .03, ro); rt.rotation.z = (Math.random() - .5) * .3; }
      }
      for (let i = 0; i < 4; i++) { const a = i * 1.6 + 1, rd = K3.mesh(new T.CylinderGeometry(.003, .004, .34, 6), K3.mat(0x6a9a3a), Math.cos(a) * .085, H + .12, Math.sin(a) * .085, g); rd.rotation.z = (Math.random() - .5) * .2; K3.mesh(new T.CapsuleGeometry(.007, .04, 4, 8), K3.mat(0x6b4226), rd.position.x, H + .3, rd.position.z, g); }
    }
    return g;
  }
  function drawStack3D() {
    S.layerG.children.slice().forEach(c => { S.layerG.remove(c); c.traverse(o => { o.geometry && o.geometry.dispose(); }); });
    const scale = S.colH / 45; let y = S.colY; const rev = S.stack.filter(l => l.h > 0).slice().reverse(); // bottom first
    S.bands = [];
    rev.forEach(L => { const h = L.h * scale; const m = layerMesh(L.k, h, y); S.layerG.add(m); S.bands.unshift({ k: L.k, y0: y, y1: y + h }); y += h; });
    S.stackTop = y;
  }

  /* ---------- pouring animation ---------- */
  function startPour() {
    S.res = run(S.stack); S.pour = { t: 0 }; S.testsDone = {}; S.out.material.color.copy(waterColor(S.res.w)); setOut(0);
    Object.values(S.tubes).forEach(t => t.userData.liquid.visible = false);
    S.pourBtn.disabled = true; guideNext();
    if (BS.TEST) { S.pour.t = 99; frame(0); }
  }
  function frame(dt) {
    const P = S.pour; if (!P) return;
    P.t += dt; const t = P.t;
    // phase A: tilt source (0-1.2s)
    const tilt = BS.clamp(t / 1.2, 0, 1) * (t < 6 ? 1 : BS.clamp(1 - (t - 6), 0, 1));
    S.srcI.rotation.z = tilt * 1.6; S.src.position.x = .42 - tilt * .3; S.src.position.y = S.top + tilt * .52;
    S.dirty.scale.y = BS.clamp(1 - (t - 1.2) / 5, .15, 1);
    S.stream.visible = t > 1.1 && t < 6.2; if (S.stream.visible) { const y0 = S.src.position.y + .17, y1 = S.stackTop + .02; S.stream.scale.y = Math.max(.01, y0 - y1); S.stream.position.set(.0, (y0 + y1) / 2, 0); }
    // phase B: front descends 1.5..7s through layers
    const fr = BS.clamp((t - 1.5) / 5.5, 0, 1); S.front.visible = fr > 0 && fr < 1;
    if (S.front.visible && S.bands.length) {
      const yTop = S.stackTop, yBot = S.colY, yf = yTop - (yTop - yBot) * fr; S.front.scale.y = Math.max(.001, yTop - yf); S.front.position.y = (yTop + yf) / 2;
      let w = RAW; for (let i = 0; i < S.bands.length; i++) if (yf < S.bands[i].y0 && S.res.log[i]) w = S.res.log[i].w; S.front.material.color.copy(waterColor(w));
    }
    // phase C: drip & fill 6..10s
    S.drip.visible = t > 6.5 && t < 10.5; if (S.drip.visible) { const y0 = S.colY - .15, y1 = S.top + .02; S.drip.scale.y = y0 - y1; S.drip.position.y = (y0 + y1) / 2; S.drip.material.color.copy(waterColor(S.res.w)); }
    setOut(BS.clamp((t - 6.5) / 4, 0, 1));
    if (t > 10.5 && !P.done) { P.done = true; S.srcI.rotation.z = 0; S.src.position.set(.42, S.top, .1); S.dirty.scale.y = 1; S.pourBtn.disabled = false; afterPour(); }
  }
  function afterPour() {
    S.stream.visible = S.front.visible = S.drip.visible = false;
    const r = S.res; S.sumEl.innerHTML = `<div class="grid g3" style="gap:6px"><div class="kpi"><span>Сүзу уақыты</span><b>${r.time.toFixed(0)} мин</b></div><div class="kpi"><span>Құны</span><b>${Math.round(r.cost)} ₸</b></div><div class="kpi"><span>Қабат</span><b>${S.stack.filter(l => l.h > 0).length}</b></div></div>
      ${r.notes.length ? `<div class="note warn small" style="margin-top:8px">${r.notes.map(esc).join('<br>')}</div>` : `<div class="note ok small" style="margin-top:8px">Су сүзгіден өтті. Енді химиялық талдау жаса.</div>`}`;
    S.toS2.disabled = false; drawTests(); guideNext();
  }

  /* ---------- tests ---------- */
  function tubeColor(k, w) {
    if (k === 'tur') return waterColor(w);
    if (k === 'ph') { const sc2 = [0xe74c3c, 0xe67e22, 0xf1c40f, 0x2ecc71, 0x16a085, 0x2e86de, 0x8e44ad]; const i = BS.clamp(w.ph - 4, 0, 6); const a = Math.floor(i), b = Math.min(6, a + 1); return C(sc2[a]).lerp(C(sc2[b]), i - a); }
    if (k === 'no3') return C(0xfbf3f6).lerp(C(0xc2185b), BS.clamp(w.no3 / 100, 0, 1));
    if (k === 'org') return C(0x9b30d0).lerp(C(0xe8d9a8), BS.clamp((w.org - 2) / 10, 0, 1));
    return waterColor(w);
  }
  function doTest(k) {
    if (!S.res) return; const w = S.res.w; S.testsDone[k] = true; const t = S.tubes[k];
    t.userData.liquid.visible = true; t.userData.liquid.material.color.copy(tubeColor(k, w)); t.userData.liquid.material.opacity = k === 'tur' ? .55 + BS.clamp(w.tur / 60, 0, .4) : .85;
    drawTests(); if (Object.keys(S.testsDone).length === 5) S.toS3.disabled = false; guideNext();
  }
  function fmtV(k, v) { return k === 'ph' ? v.toFixed(1) : v; }
  function drawTests() {
    const w = S.res ? S.res.w : null;
    S.rgEl.innerHTML = Object.keys(RG).map(k => `<button data-t="${k}" class="${S.testsDone && S.testsDone[k] ? 'done' : ''}">${RG[k][0]}<br><span class="small mute" style="font-weight:500">${NORM[k][2]}</span></button>`).join('');
    S.tblEl.innerHTML = `<table class="bf-t"><tr><th>Көрсеткіш</th><th>Бастапқы</th><th>Сүзілген</th><th>ШРК (норма)</th><th></th></tr>${Object.keys(NORM).map(k => {
      const d = w && S.testsDone[k]; const ok = d && NORM[k][3](w[k]); const n = NORM[k][0];
      return `<tr><td>${NORM[k][2]}</td><td>${fmtV(k, RAW[k])}</td><td><b>${d ? fmtV(k, w[k]) + ' ' + NORM[k][1] : '—'}</b></td><td>${Array.isArray(n) ? n.join('–') : '≤ ' + n} ${NORM[k][1]}</td><td>${d ? (ok ? '<span class="bf-ok">✓</span>' : '<span class="bf-no">✗</span>') : ''}</td></tr>`;
    }).join('')}</table>`;
    const last = S.lastT; S.rgNote.innerHTML = last ? `${I('flask')} ${RG[last][1]}` : 'Реактивті таңдап, сынауықтағы түсті бақыла.';
  }
  function passCount() { return S.res ? Object.keys(NORM).filter(k => NORM[k][3](S.res.w[k])).length : 0; }
  function score() {
    const r = S.res; if (!r) return 0; const p = passCount();
    return Math.round(p / 5 * 60 + BS.clamp(2600 / Math.max(1, r.cost), 0, 1) * 15 + (r.time <= 15 ? 15 : r.time <= 20 ? 8 : 0) + Object.keys(S.testsDone).length / 5 * 10);
  }

  /* ---------- UI ---------- */
  const STEPS = ['1 · Сүзгіні құрастыру', '2 · Сүзу', '3 · Химиялық талдау', '4 · Бағалау'];
  function setStep(n) {
    S.step = n; S.stepsEl.innerHTML = STEPS.map((s, i) => `<i class="${i === n ? 'on' : i < n ? 'ok' : ''}">${s}</i>`).join('');
    S.cards.forEach(c => c.style.display = c.dataset.step.split(',').includes(String(n)) ? '' : 'none');
    const tx = [
      'Қабат қос, ↑↓ арқылы ретке келтір. Ірі бөлшек — жоғарыда.',
      '<b>«Лас суды құю»</b> бас да, түсін бақыла.',
      '5 реактивтің әрқайсысын бас — түсін нормамен салыстыр.',
      'Су нормаға сай ма? Болмаса — сүзгіні жетілдір.'][n];
    S.taskEl.innerHTML = `<h4>${I('target')} Тапсырма</h4><p class="small" style="margin:0">${tx}</p><span class="bs-hint bf-why"></span>`;
    if (n > 0 && BS.guide) BS.guide.say('biofilter_s' + n);
    if (n === 1) { drawStack3D(); S.toS2.disabled = true; S.sumEl.innerHTML = `<p class="small mute">Құны: <b>${Math.round(run(S.stack).cost)} ₸</b></p>`; }
    if (n === 2) drawTests();
    if (n === 3) drawEval();
    guideNext();
  }
  function guideNext() {
    if (!S.taskEl) return; const side = S.taskEl.closest('.lab-side'); const q = x => side.querySelector(x); const why = S.taskEl.querySelector('.bf-why'); let el = null, t = '';
    if (S.step === 0) { const tot = S.stack.reduce((a, l) => a + l.h, 0); if (!S.stack.length) { el = S.addEl; t = 'Алдымен кемінде бір қабат қос'; } else if (tot > 45) { el = S.stackEl; t = 'Биіктігі 45 см-ден аспасын — бір қабатты өшір'; } else el = q('[data-a=s1]'); }
    else if (S.step === 1) { if (S.toS2.disabled) { if (!S.pourBtn.disabled) { el = S.pourBtn; t = '«Талдауға» өту үшін алдымен суды құй'; } } else el = S.toS2; }
    else if (S.step === 2) { const n = Object.keys(S.testsDone || {}).length; if (n < 5) { el = S.rgEl.querySelector('button:not(.done)'); t = `Тағы ${5 - n} реактив сына`; } else el = S.toS3; }
    else el = q('[data-a=fin]');
    if (why) why.textContent = t; if (BS.goHi) BS.goHi(side, el);
  }
  function drawEval() {
    const p = passCount(); S.evalEl.innerHTML = `<div class="grid g3" style="gap:6px"><div class="kpi"><span>Нормаға сай</span><b style="color:${p === 5 ? 'var(--good)' : 'var(--e)'}">${p}/5</b></div><div class="kpi"><span>Құны</span><b>${Math.round(S.res.cost)} ₸</b></div><div class="kpi"><span>Уақыт</span><b>${S.res.time.toFixed(0)} мин</b></div></div>
      <div class="card folded" style="margin-top:8px;padding:10px"><div class="fold-h"><b class="small">${I('atom')} Химия: неге тазарады?</b></div><div class="fold-b small" style="margin-top:6px"> белсендірілген көмірдің кеуекті беті органикалық заттар мен иіс молекулаларын <b>адсорбциялайды</b>. Су өсімдіктері тамыры арқылы <b>нитраттарды (NO₃⁻) сіңіріп</b>, ақуыз синтезіне пайдаланады — бұл фиторемедиация. Құм мен мақта лайды механикалық ұстайды.</div></div>
      ${p < 5 ? `<div class="note warn small" style="margin-top:8px">Барлық көрсеткіш нормаға сай емес. Сүзгіні жетілдіріп көр.</div>` : ''}`;
  }
  function drawStackUI() {
    S.stackEl.innerHTML = S.stack.length ? S.stack.map((L, i) => `<div class="bf-l" data-i="${i}"><i style="background:#${C(LAY[L.k].col).getHexString()}"></i><span>${i + 1}. ${LAY[L.k].short}</span><span><button data-m="up">↑</button> <button data-m="dn">↓</button> <button data-m="rm">✕</button></span></div>`).join('') : '<p class="small mute">Әзірге бос. Төменнен қабат қос.</p>';
    S.stackEl.querySelectorAll('.bf-l').forEach(row => { const L = S.stack[+row.dataset.i]; const c = BS.ctl('Қалыңдығы', { min: 1, max: LAY[L.k].max, value: L.h, unit: 'см' }, v => { L.h = v; sumLine(); drawStack3D(); }); row.appendChild(c); });
    const used = new Set(S.stack.map(l => l.k)); S.addEl.innerHTML = Object.keys(LAY).filter(k => !used.has(k)).map(k => `<button data-k="${k}">+ ${LAY[k].short}</button>`).join('');
    sumLine(); drawStack3D();
  }
  function sumLine() { const r = run(S.stack); const tot = S.stack.reduce((a, l) => a + l.h, 0); S.sumLineEl.innerHTML = `Жалпы биіктігі: <b>${tot} см</b> / 45 · Құны: <b>${Math.round(r.cost)} ₸</b> · Сүзу: <b>~${r.time.toFixed(0)} мин</b>`; S.toS1.disabled = !S.stack.length || tot > 45; guideNext(); }

  function mount(r) {
    Object.keys(S).forEach(k => delete S[k]);
    if (!document.getElementById('bf-css')) { const s = document.createElement('style'); s.id = 'bf-css'; s.textContent = css; document.head.appendChild(s); }
    S.stack = [{ k: 'sand', h: 8 }, { k: 'gravel', h: 6 }]; S.testsDone = {};
    r.innerHTML = `<div class="lab-grid"><div class="lab-3d bf3"><div class="ov bl small" style="background:rgba(255,255,255,.88);padding:6px 10px;border-radius:10px;color:var(--ink2)">${I('eye')} Бағанды жақыннан көру үшін дөңгелекті айналдыр</div></div>
      <aside class="lab-side">
        <div class="card"><div class="steps"></div><div class="task bf-task" style="padding-left:10px"></div></div>
        <div class="card" data-step="0"><h4>${I('layers')} Сүзгі қабаттары (↓ су ағысы)</h4><div class="bf-stack"></div>
          <p class="small" style="margin:10px 0 6px">Қабат қосу:</p><div class="bf-add"></div><p class="small bf-sum" style="margin:10px 0 0"></p>
          <div class="row" style="margin-top:10px"><span class="sp"></span><button class="btn sm g" data-a="s1">${I('next')} Сүзуге</button></div></div>
        <div class="card" data-step="1"><h4>${I('drop')} Сүзу</h4><div class="row"><button class="btn" data-a="pour">${I('drop')} Лас суды құю</button><button class="btn ghost sm" data-a="b0">${I('back')} Қабаттар</button></div><div class="bf-res" style="margin-top:10px"></div>
          <div class="row" style="margin-top:10px"><span class="sp"></span><button class="btn sm g" data-a="s2" disabled>${I('next')} Талдауға</button></div></div>
        <div class="card" data-step="2"><h4>${I('flask')} Реактивтер</h4><div class="bf-rg"></div><p class="small mute bf-rgn" style="margin:8px 0 0"></p></div>
        <div class="card" data-step="2,3"><h4>${I('chart')} Нәтиже және ШРК</h4><div class="bf-tbl"></div>
          <div class="row" style="margin-top:10px"><span class="sp"></span><button class="btn sm g" data-a="s3" disabled data-step-only="2">${I('next')} Бағалау</button></div></div>
        <div class="card" data-step="3"><h4>${I('award')} Инженерлік бағалау</h4><div class="bf-eval"></div>
          <div class="row" style="margin-top:10px"><button class="btn ghost sm" data-a="b0">${I('refresh')} Сүзгіні жетілдіру</button><span class="sp"></span><button class="btn sm v" data-a="fin">${I('award')} Жобаны тапсыру</button></div></div>
      </aside></div>`;
    const side = r.querySelector('.lab-side');
    S.stepsEl = r.querySelector('.steps'); S.taskEl = r.querySelector('.bf-task'); S.cards = [...r.querySelectorAll('[data-step]')];
    S.stackEl = r.querySelector('.bf-stack'); S.addEl = r.querySelector('.bf-add'); S.sumLineEl = r.querySelector('.bf-sum'); S.toS1 = r.querySelector('[data-a=s1]');
    S.pourBtn = r.querySelector('[data-a=pour]'); S.sumEl = r.querySelector('.bf-res'); S.toS2 = r.querySelector('[data-a=s2]'); S.toS3 = r.querySelector('[data-a=s3]');
    S.rgEl = r.querySelector('.bf-rg'); S.rgNote = r.querySelector('.bf-rgn'); S.tblEl = r.querySelector('.bf-tbl'); S.evalEl = r.querySelector('.bf-eval');
    side.addEventListener('click', e => {
      const ad = e.target.closest('[data-k]'); if (ad) { S.stack.push({ k: ad.dataset.k, h: Math.min(6, LAY[ad.dataset.k].max) }); drawStackUI(); return; }
      const mv = e.target.closest('[data-m]'); if (mv) { const i = +mv.closest('.bf-l').dataset.i, m = mv.dataset.m; if (m === 'rm') S.stack.splice(i, 1); if (m === 'up' && i > 0) [S.stack[i - 1], S.stack[i]] = [S.stack[i], S.stack[i - 1]]; if (m === 'dn' && i < S.stack.length - 1) [S.stack[i + 1], S.stack[i]] = [S.stack[i], S.stack[i + 1]]; drawStackUI(); return; }
      const tb = e.target.closest('[data-t]'); if (tb) { S.lastT = tb.dataset.t; doTest(tb.dataset.t); return; }
      const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a;
      if (a === 's1') setStep(1); if (a === 's2') setStep(2); if (a === 's3') setStep(3);
      if (a === 'b0') { S.res = null; S.pour = null; setOut(0); Object.values(S.tubes).forEach(t => t.userData.liquid.visible = false); S.testsDone = {}; S.toS3.disabled = true; setStep(0); }
      if (a === 'pour') startPour();
      if (a === 'fin') { b.disabled = true; BS.labDone(side, 'biofilter', score(), `Нормаға сай көрсеткіштер: ${passCount()}/5. Құны ${Math.round(S.res.cost)} ₸, сүзу ${S.res.time.toFixed(0)} мин. Қабаттар: ${S.stack.filter(l => l.h > 0).map(l => LAY[l.k].short.toLowerCase()).join(' → ')}.`); }
    });
    build(r.querySelector('.bf3')); drawStackUI(); setStep(0);
    window.__bf = { S, step: setStep, run, pour: startPour, test: doTest, set: st2 => { S.stack = st2; drawStackUI(); }, cam: (p, t) => st.focus(p, t, true), score };
  }
  function unmount() { if (st) { st.dispose(); st = null; } delete window.__bf; }
  BS.lab.register('biofilter', { mount, unmount });
})();
