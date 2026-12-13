/* BIOSTEAM LAB — «Аквариум экожүйесі»: care for fish — temperature, aeration, light, plants, feeding, filter; nitrogen cycle model */
(function () {
  const BS = window.BS, T = window.THREE, K3 = BS.K3, I = BS.icon;
  BS.HOWTO = BS.HOWTO || {};
  BS.HOWTO.aquarium = {
    goal: 'Балықтарға жайлы, тұрақты орта жаса.',
    steps: ['Слайдерлерді жылжытып, тізімдегі 6 шартты жасылға айналдыр.', '«14 күнді бастау» бас, графиктегі жайлылықты бақыла.', 'Апатты түзет: су ауыстыр, жемді азайт, компрессорды қос.']
  };
  const css = `.aq-glow{animation:aqp 1.1s ease-in-out infinite}
  @keyframes aqp{0%,100%{box-shadow:0 0 0 0 rgba(34,163,90,.55)}50%{box-shadow:0 0 0 10px rgba(34,163,90,0)}}
  .aq-chk{display:grid;grid-template-columns:1fr 1fr;gap:6px}
  .aq-chk div{display:flex;gap:6px;align-items:center;font-size:12.5px;font-weight:600;padding:6px 8px;border-radius:10px;background:#fff1f1;color:#a33}
  .aq-chk div.ok{background:#eefaf2;color:#17803f}.aq-chk i{width:9px;height:9px;border-radius:50%;background:currentColor;flex:none}
  .aq-kp{display:grid;grid-template-columns:repeat(5,1fr);gap:6px}.aq-kp .kpi{padding:6px 7px}.aq-kp .kpi b{font-size:14px}.aq-kp .kpi.bad b{color:var(--bad)}.aq-kp .kpi.ok b{color:var(--good)}
  .aq-hud{display:flex;gap:12px;align-items:center;padding:8px 14px;font-weight:600;font-size:13px}.aq-hud b{font-family:var(--fh);font-size:18px}
  .aq-alert{background:linear-gradient(135deg,#fff3e6,#ffe6ea);border:1.5px solid #f5b48a;border-radius:14px;padding:10px 12px;font-size:13px;font-weight:600;color:#8a3b12}
  .aq-acts{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}`;
  let st = null, root = null, side = null; const S = {};
  const W = 1.3, H = .7, D = .5, BASE = .8, WTOP = BASE + .64;

  /* ---------- model ---------- */
  function fresh() { return { day: 0, o2: 6.5, nh3: .02, no2: .02, no3: 8, algae: 5, temp: 22, well: 80, hist: [] }; }
  function o2eq(p, m, eff) { const lf = eff.light / 8; return BS.clamp(5.2 + eff.air * .035 + p.plants * .12 * lf - p.fish * .06 - Math.max(0, m.temp - 26) * .3 - m.algae * .012 - (eff.air < 10 ? 2 : 0), 1.5, 9.5); }
  function effective(p, m) {
    const pw = !(S.emerg === 'power' && S.cut > 0);
    return { air: pw ? p.air : (S.battery ? 50 : 0), filter: pw ? p.filter : 0, light: pw ? p.light : 3, heater: pw };
  }
  function target(p, m) {
    let pen = 0; if (m.temp < 23) pen += (23 - m.temp) * 5; if (m.temp > 28) pen += (m.temp - 28) * 5;
    if (m.o2 < 6) pen += (6 - m.o2) * 10; if (m.nh3 > .2) pen += (m.nh3 - .2) * 50; if (m.no2 > .3) pen += (m.no2 - .3) * 40;
    if (m.no3 > 40) pen += (m.no3 - 40) * .6; if (m.algae > 50) pen += (m.algae - 50) * .3; if (p.fish > 16) pen += (p.fish - 16) * 3; if (p.feed < p.fish * .15) pen += 10;
    return BS.clamp(100 - pen, 5, 100);
  }
  function day(p, m) {
    const e = effective(p, m), fe = e.filter / 100, lf = e.light / 8;
    m.temp = e.heater ? p.temp : BS.lerp(m.temp, 20, .5);
    m.nh3 += p.fish * .012 + Math.max(0, p.feed - p.fish * .3) * .08 + p.feed * .01;
    const c1 = Math.min(m.nh3, .05 + .25 * fe); m.nh3 -= c1; m.no2 += c1;
    const c2 = Math.min(m.no2, .05 + .3 * fe); m.no2 -= c2; m.no3 += c2 * 12;
    m.nh3 = Math.max(0, m.nh3 - p.plants * .006 * lf); m.no3 = Math.max(0, m.no3 - p.plants * .35 * lf);
    m.algae = BS.clamp(m.algae + (e.light - 9) * 2.5 + m.no3 * .04 - p.plants * .5, 0, 100);
    m.o2 = (m.o2 + o2eq(p, m, e)) / 2;
    m.well = m.well * .4 + target(p, m) * .6; m.day++;
    m.hist.push([m.day, m.well, m.o2 * 10, Math.min(100, m.nh3 * 100), m.algae]);
    if (S.emerg === 'power' && S.cut > 0) S.cut--;
  }
  function prew() { const f = checks(S.p).filter(c => !c[1]).length; return Math.min(target(S.p, S.m), 100 - f * 13); }
  function checks(p) {
    const e = { air: p.air, light: p.light }; const o = o2eq(p, { temp: p.temp, algae: 5 }, e);
    return [
      ['Температура 23–28 °C', p.temp >= 23 && p.temp <= 28],
      ['Оттек ≥ 6 мг/л (' + o.toFixed(1) + ')', o >= 6],
      ['Жарық 6–10 сағ', p.light >= 6 && p.light <= 10],
      ['Жем: 4 балыққа 1', p.feed >= Math.round(p.fish * .2) && p.feed <= Math.ceil(p.fish * .35)],
      ['Сүзгі ≥ 50%', p.filter >= 50],
      ['Өсімдік ≥ 4', p.plants >= 4]
    ];
  }

  /* ---------- 3D ---------- */
  function fishMesh(type) {
    const g = new T.Group(); const mats = [];
    const M = (c, o) => { const m = K3.mat(c, Object.assign({ clearcoat: 1, clearcoatRoughness: .1, roughness: .3 }, o || {})); m.userData.base = new T.Color(c); mats.push(m); return m; };
    let L, tail;
    if (type === 'guppy') {
      const pal = [[0xff8a3d, 0xff3d6e], [0x3d9bff, 0xff5fd2], [0xffd23d, 0xff6a2b], [0x9dff6b, 0x3d6bff]][Math.floor(Math.random() * 4)];
      L = .034; const b = new T.Mesh(new T.SphereGeometry(1, 18, 12), M(pal[0])); b.scale.set(L, .013, .01); g.add(b);
      tail = new T.Mesh(new T.CircleGeometry(.03, 16, -Math.PI / 3.2, Math.PI / 1.6), M(pal[1], { side: T.DoubleSide, transparent: true, opacity: .92 })); tail.position.x = -L * .85; tail.rotation.y = Math.PI / 2; tail.rotation.order = 'YXZ';
      const tw = new T.Group(); tw.position.x = -L * .8; tail.position.x = -.002; tail.rotation.set(0, 0, Math.PI); tw.add(tail); g.add(tw); tail = tw;
      const df = new T.Mesh(new T.ConeGeometry(.008, .02, 3), M(pal[1])); df.position.set(-.006, .015, 0); df.rotation.z = .6; df.scale.z = .2; g.add(df);
    } else if (type === 'neon') {
      L = .024; const b = new T.Mesh(new T.SphereGeometry(1, 18, 12), M(0xc9d6e6, { transparent: true, opacity: .95 })); b.scale.set(L, .008, .006); g.add(b);
      const s1 = new T.Mesh(new T.CapsuleGeometry(.0022, .03, 4, 8), M(0x22e0ff, { emissive: 0x0aa7d0, emissiveIntensity: .9 })); s1.rotation.z = Math.PI / 2; s1.position.set(.002, .003, .0035); g.add(s1);
      const s1b = s1.clone(); s1b.position.z = -.0035; g.add(s1b);
      const r = new T.Mesh(new T.SphereGeometry(1, 12, 8), M(0xff2d3d)); r.scale.set(.012, .0045, .0062); r.position.set(-.008, -.003, 0); g.add(r);
      const tw = new T.Group(); tw.position.x = -L * .9; const tl = new T.Mesh(new T.ConeGeometry(.007, .014, 4), M(0xdde6f0, { transparent: true, opacity: .7 })); tl.rotation.z = Math.PI / 2; tl.scale.z = .25; tl.position.x = -.006; tw.add(tl); g.add(tw); tail = tw;
    } else {
      L = .045; const b = new T.Mesh(new T.SphereGeometry(1, 18, 12), M(0x8a8f7a, { roughness: .5 })); b.scale.set(L, .013, .016); g.add(b);
      for (let i = 0; i < 6; i++) { const sp = new T.Mesh(new T.SphereGeometry(.0035, 6, 4), M(0x3b3d33)); sp.position.set(-.03 + i * .011, .008 + (i % 2) * .003, (i % 2 ? 1 : -1) * .008); g.add(sp); }
      [-1, 1].forEach(sd => { const w = new T.Mesh(new T.CylinderGeometry(.0008, .0008, .022, 4), M(0x3b3d33)); w.rotation.z = 1.2; w.rotation.y = sd * .5; w.position.set(L + .006, -.005, sd * .006); g.add(w); });
      const tw = new T.Group(); tw.position.x = -L * .9; const tl = new T.Mesh(new T.ConeGeometry(.012, .022, 4), M(0x6f7463)); tl.rotation.z = Math.PI / 2; tl.scale.z = .2; tl.position.x = -.01; tw.add(tl); g.add(tw); tail = tw;
    }
    [-1, 1].forEach(sd => { const e = new T.Mesh(new T.SphereGeometry(type === 'neon' ? .0028 : .0034, 10, 8), new T.MeshPhysicalMaterial({ color: 0x050505, clearcoat: 1, roughness: .1 })); e.position.set(L * .62, .003, sd * (type === 'cat' ? .011 : type === 'neon' ? .004 : .006)); g.add(e); });
    g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    const help = K3.textSprite('!', { bg: 'rgba(224,74,74,.95)', size: 60, h: .045 }); help.position.y = .05; help.visible = false; g.add(help);
    return { g, tail, mats, help, type, L };
  }
  function plant(kind, h) {
    const g = new T.Group(); const segs = [];
    if (kind === 0) { // cabomba-like whorls
      let par = g; const n = 7, sl = h / n; const lm = K3.mat(0x3fb35a, { sheen: .5, sheenColor: new T.Color(0xd6ffb0), side: T.DoubleSide });
      for (let i = 0; i < n; i++) {
        const s = new T.Group(); s.position.y = i ? sl : 0; par.add(s); segs.push(s);
        K3.mesh(new T.CylinderGeometry(.002, .0025, sl, 5), K3.mat(0x2f8f46), 0, sl / 2, 0, s);
        for (let k = 0; k < 6; k++) { const lf = new T.Mesh(new T.SphereGeometry(.018, 8, 4), lm); lf.scale.set(1, .1, .28); const a = k / 6 * Math.PI * 2 + i; lf.position.set(Math.cos(a) * .016, sl * .8, Math.sin(a) * .016); lf.rotation.y = -a; lf.rotation.z = .35; s.add(lf); }
        par = s;
      }
    } else if (kind === 1) { // vallisneria blades
      const bm = K3.mat(0x5cc46a, { side: T.DoubleSide, sheen: .4, sheenColor: new T.Color(0xeaffd0) });
      for (let k = 0; k < 7; k++) { const s = new T.Group(); s.position.set((Math.random() - .5) * .04, 0, (Math.random() - .5) * .03); s.rotation.y = Math.random() * 3; g.add(s); segs.push(s); const hh = h * (.7 + Math.random() * .4); const b = new T.Mesh(new T.PlaneGeometry(.009, hh, 1, 6), bm); b.position.y = hh / 2; s.add(b); }
    } else { // anubias broad leaves
      const lm = K3.mat(0x1f7a3a, { clearcoat: .8 });
      for (let k = 0; k < 6; k++) { const s = new T.Group(); s.rotation.y = k * 1.05; s.rotation.z = .5 + Math.random() * .3; g.add(s); segs.push(s); K3.mesh(new T.CylinderGeometry(.002, .002, .05, 5), K3.mat(0x2f6f3a), 0, .025, 0, s); const lf = K3.mesh(new T.SphereGeometry(.03, 14, 8), lm, 0, .07, 0, s); lf.scale.set(.6, 1, .12); }
    }
    g.userData.segs = segs; g.userData.kind = kind; g.userData.ph = Math.random() * 6; return g;
  }

  function build(host) {
    st = K3.stage(host, { cam: [.35, 1.4, 2.35], target: [0, 1.1, 0], fov: 40, ground: { color: 0x7f8f9c, size: 30 }, shadowSize: 3, orbit: { minDist: .7, maxDist: 4, maxPolar: 1.55 }, exposure: 1.0 });
    const sc = st.scene;
    K3.mesh(new T.PlaneGeometry(8, 4), K3.mat(0x56718a, { roughness: .9, clearcoat: 0 }), 0, 2, -.9, sc);
    // cabinet
    K3.mesh(K3.rb(1.5, .78, .62, .02), K3.mat(0x3b2a20, { clearcoat: .8, roughness: .35 }), 0, .39, 0, sc);
    [-.37, .37].forEach(x => { K3.mesh(K3.rb(.7, .66, .02, .01), K3.mat(0x4a3628, { clearcoat: .9 }), x, .39, .315, sc); K3.mesh(new T.CylinderGeometry(.008, .008, .1, 10), K3.metal(), x + (x < 0 ? .3 : -.3), .45, .335, sc); });
    // tank glass + frame
    const gl = K3.glass(0xe6fbff, { opacity: .14 });
    const pane = (w, h, x, y, z, ry) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), gl); m.position.set(x, y, z); m.rotation.y = ry || 0; sc.add(m); };
    pane(W, H, 0, BASE + H / 2, D / 2); pane(W, H, 0, BASE + H / 2, -D / 2); pane(D, H, -W / 2, BASE + H / 2, 0, Math.PI / 2); pane(D, H, W / 2, BASE + H / 2, 0, Math.PI / 2);
    const fr = K3.mat(0x14181d, { clearcoat: 1, roughness: .3 });
    [BASE + .01, BASE + H].forEach(y => { K3.mesh(new T.BoxGeometry(W + .02, .02, .02), fr, 0, y, D / 2, sc); K3.mesh(new T.BoxGeometry(W + .02, .02, .02), fr, 0, y, -D / 2, sc); K3.mesh(new T.BoxGeometry(.02, .02, D), fr, -W / 2, y, 0, sc); K3.mesh(new T.BoxGeometry(.02, .02, D), fr, W / 2, y, 0, sc); });
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(c => K3.mesh(new T.BoxGeometry(.015, H, .015), fr, c[0] * W / 2, BASE + H / 2, c[1] * D / 2, sc));
    // background poster inside back
    const bgT = K3.canvasTex(512, 256, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0e4f6e'); g.addColorStop(1, '#06283a'); x.fillStyle = g; x.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(80,180,140,${.1 + Math.random() * .2})`; x.beginPath(); x.ellipse(Math.random() * w, h - Math.random() * 120, 8 + Math.random() * 20, 30 + Math.random() * 60, 0, 0, 7); x.fill(); } });
    K3.mesh(new T.PlaneGeometry(W - .02, H - .02), new T.MeshBasicMaterial({ map: bgT }), 0, BASE + H / 2, -D / 2 - .005, sc);
    // water volume + surface
    S.water = new T.Mesh(new T.BoxGeometry(W - .02, .63, D - .02), new T.MeshPhysicalMaterial({ color: 0x8fdcf0, transparent: true, opacity: .16, roughness: .05, depthWrite: false })); S.water.position.y = BASE + .315 + .005; sc.add(S.water);
    const sg = new T.PlaneGeometry(W - .02, D - .02, 40, 16); S.surf = new T.Mesh(sg, new T.MeshPhysicalMaterial({ color: 0xbff0ff, transparent: true, opacity: .45, roughness: .02, clearcoat: 1, side: T.DoubleSide, depthWrite: false })); S.surf.rotation.x = -Math.PI / 2; S.surf.position.y = WTOP; sc.add(S.surf); S.surf0 = sg.attributes.position.array.slice();
    // gravel (instanced)
    const gn = 900, gg = new T.IcosahedronGeometry(.012, 0), gm = new T.MeshStandardMaterial({ roughness: .6 });
    const gi = new T.InstancedMesh(gg, gm, gn); const mm = new T.Matrix4(), q = new T.Quaternion(), cl = new T.Color();
    const gcols = [0xd8c7a3, 0xb79b74, 0x8d7a66, 0xe9dfc8, 0x6e6458];
    for (let i = 0; i < gn; i++) { const x = (Math.random() - .5) * (W - .05), z = (Math.random() - .5) * (D - .05); const y = BASE + .015 + Math.random() * .025 + (-z + D / 2) * .06; q.setFromEuler(new T.Euler(Math.random() * 3, Math.random() * 3, 0)); const s = .6 + Math.random() * .8; mm.compose(new T.Vector3(x, y, z), q, new T.Vector3(s, s * .7, s)); gi.setMatrixAt(i, mm); gi.setColorAt(i, cl.set(gcols[i % 5])); }
    gi.receiveShadow = true; sc.add(gi);
    // rocks
    [[-.35, -.12, .09], [.2, -.1, .07], [.42, .05, .05], [-.05, .08, .04]].forEach(r => { const m = K3.mesh(new T.DodecahedronGeometry(r[2], 1), K3.mat(0x7b8590, { roughness: .55, clearcoat: .3 }), r[0], BASE + .04 + r[2] * .4, r[1], sc); m.scale.set(1.3, .8, 1); m.rotation.y = r[0] * 5; });
    // plants pool (12)
    S.plants = [];
    const spots = [[-.55, -.18], [-.45, -.16], [-.3, -.19], [-.15, -.17], [0, -.19], [.13, -.16], [.3, -.18], [.46, -.17], [.56, -.1], [-.56, .02], [.55, .1], [-.2, -.02]];
    spots.forEach((sp, i) => { const p = plant(i % 3, .3 + Math.random() * .25); p.position.set(sp[0], BASE + .03, sp[1]); sc.add(p); S.plants.push(p); });
    // filter (inner), heater, air stone
    K3.mesh(K3.rb(.08, .3, .06, .01), K3.mat(0x1d2a38, { clearcoat: 1 }), .55, BASE + .42, -.2, sc);
    K3.mesh(new T.CylinderGeometry(.012, .012, .08, 12), K3.mat(0x1d2a38), .52, BASE + .6, -.17, sc).rotation.z = Math.PI / 2;
    const ht = new T.Group(); ht.position.set(-.58, BASE + .32, -.2); sc.add(ht);
    ht.add(new T.Mesh(new T.CylinderGeometry(.014, .014, .32, 16), K3.glass(0xffffff, { opacity: .35 })));
    S.coil = K3.mesh(new T.CylinderGeometry(.007, .007, .26, 10), K3.emis(0xff7a2a, .2), 0, 0, 0, ht); S.coil.castShadow = false;
    K3.mesh(new T.CylinderGeometry(.016, .016, .04, 16), K3.mat(0x1d2a38), 0, .18, 0, ht);
    K3.mesh(new T.CylinderGeometry(.02, .02, .015, 16), K3.mat(0x9aa6b2, { roughness: .9 }), -.42, BASE + .045, .12, sc);
    // air pump outside + tube
    K3.mesh(K3.rb(.14, .07, .09, .015), K3.mat(0xeef2f5, { clearcoat: 1 }), -.6, BASE + .035, .4, sc);
    S.pumpLed = K3.mesh(new T.SphereGeometry(.006, 8, 6), K3.emis(0x22c55e, 1.5), -.56, BASE + .072, .446, sc);
    const tube = new T.CatmullRomCurve3([new T.Vector3(-.6, BASE + .07, .4), new T.Vector3(-.55, BASE + .3, .32), new T.Vector3(-.5, WTOP + .06, .2), new T.Vector3(-.45, WTOP - .1, .15), new T.Vector3(-.42, BASE + .05, .12)]);
    sc.add(new T.Mesh(new T.TubeGeometry(tube, 40, .004, 6), K3.glass(0xd0f0ff, { opacity: .5 })));
    // bubbles
    S.bub = new T.InstancedMesh(new T.SphereGeometry(.005, 8, 6), new T.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: .7, roughness: 0, clearcoat: 1 }), 60);
    S.bubs = Array.from({ length: 60 }, () => ({ y: Math.random() * .6, x: 0, z: 0, s: .5 + Math.random() })); sc.add(S.bub);
    // lid + LED
    K3.mesh(K3.rb(W + .04, .035, D + .04, .012), K3.mat(0x1d2a38, { clearcoat: 1 }), 0, BASE + H + .03, 0, sc);
    S.led = K3.mesh(new T.BoxGeometry(W - .1, .006, .06), K3.emis(0xeaf6ff, 1.5), 0, BASE + H + .01, 0, sc); S.led.castShadow = false;
    S.spot = new T.SpotLight(0xeaf6ff, 1.2, 2, 1.1, .6); S.spot.position.set(0, BASE + H, 0); S.spot.target.position.set(0, BASE, 0); sc.add(S.spot); sc.add(S.spot.target);
    // fish pool (20)
    S.fish = [];
    for (let i = 0; i < 20; i++) {
      const type = i % 5 === 4 ? 'cat' : i % 5 >= 2 ? 'neon' : 'guppy'; const f = fishMesh(type);
      f.pos = new T.Vector3((Math.random() - .5) * 1, BASE + .15 + Math.random() * .4, (Math.random() - .5) * .3); f.vel = new T.Vector3(); f.tgt = f.pos.clone(); f.ph = Math.random() * 6;
      f.g.position.copy(f.pos); sc.add(f.g); S.fish.push(f);
    }
    // little props
    const pot = K3.mesh(new T.CylinderGeometry(.06, .045, .1, 20), K3.mat(0xf0f4f6, { clearcoat: 1 }), .64, BASE + .05, .38, sc);
    K3.mesh(new T.CylinderGeometry(.03, .03, .05, 16), K3.mat(0xf2c94c, { clearcoat: 1 }), .5, BASE + .025, .42, sc); // food jar
    K3.mesh(new T.CylinderGeometry(.031, .031, .012, 16), K3.mat(0xe04a4a), .5, BASE + .055, .42, sc);
    for (let k = 0; k < 7; k++) { const lf = new T.Mesh(new T.SphereGeometry(.05, 10, 6), K3.mat(0x2f9a4f)); lf.scale.set(1, .15, .4); lf.position.set(.64 + Math.cos(k * 2.4) * .03, BASE + .12 + k * .015, .38 + Math.sin(k * 2.4) * .03); lf.rotation.y = -k * 2.4; lf.rotation.z = .5; sc.add(lf); }

    const v = new T.Vector3(), grey = new T.Color(0x9aa3ab);
    st.onFrame((dt, t) => {
      const p = S.p, m = S.m; const e = effective(p, m); const stress = BS.clamp((75 - m.well) / 60, 0, 1);
      // day-night during runs
      const hour = S.running ? (S.dayF % 1) * 24 : 12; const lightOn = hour >= 8 && hour < 8 + e.light;
      const li = lightOn ? 1.6 : .15; S.led.material.emissiveIntensity = li; S.spot.intensity = lightOn ? 1.2 : .05;
      S.coil.material.emissiveIntensity = e.heater && p.temp > 21 ? 1.2 + Math.sin(t * 3) * .3 : .1;
      S.pumpLed.material.emissive.set(e.air > 0 ? 0x22c55e : 0x552222);
      S.water.material.color.set(0x8fdcf0).lerp(new T.Color(0x7aa84a), BS.clamp(m.algae / 120, 0, .7)); S.water.material.opacity = .14 + BS.clamp(m.nh3 * .4 + m.algae / 600, 0, .25);
      // surface waves
      const a = S.surf.geometry.attributes.position; for (let i = 0; i < a.count; i++) { const x = S.surf0[i * 3], y = S.surf0[i * 3 + 1]; a.array[i * 3 + 2] = Math.sin(x * 22 + t * 2.2) * .002 + Math.cos(y * 30 + t * 1.7) * .0015; } a.needsUpdate = true;
      // bubbles
      const nB = Math.round(60 * e.air / 100);
      S.bubs.forEach((b, i) => { if (i < nB) { b.y += dt * (.18 + b.s * .05); if (b.y > .6) b.y = 0; v.set(-.42 + Math.sin(b.y * 30 + i) * .01, BASE + .05 + b.y, .12 + Math.cos(b.y * 20 + i) * .01); mm.compose(v, q.identity(), new T.Vector3(b.s, b.s, b.s)); } else mm.makeScale(0, 0, 0); S.bub.setMatrixAt(i, mm); });
      S.bub.instanceMatrix.needsUpdate = true;
      // plants
      S.plants.forEach((pl, i) => { pl.visible = i < p.plants; pl.userData.segs.forEach((s, k) => { s.rotation.z = Math.sin(t * 1.1 + pl.userData.ph + k * .6) * (pl.userData.kind === 0 ? .05 : .12); s.rotation.x = Math.cos(t * .9 + pl.userData.ph + k) * .03; }); });
      // fish boids
      S.fish.forEach((f, i) => {
        const on = i < p.fish; f.g.visible = on; if (!on) return;
        const cat = f.type === 'cat'; const spd = (cat ? .05 : f.type === 'neon' ? .12 : .1) * (1 - stress * .65);
        if (f.pos.distanceTo(f.tgt) < .05 || Math.random() < .004) f.tgt.set((Math.random() - .5) * (W - .2), cat ? BASE + .07 + Math.random() * .04 : BASE + .12 + Math.random() * (stress > .5 ? .5 : .42) + (stress > .5 ? .05 : 0), (Math.random() - .5) * (D - .16));
        v.copy(f.tgt).sub(f.pos).normalize().multiplyScalar(spd); f.vel.lerp(v, Math.min(1, dt * 1.6)); f.pos.addScaledVector(f.vel, dt);
        f.g.position.copy(f.pos); f.g.position.y += Math.sin(t * 2 + f.ph) * .003;
        if (f.vel.lengthSq() > 1e-6) { const yaw = Math.atan2(-f.vel.z, f.vel.x); let d = yaw - f.g.rotation.y; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; f.g.rotation.y += d * Math.min(1, dt * 5); }
        f.tail.rotation.y = Math.sin(t * (cat ? 6 : 14) * (1 - stress * .5) + f.ph) * .45;
        f.mats.forEach(mt => mt.color.copy(mt.userData.base).lerp(grey, stress * .7));
        f.help.visible = stress > .45 && i % 3 === 0;
      });
      // time-lapse
      if (S.running) {
        S.dayF += dt / .6; while (S.m.day < Math.floor(S.dayF) && S.m.day < S.runTo) { day(p, S.m); refresh(); }
        if (S.m.day >= S.runTo) { S.running = false; S.onEnd && S.onEnd(); }
      }
      S.hud.innerHTML = `${I('clock')} <span>Күн</span> <b>${S.m.day}</b> <span style="margin-left:8px">Жайлылық</span> <b style="color:${S.m.well >= 70 ? '#22a35a' : S.m.well >= 45 ? '#e8a317' : '#e04a4a'}">${Math.round(S.m.well)}%</b>${lightOn ? '' : ' <span class="mute">· түн</span>'}`;
    });
  }

  /* ---------- UI ---------- */
  const STEPS = ['Баптау', '14 күн', 'Апат'];
  function setStep(n) {
    S.step = n; side.querySelectorAll('.steps i').forEach((c, i) => { c.className = i < n ? 'ok' : i === n ? 'on' : ''; });
    const task = side.querySelector('.aq-task'), act = side.querySelector('.aq-act');
    const lock = n === 1; S.ctls.forEach(c => c.querySelector('input').disabled = lock);
    if (n === 0) {
      task.innerHTML = `<h4>${I('target')} Тапсырма</h4><p class="small">Балықтарға жайлы орта жаса: 6 шарттың бәрі жасыл болсын.</p>`;
      act.innerHTML = `<button class="btn g" data-a="ok">${I('check')} Баптауды бекіту</button>`;
      act.querySelector('button').onclick = () => { if (checks(S.p).every(c => c[1])) { S.firstTry = S.firstTry == null ? true : S.firstTry; setStep(1); BS.guide && BS.guide.say('aquarium_s2'); } else { S.firstTry = false; BS.toast('Қызыл шарттарды түзет'); } };
    }
    if (n === 1) {
      task.innerHTML = `<h4>${I('chart')} Тапсырма</h4><p class="small">14 күн бақыла: жайлылық 70%-дан төмен түспесін.</p>`;
      act.innerHTML = `<button class="btn" data-a="run">${I('play')} 14 күнді бастау</button><canvas class="chart" style="margin-top:10px"></canvas>`;
      act.querySelector('[data-a=run]').onclick = () => run14();
    }
    if (n === 2) {
      S.emerg = S.emerg || (Math.random() < .5 ? 'power' : 'overfeed');
      startEmergency();
    }
    refresh();
  }
  function run14() {
    S.m = fresh(); S.m.temp = S.p.temp; S.dayF = 0; S.runTo = 14; S.running = true; S.emerg = null;
    side.querySelector('[data-a=run]').disabled = true;
    S.onEnd = () => {
      const h = S.m.hist; S.avg2 = h.reduce((s, r) => s + r[1], 0) / h.length; S.min2 = Math.min(...h.map(r => r[1]));
      const act = side.querySelector('.aq-act');
      act.insertAdjacentHTML('beforeend', `<div class="note ${S.avg2 >= 70 ? 'ok' : 'warn'}" style="margin-top:8px">Орташа жайлылық: <b>${Math.round(S.avg2)}%</b>, ең төмен: <b>${Math.round(S.min2)}%</b>.</div>
        <div class="row" style="margin-top:8px"><button class="btn ghost sm" data-a="again">${I('refresh')} Баптауды өзгерту</button><button class="btn g sm aq-glow" data-a="nx">${I('next')} Келесі</button></div>`);
      act.querySelector('[data-a=again]').onclick = () => setStep(0);
      act.querySelector('[data-a=nx]').onclick = () => { setStep(2); BS.guide && BS.guide.say('aquarium_s3'); };
    };
    if (BS.TEST) { while (S.m.day < 14) day(S.p, S.m); S.running = false; refresh(); S.onEnd(); }
  }
  function startEmergency() {
    S.m = fresh(); S.m.temp = S.p.temp; for (let i = 0; i < 4; i++) day(S.p, S.m); S.m.day = 0; S.m.hist = [];
    S.battery = false; S.changes = 0;
    if (S.emerg === 'power') { S.cut = 3; S.m.o2 = 4.2; } else { S.m.nh3 += .8; S.oldFeed = S.p.feed; S.p.feed = 6; S.ctlMap.feed.set(6); }
    S.m.well = Math.min(target(S.p, S.m), 55); S.saved = JSON.parse(JSON.stringify({ m: S.m, p: S.p, cut: S.cut }));
    const task = side.querySelector('.aq-task'), act = side.querySelector('.aq-act');
    task.innerHTML = `<h4>${I('bulb')} Апат!</h4><div class="aq-alert">${S.emerg === 'power' ? 'Жарық өшті: сүзгі мен компрессор 3 күн жұмыс істемейді.' : 'Біреу балықтарды артық тамақтандырды: суда аммиак көбейді.'}</div><p class="small" style="margin-top:6px">Балықтарға көмектес де, 5 күнді іске қос.</p>`;
    act.innerHTML = `<div class="aq-acts"><button class="btn sm aq-glow" data-a="wc">${I('drop')} Су ауыстыру 30%</button>${S.emerg === 'power' ? `<button class="btn sm v" data-a="bat">${I('wave')} Батареялы компрессор</button>` : `<button class="btn sm o" data-a="feed">Жемді азайту</button>`}</div>
      <button class="btn g" style="margin-top:10px" data-a="run5">${I('play')} 5 күнді бастау</button><canvas class="chart" style="margin-top:10px"></canvas>`;
    act.querySelector('[data-a=wc]').onclick = () => { if (S.changes >= 3) { BS.toast('Тым жиі ауыстыру балыққа стресс'); return; } S.changes++; ['nh3', 'no2'].forEach(k => S.m[k] *= .7); S.m.no3 *= .7; BS.toast(I('drop') + ` Су ауыстырылды (${S.changes}/3)`); refresh(); };
    const bb = act.querySelector('[data-a=bat]'); if (bb) bb.onclick = () => { S.battery = true; bb.disabled = true; bb.textContent = 'Компрессор қосулы'; refresh(); };
    const fb = act.querySelector('[data-a=feed]'); if (fb) fb.onclick = () => { const f = Math.max(1, Math.round(S.p.fish * .25)); S.p.feed = f; S.ctlMap.feed.set(f); refresh(); };
    act.querySelector('[data-a=run5]').onclick = () => run5();
    refresh();
  }
  function run5() {
    const act = side.querySelector('.aq-act'); act.querySelector('[data-a=run5]').disabled = true;
    S.dayF = S.m.day; S.runTo = S.m.day + 5; S.running = true;
    S.onEnd = () => {
      const fin = Math.min(...S.m.hist.map(r => r[1])); const ok = fin >= 65;
      act.insertAdjacentHTML('beforeend', `<div class="note ${ok ? 'ok' : 'warn'}" style="margin-top:8px">5 күндегі ең төмен жайлылық: <b>${Math.round(fin)}%</b>. ${ok ? 'Балықтар құтқарылды!' : 'Әлі де нашар — басқаша көмектесіп көр.'}</div>`);
      if (!ok) { const b = BS.h(`<button class="btn ghost sm" style="margin-top:8px">${I('refresh')} Апатты қайталау</button>`); b.onclick = () => { setStep(2); }; act.appendChild(b); return; }
      const score = Math.round(BS.clamp(S.avg2 || 0, 0, 100) * .4 + BS.clamp(S.min2 || 0, 0, 100) * .2 + fin * .4 - (S.firstTry === false ? 5 : 0));
      S.done = true;
      BS.labDone(side, 'aquarium', BS.clamp(score, 20, 100), `14 күн: орташа жайлылық ${Math.round(S.avg2)}%. Апаттан кейін: ${Math.round(fin)}%. Жануарларға қамқорлық — ғылыми білім мен жауапкершілік.`);
    };
    if (BS.TEST) { while (S.m.day < S.runTo) day(S.p, S.m); S.running = false; refresh(); S.onEnd(); }
  }
  function refresh() {
    if (!side) return;
    const ch = checks(S.p); const box = side.querySelector('.aq-chk');
    box.innerHTML = ch.map(c => `<div class="${c[1] ? 'ok' : ''}"><i></i>${c[0]}</div>`).join('');
    const ok = ch.every(c => c[1]); const b = side.querySelector('[data-a=ok]'); if (b) b.classList.toggle('aq-glow', ok);
    const m = S.m; const kp = (n, v, good, u) => `<div class="kpi ${good ? 'ok' : 'bad'}"><span>${n}</span><b>${v}${u || ''}</b></div>`;
    side.querySelector('.aq-kp').innerHTML = kp('O₂', m.o2.toFixed(1), m.o2 >= 6) + kp('NH₃', m.nh3.toFixed(2), m.nh3 <= .2) + kp('NO₃', Math.round(m.no3), m.no3 <= 40) + kp('Балдыр', Math.round(m.algae), m.algae <= 50, '%') + kp('Жайлы', Math.round(m.well), m.well >= 70, '%');
    const cv = side.querySelector('.aq-act canvas.chart');
    if (cv) cv.style.display = m.hist.length ? '' : 'none';
    if (cv && m.hist.length) { const h = m.hist; BS.chart(cv, { xLabel: 'күн', yMax: 100, xMax: Math.max(5, h[h.length - 1][0]), xMin: h[0][0] - 1, bands: [{ from: 70, to: 100 }], series: [{ data: h.map(r => [r[0], r[1]]), color: '#22a35a', label: 'Жайлылық', fill: true }, { data: h.map(r => [r[0], r[2]]), color: '#2563eb', label: 'O₂×10' }, { data: h.map(r => [r[0], r[3]]), color: '#e04a4a', label: 'NH₃×100' }, { data: h.map(r => [r[0], r[4]]), color: '#f08a24', label: 'Балдыр', dash: true }] }); }
  }

  function mount(r) {
    root = r; if (!document.getElementById('aq-css')) { const s = document.createElement('style'); s.id = 'aq-css'; s.textContent = css; document.head.appendChild(s); }
    S.p = { temp: 20, air: 30, light: 14, fish: 10, plants: 2, feed: 5, filter: 30 }; S.m = fresh(); S.step = 0; S.emerg = null; S.running = false; S.firstTry = null; S.avg2 = S.min2 = 0;
    r.innerHTML = `<div class="lab-grid"><div class="lab-3d aq3"><div class="ov tl glass aq-hud"></div><div class="ov bl glass small" style="padding:6px 10px">${I('eye')} Айналдыру: тышқанмен сүйре</div></div>
      <aside class="lab-side"><div class="card"><div class="steps">${STEPS.map((s, i) => `<i>${i + 1} · ${s}</i>`).join('')}</div><div class="aq-task task" style="padding-left:10px"></div></div>
      <div class="card aq-act"></div>
      <div class="card"><h4>${I('heart')} Балықтардың жайлылығы</h4><div class="aq-chk"></div><div class="aq-kp" style="margin-top:8px"></div></div>
      <div class="card aq-ctl"><h4>${I('gear')} Баптау</h4></div>
      <div class="card folded"><div class="fold-h"><h4 style="margin:0">${I('book')} Азот айналымы</h4></div><div class="fold-b small" style="margin-top:8px">Балық қалдығы мен артық жем → аммиак (NH₃, улы). Сүзгідегі бактериялар оны нитритке (NO₂), содан нитратқа (NO₃) айналдырады. Нитратты өсімдіктер сіңіреді. Артық жарық пен нитрат балдырды көбейтеді.</div></div></aside></div>`;
    side = r.querySelector('.lab-side'); S.hud = r.querySelector('.aq-hud');
    const cbox = r.querySelector('.aq-ctl'); S.ctls = []; S.ctlMap = {};
    const add = (k, lab, o) => { const c = BS.ctl(lab, Object.assign({ value: S.p[k] }, o), v => { S.p[k] = v; if (!S.running && S.step !== 1) { const e = effective(S.p, S.m); S.m.o2 = o2eq(S.p, S.m, e); S.m.temp = S.p.temp; S.m.well = S.step === 0 ? prew() : S.m.well; } refresh(); }); cbox.appendChild(c); S.ctls.push(c); S.ctlMap[k] = c; };
    add('temp', 'Температура', { min: 16, max: 32, unit: '°C' }); add('air', 'Аэрация', { min: 0, max: 100, step: 5, unit: '%' }); add('light', 'Жарық', { min: 2, max: 16, unit: 'сағ' });
    add('fish', 'Балық саны', { min: 2, max: 20 }); add('plants', 'Өсімдік', { min: 0, max: 12 }); add('feed', 'Жем', { min: 1, max: 6, unit: 'шымшым' }); add('filter', 'Сүзгі', { min: 0, max: 100, step: 5, unit: '%' });
    build(r.querySelector('.aq3'));
    S.m.o2 = o2eq(S.p, S.m, effective(S.p, S.m)); S.m.well = prew();
    setStep(0);
    window.__aq = { S, step: setStep, good: () => { Object.assign(S.p, { temp: 25, air: 60, light: 8, fish: 10, plants: 6, feed: 3, filter: 70 }); Object.keys(S.ctlMap).forEach(k => S.ctlMap[k].set(S.p[k])); refresh(); }, run: run14, run5, emerg: t => { S.emerg = t; setStep(2); }, cam: (p, t) => st.focus(p, t, true), side: () => side };
  }
  function unmount() { if (st) { st.dispose(); st = null; } S.running = false; root = side = null; delete window.__aq; }
  BS.lab.register('aquarium', { mount, unmount });
})();
