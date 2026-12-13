/* BIOSTEAM LAB — «Эволюция уақыт спиралі»: 3D spiral timeline, event ordering, natural-selection (peppered moth) simulator */
(function () {
  const BS = window.BS, T = window.THREE, K3 = BS.K3, I = BS.icon, esc = BS.esc;
  if (!document.getElementById('evo-css')) document.head.appendChild(BS.h(`<style id="evo-css">
    .evo-tray{display:flex;flex-direction:column;gap:7px}
    .evo-card{padding:9px 12px;border-radius:12px;background:#fff;border:1.5px solid var(--line2);font-size:13px;font-weight:600;cursor:grab;user-select:none;touch-action:none;display:flex;gap:8px;align-items:center}
    .evo-card::before{content:"";width:8px;height:8px;border-radius:50%;background:var(--m);flex:none}
    .evo-ghost{position:fixed;z-index:100;pointer-events:none;transform:translate(-50%,-50%);box-shadow:var(--sh2)}
    .evo-era{display:flex;gap:6px;flex-wrap:wrap}
    .evo-era button{border:0;border-radius:10px;padding:6px 10px;font:600 12px var(--fb);color:#fff;cursor:pointer}
    .tag3d.evo-ok{background:#1f9d55} .tag3d.evo-bad{background:#e04a4a} .tag3d.evo-slot{background:rgba(124,77,219,.92)}
  </style>`));

  const ERAS = [
    ['Катархей', 4600, 4000, '#a8402a', 0, .1, 'Жер жаңа пайда болды: жанартаулар, метеориттер, алғашқы мұхит. Тіршілік әлі жоқ.'],
    ['Архей', 4000, 2500, '#d3652f', .1, .3, 'Алғашқы прокариоттар мен цианобактериялар. Строматолиттер — тіршіліктің ең көне іздері.'],
    ['Протерозой', 2500, 541, '#d9a12b', .3, .5, 'Оттек революциясы, эукариоттар мен алғашқы көпжасушалылар пайда болды.'],
    ['Палеозой', 541, 252, '#23a06b', .5, .72, 'Кембрий жарылысы, балықтар, өсімдіктер мен қосмекенділердің құрлыққа шығуы.'],
    ['Мезозой', 252, 66, '#2b7bd9', .72, .88, 'Бауырымен жорғалаушылар мен динозаврлар дәуірі; алғашқы құстар мен гүлді өсімдіктер.'],
    ['Кайнозой', 66, 0, '#8b5cf6', .88, 1, 'Сүтқоректілер мен құстардың гүлденуі, адамның пайда болуы.']
  ];
  const uOf = ma => { for (const e of ERAS) if (ma <= e[1] && ma >= e[2]) return e[4] + (e[1] - ma) / (e[1] - e[2]) * (e[5] - e[4]); return 1; };
  const R0 = 2.5, R1 = 1.5, HH = 3.4, TURNS = 2.4;
  const pos = u => { const a = u * TURNS * Math.PI * 2, r = R0 + (R1 - R0) * u; return new T.Vector3(Math.cos(a) * r, .25 + u * HH, Math.sin(a) * r); };
  const EVENTS = [
    [3500, 'Алғашқы тірі жасушалар — строматолиттер'], [2400, 'Оттек революциясы: цианобактериялар'], [530, 'Кембрий жарылысы: трилобиттер'],
    [470, 'Өсімдіктердің құрлыққа шығуы'], [200, 'Динозаврлар дәуірінің басталуы'], [0.3, 'Homo sapiens пайда болуы']
  ];
  const fmtMa = ma => ma >= 1000 ? (ma / 1000).toLocaleString('kk', { maximumFractionDigits: 1 }) + ' млрд жыл бұрын' : ma >= 1 ? ma + ' млн жыл бұрын' : '300 мың жыл бұрын';

  let st = null, alive = false;

  /* ---------- procedural organisms ---------- */
  const M = (c, o) => K3.mat(c, Object.assign({ clearcoat: .9, roughness: .3 }, o || {}));
  function stromatolite() { const g = new T.Group(); K3.mesh(new T.CylinderGeometry(.32, .38, .1, 24), M(0x8c7a64, { roughness: .8 }), 0, .05, 0, g); [[0, .2, .16], [.16, .14, .11], [-.14, .15, .12], [.03, .32, .09]].forEach(([x, y, r], i) => { for (let k = 0; k < 3; k++) K3.mesh(new T.SphereGeometry(r - k * .02, 24, 12, 0, 6.3, 0, Math.PI / 2), M([0x6f8f4a, 0xa98d62, 0x4f7a5a][k]), x, y - .08 + k * .025, 0, g); }); return g; }
  function trilobite() { const g = new T.Group(); const c = 0x8b6a48; K3.mesh(new T.SphereGeometry(1, 32, 16), M(c), 0, .05, 0, g).scale.set(.2, .05, .3); for (let i = 0; i < 9; i++) K3.mesh(K3.rb(.36 - i * .022, .03, .035, .012), M(0x6f5236), 0, .085, .17 - i * .045, g); K3.mesh(new T.SphereGeometry(.17, 24, 12, 0, 6.3, 0, 1.2), M(0x9c7b56), 0, .02, .2, g).scale.set(1.25, .5, .9); [-1, 1].forEach(s => K3.mesh(new T.SphereGeometry(.028, 12, 8), M(0x222222, { clearcoat: 1 }), s * .08, .1, .25, g)); return g; }
  function fish() { const g = new T.Group(); const body = K3.mesh(new T.SphereGeometry(1, 32, 20), K3.metal(0x3fa7d6, { roughness: .25, metalness: .5 }), 0, 0, 0, g); body.scale.set(.34, .13, .09); const tail = K3.mesh(new T.ConeGeometry(.13, .16, 4), M(0x2c86b8), -.38, 0, 0, g); tail.rotation.z = Math.PI / 2; tail.scale.z = .2; const fin = K3.mesh(new T.ConeGeometry(.06, .14, 3), M(0x2c86b8), 0, .14, 0, g); fin.scale.z = .2; K3.mesh(new T.SphereGeometry(.022, 12, 8), M(0x111111), .24, .03, .07, g); g.userData.swim = 1; return g; }
  function fern() { const g = new T.Group(); for (let f = 0; f < 6; f++) { const a = f / 6 * Math.PI * 2; const pts = []; for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push(new T.Vector3(Math.cos(a) * t * .35, t * .45 - t * t * .2, Math.sin(a) * t * .35)); } const cv = new T.CatmullRomCurve3(pts); g.add(new T.Mesh(new T.TubeGeometry(cv, 20, .008, 6), M(0x2f7a3a))); for (let i = 2; i < 18; i++) { const t = i / 18, p = cv.getPoint(t); [-1, 1].forEach(s => { const lf = K3.mesh(new T.SphereGeometry(1, 10, 6), M(0x3cae4f, { sheen: .6 }), p.x + Math.cos(a + s * 1.57) * .03, p.y, p.z + Math.sin(a + s * 1.57) * .03, g); lf.scale.set(.035 * (1 - t * .6), .008, .014); lf.rotation.y = -a - s * .5; }); } } return g; }
  function dino() { const g = new T.Group(); const c = M(0x6b8e4e, { roughness: .45 }); K3.mesh(new T.SphereGeometry(1, 32, 20), c, 0, .32, 0, g).scale.set(.3, .17, .16); g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(.22, .38, 0), new T.Vector3(.36, .55, 0), new T.Vector3(.42, .75, 0)]), 16, .055, 10), c)); K3.mesh(new T.SphereGeometry(.07, 20, 14), c, .46, .78, 0, g).scale.set(1.4, .8, .9); const tl = []; for (let i = 0; i <= 8; i++) tl.push(new T.Vector3(-.25 - i * .07, .32 - i * .025 + Math.sin(i * .5) * .02, Math.sin(i * .6) * .04)); const tg = new T.TubeGeometry(new T.CatmullRomCurve3(tl), 30, .05, 10); const tp = tg.attributes.position; for (let i = 0; i < tp.count; i++) { const k = 1 - Math.max(0, (-tp.getX(i) - .25) / .6) * .85; tp.setY(i, (tp.getY(i) - .3) * k + .3); tp.setZ(i, tp.getZ(i) * k); } tg.computeVertexNormals(); g.add(new T.Mesh(tg, c)); [[.15, .07], [.15, -.07], [-.15, .07], [-.15, -.07]].forEach(([x, z]) => K3.mesh(new T.CylinderGeometry(.045, .04, .25, 12), c, x, .12, z, g)); return g; }
  function mammoth() { const g = new T.Group(); const c = M(0x7a5236, { roughness: .7, clearcoat: .2, sheen: 1, sheenColor: new T.Color(0xc89a6a) }); K3.mesh(new T.SphereGeometry(1, 32, 20), c, 0, .36, 0, g).scale.set(.3, .23, .2); K3.mesh(new T.SphereGeometry(.15, 24, 16), c, .3, .48, 0, g); g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(.4, .45, 0), new T.Vector3(.47, .3, 0), new T.Vector3(.45, .12, 0), new T.Vector3(.5, .08, 0)]), 16, .035, 8), c)); [-1, 1].forEach(s => { const t = new T.Mesh(new T.TorusGeometry(.12, .016, 8, 20, Math.PI * .9), M(0xf2ead6)); t.position.set(.42, .32, s * .07); t.rotation.z = -1.8; g.add(t); }); [[.15, .1], [.15, -.1], [-.15, .1], [-.15, -.1]].forEach(([x, z]) => K3.mesh(new T.CylinderGeometry(.06, .055, .22, 12), c, x, .11, z, g)); return g; }
  const ORGS = [
    [3500, 'Строматолит', stromatolite, 'Цианобактериялардың қабат-қабат қалдықтары. Жасы — 3,5 млрд жыл.'],
    [520, 'Трилобит', trilobite, 'Кембрийдің буынаяқтылары: алғашқылардың бірі болып күрделі көзге ие болды.'],
    [420, 'Сауытты балық', fish, 'Алғашқы омыртқалылар — жақсыз және сауытты балықтар.'],
    [360, 'Ағаш тәрізді қырыққұлақ', fern, 'Карбон кезеңінің ормандары бүгінгі тас көмірдің қорын түзді.'],
    [150, 'Зауропод', dino, 'Ұзын мойынды өсімдікқоректі динозавр, ұзындығы 25 м-ге дейін.'],
    [2, 'Мамонт', mammoth, 'Мұз дәуірінің сүтқоректісі; жүні суықтан қорғады.', .935],
    [0.05, 'Адам (Homo sapiens)', null, 'Ақыл-ойы, тілі, еңбек құралдары бар түр. Пайда болғанына ~300 мың жыл.']
  ];

  function buildSpiral(scene) {
    const G = new T.Group(); scene.add(G);
    const ped = K3.mesh(new T.CylinderGeometry(3.2, 3.35, .18, 96), K3.mat(0xffffff, { clearcoat: 1, roughness: .15 }), 0, .02, 0, G);
    const ring0 = K3.mesh(new T.TorusGeometry(3.25, .02, 8, 160), K3.emis(0x7c4ddb, 1.4), 0, .12, 0, G); ring0.rotation.x = Math.PI / 2;
    const N = 600, pts = []; for (let i = 0; i <= N; i++) pts.push(pos(i / N));
    const curve = new T.CatmullRomCurve3(pts); const tg = new T.TubeGeometry(curve, 900, .085, 20, false);
    const cols = []; const cp = tg.attributes.position; const tmp = new T.Color();
    for (let i = 0; i <= 900; i++) { const u = i / 900; const e = ERAS.find(e => u >= e[4] && u <= e[5]) || ERAS[5]; const nx = ERAS[ERAS.indexOf(e) + 1]; tmp.set(e[3]); if (nx) { const k = BS.clamp((u - (e[5] - .025)) / .025, 0, 1); tmp.lerp(new T.Color(nx[3]), k * .5); } for (let j = 0; j <= 20; j++) cols.push(tmp.r, tmp.g, tmp.b); }
    tg.setAttribute('color', new T.Float32BufferAttribute(cols.slice(0, cp.count * 3), 3));
    const tube = new T.Mesh(tg, new T.MeshPhysicalMaterial({ vertexColors: true, roughness: .18, clearcoat: 1, clearcoatRoughness: .1, emissive: 0x111111, envMapIntensity: 1.3 })); tube.castShadow = true; G.add(tube);
    // glowing particles flowing along time
    const flowN = 90; const flow = new T.InstancedMesh(new T.SphereGeometry(.03, 10, 8), K3.emis(0xffffff, 2.2), flowN); G.add(flow); const fu = Array.from({ length: flowN }, (_, i) => i / flowN);
    const eraObjs = ERAS.map((e, i) => {
      const u = (e[4] + e[5]) / 2, p0 = pos(e[4] + .0001), t0 = curve.getTangent(Math.min(.999, e[4] + .002));
      const ring = K3.mesh(new T.TorusGeometry(.2, .028, 14, 48), K3.emis(new T.Color(e[3]), 1.5), p0.x, p0.y, p0.z, G); ring.lookAt(p0.clone().add(t0)); ring.userData.era = i;
      return { ring, u };
    });
    return { G, curve, flow, fu, eraObjs, tube };
  }

  /* ---------- natural selection scene ---------- */
  function buildSelection(scene) {
    const S = new T.Group(); S.position.set(40, 0, 0); scene.add(S);
    K3.mesh(new T.CylinderGeometry(3.5, 3.6, .15, 64), K3.mat(0x6f8f4a, { roughness: .9, clearcoat: 0 }), 0, .05, 0, S);
    const bark = K3.canvasTex(256, 512, (x, W, H) => { x.fillStyle = '#e8e6df'; x.fillRect(0, 0, W, H); for (let i = 0; i < 900; i++) { const v = 150 + Math.random() * 100 | 0; x.strokeStyle = `rgba(${v},${v - 5},${v - 15},.55)`; x.lineWidth = 1 + Math.random() * 3; const px = Math.random() * W, py = Math.random() * H; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (Math.random() - .5) * 8, py + 10 + Math.random() * 40); x.stroke(); } for (let i = 0; i < 60; i++) { x.fillStyle = 'rgba(60,55,50,.5)'; x.fillRect(Math.random() * W, Math.random() * H, 6 + Math.random() * 20, 2 + Math.random() * 3); } });
    bark.wrapS = bark.wrapT = T.RepeatWrapping; bark.repeat.set(2, 2);
    const trunkM = new T.MeshStandardMaterial({ map: bark, roughness: .85, color: 0xffffff });
    const trunk = K3.mesh(new T.CylinderGeometry(.62, .78, 4.6, 48), trunkM, 0, 2.3, 0, S);
    [[1.2, 3.6, .5], [-1.1, 3.9, -.6]].forEach(([x, y, r]) => { const b = K3.mesh(new T.CylinderGeometry(.12, .2, 1.8, 16), trunkM, x * .6, y, 0, S); b.rotation.z = -Math.sign(x) * .9; });
    const crown = K3.mesh(new T.IcosahedronGeometry(1.8, 3), K3.mat(0x3c9b52, { roughness: .6, clearcoat: .3, flatShading: true }), 0, 5.3, 0, S); crown.scale.set(1.4, .8, 1.4);
    // moths: wings instanced + body instanced
    const wingShape = new T.Shape(); wingShape.moveTo(0, 0); wingShape.bezierCurveTo(.08, .1, .2, .1, .19, .02); wingShape.bezierCurveTo(.18, -.04, .1, -.1, 0, -.02); const ws = new T.ShapeGeometry(wingShape, 8);
    const wg = []; [1, -1].forEach(s => { const g = ws.clone(); g.scale(s, 1, 1); wg.push(g); });
    const wingGeo = mergeGeo(wg); wingGeo.translate(0, -.008, 0); const N = 60;
    const wings = new T.InstancedMesh(wingGeo, new T.MeshStandardMaterial({ roughness: .7, side: T.DoubleSide }), N);
    const bodies = new T.InstancedMesh(new T.CapsuleGeometry(.014, .07, 4, 10), new T.MeshStandardMaterial({ color: 0x3a2f28, roughness: .6 }), N);
    wings.castShadow = true; S.add(wings); S.add(bodies);
    const slots = []; for (let i = 0; i < N; i++) { const a = (Math.random() - .5) * 2.6, y = .5 + Math.random() * 3.6; const r = .78 - (y / 4.6) * .16 + .01; slots.push({ a, y, r, rot: Math.random() * .6 - .3 }); }
    // birds
    const birds = []; for (let b = 0; b < 2; b++) { const g = new T.Group(); const bc = K3.mat(b ? 0x37474f : 0x5d4037); K3.mesh(new T.SphereGeometry(1, 20, 14), bc, 0, 0, 0, g).scale.set(.22, .1, .1); K3.mesh(new T.SphereGeometry(.07, 16, 12), bc, .2, .05, 0, g); const bk = K3.mesh(new T.ConeGeometry(.025, .08, 8), K3.mat(0xf2a33a), .29, .04, 0, g); bk.rotation.z = -Math.PI / 2; const wl = []; [1, -1].forEach(s => { const w = K3.mesh(new T.BoxGeometry(.18, .01, .32), bc, 0, .04, s * .17, g); w.geometry.translate(0, 0, s * .1); w.position.z = 0; wl.push(w); }); g.userData.w = wl; g.userData.ph = b * Math.PI; S.add(g); birds.push(g); }
    return { S, trunk, trunkM, wings, bodies, slots, birds, N };
  }
  function mergeGeo(list) { const pos = [], idx = []; let off = 0; list.forEach(g => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) pos.push(p.getX(i), p.getY(i), p.getZ(i)); const ix = g.index ? g.index.array : [...Array(p.count).keys()]; ix.forEach(i => idx.push(i + off)); off += p.count; }); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; }

  BS.lab.register('evolution', {
    mount(root) {
      alive = true;
      root.innerHTML = `<div class="lab-grid"><div class="lab-3d"><div class="ov tl glass" style="padding:8px 10px"><div class="evo-era"></div></div><div class="ov bl glass small evo-cap" style="padding:8px 12px;max-width:60%"></div></div>
        <aside class="lab-side"><div class="card task"><div class="steps"><i>1 · Спиральды зертте</i><i>2 · Оқиғалар реті</i><i>3 · Табиғи сұрыпталу</i></div><div class="tb"></div></div>
        <div class="card evo-info"><b>Дәуірді немесе ағзаны басыңыз</b><p class="small mute" style="margin:6px 0 0">Спираль бойымен 4,6 млрд жылдық тарих: әр айналым — миллиондаған жылдар.</p></div></aside></div>`;
      const el3d = root.querySelector('.lab-3d'), side = root.querySelector('.lab-side'), tb = root.querySelector('.tb'), info = root.querySelector('.evo-info'), steps = root.querySelectorAll('.steps i'), cap = root.querySelector('.evo-cap');
      st = K3.stage(el3d, { cam: [7.6, 5.4, 7.6], target: [0, 2.15, 0], fov: 40, orbit: { minDist: 1.5, maxDist: 14, autoRotate: .12 }, ground: { color: 0xe3ecf2, size: 120 }, shadowSize: 6, exposure: 1.05 });
      const SP = buildSpiral(st.scene); const pickables = SP.eraObjs.map(e => e.ring);
      // organisms
      const orgObjs = [];
      ORGS.forEach((o, i) => {
        const u = o[4] != null ? o[4] : uOf(o[0]); const p = pos(u); const out = new T.Vector3(p.x, 0, p.z).normalize();
        const holder = new T.Group(); holder.position.copy(p).addScaledVector(out, .62); holder.position.y += .05; holder.lookAt(p.x * 3, holder.position.y, p.z * 3); holder.rotateY(Math.PI / 2); SP.G.add(holder);
        const base = K3.mesh(new T.CylinderGeometry(.3, .32, .05, 40), K3.mat(0xffffff, { clearcoat: 1 }), 0, -.03, 0, holder);
        const gl = K3.mesh(new T.TorusGeometry(.31, .012, 8, 60), K3.emis(new T.Color(ERAS.find(e => o[0] <= e[1] && o[0] >= e[2])[3]), 1.6), 0, -.005, 0, holder); gl.rotation.x = Math.PI / 2;
        if (o[2]) { const m = o[2](); m.scale.setScalar(.7); holder.add(m); m.traverse(c => c.userData.org = i); }
        else K3.loadChars().then(() => { if (!alive) return; const P = K3.person({ gender: 'boy', coat: false, shirt: '#2563eb', pose: 'wave', height: .62 }); holder.add(P.g); P.g.traverse(c => c.userData.org = i); st.onFrame(dt => P.update(dt)); });
        base.userData.org = i; orgObjs.push(holder); st.tag(o[1], holder, .78, 'lite');
      });
      // era buttons
      const eb = root.querySelector('.evo-era');
      ERAS.forEach((e, i) => { const b = BS.h(`<button style="background:${e[3]}">${e[0]}</button>`); b.onclick = () => openEra(i); eb.appendChild(b); });
      const seen = new Set();
      function openEra(i) {
        const e = ERAS[i]; const p = pos((e[4] + e[5]) / 2); const out = new T.Vector3(p.x, 0, p.z).normalize();
        st.focus([p.x + out.x * 3.2, p.y + 1.2, p.z + out.z * 3.2], [p.x * .7, p.y, p.z * .7]);
        info.innerHTML = `<div class="row"><span style="width:14px;height:14px;border-radius:4px;background:${e[3]}"></span><b style="font-family:var(--fh)">${e[0]} дәуірі</b></div><p class="small mute" style="margin:4px 0">${e[1] >= 1000 ? (e[1] / 1000) + ' млрд' : e[1] + ' млн'} → ${e[2] ? (e[2] >= 1000 ? (e[2] / 1000) + ' млрд' : e[2] + ' млн') : 'бүгін'} жыл</p><p class="small" style="margin:0">${e[6]}</p>`;
        seen.add('e' + i); upd0();
      }
      function openOrg(i) {
        const o = ORGS[i]; const h = orgObjs[i]; const p = h.position; const out = new T.Vector3(p.x, 0, p.z).normalize();
        st.focus([p.x + out.x * 1.8, p.y + .7, p.z + out.z * 1.8], [p.x, p.y + .2, p.z]);
        info.innerHTML = `<b style="font-family:var(--fh)">${o[1]}</b><p class="small mute" style="margin:4px 0">${fmtMa(o[0])}</p><p class="small" style="margin:0">${o[3]}</p>`;
        seen.add('o' + i); upd0();
      }
      let step = 0; const upd0 = () => { if (step === 0) render(); };
      cap.innerHTML = `${I('clock')} Тәменнен жоғары: 4,6 млрд жыл бұрын → бүгін. Бұрап, жақындатып қараңыз.`;
      // animate flow + organisms
      const dm = new T.Object3D();
      st.onFrame((dt, t) => {
        for (let i = 0; i < SP.fu.length; i++) { SP.fu[i] = (SP.fu[i] + dt * .02) % 1; const p = SP.curve.getPoint(SP.fu[i]); dm.position.copy(p); dm.scale.setScalar(.6 + Math.sin(t * 3 + i) * .3); dm.updateMatrix(); SP.flow.setMatrixAt(i, dm.matrix); }
        SP.flow.instanceMatrix.needsUpdate = true;
        SP.eraObjs.forEach((e, i) => e.ring.material.emissiveIntensity = 1.2 + Math.sin(t * 2 + i) * .5);
        orgObjs.forEach((h, i) => { h.children.forEach(c => { if (c.userData.swim) c.position.y = .18 + Math.sin(t * 2) * .03; }); });
      });
      // ---------- task 1: slots ----------
      const slots = EVENTS.map((ev, i) => { const p = pos(uOf(ev[0])); const s = K3.mesh(new T.SphereGeometry(.13, 24, 16), K3.emis(0xffffff, .6), p.x, p.y + .22, p.z, SP.G); s.material.transparent = true; s.material.opacity = .9; s.visible = false; const tg = st.tag('?', s, .18, 'evo-slot', () => s.visible); return { s, ma: ev[0], card: null, tg }; });
      let score1 = null;
      // ---------- task 2 ----------
      const SEL = buildSelection(st.scene); const sel = { p: .1, pol: 80, pred: 60, gen: 0, hist: [], running: false, guess: null, runs: [] };
      const cLight = new T.Color(0xe9e2cf), cDark = new T.Color(0x2b2420); const barkL = new T.Color(0xf2efe6), barkD = new T.Color(0x3f3934);
      let alivePop = [];
      function popMoths(p) { alivePop = SEL.slots.map((s, i) => ({ dark: Math.random() < p, a: 1, i })); drawMoths(); }
      function drawMoths() {
        const m = new T.Object3D(); alivePop.forEach((mo, k) => { const s = SEL.slots[mo.i]; const x = Math.sin(s.a) * s.r, z = Math.cos(s.a) * s.r; m.position.set(x, s.y, z); m.rotation.set(0, s.a, s.rot); m.scale.setScalar(Math.max(.001, mo.a) * 1.15); m.updateMatrix(); SEL.wings.setMatrixAt(k, m.matrix); m.rotation.set(0, s.a, s.rot); m.position.addScaledVector(new T.Vector3(x, 0, z).normalize(), .012); m.updateMatrix(); SEL.bodies.setMatrixAt(k, m.matrix); SEL.wings.setColorAt(k, (mo.dark ? cDark : cLight).clone().offsetHSL(0, 0, (mo.i % 5) * .012)); });
        SEL.wings.instanceMatrix.needsUpdate = true; SEL.bodies.instanceMatrix.needsUpdate = true; if (SEL.wings.instanceColor) SEL.wings.instanceColor.needsUpdate = true;
      }
      const barkLum = () => BS.lerp(.86, .2, sel.pol / 100);
      const setBark = () => { SEL.trunkM.color.copy(barkL).lerp(barkD, sel.pol / 100); };
      const survival = dark => { const c = Math.abs((dark ? .16 : .85) - barkLum()); return 1 - (sel.pred / 100) * .75 * BS.clamp(c * 1.5, 0, 1); };
      st.onFrame((dt, t) => { SEL.birds.forEach((b, i) => { const a = t * .7 + b.userData.ph; b.position.set(Math.cos(a) * 2.2, 3 + Math.sin(t + i) * .5, Math.sin(a) * 2.2); b.rotation.y = -a - Math.PI; b.userData.w.forEach((w, k) => w.rotation.x = (k ? -1 : 1) * Math.sin(t * 14) * .6); b.visible = sel.pred > 5; }); });
      function genStep() {
        const sd = survival(true), sl = survival(false); const p = sel.p;
        // visual: eat conspicuous moths
        alivePop.forEach(mo => { if (Math.random() > (mo.dark ? sd : sl)) mo.eaten = true; });
        let np = p * sd / (p * sd + (1 - p) * sl); np += (Math.random() - .5) * .03; np = BS.clamp(np, .01, .99); sel.p = np; sel.gen++; sel.hist.push([sel.gen, +(np * 100).toFixed(1)]);
      }
      function runGenerations() {
        if (sel.running) return; if (!sel.guess) { BS.toast('Алдымен болжам жаса: қара көбелектер үлесі қалай өзгереді?'); return; }
        sel.running = true; const p0 = sel.p; sel.gen = 0; sel.hist = [[0, +(p0 * 100).toFixed(1)]]; popMoths(p0); render();
        const fin = () => {
          sel.running = false; const d = sel.p - p0; const real = d > .1 ? 'up' : d < -.1 ? 'down' : 'same'; const ok = real === sel.guess;
          sel.runs.push({ pol: sel.pol, pred: sel.pred, p0, p1: sel.p, guess: sel.guess, real, ok }); sel.guess = null;
          BS.toast(ok ? I('check') + ' Болжамың расталды!' : 'Болжам расталмады — графикті талда', ok ? 'rew' : '');
          render(); if (sel.runs.length >= 2) finishBtn();
        };
        if (BS.TEST) { for (let g = 0; g < 10; g++) genStep(); popMoths(sel.p); fin(); return; }
        let g = 0; const tick = () => {
          if (!alive) return; genStep(); let t = 0;
          const f = st.onFrame(dt => { t += dt; alivePop.forEach(mo => { if (mo.eaten) mo.a = Math.max(0, 1 - t * 2.5); }); drawMoths(); if (t > .55) { st.offFrame(f); popMoths(sel.p); drawChart(); if (++g < 10) setTimeout(tick, 120); else fin(); } });
        }; tick();
      }
      let chartCv = null; const drawChart = () => { if (chartCv) BS.chart(chartCv, { series: [{ data: sel.hist, color: '#2b2420', label: 'Қара көбелектер, %', dots: true, fill: true }], xMax: 10, yMax: 100, xLabel: 'ұрпақ', yLabel: '%' }); };
      function finishBtn() { const b = tb.querySelector('[data-a=fin]'); if (b) b.disabled = false; }

      const setStep = s => { step = s; steps.forEach((x, i) => { x.className = i < s ? 'ok' : i === s ? 'on' : ''; }); render(); };
      const go = el => BS.goHi && BS.goHi(root, el);
      function render() {
        if (step === 0) {
          tb.innerHTML = `<h4>${I('search')} 1-қадам: спиральды зертте</h4><p class="small">Дәуір батырмаларын немесе спиральдағы ағзаларды бас — <b>4 нысан</b>.</p><div class="meter"><i style="width:${Math.min(100, seen.size / 4 * 100)}%"></i></div><p class="small mute" style="margin-top:6px">Қаралды: ${seen.size} / 4</p><button class="btn" data-a="n" ${seen.size < 4 ? 'disabled' : ''}>${I('next')} Келесі қадам</button>${seen.size < 4 ? `<span class="bs-hint">Тағы ${4 - seen.size} нысанды бас</span>` : ''}`;
          go(seen.size >= 4 ? tb.querySelector('[data-a=n]') : root.querySelector('.evo-era'));
          tb.querySelector('[data-a=n]').onclick = () => { setStep(1); slots.forEach(s => s.s.visible = true); st.focus([7.6, 5.4, 7.6], [0, 2.15, 0]); BS.guide && BS.guide.say('evolution_s1'); };
        } else if (step === 1) {
          const used = new Set(slots.map(s => s.card).filter(c => c != null));
          tb.innerHTML = `<h4>${I('route')} 2-қадам: оқиғаларды ретке қой</h4><p class="small">Карточканы спиральдағы жарқыраған ұяшыққа сүйре. Ескісі — төменде.</p><div class="evo-tray">${EVENTS.map((e, i) => used.has(i) ? '' : `<div class="evo-card" data-i="${i}">${e[1]}</div>`).join('')}</div>
            <button class="btn" style="margin-top:10px" data-a="chk" ${used.size < 6 ? 'disabled' : ''}>${I('check')} Тексеру</button>${used.size < 6 ? `<span class="bs-hint">Тағы ${6 - used.size} карточка қалды</span>` : ''}`;
          tb.querySelectorAll('.evo-card').forEach(drag); go(used.size < 6 ? tb.querySelector('.evo-card') : tb.querySelector('[data-a=chk]'));
          tb.querySelector('[data-a=chk]').onclick = check;
        } else if (step === 2) {
          const last = sel.runs[sel.runs.length - 1];
          tb.innerHTML = `<h4>${I('eye')} 3-қадам: қайың көбелегі</h4><p class="small">Құстар көзге түскен көбелекті жейді. Болжам жаса → <b>10 ұрпақ</b> жүргіз (2 рет).</p>
            <div class="ctlbox"></div><p class="small" style="margin:8px 0 4px"><b>Болжам:</b> қара көбелектердің үлесі…</p><div class="gseg"></div>
            <div class="row" style="margin-top:10px"><button class="btn" data-a="run" ${sel.running ? 'disabled' : ''}>${I('play')} 10 ұрпақ жүргізу</button><button class="btn g" data-a="fin" ${sel.runs.length < 2 ? 'disabled' : ''}>${I('award')} Аяқтау</button></div>
            <div class="grid g3" style="margin-top:10px"><div class="kpi"><span>Ұрпақ</span><b>${sel.gen}</b></div><div class="kpi"><span>Қара, %</span><b>${Math.round(sel.p * 100)}</b></div><div class="kpi"><span>Тәжірибе</span><b>${sel.runs.length}/2</b></div></div>
            <canvas class="chart" style="margin-top:10px"></canvas>
            ${sel.runs.map((r, i) => `<div class="note ${r.ok ? 'ok' : 'warn'}" style="margin-top:8px">${i + 1}-тәжірибе: ластану ${r.pol}%, құстар ${r.pred}% → қара ${Math.round(r.p0 * 100)}% → ${Math.round(r.p1 * 100)}%. Болжам: ${r.ok ? 'дұрыс' : 'қате'}.</div>`).join('')}`;
          const cb = tb.querySelector('.ctlbox');
          cb.appendChild(BS.ctl('Ластану (қабық түсі)', { min: 0, max: 100, step: 5, value: sel.pol, unit: '%' }, v => { sel.pol = v; setBark(); }));
          cb.appendChild(BS.ctl('Құстардың жыртқыштығы', { min: 0, max: 100, step: 5, value: sel.pred, unit: '%' }, v => { sel.pred = v; }));
          cb.appendChild(BS.ctl('Бастапқы қара көбелектер', { min: 5, max: 95, step: 5, value: Math.round(sel.p * 100), unit: '%' }, v => { if (!sel.running) { sel.p = v / 100; popMoths(sel.p); } }));
          const g2 = () => { if (sel.running) return go(null); const w = tb.querySelector('.evo-why'); let el, t = ''; if (sel.runs.length >= 2) el = tb.querySelector('[data-a=fin]'); else if (!sel.guess) { el = tb.querySelector('.gseg'); t = sel.runs.length ? 'Ластануды өзгерт, жаңа болжам жаса' : 'Алдымен болжамды таңда'; } else el = tb.querySelector('[data-a=run]'); w.textContent = t; go(el); };
          tb.querySelector('.gseg').insertAdjacentHTML('afterend', '<span class="bs-hint evo-why"></span>');
          tb.querySelector('.gseg').appendChild(BS.seg([['up', 'Артады'], ['down', 'Азаяды'], ['same', 'Өзгермейді']], sel.guess, v => { sel.guess = v; g2(); })); g2();
          tb.querySelector('[data-a=run]').onclick = runGenerations; tb.querySelector('[data-a=fin]').onclick = finish;
          chartCv = tb.querySelector('canvas.chart'); drawChart();
        }
      }
      function drag(c) {
        c.onpointerdown = e => {
          e.preventDefault(); const gh = c.cloneNode(true); gh.classList.add('evo-ghost'); gh.style.width = c.offsetWidth + 'px'; document.body.appendChild(gh); c.style.opacity = .35;
          const mv = ev => { gh.style.left = ev.clientX + 'px'; gh.style.top = ev.clientY + 'px'; }; mv(e);
          const up = ev => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); gh.remove(); c.style.opacity = ''; dropCard(+c.dataset.i, ev.clientX, ev.clientY); };
          window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
        };
      }
      function dropCard(ci, cx, cy) {
        const r = st.canvas.getBoundingClientRect(); if (cx < r.left || cx > r.right || cy < r.top || cy > r.bottom) return;
        let best = null, bd = 60; slots.forEach(s => { const p = new T.Vector3(); s.s.getWorldPosition(p); p.project(st.camera); const d = Math.hypot((p.x + 1) / 2 * r.width + r.left - cx, (1 - p.y) / 2 * r.height + r.top - cy); if (d < bd && p.z < 1) { bd = d; best = s; } });
        if (!best) { BS.toast('Карточканы жарқыраған ұяшыққа жақындатып таста'); return; }
        assign(best, ci); render();
      }
      function assign(slot, ci) { slots.forEach(s => { if (s.card === ci) { s.card = null; s.tg.textContent = '?'; } }); slot.card = ci; slot.tg.className = 'tag3d evo-slot'; slot.tg.textContent = EVENTS[ci][1]; slot.s.material.color.setHex(0xb79cff); slot.s.material.emissive.setHex(0xb79cff); }
      function check() {
        let ok = 0; slots.forEach(s => { const good = EVENTS[s.card][0] === s.ma; if (good) ok++; s.tg.className = 'tag3d ' + (good ? 'evo-ok' : 'evo-bad'); s.tg.textContent = (good ? '✓ ' : '✗ ') + EVENTS[s.card][1] + (good ? ' · ' + fmtMa(s.ma) : ''); });
        if (score1 == null) score1 = Math.round(ok / 6 * 50);
        if (ok === 6) { BS.toast(I('check') + ' Барлық оқиға дұрыс ретте!', 'rew'); setTimeout(() => { slots.forEach(s => s.s.visible = false); goSel(); }, BS.TEST ? 0 : 1400); }
        else { BS.toast(`${ok}/6 дұрыс. Қызыл белгілерді қайта орналастыр.`); setTimeout(() => { slots.forEach(s => { if (EVENTS[s.card][0] !== s.ma) { s.card = null; s.tg.className = 'tag3d evo-slot'; s.tg.textContent = '?'; s.s.material.color.setHex(0xffffff); s.s.material.emissive.setHex(0xffffff); } }); render(); }, BS.TEST ? 0 : 1200); }
      }
      function goSel() { setBark(); popMoths(sel.p); st.orbit.auto = 0; st.focus([44.2, 3.0, 6.4], [40, 2.4, 0]); cap.innerHTML = `${I('eye')} Қабықтағы көбелектерге қараңыз: қайсысы көзге көбірек түседі?`; setStep(2); BS.guide && BS.guide.say('evolution_s2'); }
      function finish() {
        const s2 = sel.runs.reduce((a, r) => a + (r.ok ? 25 : 8), 0) - (sel.runs.length > 2 ? 0 : 0); const score = BS.clamp((score1 || 0) + Math.min(50, s2), 0, 100);
        setStep(3); tb.innerHTML = `<h4>${I('award')} Эволюция зерттелді</h4><p class="small">Оқиғалар реті: ${score1}/50 · Болжамдар: ${Math.min(50, s2)}/50</p><p class="small mute">Қорытынды: ортаға (қабық түсіне) сай түсті даралар жиі тірі қалып, ұрпақ береді — бұл табиғи сұрыпталу.</p>`;
        BS.labDone(side, 'evolution', score, `Уақыт спиралында 6 оқиғаны орналастырдың және ${sel.runs.length} сұрыпталу тәжірибесін жүргіздің.`);
      }
      st.onClick(e => {
        const h = st.pick(e, [...pickables, ...orgObjs], true); if (!h) return; let o = h.object;
        if (o.userData.era != null) return openEra(o.userData.era);
        while (o && o.userData.org == null) o = o.parent; if (o) openOrg(o.userData.org);
      });
      setStep(0);
      window.__evo = {
        explore() { [0, 1, 2, 3].forEach(i => seen.add('e' + i)); render(); tb.querySelector('[data-a=n]').click(); return 'slots'; },
        place(wrong) { EVENTS.forEach((e, i) => assign(slots[wrong && i < 2 ? 1 - i : i], i)); render(); return 'placed'; },
        check() { check(); return score1; },
        sel(pol, guess) { if (step !== 2) goSel(); sel.pol = pol; setBark(); sel.guess = guess; runGenerations(); return Math.round(sel.p * 100); },
        era(i) { openEra(i); return 'era'; }
      };
    },
    unmount() { alive = false; if (st) { st.dispose(); st = null; } delete window.__evo; }
  });
})();
