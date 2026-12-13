/* BIOSTEAM LAB — M: «Популяция және тұқым қуалау»
   Part 1: bacteria in a 3D petri dish — exponential vs logistic model, antibiotic, prediction, model fitting.
   Part 2: Mendel's peas — Punnett square builder, ratio prediction, 3D pods + stacked offspring, χ². */
(function () {
  const BS = window.BS, T = window.THREE, K3 = BS.K3, I = BS.icon, esc = BS.esc;
  const TMAX = 8, MAXI = 1600;
  const DATA = { g: 40, N0: 20, K: 2e4 }; // hidden "real lab" dataset (logistic)
  const css = `.pp-num{font-family:var(--fh);font-size:20px}
  .pp-grid{display:grid;gap:4px;margin:8px 0}.pp-grid div{min-height:40px;border-radius:10px;display:grid;place-items:center;font-weight:700;font-size:14px}
  .pp-h{background:#eef3f7;border:2px dashed #b8c8d6;color:var(--ink2);cursor:pointer}.pp-h.f{border-style:solid;border-color:#7c4ddb;background:#f1ecff;color:#5b3fd0}.pp-h.ok{border-color:#22a35a;background:#e8f8ee;color:#17803f}.pp-h.bad{border-color:#e04a4a;background:#fdeeee}
  .pp-c{background:#fff;border:1.5px solid var(--line2);cursor:pointer;user-select:none}.pp-c.ok{border-color:#22a35a;background:#eefaf2}.pp-c.bad{border-color:#e04a4a;background:#fdeeee}
  .pp-c .pe{width:12px;height:12px;border-radius:50%;display:inline-block;margin-left:5px;vertical-align:middle;box-shadow:inset -2px -2px 3px rgba(0,0,0,.25)}
  .pp-x{background:transparent!important;color:var(--mute);font-size:12px!important}
  .pp-tray{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0}.pp-chip{padding:7px 12px;border-radius:10px;background:linear-gradient(135deg,#9b6bf0,#5b3fd0);color:#fff;font-weight:700;cursor:grab;user-select:none;box-shadow:0 4px 10px rgba(91,63,208,.25)}.pp-chip.sel{outline:3px solid #ffb800}
  .pp-bars{display:flex;flex-direction:column;gap:6px;font-size:12.5px}.pp-bar{display:grid;grid-template-columns:96px 1fr 46px;gap:8px;align-items:center}.pp-bar .tr{position:relative;height:14px;background:#eef3f7;border-radius:8px}.pp-bar .tr i{position:absolute;left:0;top:0;bottom:0;border-radius:8px}.pp-bar .tr b{position:absolute;top:-3px;bottom:-3px;width:3px;background:#0d2238;border-radius:2px}
  .pp-pred{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}.pp-pred input{text-align:center}`;

  /* ---------- math ---------- */
  function simulate(p, model, Tm = TMAX) {
    const r = Math.LN2 / (p.g / 60); let N = p.N0; const pts = [[0, N]]; const dt = .005; let t = 0;
    for (let s = 1; s <= Tm / dt; s++) {
      t = s * dt; const kill = (p.dose > 0 && t >= p.ta) ? p.dose / 100 * 2.4 : 0;
      const grow = model === 'exp' ? r * N : r * N * (1 - N / p.K);
      N = Math.max(0, N + (grow - kill * N) * dt); if (N < .5) N = 0;
      if (s % 10 === 0) pts.push([+t.toFixed(3), N]);
    }
    return pts;
  }
  const fmtN = n => { if (n < 1e4) return Math.round(n).toLocaleString('ru-RU'); const e = Math.floor(Math.log10(n)); const m = n / Math.pow(10, e); const sup = String(e).split('').map(d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]).join(''); return m.toFixed(1).replace('.', ',') + '·10' + sup; };
  function parseN(s) {
    s = String(s).trim().replace(/\s/g, '').replace(/,/g, '.').replace(/[×x*·]/g, '*');
    let m = s.match(/^([\d.]+)\*10\^?(\d+)$/); if (m) return +m[1] * Math.pow(10, +m[2]);
    m = s.match(/^10\^(\d+)$/); if (m) return Math.pow(10, +m[1]);
    m = s.match(/^([\d.]+)e(\d+)$/i); if (m) return +m[1] * Math.pow(10, +m[2]);
    return /^[\d.]+$/.test(s) ? +s : NaN;
  }
  // data with deterministic log-normal noise
  const dataPts = (() => { const pts = simulate({ g: DATA.g, N0: DATA.N0, K: DATA.K, dose: 0, ta: 0 }, 'log'); const out = []; for (let t = 0; t <= TMAX + 1e-9; t += .5) { const p = pts.find(q => Math.abs(q[0] - t) < .026) || pts[pts.length - 1]; const nz = 1 + .09 * Math.sin(t * 12.9898 + 3.1) * Math.cos(t * 4.1); out.push([t, p[1] * nz]); } return out; })();

  // genetics
  const gam1 = g => { const a = g.slice(0, 2); return [a[0], a[1]]; }; // 'Aa' -> ['A','a']
  const gamDi = g => { const A = [g[0], g[1]], B = [g[2], g[3]]; return [A[0] + B[0], A[0] + B[1], A[1] + B[0], A[1] + B[1]]; };
  const sortPair = (x, y) => (x < y ? x + y : y + x); // uppercase sorts first: 'Aa'
  const combine = (g1, g2) => g1.length === 1 ? sortPair(g1, g2) : sortPair(g1[0], g2[0]) + sortPair(g1[1], g2[1]);
  const phen = (geno, trait) => { // -> {yellow, smooth, key}
    let y = true, s = true;
    if (trait === 'color') y = /A/.test(geno); else if (trait === 'shape') s = /B/.test(geno.replace(/A/g, '').replace(/a/g, '')) || /B/.test(geno); else { y = /A/.test(geno.slice(0, 2)); s = /B/.test(geno.slice(2)); }
    return { y, s, key: (y ? 'Y' : 'G') + (s ? 'S' : 'W') };
  };
  const PH = { YS: ['Сары, тегіс', '#f2c623'], YW: ['Сары, бұдыр', '#d9ab12'], GS: ['Жасыл, тегіс', '#6cbf3b'], GW: ['Жасыл, бұдыр', '#4e9a2a'] };

  let st = null, S = null;
  function mount(root) {
    if (!document.getElementById('pp-css')) { const s = document.createElement('style'); s.id = 'pp-css'; s.textContent = css; document.head.appendChild(s); }
    S = { part: 'bac', p: { g: 30, N0: 10, K: 1e5, dose: 0, ta: 4 }, model: 'log', logScale: false, pred: null, predScore: null, run: null, last: null, fit: false, fitScore: null,
      trait: 'color', p1: 'Aa', p2: 'Aa', di1: 'AaBb', di2: 'AaBb', slots: {}, cells: {}, gridScore: null, ratioScore: null, cross: null, nOff: 120, sel: null };
    root.innerHTML = `<div class="lab-grid"><div class="lab-3d"><div class="ov tl glass pp-ov" style="padding:10px 14px;min-width:200px"></div>
      <div class="ov tr"><div class="pp-partseg"></div></div><div class="ov bc row pp-bc"></div></div>
      <aside class="lab-side"><div class="card task"><h4>${I('target')} Тапсырма</h4><div class="steps pp-steps"></div><p class="small pp-tx"></p></div>
        <div class="pp-side"></div>
        <div class="card"><button class="btn g pp-fin" style="width:100%" disabled>${I('check')} Нәтижені тапсыру</button></div></aside></div>`;
    const q = s => root.querySelector(s), side = q('.lab-side');
    st = K3.stage(q('.lab-3d'), { cam: [0, 4.1, 3.7], target: [0, .3, 0], fov: 38, orbit: { minDist: 1.4, maxDist: 8 }, ground: { color: 0xe2eaf0, size: 30 }, shadowSize: 3.5, exposure: 1.05 });

    /* ---------- 3D: bacteria ---------- */
    const bac = new T.Group(); st.scene.add(bac);
    K3.mesh(new T.CylinderGeometry(1.75, 1.85, .14, 64), K3.mat(0x1c2a3a, { clearcoat: 1, roughness: .25 }), 0, .07, 0, bac);
    K3.mesh(new T.CylinderGeometry(1.5, 1.5, .02, 64), K3.emis(0xeaf6ff, .55), 0, .15, 0, bac); // light box
    K3.mesh(new T.TorusGeometry(1.62, .018, 10, 128), K3.emis(0x7c4ddb, 1.2), 0, .15, 0, bac).rotation.x = Math.PI / 2;
    const dish = K3.petri(1.2); dish.position.y = .18; bac.add(dish); dish.userData.lid.visible = false;
    dish.userData.agar.material.color.set(0xf1dc93); dish.userData.agar.material.opacity = .9;
    const R = 1.12;
    const cg = new T.CapsuleGeometry(.01, .026, 4, 8); cg.rotateZ(Math.PI / 2);
    const bm = new T.MeshPhysicalMaterial({ color: 0xffffff, roughness: .25, clearcoat: 1, clearcoatRoughness: .15, sheen: .5, sheenColor: new T.Color('#ffffff') });
    const bacI = new T.InstancedMesh(cg, bm, MAXI); bacI.count = 0; bacI.castShadow = false; bacI.position.y = .2; bac.add(bacI);
    const disk = K3.mesh(new T.CylinderGeometry(.09, .09, .008, 32), K3.mat(0xffffff, { roughness: .8 }), 0, .2, 0, bac); disk.visible = false;
    const halo = new T.Mesh(new T.RingGeometry(.1, .11, 64), new T.MeshBasicMaterial({ color: 0x7fe0ff, transparent: true, opacity: .35, side: T.DoubleSide })); halo.rotation.x = -Math.PI / 2; halo.position.y = .203; bac.add(halo); halo.visible = false;
    const cells = []; // {x,z,a,b(birth time),c:color}
    const M4 = new T.Matrix4(), qq = new T.Quaternion(), vv = new T.Vector3(), sc = new T.Vector3(), col = new T.Color(), up = new T.Vector3(0, 1, 0);
    const baseCols = ['#5a2fc4', '#1f5ad6', '#08889a', '#8a3fd8'].map(c => new T.Color(c));
    let simT = 0;
    function seedCells(n) { S.founders = []; for (let i = 0; i < Math.min(24, S.p.N0); i++) { const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * R * .85; S.founders.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, a: Math.random() * 6.28, c: baseCols[i % 4] }); } cells.length = 0; for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * R * .8; cells.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, a: Math.random() * 6.28, b: -9, c: baseCols[i % 4] }); } }
    function setVisible(V, now, kill) {
      V = Math.min(MAXI, Math.round(V));
      while (cells.length < V) {
        const F = S.founders || []; const par = (F.length && cells.length < F.length * 4) ? F[cells.length % F.length] : cells.length ? cells[Math.floor(Math.random() * cells.length)] : { x: 0, z: 0, a: 0, c: baseCols[0] };
        let x = par.x + Math.cos(par.a) * .03 + (Math.random() - .5) * .02, z = par.z + Math.sin(par.a) * .03 + (Math.random() - .5) * .02;
        const d = Math.hypot(x, z); if (d > R * .96) { x *= R * .96 / d; z *= R * .96 / d; }
        if (kill > 0 && Math.hypot(x, z) < S.zone) { const k = (S.zone + .02) / (Math.hypot(x, z) || 1); x *= k; z *= k; }
        cells.push({ x, z, a: par.a + (Math.random() - .5) * 1.4, b: now, c: par.c });
      }
      if (cells.length > V) cells.length = Math.max(0, V);
    }
    function drawCells(now, killF) {
      bacI.count = cells.length;
      cells.forEach((c, i) => {
        const age = BS.TEST ? 1 : BS.clamp((now - c.b) / .35, 0, 1); const s = .35 + .65 * age;
        vv.set(c.x, 0, c.z); qq.setFromAxisAngle(up, -c.a); sc.set(s * (1 + (1 - age) * .6), s, s); M4.compose(vv, qq, sc); bacI.setMatrixAt(i, M4);
        col.copy(c.c); if (killF > 0) col.lerp(new T.Color('#b9c2cc'), killF * .7); bacI.setColorAt(i, col);
      });
      bacI.instanceMatrix.needsUpdate = true; if (bacI.instanceColor) bacI.instanceColor.needsUpdate = true;
    }

    /* ---------- 3D: peas ---------- */
    const pea = new T.Group(); st.scene.add(pea); pea.visible = false;
    K3.mesh(K3.rb(3.2, .1, 1.9, .05), K3.mat(0xffffff, { clearcoat: 1, roughness: .2 }), 0, .05, -.1, pea);
    const peaG = new T.SphereGeometry(.042, 20, 14);
    const wrG = new T.SphereGeometry(.042, 28, 20); { const p = wrG.attributes.position; const v = new T.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = 1 - .13 * Math.abs(Math.sin(v.x * 140 + v.y * 60) * Math.cos(v.z * 120 - v.y * 40)); v.multiplyScalar(n); p.setXYZ(i, v.x, v.y, v.z); } wrG.computeVertexNormals(); }
    const pmat = c => new T.MeshPhysicalMaterial({ color: c, roughness: .3, clearcoat: 1, clearcoatRoughness: .2, sheen: .3 });
    const stacks = {}; Object.keys(PH).forEach((k, i) => { const m = new T.InstancedMesh(k[1] === 'S' ? peaG : wrG, pmat(PH[k][1]), 420); m.count = 0; m.castShadow = true; pea.add(m); stacks[k] = m; });
    const expRings = new T.Group(); pea.add(expRings);
    const pods = []; const podMat = K3.mat(0x5fae3a, { clearcoat: .8, roughness: .35, side: T.DoubleSide, sheen: .4 });
    const halfG = new T.SphereGeometry(1, 32, 12, 0, Math.PI); halfG.scale(.26, .075, .075);
    for (let i = 0; i < 8; i++) {
      const g = new T.Group(); g.position.set(-1.05 + (i % 4) * .7, .14, .55 + Math.floor(i / 4) * .32); g.rotation.y = (i % 2 ? .08 : -.08); pea.add(g);
      const hA = new T.Group(), hB = new T.Group(); hA.position.y = hB.position.y = -.06; g.add(hA, hB);
      const a = new T.Mesh(halfG, podMat); a.position.y = .06; a.castShadow = true; hA.add(a);
      const b = new T.Mesh(halfG, podMat); b.position.y = .06; b.rotation.x = Math.PI; b.castShadow = true; hB.add(b);
      const ps = []; for (let j = 0; j < 7; j++) { const m = new T.Mesh(peaG, pmat(PH.YS[1])); m.position.set(-.18 + j * .06, .06, 0); m.scale.setScalar(.95); g.add(m); m.visible = false; ps.push(m); }
      pods.push({ g, hA, hB, ps, open: 0 });
    }
    function layoutStacks(off, keys) {
      Object.values(stacks).forEach(m => m.count = 0); while (expRings.children.length) expRings.remove(expRings.children[0]);
      const counts = {}; keys.forEach(k => counts[k] = 0); off.forEach(o => counts[o.key]++);
      const x0 = -(keys.length - 1) * .31;
      keys.forEach((k, ci) => {
        const m = stacks[k]; let n = 0; const cx = x0 + ci * .62, cz = -.45;
        for (let i = 0; i < counts[k]; i++) { const L = Math.floor(i / 25), r = i % 25, gx = r % 5, gz = Math.floor(r / 5); vv.set(cx + (gx - 2) * .08 + (L % 2) * .02, .14 + L * .075, cz + (gz - 2) * .08); qq.setFromEuler(new T.Euler(i, i * 2, 0)); sc.set(1, 1, 1); M4.compose(vv, qq, sc); m.setMatrixAt(n++, M4); }
        m.count = n; m.instanceMatrix.needsUpdate = true;
        const exp = S.cross.exp[k] * off.length; const h = .14 + exp / 25 * .075; const ring = new T.Mesh(new T.TorusGeometry(.26, .011, 8, 48), K3.emis(0xe0458b, 1.4)); ring.rotation.x = Math.PI / 2; ring.position.set(cx, h, cz); expRings.add(ring);
        const lab = K3.textSprite(PH[k][0] + ': ' + counts[k], { h: .085, bg: 'rgba(255,255,255,.92)', color: '#0d2238' }); lab.position.set(cx, Math.max(h, .14 + Math.ceil(counts[k] / 25) * .075) + .16, cz); expRings.add(lab);
      });
      return counts;
    }

    /* ---------- side panels ---------- */
    const sideBox = q('.pp-side');
    function stepsUI() {
      const st5 = [['1 Болжам', S.pred != null], ['2 Тәжірибе', S.predScore != null], ['3 Модель', S.fitScore != null && S.fitScore >= 70], ['4 Пеннет торы', !!S.gridOk], ['5 Будандастыру', !!S.cross]];
      const cur = st5.findIndex(x => !x[1]);
      q('.pp-steps').innerHTML = st5.map(([t, ok], i) => `<i class="${ok ? 'ok' : i === cur ? 'on' : ''}">${ok ? '✓ ' : ''}${t}</i>`).join('');
      const TX = ['<b>1.</b> 8 сағаттан кейін бактерия саны қанша? Санды жаз.', '<b>2.</b> <b>«Іске қосу»</b> бас — болжамыңмен салыстыр.', '<b>3.</b> «Зертхана деректерін жүкте», модельді нүктелерге сәйкестендір (≥ 70%).', '<b>4.</b> Гаметаларды Пеннет торына қой → «Торды тексеру».', '<b>5.</b> Үлесті болжа → <b>«Будандастыру»</b>.'];
      q('.pp-tx').innerHTML = (cur < 0 ? 'Бәрі дайын! Нәтижені тапсыр.' : TX[cur]) + '<span class="bs-hint pp-why"></span>';
      q('.pp-fin').disabled = !(S.predScore != null && S.fitScore != null && S.fitScore >= 70 && S.gridOk && S.cross);
      let el = null, t = ''; const sb = x => sideBox.querySelector(x);
      if (cur < 0) el = q('.pp-fin');
      else if (cur < 3 && S.part !== 'bac') { el = q('.pp-partseg'); t = 'Алдымен «Бактериялар» бөлімін аяқта'; }
      else if (cur >= 3 && S.part === 'bac') { el = q('.pp-partseg'); t = 'Енді «Мендель бұршағы» бөліміне өт'; }
      else if (cur === 0) el = sb('.pp-pin') && sb('.pp-pin').parentElement;
      else if (cur === 1) el = sb('.pp-run');
      else if (cur === 2) { el = S.fit ? sb('.pp-ctl') : sb('.pp-fitb'); if (S.fit && S.fitScore != null) t = `Сәйкестік ${Math.round(S.fitScore)}% — 70%-дан асыр`; }
      else if (cur === 3) el = Object.keys(S.slots || {}).length < 4 ? sb('.pp-tray') : sb('.pp-chk');
      else el = sb('.pp-cross');
      if (q('.pp-fin').disabled && !t && cur >= 0) t = `«Тапсыру» үшін ${5 - st5.filter(x => x[1]).length} қадам қалды`;
      q('.pp-why').textContent = t; if (BS.goHi) BS.goHi(root, el);
    }
    function partSeg() { const el = q('.pp-partseg'); el.innerHTML = ''; el.appendChild(BS.seg([['bac', 'Бактериялар'], ['pea', 'Мендель бұршағы']], S.part, v => { S.part = v; showPart(); })); }
    function showPart() {
      bac.visible = S.part === 'bac'; pea.visible = S.part === 'pea';
      if (S.part === 'bac') { st.focus([0, 4.1, 3.7], [0, .1, 0]); bacSide(); } else { st.focus([0, 2.7, 4.0], [0, .3, -.1]); peaSide(); }
      stepsUI(); overlay();
    }
    function overlay() {
      const ov = q('.pp-ov'), bc = q('.pp-bc');
      if (S.part === 'bac') {
        const pts = S.run ? S.run.shown : (S.last || [[0, S.p.N0]]); const cur = pts[pts.length - 1]; const t = cur[0], N = cur[1];
        const r = Math.LN2 / (S.p.g / 60); let phase = 'Лаг/бастапқы'; if (S.p.dose > 0 && t >= S.p.ta) phase = 'Антибиотик әсері'; else if (S.model === 'log' && N > S.p.K * .85) phase = 'Стационар фаза'; else if (N > S.p.N0 * 4) phase = 'Лог (өсу) фазасы';
        ov.innerHTML = `<div class="small mute">Уақыт</div><div class="pp-num">${t.toFixed(1)} сағ</div><div class="small mute" style="margin-top:4px">Бактерия саны N</div><div class="pp-num">${fmtN(N)}</div><div class="small">Ұрпақ: ${(t * 60 / S.p.g).toFixed(1)} · r = ${r.toFixed(2)} /сағ</div><div class="chip ${phase.startsWith('Анти') ? 'a' : 'm'}" style="margin-top:6px">${phase}</div>`;
        bc.innerHTML = '';
      } else {
        const c = S.cross; ov.innerHTML = c ? `<div class="small mute">Ұрпақ саны</div><div class="pp-num">${c.off.length}</div><div class="small">χ² = ${c.chi.toFixed(2)} (шекті мән ${c.crit})</div><div class="chip ${c.chi < c.crit ? 'leaf' : 'a'}" style="margin-top:6px">${c.chi < c.crit ? 'Мендель заңына сәйкес' : 'Ауытқу үлкен'}</div>` : `<div class="small mute">Мендель тәжірибесі</div><div class="pp-num">${S.trait === 'di' ? S.di1 + ' × ' + S.di2 : S.p1 + ' × ' + S.p2}</div><div class="small">Будандастыруды күтуде…</div>`;
        bc.innerHTML = '';
      }
    }

    /* bacteria side */
    let chartCv = null;
    function bacSide() {
      sideBox.innerHTML = `<div class="card"><h4>${I('gear')} Параметрлер</h4><div class="pp-ctl"></div></div>
        <div class="card"><h4>${I('bulb')} Болжам</h4><p class="small mute" style="margin:0 0 6px">Мысалы: 50000 немесе 5·10^4</p>
          <div class="row"><input class="inp pp-pin" style="flex:1" placeholder="N (8 сағ)" value="${S.pred != null ? S.pred : ''}"><button class="btn sm pp-run">${I('play')} Іске қосу</button></div><div class="pp-pres small" style="margin-top:8px"></div></div>
        <div class="card"><div class="row"><h4 style="margin:0">${I('chart')} N(t) графигі</h4><span class="sp"></span><label class="small row" style="gap:4px;cursor:pointer"><input type="checkbox" class="pp-log" ${S.logScale ? 'checked' : ''}> lg шкала</label></div><canvas class="chart pp-ch" style="margin-top:8px"></canvas>
          <div class="row" style="margin-top:8px"><button class="btn ${S.fit ? 'v' : 'ghost'} sm pp-fitb">${I('target')} ${S.fit ? 'Модель сәйкестендіру: қосулы' : 'Зертхана деректерін жүктеу'}</button></div><div class="pp-fitr small" style="margin-top:6px"></div></div>`;
      const c = sideBox.querySelector('.pp-ctl');
      c.append(BS.h('<label class="f" style="margin-top:0">Модель</label>'), BS.seg([['exp', 'Экспоненциалды'], ['log', 'Логистикалық']], S.model, v => { S.model = v; changed(); }));
      c.append(BS.ctl('Ұрпақ уақыты g', { min: 20, max: 120, step: 5, value: S.p.g, unit: 'мин' }, v => { S.p.g = v; changed(); }));
      c.append(BS.ctl('Бастапқы саны N₀', { min: 1, max: 100, value: S.p.N0 }, v => { S.p.N0 = v; changed(); }));
      c.append(BS.ctl('Орта сыйымдылығы K', { min: 3, max: 6, step: .1, value: Math.log10(S.p.K), fmt: v => fmtN(Math.pow(10, v)) }, v => { S.p.K = Math.pow(10, v); changed(); }));
      c.append(BS.ctl('Антибиотик дозасы', { min: 0, max: 100, step: 5, value: S.p.dose, unit: '%' }, v => { S.p.dose = v; changed(); }));
      c.append(BS.ctl('Антибиотик қосу уақыты', { min: 0, max: 8, step: .5, value: S.p.ta, unit: 'сағ' }, v => { S.p.ta = v; changed(); }));
      chartCv = sideBox.querySelector('.pp-ch');
      sideBox.querySelector('.pp-log').onchange = e => { S.logScale = e.target.checked; chart(); };
      sideBox.querySelector('.pp-run').onclick = runSim;
      sideBox.querySelector('.pp-fitb').onclick = () => { S.fit = !S.fit; if (S.fit) { S.p.dose = 0; BS.guide.say('population_s1'); } bacSide(); changed(); stepsUI(); };
      if (S.lastRes) sideBox.querySelector('.pp-pres').innerHTML = S.lastRes;
      chart(); fitUI();
    }
    function changed() { if (S.run) return; S.last = null; if (!S.fit) { seedCells(Math.min(MAXI, S.p.N0)); drawCells(simT, 0); } else fitUI(); chart(); overlay(); }
    function fitErr() { const m = simulate(Object.assign({}, S.p, { dose: 0 }), S.model); let s = 0; dataPts.forEach(([t, n]) => { const p = m.find(q => Math.abs(q[0] - t) < .026) || m[m.length - 1]; s += (Math.log10(Math.max(1, p[1])) - Math.log10(n)) ** 2; }); return Math.sqrt(s / dataPts.length); }
    function fitUI() {
      const box = sideBox.querySelector('.pp-fitr'); if (!box) return; if (!S.fit) { box.innerHTML = ''; return; }
      const e = fitErr(); const fs = Math.round(BS.clamp(100 - e * 120, 0, 100)); const ok = fs >= 85 && S.model === 'log';
      if (S.fitScore == null || (ok && fs > S.fitScore) || (!ok && S.fitScore < 70 && fs > S.fitScore)) S.fitScore = ok ? fs : Math.min(69, fs);
      box.innerHTML = `Сәйкестік: <b>${fs}%</b> <div class="meter" style="margin:4px 0"><i style="width:${fs}%;background:${ok ? 'linear-gradient(90deg,#22a35a,#7fd18b)' : 'linear-gradient(90deg,#f08a24,#ffb45e)'}"></i></div>${ok ? '<span style="color:var(--good);font-weight:600">✓ Логистикалық модель деректерді жақсы сипаттайды: ресурс шектеулі, сондықтан өсу K-ға жеткенде тоқтайды.</span>' : S.model === 'exp' && fs > 40 ? 'Бастапқы бөлігі сәйкес, бірақ соңында деректер тоқтап қалған. Қай модель шектеуді ескереді?' : 'Модель мен параметрлерді өзгертіп, қисықты нүктелерге жақындат.'}`;
      stepsUI();
    }
    function chart() {
      if (!chartCv) return; const L = v => S.logScale ? Math.log10(Math.max(1, v)) : v; const ser = [];
      const mine = S.run ? S.run.shown : S.last;
      if (S.fit) {
        const m = simulate(Object.assign({}, S.p, { dose: 0 }), S.model); ser.push({ data: m.map(p => [p[0], L(p[1])]), color: '#7c4ddb', label: 'Модель' });
        ser.push({ data: dataPts.map(p => [p[0], L(p[1])]), color: '#e0458b', label: 'Зертхана деректері', dots: true, width: .01 });
      } else {
        if (mine) ser.push({ data: mine.map(p => [p[0], L(p[1])]), color: '#7c4ddb', label: 'N(t)', fill: true });
        if (S.pred != null) ser.push({ data: [[TMAX, L(S.pred)]], color: '#f08a24', label: 'Болжам', dots: true });
      }
      const marks = (!S.fit && S.p.dose > 0) ? [{ x: S.p.ta, label: 'Антибиотик' }] : [];
      BS.chart(chartCv, { series: ser, xMax: TMAX, xLabel: 'сағ', yLabel: S.logScale ? 'lg N' : 'N', marks, yMin: 0 });
    }
    function runSim() {
      const inp = sideBox.querySelector('.pp-pin'); const v = parseN(inp.value);
      if (!(v >= 0) || isNaN(v)) { BS.toast('Алдымен болжамыңды сан түрінде жаз (мысалы 50000).'); inp.focus(); return; }
      if (S.fit) { S.fit = false; bacSide(); }
      S.pred = v; const pts = simulate(S.p, S.model); S.run = { pts, i: 0, shown: [pts[0]] }; S.unit = Math.max(1, Math.max(...pts.map(p => p[1])) / MAXI);
      seedCells(Math.min(MAXI, Math.max(1, Math.round(S.p.N0 / S.unit)))); S.zone = 0; disk.visible = halo.visible = false;
      sideBox.querySelector('.pp-run').disabled = true; stepsUI();
      if (BS.TEST) { S.run.i = pts.length - 1; S.run.shown = pts.slice(); finishRun(); }
    }
    function finishRun() {
      const pts = S.run.pts; const N = pts[pts.length - 1][1]; S.last = pts; const now = simT;
      if (S.p.dose > 0) { disk.visible = halo.visible = true; S.zone = .12 + S.p.dose / 100 * .45; halo.scale.setScalar(S.zone / .1); for (let i = cells.length - 1; i >= 0; i--) if (Math.hypot(cells[i].x, cells[i].z) < S.zone) cells.splice(i, 1); }
      setVisible(N / S.unit, now, S.p.dose); drawCells(now, S.p.dose > 0 ? S.p.dose / 100 : 0); S.run = null;
      const err = Math.abs(Math.log10(Math.max(1, S.pred)) - Math.log10(Math.max(1, N))); const sc = Math.round(BS.clamp(100 - err * 50, 0, 100));
      const first = S.predScore == null; if (first) S.predScore = sc;
      S.lastRes = `<div class="note ${sc >= 70 ? 'ok' : 'warn'}">Болжам: <b>${fmtN(S.pred)}</b> · Нақты: <b>${fmtN(N)}</b><br>Айырма: ${err.toFixed(2)} рет 10-ға (lg) → болжам дәлдігі <b>${sc}%</b>${first ? '' : ' <span class="mute">(ұпайға алғашқы болжам есептеледі)</span>'}</div>`;
      const b = sideBox.querySelector('.pp-run'); if (b) b.disabled = false; const pr = sideBox.querySelector('.pp-pres'); if (pr) pr.innerHTML = S.lastRes;
      chart(); overlay(); stepsUI();
    }

    /* peas side */
    function peaSide() {
      const di = S.trait === 'di';
      sideBox.innerHTML = `<div class="card"><h4>${I('dna')} Ата-аналар</h4>
        <div class="pp-tr"></div><div class="row" style="margin-top:8px;gap:14px"><div><label class="f">♀ Аналық</label><div class="pp-p1"></div></div><div><label class="f">♂ Аталық</label><div class="pp-p2"></div></div></div>
        <p class="small mute" style="margin:8px 0 0">A — сары (доминантты), a — жасыл; B — тегіс, b — бұдыр.</p></div>
        <div class="card"><h4>${I('layers')} Пеннет торы</h4><p class="small mute" style="margin:0">Гаметаны тордың шетіне сүйре.${di ? '' : ' Сосын ұяшықты басып, генотипті таңда.'}</p>
          <div class="small" style="margin-top:6px"><b>Гаметалар:</b></div><div class="pp-tray"></div><div class="pp-grid"></div>
          <div class="row"><button class="btn sm pp-chk">${I('check')} Торды тексеру</button><button class="btn ghost sm pp-clr">${I('refresh')} Тазалау</button></div><div class="pp-gres small" style="margin-top:6px"></div></div>
        <div class="card"><h4>${I('bulb')} Болжам және будандастыру</h4><p class="small mute" style="margin:0 0 6px">Ұрпақтағы фенотип үлесін (%) болжа:</p><div class="pp-pred"></div>
          ${BS.ctl('Ұрпақ саны', { min: 20, max: 400, step: 10, value: S.nOff }, v => S.nOff = v).outerHTML}
          <button class="btn g sm pp-cross" style="margin-top:4px">${I('sprout')} Будандастыру</button><div class="pp-bars" style="margin-top:10px"></div></div>`;
      sideBox.querySelector('.pp-tr').appendChild(BS.seg([['color', 'Түсі (A/a)'], ['shape', 'Пішіні (B/b)'], ['di', 'Екі белгі']], S.trait, v => { S.trait = v; S.slots = {}; S.cells = {}; S.cross = null; clearPeas(); peaSide(); overlay(); }));
      const opts = di ? [['AaBb', 'AaBb'], ['AABb', 'AABb'], ['Aabb', 'Aabb'], ['aabb', 'aabb'], ['AABB', 'AABB']] : (S.trait === 'color' ? [['AA', 'AA'], ['Aa', 'Aa'], ['aa', 'aa']] : [['BB', 'BB'], ['Bb', 'Bb'], ['bb', 'bb']]);
      if (!di) { if (S.trait === 'shape') { S.p1 = S.p1.replace(/A/g, 'B').replace(/a/g, 'b'); S.p2 = S.p2.replace(/A/g, 'B').replace(/a/g, 'b'); } else { S.p1 = S.p1.replace(/B/g, 'A').replace(/b/g, 'a'); S.p2 = S.p2.replace(/B/g, 'A').replace(/b/g, 'a'); } }
      const reset = () => { S.slots = {}; S.cells = {}; S.gridOk = false; S.gTries = 0; grid(); };
      sideBox.querySelector('.pp-p1').appendChild(BS.seg(opts, di ? S.di1 : S.p1, v => { if (di) S.di1 = v; else S.p1 = v; reset(); overlay(); }));
      sideBox.querySelector('.pp-p2').appendChild(BS.seg(opts, di ? S.di2 : S.p2, v => { if (di) S.di2 = v; else S.p2 = v; reset(); overlay(); }));
      // ctl via outerHTML lost its handler: rebind
      const nctl = sideBox.querySelector('.pp-pred').parentElement.querySelector('.ctl'); const nc = BS.ctl('Ұрпақ саны', { min: 20, max: 400, step: 10, value: S.nOff }, v => S.nOff = v); nctl.replaceWith(nc);
      sideBox.querySelector('.pp-chk').onclick = checkGrid; sideBox.querySelector('.pp-clr').onclick = reset; sideBox.querySelector('.pp-cross').onclick = doCross;
      grid(); predUI(); bars();
    }
    const parents = () => S.trait === 'di' ? [S.di1, S.di2] : [S.p1, S.p2];
    const gams = g => S.trait === 'di' ? gamDi(g) : gam1(g);
    function phenKeys() { return S.trait === 'color' ? ['YS', 'GS'] : S.trait === 'shape' ? ['YS', 'YW'] : ['YS', 'YW', 'GS', 'GW']; }
    function expected() { const [a, b] = parents(); const ex = {}; phenKeys().forEach(k => ex[k] = 0); const ga = gams(a), gb = gams(b); ga.forEach(x => gb.forEach(y => { ex[phen(combine(x, y), S.trait).key] += 1 / (ga.length * gb.length); })); return ex; }
    function grid() {
      const di = S.trait === 'di', n = di ? 4 : 2; const [a, b] = parents(); const L = S.trait === 'shape' ? ['B', 'b'] : ['A', 'a'];
      const tray = sideBox.querySelector('.pp-tray'); const chips = di ? ['AB', 'Ab', 'aB', 'ab'] : L;
      tray.innerHTML = chips.map(c => `<span class="pp-chip ${S.sel === c ? 'sel' : ''}" draggable="true" data-g="${c}">${c}</span>`).join('');
      tray.querySelectorAll('.pp-chip').forEach(ch => { ch.ondragstart = e => { e.dataTransfer.setData('text', ch.dataset.g); }; ch.onclick = () => { S.sel = S.sel === ch.dataset.g ? null : ch.dataset.g; grid(); }; });
      const g = sideBox.querySelector('.pp-grid'); g.style.gridTemplateColumns = `46px repeat(${n},1fr)`;
      let h = `<div class="pp-x">♀ \\ ♂</div>`;
      for (let j = 0; j < n; j++) h += `<div class="pp-h ${S.slots['c' + j] ? 'f' : ''}" data-s="c${j}">${S.slots['c' + j] || '?'}</div>`;
      for (let i = 0; i < n; i++) {
        h += `<div class="pp-h ${S.slots['r' + i] ? 'f' : ''}" data-s="r${i}">${S.slots['r' + i] || '?'}</div>`;
        for (let j = 0; j < n; j++) {
          let v = S.cells[i + '_' + j] || ''; if (di && S.slots['r' + i] && S.slots['c' + j]) v = combine(S.slots['r' + i], S.slots['c' + j]);
          const p = v ? phen(v, S.trait) : null;
          h += `<div class="pp-c" data-c="${i}_${j}" style="${di ? 'font-size:11.5px' : ''}">${v || '·'}${p ? `<span class="pe" style="background:${PH[p.key][1]}"></span>` : ''}</div>`;
        }
      }
      g.innerHTML = h;
      g.querySelectorAll('.pp-h').forEach(el => {
        el.ondragover = e => e.preventDefault(); el.ondrop = e => { e.preventDefault(); S.slots[el.dataset.s] = e.dataTransfer.getData('text'); S.gridChecked = false; grid(); };
        el.onclick = () => { if (S.sel) { S.slots[el.dataset.s] = S.sel; S.gridChecked = false; grid(); } else if (S.slots[el.dataset.s]) { delete S.slots[el.dataset.s]; grid(); } };
      });
      if (!di) g.querySelectorAll('.pp-c').forEach(el => el.onclick = () => { const cyc = [L[0] + L[0], L[0] + L[1], L[1] + L[1], '']; const k = el.dataset.c; const cur = S.cells[k] || ''; S.cells[k] = cyc[(cyc.indexOf(cur) + 1) % cyc.length]; grid(); });
    }
    function checkGrid() {
      const di = S.trait === 'di', n = di ? 4 : 2; const [a, b] = parents(); const g = sideBox.querySelector('.pp-grid');
      const same = (arr, want) => arr.slice().sort().join() === want.slice().sort().join();
      const rows = [...Array(n)].map((_, i) => S.slots['r' + i]), colsA = [...Array(n)].map((_, j) => S.slots['c' + j]);
      const rOk = rows.every(Boolean) && same(rows, gams(a)), cOk = colsA.every(Boolean) && same(colsA, gams(b));
      g.querySelectorAll('.pp-h').forEach(el => el.classList.add(el.dataset.s[0] === 'r' ? (rOk ? 'ok' : 'bad') : (cOk ? 'ok' : 'bad')));
      let good = 0, tot = 0;
      if (!di) { for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { tot++; const want = rows[i] && colsA[j] ? combine(rows[i], colsA[j]) : '#'; const ok = S.cells[i + '_' + j] === want; if (ok) good++; const el = g.querySelector(`[data-c="${i}_${j}"]`); el.classList.add(ok ? 'ok' : 'bad'); } }
      const sc = Math.round(((rOk ? 1 : 0) + (cOk ? 1 : 0)) / 2 * (di ? 100 : 40) + (di ? 0 : good / tot * 60));
      const res = sideBox.querySelector('.pp-gres');
      res.innerHTML = rOk && cOk && (di || good === tot) ? `<span style="color:var(--good);font-weight:600">✓ Тор дұрыс толтырылды! Енді фенотип үлесін болжа.</span>` : `<span style="color:var(--bad)">${!rOk || !cOk ? 'Гаметаларды тексер: әр гаметада әр геннің тек бір аллелі болады. ' : ''}${!di && good < tot ? `Ұяшықтар: ${good}/${tot} дұрыс.` : ''}</span>`;
      S.gTries = (S.gTries || 0) + 1; const okAll = rOk && cOk && (di || good === tot);
      const val = Math.max(30, sc - (S.gTries - 1) * 10); S.gridScore = Math.max(S.gridScore || 0, okAll ? Math.max(60, val) : Math.min(val, 59));
      if (okAll) { S.gridOk = true; BS.guide.say('population_s2'); }
      stepsUI();
    }
    function predUI() {
      const ks = phenKeys(); const box = sideBox.querySelector('.pp-pred'); box.style.gridTemplateColumns = `repeat(${ks.length},1fr)`;
      box.innerHTML = ks.map(k => `<div><div class="small" style="font-size:11px;color:${PH[k][1]};font-weight:700">${PH[k][0]}</div><input class="inp" type="number" min="0" max="100" data-k="${k}" placeholder="%"></div>`).join('');
    }
    function clearPeas() { Object.values(stacks).forEach(m => m.count = 0); while (expRings.children.length) expRings.remove(expRings.children[0]); pods.forEach(p => { p.open = 0; p.target = 0; p.ps.forEach(m => m.visible = false); }); }
    function doCross() {
      const ks = phenKeys(); const pred = {}; let sum = 0; let empty = false;
      sideBox.querySelectorAll('.pp-pred input').forEach(i => { const v = parseFloat(i.value); if (isNaN(v)) empty = true; pred[i.dataset.k] = v || 0; sum += v || 0; });
      if (empty) { BS.toast('Алдымен әр фенотиптің үлесін (%) болжап жаз.'); return; }
      if (!S.gridOk) { BS.toast('Алдымен Пеннет торын дұрыс толтырып, тексер.'); return; }
      const ex = expected(); let tv = 0; ks.forEach(k => tv += Math.abs(pred[k] / (sum || 1) - ex[k])); tv /= 2;
      const rs = Math.round(BS.clamp(100 - tv * 200, 0, 100)); if (S.ratioScore == null) S.ratioScore = rs;
      const [a, b] = parents(); const ga = gams(a), gb = gams(b); const off = [];
      for (let i = 0; i < S.nOff; i++) { const geno = combine(ga[Math.floor(Math.random() * ga.length)], gb[Math.floor(Math.random() * gb.length)]); off.push(Object.assign({ geno }, phen(geno, S.trait))); }
      let chi = 0; ks.forEach(k => { const e = ex[k] * off.length; const o = off.filter(x => x.key === k).length; if (e > 0) chi += (o - e) ** 2 / e; });
      const df = ks.filter(k => ex[k] > 0).length - 1; const crit = [0, 3.84, 5.99, 7.81][Math.max(1, df)] || 3.84;
      S.cross = { off, exp: ex, chi: df > 0 ? chi : 0, crit, pred, sum };
      layoutStacks(off, ks);
      pods.forEach((p, i) => { p.open = BS.TEST ? 1 : 0; p.target = 1; p.ps.forEach((m, j) => { const o = off[i * 7 + j]; m.visible = !!o; if (o) { m.geometry = o.s ? peaG : wrG; m.material = m.material.clone(); m.material.color.set(PH[o.key][1]); } }); });
      bars(); overlay(); stepsUI(); BS.guide.say('population_s3');
    }
    function bars() {
      const box = sideBox.querySelector('.pp-bars'); if (!box) return; const c = S.cross; if (!c) { box.innerHTML = ''; return; }
      const n = c.off.length;
      box.innerHTML = phenKeys().map(k => { const o = c.off.filter(x => x.key === k).length; const ef = c.exp[k], of = o / n, pf = (c.pred[k] || 0) / (c.sum || 1);
        return `<div class="pp-bar"><span style="color:${PH[k][1]};font-weight:700">${PH[k][0]}</span><div class="tr"><i style="width:${of * 100}%;background:${PH[k][1]}"></i><b style="left:${ef * 100}%" title="Күтілетін"></b><b style="left:${pf * 100}%;background:#f08a24" title="Болжам"></b></div><span>${o}</span></div>`; }).join('')
        + `<div class="small mute">Қара сызық — күтілетін үлес (Мендель), қызғылт сары — сенің болжамың. Болжам дәлдігі: <b>${S.ratioScore}%</b>.<br>χ² = ${c.chi.toFixed(2)} ${c.chi < c.crit ? '&lt;' : '≥'} ${c.crit}: ${c.chi < c.crit ? 'бақыланған нәтиже Мендель заңына сәйкес, ауытқу — кездейсоқ.' : 'ауытқу үлкен — ұрпақ санын көбейтіп, қайталап көр.'}</div>`;
    }

    q('.pp-fin').onclick = () => {
      q('.pp-fin').disabled = true;
      const sc = Math.round(.3 * S.predScore + .3 * S.fitScore + .25 * S.gridScore + .15 * (S.ratioScore || 0));
      BS.labDone(side, 'population', sc, `Болжам дәлдігі ${S.predScore}%, модель сәйкестігі ${S.fitScore}%, Пеннет торы ${S.gridScore}%, фенотип болжамы ${S.ratioScore || 0}%. Математика тірі жүйенің болашағын болжауға көмектеседі.`);
    };

    /* ---------- frame ---------- */
    st.onFrame((dt, t) => {
      simT = t;
      if (S.part === 'bac' && S.run) {
        const r = S.run; const steps = Math.max(1, Math.round(r.pts.length * dt / 5)); r.i = Math.min(r.pts.length - 1, r.i + steps); r.shown = r.pts.slice(0, r.i + 1);
        const cur = r.pts[r.i]; const kill = S.p.dose > 0 && cur[0] >= S.p.ta;
        if (kill) { disk.visible = halo.visible = true; S.zone = Math.min(.12 + S.p.dose / 100 * .45, S.zone + dt * .2 + .001); halo.scale.setScalar(S.zone / .1); }
        setVisible(cur[1] / S.unit, t, kill ? 1 : 0);
        if (kill) cells.forEach((c, i) => { if (Math.hypot(c.x, c.z) < S.zone && Math.random() < .2) { cells.splice(i, 1); } });
        drawCells(t, kill ? S.p.dose / 100 * Math.min(1, (cur[0] - S.p.ta) / 2) : 0);
        chart(); overlay();
        if (r.i >= r.pts.length - 1) finishRun();
      } else if (S.part === 'bac' && cells.length && !BS.TEST) drawCells(t, S.last && S.p.dose > 0 ? S.p.dose / 100 : 0);
      if (S.part === 'pea') pods.forEach((p, i) => { if (p.target) p.open = Math.min(1, p.open + dt * (.8 + i * .05)); const a = p.open * .95; p.hA.rotation.x = a; p.hB.rotation.x = -a; });
    });

    partSeg(); seedCells(S.p.N0); drawCells(0, 0); showPart();
    window.__pop = {
      S,
      run: (pred) => { const i = root.querySelector('.pp-pin'); i.value = pred; runSim(); return S.predScore; },
      fit: () => { S.fit = true; S.model = 'log'; S.p.g = 40; S.p.K = 2e4; S.p.N0 = 20; S.p.dose = 0; bacSide(); changed(); return S.fitScore; },
      part: p => { S.part = p; partSeg(); showPart(); return p; },
      pun: () => { S.slots = { r0: S.p1[0], r1: S.p1[1], c0: S.p2[0], c1: S.p2[1] }; const L = ['A', 'a']; for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) S.cells[i + '_' + j] = combine(S.slots['r' + i], S.slots['c' + j]); grid(); checkGrid(); return S.gridScore; },
      cross: () => { const ins = root.querySelectorAll('.pp-pred input'); ins[0].value = 75; ins[1].value = 25; doCross(); return S.cross.chi.toFixed(2); }
    };
  }
  function unmount() { if (st) { st.dispose(); st = null; } S = null; delete window.__pop; }
  BS.lab.register('population', { mount, unmount });
})();
