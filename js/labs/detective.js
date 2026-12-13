/* BIOSTEAM LAB — «Мәселе детективі: көл»: observe clues, sort qual/quant, measure with probes, build research question */
(function () {
  const BS = window.BS, T = window.THREE, K3 = BS.K3, I = BS.icon, esc = BS.esc;
  const css = `
  .det-obs{display:flex;flex-direction:column;gap:7px;max-height:300px;overflow:auto}
  .det-obs .it{padding:8px 10px;border-radius:12px;background:#f6f9fb;border:1px solid var(--line);font-size:12.5px;display:flex;flex-direction:column;gap:6px}
  .det-obs .it.ok{background:#eefaf2;border-color:#c5ebd3}.det-obs .it.bad{background:#fff1f1;border-color:#f3c4c4}
  .det-obs .seg button{padding:4px 9px;font-size:12px}
  .det-tb{width:100%;border-collapse:collapse;font-size:12.5px}.det-tb th,.det-tb td{border:1px solid var(--line);padding:6px;text-align:center}.det-tb th{background:#f3f7fa;font-size:11.5px;color:var(--mute)}
  .det-tb td.new{background:#e9f8ef;font-weight:700}
  .det-chips{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 2px}
  .det-chips button{border:1.5px solid var(--line2);background:#fff;border-radius:999px;padding:6px 11px;font:600 12.5px var(--fb);cursor:pointer;color:var(--ink2)}
  .det-chips button.on{border-color:var(--acc2);background:#eaf0ff;color:var(--ink)}
  .det-q{padding:12px 14px;border-radius:14px;background:linear-gradient(135deg,#f2fcfd,#f4f1ff);border:1px dashed #9fc9e8;font-weight:600;font-size:14px;line-height:1.45}
  .det-q i{font-style:normal;padding:1px 7px;border-radius:7px;background:#fff;border:1px solid var(--line2)}
  .det-q i.e{color:var(--mute);font-weight:500}
  .det-probe{position:absolute;left:50%;top:14px;transform:translateX(-50%);z-index:2;padding:8px 10px;display:flex;gap:8px;align-items:center}`;
  const CLUES = [
    { id: 'pipe', p: [16.2, 1.2, -6.2], q: 'q', t: 'Құбырдан көбікті, лайлы су көлге ағып жатыр' },
    { id: 'green', p: [11.5, .6, -4.2], q: 'q', t: 'Құбыр аузының жанында су ашық жасыл, лайлы' },
    { id: 'fish', p: [9.6, .7, -1.8], q: 'n', t: 'Су бетінде 5 өлі балық қалқып жүр' },
    { id: 'algae', p: [7.5, .6, -6.5], q: 'n', t: 'Балдыр қабаты көл бетінің шамамен 30%-ын жапқан' },
    { id: 'smell', p: [13.6, 1.4, -2.2], q: 'q', t: 'Жағадан шіріген жұмыртқа иісі шығады' },
    { id: 'bags', p: [21.5, 1.6, -9.5], q: 'n', t: 'Егістік шетінде 12 қап азот тыңайтқышы тұр' },
    { id: 'clear', p: [-12.5, 1.2, 6.2], q: 'q', t: 'Алыс жағада қамыс жасыл, су мөлдір' },
    { id: 'birds', p: [-9, 4.4, 1], q: 'n', t: 'Батыс жағада 14 шағала, құбыр жағында — 0' }
  ];
  const PTS = [
    { id: 'A', p: [12.6, 0, -4.4], d: 10, v: { T: 24.6, O: 2.7, N: 48, pH: 8.9 } },
    { id: 'B', p: [1.5, 0, 0], d: 120, v: { T: 23.9, O: 5.2, N: 21, pH: 8.2 } },
    { id: 'C', p: [-11, 0, 4.2], d: 300, v: { T: 23.3, O: 8.4, N: 5, pH: 7.5 } }
  ];
  const PROBES = { T: ['Термометр', '°C', 'thermo', 'T'], O: ['O₂ өлшегіш', 'мг/л', 'drop', 'O₂'], N: ['Нитрат жолағы', 'мг/л', 'filter', 'NO₃⁻'], pH: ['pH-метр', '', 'flask', 'pH'] };
  const IV = [['nit', 'Нитрат концентрациясы', 1], ['dist', 'Құбырдан қашықтық', 1], ['col', 'Судың түсі', 0], ['weather', 'Ауа райы', 0], ['fishn', 'Өлі балық саны', 0]];
  const DV = [['ox', 'еріген оттегі мөлшері', 1, 'еріген оттегі мөлшеріне'], ['alg', 'балдыр жамылғысының ауданы', 1, 'балдыр жамылғысының ауданына'], ['beauty', 'көлдің әдемілігі', 0, 'көлдің әдемілігіне'], ['fishdv', 'балықтардың тіршілігі', .6, 'балықтардың тіршілігіне']];
  const CV = [['temp', 'Су температурасы', 1], ['time', 'Өлшеу уақыты (тәулік мезгілі)', 1], ['depth', 'Сынама тереңдігі', 1], ['vol', 'Сынама көлемі', 1], ['mood', 'Құстардың көңіл-күйі', 0]];
  const IF = [['a', 'суға түсетін нитрат көбейсе', 1], ['b', 'көлге көбірек балық жіберсе', 0], ['c', 'күн ашық болса', 0]];
  const THEN = [['a', 'балдыр көбейіп, еріген оттегі азаяды', 1], ['b', 'оттегі көбейіп, балық көбейеді', 0], ['c', 'су мөлдір бола түседі', 0]];
  const SOL = ['Егістік пен көл арасына 30 м жасыл буферлік белдеу отырғызу', 'Құбыр аузына био-сүзгі (қамыс + құм + көмір) орнату', 'Тыңайтқышты датчик көрсеткішімен мөлшерлеп беру', 'Көлге аэратор орнату'];

  BS.lab.register('detective', (function () {
    let st, root, side, styleEl, S, water, wPos, wBase, algae, hot = [], birds = [], probe, probeAnim = null;
    function stepsHtml() { return ['1 · Бақылау', '2 · Өлшеу', '3 · Зерттеу сұрағы'].map((s, i) => `<i class="${i === S.step ? 'on' : i < S.step ? 'ok' : ''}">${s}</i>`).join(''); }

    /* ---------- 3D lake world ---------- */
    function noise(x, z) { return Math.sin(x * .21 + 1.3) * Math.cos(z * .17 - .4) * .6 + Math.sin(x * .07 - z * .09) * 1.1 + Math.sin(x * .5 + z * .43) * .12; }
    const lakeD = (x, z) => { const a = Math.atan2(z, x); const r = 1 + Math.sin(a * 3 + .6) * .08 + Math.sin(a * 5 - 1) * .05; return Math.hypot(x / 16, z / 10.5) / r; };
    function build(host) {
      st = K3.stage(host, { cam: [9, 21, 31], target: [7, 0, -4], fov: 46, ground: false, shadowSize: 30, orbit: { minDist: 8, maxDist: 60, maxPolar: 1.38 }, exposure: 1.0, fog: [0xcfe3ee, 70, 150] });
      st.hemi.intensity = .32; st.sun.intensity = 1.5; st.renderer.toneMappingExposure = .95;
      const sc = st.scene; sc.background = new T.Color(0xcfe3ee);
      st.sun.position.set(20, 30, 12); st.sun.shadow.camera.far = 120;
      // sky dome gradient
      const sky = new T.Mesh(new T.SphereGeometry(150, 32, 16), new T.MeshBasicMaterial({ side: T.BackSide, fog: false, map: K3.canvasTex(4, 256, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#5fa8de'); g.addColorStop(.45, '#a9d3ef'); g.addColorStop(.55, '#dcecf3'); g.addColorStop(1, '#dcecf3'); x.fillStyle = g; x.fillRect(0, 0, w, h); }) })); sc.add(sky);
      // terrain
      const tg = new T.PlaneGeometry(110, 110, 180, 180); tg.rotateX(-Math.PI / 2); const tp = tg.attributes.position; const col = new Float32Array(tp.count * 3); const c = new T.Color();
      for (let i = 0; i < tp.count; i++) {
        const x = tp.getX(i), z = tp.getZ(i); const d = lakeD(x, z); let h;
        if (d < 1) h = -1.6 * (1 - d * d) + .05; else h = Math.min(1, (d - 1) * 4) * .35 + Math.max(0, d - 1.4) * noise(x, z) * 1.6 + Math.max(0, d - 1.2) * .8;
        const field = x > 17 && z < -3 && x < 40 && z > -30;
        if (field) h = .45 + Math.sin(x * 2.2) * .05;
        tp.setY(i, h);
        if (d < .98) c.setHex(0x5b6b42).lerp(new T.Color(0x3d4a2c), 1 - d);
        else if (d < 1.1) c.setHex(0xc9b483);
        else if (field) c.setHex(Math.sin(x * 2.2) > 0 ? 0x9b8a4a : 0x6f8a36);
        else { c.setHex(0x3f7f2f).lerp(new T.Color(0x6a9f3c), (noise(x * 2, z * 2) + 1) / 3); }
        col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
      }
      tg.setAttribute('color', new T.BufferAttribute(col, 3)); tg.computeVertexNormals();
      const terr = new T.Mesh(tg, new T.MeshStandardMaterial({ vertexColors: true, roughness: .92, envMapIntensity: .35 })); terr.receiveShadow = true; sc.add(terr);
      // water
      const wg = new T.PlaneGeometry(38, 26, 110, 76); wg.rotateX(-Math.PI / 2); wPos = wg.attributes.position; wBase = Float32Array.from(wPos.array);
      const wc = new Float32Array(wPos.count * 3);
      for (let i = 0; i < wPos.count; i++) { const x = wPos.getX(i), z = wPos.getZ(i); const dp = Math.hypot(x - 14, z + 5); const k = BS.clamp(1 - dp / 16, 0, 1); c.setHex(0x2e7fa3).lerp(new T.Color(0x6f9a2a), k * k * .95); wc[i * 3] = c.r; wc[i * 3 + 1] = c.g; wc[i * 3 + 2] = c.b; }
      wg.setAttribute('color', new T.BufferAttribute(wc, 3));
      water = new T.Mesh(wg, new T.MeshPhysicalMaterial({ vertexColors: true, roughness: .07, metalness: 0, clearcoat: 1, clearcoatRoughness: .05, transparent: true, opacity: .9, envMapIntensity: 1.3 })); water.position.y = -.02; water.receiveShadow = true; sc.add(water);
      // algae bloom (instanced scum)
      const ag = new T.CircleGeometry(.5, 10); ag.rotateX(-Math.PI / 2); algae = new T.InstancedMesh(ag, K3.mat(0x5e9a1e, { roughness: .5, clearcoat: .4, envMapIntensity: .45 }), 220); const m4 = new T.Matrix4(); const q = new T.Quaternion();
      algae.userData.base = [];
      for (let i = 0; i < 220; i++) { let x, z; do { const a = Math.random() * 6.28, r = Math.pow(Math.random(), .7) * 9; x = 12 + Math.cos(a) * r * 1.2; z = -4.5 + Math.sin(a) * r * .8; } while (lakeD(x, z) > .95); const s = .6 + Math.random() * 1.8; algae.userData.base.push([x, z, s, Math.random() * 6]); m4.compose(new T.Vector3(x, .04, z), q, new T.Vector3(s, 1, s * (.6 + Math.random() * .6))); algae.setMatrixAt(i, m4); }
      sc.add(algae);
      // reeds (instanced) + cattail heads
      const rg = new T.CylinderGeometry(.018, .035, 1.6, 5); rg.translate(0, .8, 0); const reeds = new T.InstancedMesh(rg, K3.mat(0x6c9a3c, { roughness: .6 }), 520);
      const hg = new T.CapsuleGeometry(.05, .22, 4, 8); const heads = new T.InstancedMesh(hg, K3.mat(0x6b4a2b, { roughness: .8 }), 520); let n = 0;
      const clusters = [[-13, 5, 3], [-10, -7, 2.4], [-3, 10.3, 2.2], [5, 10, 2], [-15.5, -1, 2.4]];
      clusters.forEach(([cx, cz, r]) => { for (let i = 0; i < 104; i++) { const a = Math.random() * 6.28, rr = Math.random() * r; const x = cx + Math.cos(a) * rr, z = cz + Math.sin(a) * rr; const d = lakeD(x, z); if (d < .86 || d > 1.12) { i--; if (Math.random() < .02) break; continue; } const s = .7 + Math.random() * .6; const e = new T.Euler((Math.random() - .5) * .25, Math.random() * 6, (Math.random() - .5) * .25); q.setFromEuler(e); m4.compose(new T.Vector3(x, -.3, z), q, new T.Vector3(1, s, 1)); reeds.setMatrixAt(n, m4); const top = new T.Vector3(0, 1.6 * s - .1, 0).applyEuler(e); m4.compose(new T.Vector3(x + top.x, -.3 + top.y, z + top.z), q, new T.Vector3(1, 1, 1)); heads.setMatrixAt(n, m4); n++; if (n >= 520) return; } });
      reeds.count = heads.count = n; reeds.castShadow = true; sc.add(reeds, heads);
      // lily pads on clean side
      for (let i = 0; i < 26; i++) { const x = -9 - Math.random() * 5, z = 1 + Math.random() * 6; if (lakeD(x, z) > .9) continue; const lp = K3.mesh(new T.CylinderGeometry(.35 + Math.random() * .2, .35, .02, 18, 1, false, .3, 5.9), K3.mat(0x3f9a46, { clearcoat: .8 }), x, .03, z, sc); lp.rotation.y = Math.random() * 6; if (i % 5 === 0) { const fl = K3.mesh(new T.ConeGeometry(.12, .16, 8), K3.mat(0xffd3e6), x, .1, z, sc); } }
      // trees
      const trunkG = new T.CylinderGeometry(.14, .22, 2, 8); trunkG.translate(0, 1, 0); const folG = new T.IcosahedronGeometry(1.3, 1);
      const trunks = new T.InstancedMesh(trunkG, K3.mat(0x6b4a33, { roughness: .8 }), 70), fol = new T.InstancedMesh(folG, new T.MeshStandardMaterial({ roughness: .6, color: 0xffffff, envMapIntensity: .4 }), 210); let tn = 0, fn = 0;
      for (let i = 0; i < 400 && tn < 70; i++) { const a = Math.random() * 6.28, r = 21 + Math.random() * 26; const x = Math.cos(a) * r, z = Math.sin(a) * r * .8; if (x > 15 && z < -1 && x < 42 && z > -32) continue; if (lakeD(x, z) < 1.35) continue; const y = 0; const s = .8 + Math.random() * .7;
        m4.compose(new T.Vector3(x, terrH(x, z) - .1, z), q.identity(), new T.Vector3(s, s, s)); trunks.setMatrixAt(tn++, m4);
        for (let k = 0; k < 3; k++) { m4.compose(new T.Vector3(x + (Math.random() - .5) * 1.2 * s, terrH(x, z) + (2 + k * .7) * s, z + (Math.random() - .5) * 1.2 * s), q.identity(), new T.Vector3(s * (1 - k * .18), s * (1 - k * .15), s * (1 - k * .18))); fol.setMatrixAt(fn, m4); fol.setColorAt(fn, new T.Color().setHSL(.26 + Math.random() * .07, .62, .26 + Math.random() * .1)); fn++; } }
      trunks.count = tn; fol.count = fn; trunks.castShadow = fol.castShadow = true; sc.add(trunks, fol);
      // farm: pipe, barn, bags, tractor-ish
      const pipeM = K3.metal(0x8a96a3, { roughness: .35 });
      const p1 = new T.Vector3(24, .9, -10), p2 = new T.Vector3(15.4, .2, -5.6); const pipe = K3.mesh(new T.CylinderGeometry(.32, .32, p1.distanceTo(p2), 24), pipeM, 0, 0, 0, sc); pipe.position.copy(p1).add(p2).multiplyScalar(.5); pipe.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), p2.clone().sub(p1).normalize());
      const ring = K3.mesh(new T.TorusGeometry(.34, .07, 12, 24), K3.metal(0x5c6670), p2.x, p2.y, p2.z, sc); ring.quaternion.copy(pipe.quaternion); ring.rotateX(Math.PI / 2);
      const flowG = new T.CylinderGeometry(.22, .5, 1.4, 16, 1, true); const flow = K3.mesh(flowG, new T.MeshPhysicalMaterial({ color: 0xa69a6a, transparent: true, opacity: .7, roughness: .2, side: T.DoubleSide }), 14.8, -.3, -5.2, sc); flow.rotation.z = .5; flow.rotation.y = .6;
      const foam = []; for (let i = 0; i < 26; i++) { const f = K3.mesh(new T.SphereGeometry(.12 + Math.random() * .14, 10, 8), K3.mat(0xf4f1e4, { roughness: .4 }), 14 - Math.random() * 2.6, .05, -5 + (Math.random() - .5) * 2.4, sc); f.scale.y = .4; foam.push(f); }
      const barn = new T.Group(); barn.position.set(30, .45, -16); barn.rotation.y = -.5; sc.add(barn);
      K3.mesh(K3.rb(6, 3.2, 4.4, .08), K3.mat(0xb8463b, { roughness: .55 }), 0, 1.6, 0, barn);
      const roof = K3.mesh(new T.CylinderGeometry(2.6, 2.6, 6.3, 3, 1), K3.mat(0x3b4552, { roughness: .4, metalness: .3 }), 0, 3.6, 0, barn); roof.rotation.z = Math.PI / 2; roof.rotation.x = Math.PI / 2; roof.scale.set(1, 1, .6);
      K3.mesh(new T.BoxGeometry(1.6, 2, .1), K3.mat(0xf4efe4), 0, 1.1, 2.22, barn);
      const silo = K3.mesh(new T.CylinderGeometry(1.1, 1.1, 5.5, 28), K3.metal(0xcfd6dc, { roughness: .3 }), 34, 3.2, -12, sc); K3.mesh(new T.SphereGeometry(1.1, 28, 14, 0, 6.3, 0, Math.PI / 2), K3.metal(0xcfd6dc), 34, 5.95, -12, sc);
      for (let i = 0; i < 12; i++) { const b = K3.mesh(K3.rb(.8, .4, .55, .14), K3.mat(i % 2 ? 0xf2f2ec : 0xe8e3d0, { roughness: .7 }), 20.5 + (i % 4) * .85, .65 + Math.floor(i / 4) * .4, -9.6 + (i % 3) * .1, sc); b.rotation.y = (Math.random() - .5) * .3; if (i < 4) { const lbl = K3.mesh(new T.PlaneGeometry(.4, .2), K3.mat(0x2563eb), b.position.x, b.position.y, b.position.z + .281, sc); } }
      // dead fish
      for (let i = 0; i < 5; i++) { const f = new T.Group(); K3.mesh(new T.SphereGeometry(.35, 20, 12), K3.metal(0xc8d1d8, { roughness: .35, metalness: .6 }), 0, 0, 0, f).scale.set(1.5, .55, .4); const tl = K3.mesh(new T.ConeGeometry(.22, .4, 4), K3.metal(0xaab4bd, { metalness: .5 }), -.6, 0, 0, f); tl.rotation.z = Math.PI / 2; tl.scale.z = .3; K3.mesh(new T.SphereGeometry(.05, 8, 6), K3.mat(0x111111), .38, .07, .12, f); f.position.set(9 + Math.random() * 3, .05, -3 + Math.random() * 2.6); f.rotation.set(Math.PI / 2 * .9, Math.random() * 6, 0); f.userData.ph = Math.random() * 6; sc.add(f); foam.push(f); }
      // gulls
      const wingShape = new T.Shape(); wingShape.moveTo(0, 0); wingShape.bezierCurveTo(.25, .18, .7, .2, 1.05, .05); wingShape.lineTo(.8, -.08); wingShape.bezierCurveTo(.5, -.1, .2, -.16, 0, -.2); wingShape.closePath();
      const wingG = new T.ShapeGeometry(wingShape, 12); wingG.rotateX(-Math.PI / 2);
      const wingTex = K3.canvasTex(64, 64, (x, w, h) => { x.fillStyle = '#f4f6f8'; x.fillRect(0, 0, w, h); x.fillStyle = '#5a6470'; x.fillRect(w * .78, 0, w * .22, h); });
      const wingM = new T.MeshStandardMaterial({ color: 0xffffff, map: wingTex, side: T.DoubleSide, roughness: .6 });
      { const uv = wingG.attributes.uv, pp = wingG.attributes.position; for (let k = 0; k < uv.count; k++) uv.setXY(k, pp.getX(k) / 1.05, .5); }
      for (let i = 0; i < 7; i++) { const b = new T.Group(); const body = K3.mesh(new T.SphereGeometry(.13, 16, 12), K3.mat(0xfafbfc, { roughness: .5 }), 0, 0, 0, b); body.scale.set(2.4, 1, 1);
        K3.mesh(new T.SphereGeometry(.1, 14, 10), K3.mat(0xffffff), .3, .06, 0, b); const bk = K3.mesh(new T.ConeGeometry(.03, .14, 8), K3.mat(0xf2a516), .44, .05, 0, b); bk.rotation.z = -Math.PI / 2;
        const tl = K3.mesh(new T.ConeGeometry(.09, .22, 4), K3.mat(0xdfe5ea), -.36, 0, 0, b); tl.rotation.z = Math.PI / 2; tl.scale.z = .3;
        const wl = new T.Group(), wr = new T.Group(); b.add(wl, wr); const ml = new T.Mesh(wingG, wingM); ml.rotation.y = Math.PI / 2; ml.position.x = .08; wl.add(ml); const mr = new T.Mesh(wingG, wingM); mr.rotation.y = -Math.PI / 2; mr.position.x = .08; mr.scale.x = -1; wr.add(mr); ml.castShadow = mr.castShadow = true;
        b.userData = { wl, wr, r: 3 + Math.random() * 4, ph: i * .9, h: 6 + Math.random() * 3 }; sc.add(b); birds.push(b); }
      // sample points (buoys + labels)
      PTS.forEach(pt => { const g = new T.Group(); g.position.set(pt.p[0], 0, pt.p[2]); sc.add(g); K3.mesh(new T.SphereGeometry(.32, 24, 16), K3.mat(0xe8463a, { clearcoat: 1 }), 0, .1, 0, g); K3.mesh(new T.CylinderGeometry(.33, .33, .14, 24), K3.mat(0xffffff), 0, .1, 0, g); K3.mesh(new T.CylinderGeometry(.03, .03, 1.1, 8), K3.metal(), 0, .65, 0, g); const flag = K3.mesh(new T.PlaneGeometry(.5, .32), K3.mat(0x0ea5b7, { side: T.DoubleSide }), .26, 1.05, 0, g);
        const rg = K3.mesh(new T.RingGeometry(.7, .85, 40), new T.MeshBasicMaterial({ color: 0x0ea5b7, transparent: true, opacity: .8, side: T.DoubleSide }), 0, .04, 0, g); rg.rotation.x = -Math.PI / 2; g.userData = { pt, ring: rg }; pt.g = g; st.tag(`${pt.id} нүктесі · ${pt.d} м`, g, 1.6, 'lite'); });
      // probe tool
      probe = new T.Group(); K3.mesh(new T.CylinderGeometry(.06, .06, 1.6, 12), K3.metal(0xd5dce2), 0, .8, 0, probe); K3.mesh(K3.rb(.5, .34, .16, .05), K3.mat(0x0d2238, { clearcoat: 1 }), 0, 1.75, 0, probe); probe.userData.scr = K3.mesh(new T.PlaneGeometry(.4, .22), K3.emis(0x37e0a0, .8), 0, 1.76, .081, probe); probe.visible = false; sc.add(probe);
      // clue hotspots
      const hexTex = K3.canvasTex(128, 128, (x) => { x.translate(64, 64); x.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; x.lineTo(Math.cos(a) * 54, Math.sin(a) * 54); } x.closePath(); const g = x.createLinearGradient(-50, -50, 50, 50); g.addColorStop(0, '#ffb347'); g.addColorStop(1, '#f07824'); x.fillStyle = g; x.fill(); x.lineWidth = 8; x.strokeStyle = '#fff'; x.stroke(); x.fillStyle = '#fff'; x.font = 'bold 64px Inter,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('?', 0, 4); });
      const okTex = K3.canvasTex(128, 128, (x) => { x.translate(64, 64); x.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; x.lineTo(Math.cos(a) * 54, Math.sin(a) * 54); } x.closePath(); x.fillStyle = '#1f9d55'; x.fill(); x.lineWidth = 8; x.strokeStyle = '#fff'; x.stroke(); x.strokeStyle = '#fff'; x.lineWidth = 12; x.beginPath(); x.moveTo(-22, 2); x.lineTo(-6, 18); x.lineTo(24, -16); x.stroke(); });
      CLUES.forEach(cl => { const s = new T.Sprite(new T.SpriteMaterial({ map: hexTex, depthTest: false, transparent: true })); s.renderOrder = 10; s.scale.setScalar(1.3); s.position.fromArray(cl.p); s.userData = { cl, okTex }; sc.add(s); hot.push(s); cl.s = s; if (S.found.includes(cl.id)) s.material.map = okTex; });
      st.onFrame((dt, t) => {
        // waves
        for (let i = 0; i < wPos.count; i++) { const x = wBase[i * 3], z = wBase[i * 3 + 2]; wPos.setY(i, Math.sin(x * .7 + t * 1.3) * .05 + Math.cos(z * .9 - t * 1.1) * .04 + Math.sin((x + z) * 1.9 + t * 2.1) * .015); }
        wPos.needsUpdate = true; water.geometry.computeVertexNormals();
        algae.userData.base.forEach((b, i) => { m4.compose(new T.Vector3(b[0] + Math.sin(t * .5 + b[3]) * .08, .05 + Math.sin(t + b[3]) * .02, b[1]), q.identity(), new T.Vector3(b[2], 1, b[2] * .8)); algae.setMatrixAt(i, m4); }); algae.instanceMatrix.needsUpdate = true;
        foam.forEach((f, i) => { f.position.y = .05 + Math.sin(t * 1.4 + i) * .04; });
        birds.forEach(b => { const u = b.userData, a = t * .35 + u.ph; b.position.set(-9 + Math.cos(a) * u.r, u.h + Math.sin(a * 2) * .3, 1 + Math.sin(a) * u.r); b.rotation.y = -a - Math.PI / 2; const fl = Math.sin(t * 9 + u.ph) * .5; u.wl.rotation.x = -fl; u.wr.rotation.x = fl; });
        hot.forEach((s, i) => { const k = S.found.includes(s.userData.cl.id) ? 1.4 : 1.9 + Math.sin(t * 3 + i) * .2; s.scale.setScalar(k); });
        PTS.forEach((pt, i) => { pt.g.userData.ring.scale.setScalar(1 + ((t * .8 + i * .3) % 1) * .6); pt.g.userData.ring.material.opacity = S.step === 1 ? .9 - ((t * .8 + i * .3) % 1) * .8 : 0; });
        if (probeAnim) { probeAnim.t += dt * (BS.TEST ? 99 : 1.6); const k = Math.min(1, probeAnim.t); probe.position.lerpVectors(probeAnim.from, probeAnim.to, k); probe.position.y += Math.sin(k * Math.PI) * 2 - (k >= 1 ? .5 : 0); if (k >= 1) { const cb = probeAnim.cb; probeAnim = null; cb(); } }
      });
      st.onClick(e => {
        if (S.step === 0) { const h = st.pick(e, hot, false); if (h) foundClue(h.object.userData.cl); return; }
        if (S.step === 1) { const h = st.pick(e, PTS.map(p => p.g)); if (!h) return; let o = h.object; while (o && !o.userData.pt) o = o.parent; if (o) measure(o.userData.pt); }
      });
    }
    function terrH(x, z) { const d = lakeD(x, z); return d < 1 ? -1.6 * (1 - d * d) : Math.min(1, (d - 1) * 4) * .35 + Math.max(0, d - 1.4) * noise(x, z) * 1.6 + Math.max(0, d - 1.2) * .8; }

    /* ---------- step 1: observations ---------- */
    function foundClue(cl) {
      if (S.found.includes(cl.id)) return; S.found.push(cl.id); cl.s.material.map = cl.s.userData.okTex; cl.s.material.needsUpdate = true;
      st.focus([cl.p[0] + 7, cl.p[1] + 6, cl.p[2] + 8], cl.p); BS.toast(I('eye') + ' Бақылау журналына жазылды'); render();
    }
    const go = el => BS.goHi && BS.goHi(root, el);
    function renderObs(box) {
      box.innerHTML = `<h4>${I('book')} Бақылау журналы</h4><p class="small mute"><b>Сапалық</b> — түсі, иісі. <b>Сандық</b> — сан, өлшем.</p>
        <div class="det-obs">${S.found.map(id => { const cl = CLUES.find(c => c.id === id); const st2 = S.checked ? (S.sort[id] === cl.q ? 'ok' : 'bad') : ''; return `<div class="it ${st2}" data-id="${id}"><span>${esc(cl.t)}</span><div class="seg"><button data-v="q" class="${S.sort[id] === 'q' ? 'on' : ''}">Сапалық</button><button data-v="n" class="${S.sort[id] === 'n' ? 'on' : ''}">Сандық</button></div></div>`; }).join('') || '<span class="small mute">Көлдегі қызғылт сары «?» белгілерін бас.</span>'}</div>
        <div class="row small" style="margin-top:8px"><span>Табылды: <b>${S.found.length}</b>/8 (кемінде 6)</span><span class="sp"></span><span>Сапалық: <b>${Object.values(S.sort).filter(v => v === 'q').length}</b> · Сандық: <b>${Object.values(S.sort).filter(v => v === 'n').length}</b></span></div>
        <button class="btn sm" data-a="chk" style="margin-top:10px" ${S.found.length >= 6 && S.found.every(id => S.sort[id]) ? '' : 'disabled'}>${I('check')} Журналды тексеру</button>${S.found.length >= 6 && S.found.every(id => S.sort[id]) ? '' : `<span class="bs-hint">${S.found.length < 6 ? `Тағы ${6 - S.found.length} «?» белгісін тап.` : 'Әр жазбаға «Сапалық» не «Сандық» таңда.'}</span>`}`;
      go(S.found.length < 6 ? null : !S.found.every(id => S.sort[id]) ? ([...box.querySelectorAll('.it')].find(it => !S.sort[it.dataset.id]) || box).querySelector('.seg') : box.querySelector('[data-a=chk]'));
      box.querySelectorAll('.it').forEach(it => it.onclick = e => { const b = e.target.closest('button'); if (!b) return; S.sort[it.dataset.id] = b.dataset.v; S.checked = false; render(); });
      box.querySelector('[data-a=chk]').onclick = () => {
        S.checked = true; const ok = S.found.filter(id => S.sort[id] === CLUES.find(c => c.id === id).q).length; S.obsScore = ok / S.found.length * Math.min(1, S.found.length / 6);
        render(); if (ok === S.found.length) BS.toast(I('check') + ' Барлық жазба дұрыс ажыратылды!'); else BS.toast(`${ok}/${S.found.length} дұрыс. Қызыл жазбаларды түзетуге болады.`);
        setTimeout(() => { S.step = 1; render(); st.focus([9, 21, 31], [4, 0, -2]); BS.guide.say('detective_s2'); }, BS.TEST ? 0 : 1600);
      };
    }
    /* ---------- step 2: measurements ---------- */
    function measure(pt) {
      if (!S.probe) { BS.toast('Алдымен өлшеу құралын таңда'); return; }
      const key = pt.id + S.probe; if (S.data[key] != null) { BS.toast('Бұл нүктеде бұл шама өлшенген'); return; }
      if (probeAnim && !BS.TEST) return; probe.visible = true; const from = probe.position.clone(); if (from.lengthSq() === 0) from.set(18, 1, -2);
      probeAnim = { t: 0, from, to: new T.Vector3(pt.p[0] + .6, 0, pt.p[2] + .4), cb: () => {
        const v = pt.v[S.probe]; const noise = S.probe === 'pH' ? (Math.random() - .5) * .1 : S.probe === 'N' ? Math.round((Math.random() - .5) * 2) : (Math.random() - .5) * .2;
        S.data[key] = +(v + noise).toFixed(S.probe === 'N' ? 0 : 1); S.lastKey = key; BS.toast(`${PROBES[S.probe][0]} · ${pt.id}: <b>${S.data[key]} ${PROBES[S.probe][1]}</b>`); render();
      } };
      if (BS.TEST) { const cb = probeAnim.cb; probeAnim = null; probe.position.copy(new T.Vector3(pt.p[0] + .6, -.5, pt.p[2] + .4)); cb(); }
    }
    function renderMeas(box) {
      const cnt = Object.keys(S.data).length; const need = ['AO', 'BO', 'CO', 'AN', 'BN', 'CN'].every(k => S.data[k] != null);
      box.innerHTML = `<h4>${I('thermo')} Өлшеу кестесі</h4><p class="small mute">Құрал таңда → A, B, C қалқымасын бас. O₂ мен нитратты үш нүктеде өлше.</p>
        <table class="det-tb"><tr><th>Нүкте</th><th>м</th>${Object.keys(PROBES).map(k => `<th>${PROBES[k][3]}${PROBES[k][1] ? ', ' + PROBES[k][1] : ''}</th>`).join('')}</tr>
        ${PTS.map(pt => `<tr><td><b>${pt.id}</b></td><td>${pt.d}</td>${Object.keys(PROBES).map(k => `<td class="${S.lastKey === pt.id + k ? 'new' : ''}">${S.data[pt.id + k] != null ? S.data[pt.id + k] : '—'}</td>`).join('')}</tr>`).join('')}</table>
        <canvas class="chart" style="margin-top:10px"></canvas>
        <div class="row small" style="margin-top:8px"><span>Өлшеулер: <b>${cnt}</b>/12</span><span class="sp"></span><button class="btn sm" data-a="go" ${need ? '' : 'disabled'}>${I('next')} Сұрақ құрастыру</button></div>${need ? '' : '<span class="bs-hint">Батырма ашылу үшін O₂ мен нитратты A, B, C нүктелерінде өлше.</span>'}`;
      go(need ? box.querySelector('[data-a=go]') : !S.probe ? root.querySelector('.det-probe') : null);
      const ser = (k, color, label) => ({ label, color, dots: true, data: PTS.filter(p => S.data[p.id + k] != null).map(p => [p.d, S.data[p.id + k]]) });
      requestAnimationFrame(() => { const cv = box.querySelector('canvas.chart'); if (cv) BS.chart(cv, { series: [ser('O', '#2563eb', 'O₂, мг/л'), ser('N', '#e08a24', 'Нитрат/5'), ser('T', '#e04a4a', 'T/3')].map(s => s.label === 'Нитрат/5' ? Object.assign(s, { data: s.data.map(p => [p[0], p[1] / 5]) }) : s.label === 'T/3' ? Object.assign(s, { data: s.data.map(p => [p[0], p[1] / 3]), dash: true }) : s), xMin: 0, xMax: 320, yMin: 0, yMax: 11, xLabel: 'қашықтық, м' }); });
      box.querySelector('[data-a=go]').onclick = () => { S.measScore = Math.min(1, cnt / 10); S.step = 2; render(); BS.guide.say('detective_s3'); };
    }
    /* ---------- step 3: research question constructor ---------- */
    function chips(list, sel, multi, key) { return `<div class="det-chips" data-k="${key}">${list.map(c => `<button data-v="${c[0]}" class="${(multi ? (sel || []).includes(c[0]) : sel === c[0]) ? 'on' : ''}">${c[1]}</button>`).join('')}</div>`; }
    function renderQ(box) {
      const iv = IV.find(x => x[0] === S.q.iv), dv = DV.find(x => x[0] === S.q.dv), f = IF.find(x => x[0] === S.q.if), th = THEN.find(x => x[0] === S.q.then);
      box.innerHTML = `<h4>${I('bulb')} Зерттеу сұрағының конструкторы</h4>
        <label class="f">Тәуелсіз айнымалы (өзгертеміз)</label>${chips(IV, S.q.iv, 0, 'iv')}
        <label class="f">Тәуелді айнымалы (біз өлшейміз)</label>${chips(DV, S.q.dv, 0, 'dv')}
        <label class="f">Тұрақты шамалар (бірнешеуі)</label>${chips(CV, S.q.cv, 1, 'cv')}
        <div class="det-q" style="margin-top:10px">${iv ? `<i>${iv[1]}</i>` : '<i class="e">тәуелсіз айнымалы</i>'} көлдегі ${dv ? `<i>${dv[3]}</i>` : '<i class="e">тәуелді айнымалыға</i>'} қалай әсер етеді?</div>
        <label class="f">Болжам: «Егер …, онда …»</label>${chips(IF, S.q.if, 0, 'if')}${chips(THEN, S.q.then, 0, 'then')}
        <div class="det-q" style="margin-top:6px">Егер ${f ? `<i>${f[1]}</i>` : '<i class="e">…</i>'}, онда ${th ? `<i>${th[1]}</i>` : '<i class="e">…</i>'}.</div>
        <label class="f">Инженерлік шешім (қалауың бойынша)</label><div class="det-chips" data-k="sol">${SOL.map((s, i) => `<button data-v="${i}" class="${S.q.sol.includes(String(i)) ? 'on' : ''}">${s}</button>`).join('')}</div>
        <button class="btn g" data-a="fin" style="margin-top:12px" ${iv && dv && f && th ? '' : 'disabled'}>${I('check')} Сұрақты бағалау</button>${iv && dv && f && th ? '' : '<span class="bs-hint">Төрт топтан бір-бір чип таңда (айнымалылар және «Егер / онда»).</span>'}`;
      go(iv && dv && f && th ? box.querySelector('[data-a=fin]') : box.querySelector(`.det-chips[data-k=${!iv ? 'iv' : !dv ? 'dv' : !f ? 'if' : 'then'}]`));
      box.querySelectorAll('.det-chips').forEach(g => g.onclick = e => { const b = e.target.closest('button'); if (!b) return; const k = g.dataset.k; if (k === 'cv' || k === 'sol') { const a = S.q[k]; const i = a.indexOf(b.dataset.v); i >= 0 ? a.splice(i, 1) : a.push(b.dataset.v); } else S.q[k] = b.dataset.v; render(); });
      const fin = box.querySelector('[data-a=fin]'); if (fin) fin.onclick = finish;
    }
    function finish() {
      const iv = IV.find(x => x[0] === S.q.iv), dv = DV.find(x => x[0] === S.q.dv);
      const cvGood = S.q.cv.filter(k => CV.find(c => c[0] === k)[2]).length, cvBad = S.q.cv.filter(k => !CV.find(c => c[0] === k)[2]).length;
      const f = IF.find(x => x[0] === S.q.if)[2], th = THEN.find(x => x[0] === S.q.then)[2];
      let q = iv[2] * .3 + dv[2] * .3 + Math.min(1, cvGood / 2) * .2 - cvBad * .1 + (f && th ? .2 : f || th ? .08 : 0);
      const fb = []; if (!iv[2]) fb.push('тәуелсіз айнымалы өлшенбейді немесе дерекпен байланыспайды'); if (dv[2] < 1) fb.push('тәуелді айнымалы нақты өлшенетін болуы керек (мысалы, еріген оттегі)'); if (cvBad) fb.push('«құстардың көңіл-күйі» өлшенбейді'); if (!(f && th)) fb.push('болжам дерекке сәйкес емес: нитрат көп жерде оттегі аз');
      q = BS.clamp(q, 0, 1);
      const score = Math.round(30 * (S.obsScore || 0) + 30 * (S.measScore || 0) + 40 * q);
      BS.labDone(side, 'detective', score, `Зерттеу сұрағы: «${iv[1]} көлдегі ${dv[3]} қалай әсер етеді?»<br>${fb.length ? 'Ескерту: ' + fb.join('; ') + '.' : 'Сұрақ пен болжам өлшенетін және дерекке сәйкес!'}`);
    }
    function render() {
      side.querySelector('.steps').innerHTML = stepsHtml(); const task = side.querySelector('.det-task'), box = side.querySelector('.det-box');
      const probeBar = root.querySelector('.det-probe'); probeBar.style.display = S.step === 1 ? '' : 'none';
      if (S.step === 0) { task.innerHTML = `<h4>${I('eye')} 1-қадам: Көлді бақыла</h4><p class="small">Көлде балық қырылып жатыр. Сары <b>«?»</b> белгілерін басып, дәлел жина.</p>`; renderObs(box); }
      else if (S.step === 1) { task.innerHTML = `<h4>${I('thermo')} 2-қадам: Сандық дерек жина</h4><p class="small">Құбырдан <b>A (10 м), B (120 м), C (300 м)</b> қашықтықта өлше. Құрал — жоғарғы панельде.</p>`; renderMeas(box); }
      else { task.innerHTML = `<h4>${I('bulb')} 3-қадам: Зерттеу сұрағын қой</h4><p class="small">Чиптерді басып, сұрақ пен болжамды құрастыр.</p>`; renderQ(box); }
    }
    return {
      mount(r) {
        root = r; birds = []; hot = []; S = { step: 0, found: [], sort: {}, checked: false, data: {}, probe: null, q: { cv: [], sol: [] } };
        styleEl = document.createElement('style'); styleEl.textContent = css; document.head.appendChild(styleEl);
        root.innerHTML = `<div class="lab-grid"><div class="lab-3d"><div class="det-probe glass"><span class="small" style="font-weight:700">Құрал:</span></div>
          <div class="ov bl glass small" style="padding:8px 12px">${I('search')} Айналдыру — тышқанмен сүйреу · Жақындату — дөңгелекше</div></div>
          <aside class="lab-side"><div class="card task"><div class="steps"></div><div class="det-task"></div></div><div class="card det-box"></div>
          <div class="card folded"><div class="fold-h"><h4 style="margin:0">${I('book')} Анықтама: эвтрофикация</h4></div><div class="fold-b small" style="margin-top:8px">Тыңайтқыштағы азот пен фосфор суға түскенде балдырлар қарқынды көбейеді («су гүлдеуі»). Балдырлар өліп, бактериялар оларды ыдыратқанда судағы еріген оттегі азаяды. 4 мг/л-ден төмен оттегіде балықтар тұншығады.</div></div></aside></div>`;
        side = root.querySelector('.lab-side');
        const pseg = BS.seg(Object.keys(PROBES).map(k => [k, PROBES[k][0]]), null, v => { S.probe = v; render(); }); root.querySelector('.det-probe').appendChild(pseg);
        build(root.querySelector('.lab-3d')); render();
        window.__det = { S, render, foundClue: id => foundClue(CLUES.find(c => c.id === id)), measure: (id, p) => { S.probe = p; measure(PTS.find(x => x.id === id)); }, CLUES };
      },
      unmount() { if (st) st.dispose(); st = null; if (styleEl) styleEl.remove(); delete window.__det; }
    };
  })());
})();
