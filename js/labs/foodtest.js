/* BIOSTEAM LAB — «Тағам құрамы: химиялық реакциялар»: iodine / biuret / Benedict (+heat) / Sudan III on 6 foods */
(function () {
  const BS = window.BS, T = window.THREE, K3 = BS.K3, I = BS.icon, esc = BS.esc;
  BS.HOWTO = BS.HOWTO || {};
  BS.HOWTO.foodtest = {
    goal: 'Реактивтермен тағамдағы крахмал, белок, қант және майды анықта.',
    steps: ['Көзілдірікті бас, тағам + реактив таңда, «Тәжірибе» бас (8 рет).', 'Кестедегі ұяшықтарды басып, + немесе − қой.', 'Әр затқа ең бай тағамды таңда.']
  };
  if (!document.getElementById('ft-css')) document.head.appendChild(BS.h(`<style id="ft-css">
    .ft-pulse{animation:ftp 1.3s ease-in-out infinite}
    @keyframes ftp{0%,100%{box-shadow:0 0 0 0 rgba(14,165,183,.55)}50%{box-shadow:0 0 0 8px rgba(14,165,183,0)}}
    .ft-chips{display:flex;flex-wrap:wrap;gap:6px}
    .ft-chips button{border:1.5px solid var(--line2);background:#fff;border-radius:10px;padding:6px 9px;font:600 12.5px var(--fb);color:var(--ink2);cursor:pointer;display:flex;gap:6px;align-items:center}
    .ft-chips button.on{border-color:var(--acc2);background:#eef3ff;color:var(--ink)}
    .ft-chips i{width:10px;height:10px;border-radius:50%;display:inline-block}
    .ft-grid{width:100%;border-collapse:separate;border-spacing:3px;font-size:12px}
    .ft-grid th{font-weight:600;color:var(--mute);text-align:center;padding:2px}
    .ft-grid th:first-child{text-align:left}
    .ft-grid td.c{height:30px;border-radius:8px;background:#f1f5f8;text-align:center;font:700 15px var(--fh);cursor:pointer;position:relative;user-select:none}
    .ft-grid td.c.t{background:#fff;border:1.5px solid var(--line2)}
    .ft-grid td.c .sw{position:absolute;left:4px;top:4px;width:7px;height:7px;border-radius:50%}
    .ft-grid td.c.ok{background:#e3f6e9;border-color:#9fd8b3}.ft-grid td.c.bad{background:#fde8e8;border-color:#f1b2b2}
    .ft-log{display:flex;flex-direction:column;gap:4px;max-height:130px;overflow:auto;font-size:12.5px}
    .ft-log div{display:flex;gap:8px;align-items:center}.ft-log i{width:12px;height:12px;border-radius:4px;flex:none}
    .ft-concl{display:grid;gap:8px}.ft-concl .row{gap:6px}.ft-concl b{width:70px;font-size:13px}
  </style>`));

  const FOODS = {
    bread: { n: 'Нан', c: 0xe9c38a }, milk: { n: 'Сүт', c: 0xfbfbf6 }, juice: { n: 'Алма шырыны', c: 0xf3c64a },
    oil: { n: 'Күнбағыс майы', c: 0xf7d34a }, egg: { n: 'Жұмыртқа ақуызы', c: 0xf4f1e4 }, potato: { n: 'Картоп', c: 0xefe1b0 }
  };
  const TESTS = {
    iod: { n: 'Йод', what: 'Крахмал', bottle: 0x7a3d12, pos: 0x1b1b4a, neg: 0xc98a2b, posN: 'көк-қара', negN: 'сары-қоңыр' },
    biu: { n: 'Биурет', what: 'Белок', bottle: 0x3d7bd9, pos: 0x7a3fb0, neg: 0x4f8de0, posN: 'күлгін', negN: 'көк' },
    ben: { n: 'Бенедикт', what: 'Қант', bottle: 0x2f7fd8, pos: 0xc2491d, neg: 0x2f7fd8, posN: 'кірпіш-қызыл', negN: 'көк', heat: true },
    sud: { n: 'Судан III', what: 'Май', bottle: 0xd42a3a, pos: 0xe0263c, neg: 0xf3a1b0, posN: 'қызыл қабат', negN: 'біркелкі қызғылт' }
  };
  const TRUTH = { bread: { iod: 1, biu: 1 }, milk: { biu: 1, ben: 1, sud: 1 }, juice: { ben: 1 }, oil: { sud: 1 }, egg: { biu: 1 }, potato: { iod: 1 } };
  const RICH = { iod: ['potato', 'bread'], biu: ['egg', 'milk'], ben: ['juice'], sud: ['oil'] };
  const hex = c => '#' + new T.Color(c).getHexString();

  let st = null, S = null, root = null, timers = [];

  function build(scene) {
    const G = new T.Group(); scene.add(G); const P = {};
    // room back
    K3.mesh(new T.BoxGeometry(8, 4, .1), K3.mat(0xc9dbe3, { roughness: .9, clearcoat: 0 }), 0, 2, -1.3, G);
    const tiles = K3.canvasTex(512, 256, (x, w, h) => { x.fillStyle = '#e8f0f4'; x.fillRect(0, 0, w, h); x.strokeStyle = '#cbd9e2'; x.lineWidth = 3; for (let i = 0; i <= 16; i++) { x.beginPath(); x.moveTo(i * 32, 0); x.lineTo(i * 32, h); x.stroke(); } for (let j = 0; j <= 8; j++) { x.beginPath(); x.moveTo(0, j * 32); x.lineTo(w, j * 32); x.stroke(); } });
    K3.mesh(new T.PlaneGeometry(4.2, 1.0), new T.MeshStandardMaterial({ map: tiles, roughness: .4 }), 0, 1.45, -1.24, G);
    const sign = K3.canvasTex(1024, 128, (x, w, h) => { x.fillStyle = '#0d2238'; x.fillRect(0, 0, w, h); x.fillStyle = '#4fd6e3'; x.font = '700 54px Inter,sans-serif'; x.textAlign = 'center'; x.fillText('Тағам құрамын анықтау · сапалық реакциялар', w / 2, 82); });
    K3.mesh(new T.PlaneGeometry(2.6, .32), new T.MeshBasicMaterial({ map: sign, toneMapped: false }), 0, 2.15, -1.24, G);
    // bench
    K3.mesh(K3.rb(4.2, .08, 1.6, .03), K3.mat(0x1c2b3b, { roughness: .25, clearcoat: 1 }), 0, .9, 0, G);
    K3.mesh(K3.rb(4.1, .86, 1.5, .03), K3.mat(0xeef3f6, { roughness: .5 }), 0, .45, -.02, G);
    for (let i = 0; i < 5; i++) { K3.mesh(new T.BoxGeometry(.75, .7, .02), K3.mat(0xdfe8ee), -1.6 + i * .8, .45, .74, G); K3.mesh(new T.BoxGeometry(.22, .025, .03), K3.metal(), -1.6 + i * .8, .74, .76, G); }
    const Y = .94;
    // food tray (left)
    const tray = new T.Group(); tray.position.set(-1.35, Y, .2); G.add(tray);
    K3.mesh(K3.rb(1.2, .04, .7, .02), K3.mat(0xffffff, { clearcoat: 1 }), 0, .02, 0, tray);
    P.foods = {}; const fk = Object.keys(FOODS);
    fk.forEach((k, i) => {
      const g = new T.Group(); g.position.set(-.4 + (i % 3) * .4, .04, -.17 + Math.floor(i / 3) * .36); tray.add(g); g.userData.food = k;
      K3.mesh(new T.CylinderGeometry(.15, .13, .02, 32), K3.mat(0xf3f6f9, { clearcoat: 1 }), 0, .01, 0, g);
      if (k === 'bread') { const b = K3.mesh(K3.rb(.2, .06, .16, .03), K3.mat(0xd99a52, { roughness: .8, clearcoat: 0 }), 0, .05, 0, g); K3.mesh(K3.rb(.17, .065, .13, .025), K3.mat(0xf3dfb2, { roughness: .9, clearcoat: 0 }), 0, .053, 0, g); }
      if (k === 'milk' || k === 'juice') { K3.mesh(new T.CylinderGeometry(.06, .055, .16, 24, 1, true), K3.glass(), 0, .1, 0, g); K3.mesh(new T.CylinderGeometry(.054, .05, .12, 24), K3.mat(FOODS[k].c, { roughness: .2 }), 0, .08, 0, g); }
      if (k === 'oil') { K3.mesh(new T.CylinderGeometry(.045, .05, .2, 24), K3.mat(0xf7d34a, { transparent: true, opacity: .8, roughness: .05, clearcoat: 1 }), 0, .11, 0, g); K3.mesh(new T.CylinderGeometry(.02, .03, .05, 16), K3.mat(0xf7d34a, { transparent: true, opacity: .8 }), 0, .235, 0, g); K3.mesh(new T.CylinderGeometry(.022, .022, .03, 16), K3.mat(0x22a35a), 0, .27, 0, g); }
      if (k === 'egg') { const e = K3.mesh(new T.SphereGeometry(.055, 24, 16), K3.mat(0xf1e6d2), -.05, .06, 0, g); e.scale.y = 1.3; K3.mesh(new T.CylinderGeometry(.07, .06, .03, 24), K3.glass(0xffffff, { opacity: .5 }), .05, .03, 0, g); K3.mesh(new T.CylinderGeometry(.06, .06, .01, 24), K3.mat(0xf6f3e6, { transparent: true, opacity: .8 }), .05, .04, 0, g); }
      if (k === 'potato') { const p = K3.mesh(new T.SphereGeometry(.07, 20, 14), K3.mat(0xc7a165, { roughness: .9, clearcoat: 0 }), -.03, .06, 0, g); p.scale.set(1.3, .8, 1); const c = K3.mesh(new T.CylinderGeometry(.05, .05, .03, 20), K3.mat(0xf3e4b6, { roughness: .8 }), .07, .03, .02, g); }
      P.foods[k] = g; g.userData.ring = K3.mesh(new T.TorusGeometry(.16, .008, 8, 48), K3.emis(0x0ea5b7, 1.5), 0, .025, 0, g); g.userData.ring.rotation.x = Math.PI / 2; g.userData.ring.visible = false;
    });
    // reagent bottles (right)
    P.bottles = {};
    Object.keys(TESTS).forEach((k, i) => {
      const g = new T.Group(); g.position.set(.75 + i * .28, Y, -.35); G.add(g); g.userData.test = k;
      const pts = []; for (let j = 0; j <= 14; j++) { const t = j / 14; pts.push(new T.Vector2(t < .7 ? .075 : .075 - (t - .7) / .3 * .045, t * .26)); }
      g.add(new T.Mesh(new T.LatheGeometry(pts, 32), K3.glass(0xffffff, { opacity: .35 })));
      const lq = K3.mesh(new T.CylinderGeometry(.07, .07, .16, 28), K3.mat(TESTS[k].bottle, { transparent: true, opacity: .85, roughness: .1 }), 0, .085, 0, g);
      K3.mesh(new T.CylinderGeometry(.032, .032, .05, 20), K3.mat(0x253446), 0, .285, 0, g);
      const lbl = K3.canvasTex(256, 128, (x, w, h) => { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.fillStyle = '#0d2238'; x.font = '700 40px Inter,sans-serif'; x.textAlign = 'center'; x.fillText(TESTS[k].n, w / 2, 76); });
      const L = K3.mesh(new T.CylinderGeometry(.0765, .0765, .08, 28, 1, true, -.9, 1.8), new T.MeshStandardMaterial({ map: lbl, roughness: .5 }), 0, .12, 0, g);
      P.bottles[k] = g; g.userData.ring = K3.mesh(new T.TorusGeometry(.11, .008, 8, 40), K3.emis(0x0ea5b7, 1.5), 0, .01, 0, g); g.userData.ring.rotation.x = Math.PI / 2; g.userData.ring.visible = false;
    });
    // rack with 6 tubes (center)
    const rack = new T.Group(); rack.position.set(-.15, Y, -.05); G.add(rack); P.rack = rack;
    K3.mesh(K3.rb(.95, .04, .2, .01), K3.mat(0xffffff, { clearcoat: 1 }), 0, .02, 0, rack); K3.mesh(K3.rb(.95, .03, .2, .01), K3.mat(0x0ea5b7, { clearcoat: 1 }), 0, .2, 0, rack);
    [-1, 1].forEach(s => K3.mesh(new T.BoxGeometry(.02, .2, .18), K3.mat(0xffffff), s * .46, .11, 0, rack));
    P.tubes = [];
    for (let i = 0; i < 6; i++) {
      const tg = new T.Group(); tg.position.set(-.375 + i * .15, .2, 0); rack.add(tg);
      const h = .26; tg.add(new T.Mesh(new T.CylinderGeometry(.024, .024, h, 20, 1, true), K3.glass(0xffffff, { opacity: .4 })));
      const b = new T.Mesh(new T.SphereGeometry(.024, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), K3.glass(0xffffff, { opacity: .4 })); b.position.y = -h / 2; tg.add(b);
      const lq = new T.Mesh(new T.CylinderGeometry(.021, .021, 1, 18), new T.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: .9, roughness: .1, clearcoat: 1 })); lq.position.y = -h / 2; lq.scale.y = .001; lq.visible = false; tg.add(lq);
      const top = new T.Mesh(new T.CylinderGeometry(.0212, .0212, 1, 18), K3.mat(0xe0263c, { transparent: true, opacity: .95 })); top.visible = false; tg.add(top);
      const tagTex = document.createElement('canvas'); tagTex.width = 128; tagTex.height = 64;
      const tex = new T.CanvasTexture(tagTex); tex.encoding = T.sRGBEncoding;
      const tag = new T.Mesh(new T.PlaneGeometry(.12, .06), new T.MeshBasicMaterial({ map: tex, transparent: true })); tag.position.set(0, .2, .03); tg.add(tag);
      P.tubes.push({ g: tg, lq, top, h, home: tg.position.clone(), cv: tagTex, tex, data: null });
    }
    // water bath (front right)
    const bath = new T.Group(); bath.position.set(1.25, Y, .35); G.add(bath); P.bath = bath;
    K3.mesh(K3.rb(.6, .26, .42, .03), K3.metal(0xd6dde4, { roughness: .3 }), 0, .13, 0, bath);
    P.water = K3.mesh(new T.BoxGeometry(.5, .16, .32), new T.MeshPhysicalMaterial({ color: 0x7fd3ff, transparent: true, opacity: .55, roughness: .05, depthWrite: false }), 0, .18, 0, bath);
    const scr = document.createElement('canvas'); scr.width = 256; scr.height = 96; const stex = new T.CanvasTexture(scr); stex.encoding = T.sRGBEncoding;
    K3.mesh(K3.rb(.4, .12, .03, .01), K3.mat(0x1b2733), 0, .12, .215, bath);
    K3.mesh(new T.PlaneGeometry(.26, .09), new T.MeshBasicMaterial({ map: stex, toneMapped: false }), 0, .12, .232, bath);
    P.bathT = 22; P.drawBath = () => { const x = scr.getContext('2d'); x.fillStyle = '#0b1a14'; x.fillRect(0, 0, 256, 96); x.font = '700 60px monospace'; x.fillStyle = P.bathT > 60 ? '#ff8a4d' : '#4dff9a'; x.fillText(Math.round(P.bathT) + '°C', 20, 70); stex.needsUpdate = true; }; P.drawBath();
    P.steam = []; for (let i = 0; i < 12; i++) { const s = K3.mesh(new T.SphereGeometry(.035, 10, 8), new T.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false }), (Math.random() - .5) * .4, .3, (Math.random() - .5) * .25, bath); s.userData.p = Math.random(); s.castShadow = false; P.steam.push(s); }
    // goggles (safety)
    const gog = new T.Group(); gog.position.set(-.15, Y, .5); G.add(gog); P.gog = gog;
    const gm = K3.mat(0x0ea5b7, { clearcoat: 1 }); P.gogMat = gm;
    [-1, 1].forEach(s => { const l = K3.mesh(new T.SphereGeometry(.07, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), K3.glass(0xbff4ff, { opacity: .55 }), s * .075, .03, 0, gog); l.rotation.x = -Math.PI / 2; l.scale.z = .6; K3.mesh(new T.TorusGeometry(.07, .012, 10, 32), gm, s * .075, .03, 0, gog); });
    K3.mesh(new T.TorusGeometry(.15, .008, 8, 40, Math.PI), K3.mat(0x253446), 0, .03, -.02, gog).rotation.x = Math.PI / 2;
    // dropper (pour helper)
    const drop = new T.Group(); G.add(drop); drop.visible = false; P.drop = drop;
    K3.mesh(new T.CylinderGeometry(.008, .004, .14, 12), K3.glass(0xffffff, { opacity: .7 }), 0, 0, 0, drop); P.dropBulb = K3.mesh(new T.SphereGeometry(.022, 16, 12), K3.mat(0x253446), 0, .08, 0, drop);
    P.drops = []; for (let i = 0; i < 4; i++) { const d = K3.mesh(new T.SphereGeometry(.009, 10, 8), K3.mat(0xffffff, { transparent: true, opacity: .9 }), 0, 0, 0, G); d.visible = false; P.drops.push(d); }
    // plant + flask decor
    const fl = K3.flask(0x7fd18b, .5); fl.position.set(1.75, Y, -.4); fl.scale.setScalar(1.3); G.add(fl);
    return P;
  }

  /* ---------- tween helper ---------- */
  const anims = [];
  function tween(dur, fn, done) { if (BS.TEST) { fn(1); done && done(); return; } anims.push({ t: 0, dur, fn, done }); }
  function stepAnims(dt) { for (let i = anims.length - 1; i >= 0; i--) { const a = anims[i]; a.t += dt; const k = Math.min(1, a.t / a.dur); a.fn(k); if (k >= 1) { anims.splice(i, 1); a.done && a.done(); } } }
  const ease = k => k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;

  function drawTubeTag(tb) {
    const x = tb.cv.getContext('2d'); x.clearRect(0, 0, 128, 64);
    if (tb.data) { x.fillStyle = 'rgba(255,255,255,.92)'; x.fillRect(4, 8, 120, 48); x.fillStyle = '#0d2238'; x.font = '700 22px Inter,sans-serif'; x.textAlign = 'center'; x.fillText(FOODS[tb.data.f].n.split(' ')[0], 64, 30); x.font = '600 18px Inter,sans-serif'; x.fillStyle = '#0e7d8c'; x.fillText(TESTS[tb.data.t].n, 64, 50); }
    tb.tex.needsUpdate = true;
  }

  function experiment() {
    if (S.busy) return; const f = S.food, t = S.test; if (!f || !t) { BS.toast('Алдымен тағам мен реактивті таңда'); return; }
    if (!S.goggles) { BS.toast(I('eye') + ' Алдымен қорғаныш көзілдірігін ки!'); pulse(); return; }
    S.busy = true; const P = S.P; const tb = P.tubes[S.slot % 6]; S.slot++;
    const pos = !!(TRUTH[f] && TRUTH[f][t]); const R = TESTS[t];
    tb.data = { f, t }; drawTubeTag(tb); tb.top.visible = false;
    tb.g.position.copy(tb.home);
    const lq = tb.lq; lq.visible = true; lq.material.color.set(FOODS[f].c === 0xfbfbf6 ? 0xf2f2ea : FOODS[f].c); lq.material.opacity = .85;
    const fill = (a, b) => k => { const h = tb.h * (a + (b - a) * k); lq.scale.y = Math.max(.001, h); lq.position.y = -tb.h / 2 + h / 2; };
    tween(.6, fill(0, .3), () => {
      // pour reagent with dropper
      const bw = new T.Vector3(); P.bottles[t].getWorldPosition(bw); const tw = new T.Vector3(); tb.g.getWorldPosition(tw);
      P.drop.visible = true; P.dropBulb.material.color.set(R.bottle);
      tween(.6, k => { const e = ease(k); P.drop.position.set(BS.lerp(bw.x, tw.x, e), BS.lerp(bw.y + .35, tw.y + .25, e) + Math.sin(e * Math.PI) * .15, BS.lerp(bw.z, tw.z, e)); }, () => {
        P.drops.forEach((d, i) => { d.visible = true; d.material.color.set(R.bottle); });
        tween(.8, k => { P.drops.forEach((d, i) => { const kk = BS.clamp(k * 1.6 - i * .2, 0, 1); d.visible = kk > 0 && kk < 1; d.position.set(tw.x, tw.y + .17 - kk * .2, tw.z); }); fill(.3, .5)(k); lq.material.color.lerp(new T.Color(R.heat ? R.neg : (t === 'sud' ? R.neg : R.neg)), k * .5); }, () => {
          P.drop.visible = false; P.drops.forEach(d => d.visible = false);
          const finish = () => {
            const col = new T.Color(pos ? R.pos : R.neg); const c0 = lq.material.color.clone();
            if (t === 'sud' && pos) { tb.top.visible = true; tb.top.scale.y = .001; }
            tween(1.0, k => { lq.material.color.copy(c0).lerp(t === 'sud' && pos ? new T.Color(0xf6e9a8) : col, k); if (t === 'sud' && pos) { const hh = .04 * k; tb.top.scale.y = Math.max(.001, hh); tb.top.position.y = -tb.h / 2 + tb.h * .5 + hh / 2; } }, () => {
              const obs = pos ? R.posN : R.negN; S.log.unshift({ f, t, obs, col: t === 'sud' && pos ? 0xe0263c : (pos ? R.pos : R.neg) });
              S.done[f + '|' + t] = { obs, col: t === 'sud' && pos ? 0xe0263c : (pos ? R.pos : R.neg) };
              S.busy = false; drawSide();
            });
          };
          if (R.heat) { // to the bath and heat
            const bp = new T.Vector3(); P.bath.getWorldPosition(bp); const local = P.rack.worldToLocal(bp.clone().add(new T.Vector3(0, .3, 0))); const from = tb.g.position.clone();
            tween(.7, k => { const e = ease(k); tb.g.position.lerpVectors(from, local, e); tb.g.position.y += Math.sin(e * Math.PI) * .2; }, () => {
              tween(1.6, k => { P.bathT = 22 + 68 * k; P.drawBath(); P.heat = k; }, () => { finish(); timers.push(setTimeout(() => { tween(.7, k => { const e = ease(k); tb.g.position.lerpVectors(local, from, e); tb.g.position.y += Math.sin(e * Math.PI) * .2; }, () => { tween(1.5, k => { P.bathT = 90 - 68 * k; P.drawBath(); P.heat = 1 - k; }); }); }, BS.TEST ? 0 : 900)); });
            });
          } else finish();
        });
      });
    });
  }

  /* ---------- UI ---------- */
  function setStep(i) { S.step = i; root.querySelectorAll('.steps i').forEach((c, k) => { c.className = k < i ? 'ok' : k === i ? 'on' : ''; }); drawSide(); if (i > 0) BS.guide && BS.guide.say('foodtest_s' + (i + 1)); }
  function pulse() { const P = S.P; P.gog.userData.p = 1; }

  function drawSide() {
    const side = root.querySelector('.ft-dyn'); const n = Object.keys(S.done).length;
    const sel = (o, cur, attr) => Object.keys(o).map(k => `<button data-${attr}="${k}" class="${cur === k ? 'on' : ''}"><i style="background:${hex(attr === 'f' ? FOODS[k].c : TESTS[k].bottle)}"></i>${esc(o[k].n)}</button>`).join('');
    let h = '';
    if (S.step === 0) {
      h = `<div class="card task"><h4>${I('flask')} Тәжірибе: ${n} / 8</h4><p class="small">Тағам мен реактивті таңда да, тәжірибе жаса.</p>
        ${S.goggles ? '' : `<button class="btn o sm ft-pulse" data-a="gog" style="margin-bottom:10px">${I('eye')} Көзілдірікті кию</button>`}
        <label class="f">Тағам</label><div class="ft-chips">${sel(FOODS, S.food, 'f')}</div>
        <label class="f">Реактив</label><div class="ft-chips">${sel(TESTS, S.test, 't')}</div>
        <div class="row" style="margin-top:12px"><button class="btn ${S.goggles && S.food && S.test && !S.busy ? 'ft-pulse' : ''}" data-a="run" ${S.busy ? 'disabled' : ''}>${I('play')} Тәжірибе</button>
        <button class="btn g sm ${n >= 8 ? 'ft-pulse' : ''}" data-a="next" ${n >= 8 ? '' : 'disabled'}>Кестеге ${I('next')}</button></div></div>
        <div class="card"><h4>Байқағаным</h4><div class="ft-log">${S.log.map(l => `<div><i style="background:${hex(l.col)}"></i><b>${esc(FOODS[l.f].n)}</b> + ${esc(TESTS[l.t].n)} → ${esc(l.obs)}</div>`).join('') || '<span class="mute">Әзірге тәжірибе жоқ.</span>'}</div></div>`;
    } else if (S.step === 1) {
      h = `<div class="card task"><h4>${I('chart')} Нәтиже кестесі</h4><p class="small">Ұяшықты басып, <b>+</b> (бар) немесе <b>−</b> (жоқ) қой. Түсті нүкте — сен көрген түс.</p>
        <table class="ft-grid"><tr><th></th>${Object.keys(TESTS).map(t => `<th>${TESTS[t].what}</th>`).join('')}</tr>
        ${Object.keys(FOODS).map(f => `<tr><th>${esc(FOODS[f].n)}</th>${Object.keys(TESTS).map(t => { const d = S.done[f + '|' + t]; const v = S.grid[f + '|' + t]; const ck = S.checked && d ? (((TRUTH[f] && TRUTH[f][t]) ? '+' : '−') === v ? 'ok' : 'bad') : ''; return `<td class="c ${d ? 't' : ''} ${ck}" data-c="${f}|${t}">${d ? `<span class="sw" style="background:${hex(d.col)}"></span>` : ''}${v || (d ? '' : '·')}</td>`; }).join('')}</tr>`).join('')}</table>
        <p class="small mute" style="margin:6px 0 0">Тек өзің жасаған тәжірибелер (ақ ұяшықтар) тексеріледі. Қосымша тәжірибе керек болса — артқа қайт.</p>
        <div class="row" style="margin-top:10px"><button class="btn ghost sm" data-a="back">${I('back')} Тәжірибе</button><button class="btn sm ft-pulse" data-a="check">${I('check')} Тексеру</button></div></div>`;
    } else if (S.step === 2) {
      h = `<div class="card task"><h4>${I('bulb')} Қорытынды</h4><p class="small">Әр затқа ең бай тағамды таңда.</p><div class="ft-concl">
        ${Object.keys(TESTS).map(t => `<div class="row"><b>${TESTS[t].what}</b><select class="inp" data-q="${t}" style="flex:1;padding:7px 10px"><option value="">— таңда —</option>${Object.keys(FOODS).map(f => `<option value="${f}" ${S.concl[t] === f ? 'selected' : ''}>${esc(FOODS[f].n)}</option>`).join('')}</select></div>`).join('')}</div>
        <button class="btn g ft-pulse" style="margin-top:12px" data-a="fin" ${Object.keys(S.concl).length >= 4 ? '' : 'disabled'}>${I('award')} Аяқтау</button></div>`;
    }
    side.innerHTML = h;
    S.P.foods && Object.keys(S.P.foods).forEach(k => S.P.foods[k].userData.ring.visible = S.food === k);
    Object.keys(S.P.bottles).forEach(k => S.P.bottles[k].userData.ring.visible = S.test === k);
  }

  function onSide(e) {
    const b = e.target.closest('button, td.c'); if (!b) return;
    if (b.dataset.f) { S.food = b.dataset.f; drawSide(); return; }
    if (b.dataset.t) { S.test = b.dataset.t; drawSide(); return; }
    if (b.dataset.c) { const k = b.dataset.c; const cyc = { undefined: '+', '+': '−', '−': undefined }; const nv = cyc[S.grid[k]]; if (nv) S.grid[k] = nv; else delete S.grid[k]; S.checked = false; drawSide(); return; }
    const a = b.dataset.a;
    if (a === 'gog') wear();
    if (a === 'run') experiment();
    if (a === 'next') setStep(1);
    if (a === 'back') setStep(0);
    if (a === 'check') {
      const keys = Object.keys(S.done); const miss = keys.filter(k => !S.grid[k]);
      if (miss.length) { BS.toast(`Әлі ${miss.length} ақ ұяшық толтырылмады`); return; }
      S.checked = true; const ok = keys.filter(k => { const [f, t] = k.split('|'); return ((TRUTH[f] && TRUTH[f][t]) ? '+' : '−') === S.grid[k]; }).length;
      S.gridScore = ok / keys.length; if (S.firstGrid == null) S.firstGrid = S.gridScore; drawSide();
      if (ok === keys.length) { BS.toast(I('check') + ' Кесте дұрыс!'); timers.push(setTimeout(() => setStep(2), BS.TEST ? 0 : 900)); }
      else BS.toast(`${ok} / ${keys.length} дұрыс. Қызыл ұяшықтарды қайта қара.`);
    }
    if (a === 'fin') finish();
  }
  function wear() { S.goggles = true; S.P.gog.visible = false; BS.toast(I('check') + ' Көзілдірік киілді — қауіпсіз жұмыс!'); drawSide(); }
  function finish() {
    const keys = Object.keys(S.done); const firstGrid = S.firstGrid != null ? S.firstGrid : S.gridScore || 0;
    const cOK = Object.keys(TESTS).filter(t => RICH[t].includes(S.concl[t])).length;
    const cover = Math.min(1, keys.length / 12);
    const score = Math.round(firstGrid * 45 + cOK / 4 * 40 + cover * 15);
    root.querySelectorAll('.steps i').forEach(c => c.className = 'ok');
    BS.labDone(root.querySelector('.lab-side'), 'foodtest', score, `Тәжірибе: ${keys.length}, кесте: ${Math.round(firstGrid * 100)}%, қорытынды: ${cOK}/4. Крахмал — картоп пен нан, белок — жұмыртқа мен сүт, қант — алма шырыны, май — күнбағыс майы.`);
  }

  function mount(r) {
    root = r; S = { step: 0, food: null, test: null, goggles: false, busy: false, slot: 0, log: [], done: {}, grid: {}, concl: {}, checked: false };
    r.innerHTML = `<div class="lab-grid"><div class="lab-3d ft3"><div class="ov bl glass small" style="padding:7px 11px">${I('hand')} Тағамды немесе реактивті 3D сахнада да басуға болады</div></div>
      <aside class="lab-side"><div class="steps"><i class="on">1 · Тәжірибе</i><i>2 · Кесте</i><i>3 · Қорытынды</i></div><div class="ft-dyn" style="display:flex;flex-direction:column;gap:12px"></div>
      <div class="card folded"><div class="fold-h"><h4 style="margin:0">${I('book')} Реакциялар анықтамасы</h4></div><div class="fold-b small" style="margin-top:8px">
      <p><b>Йод</b> + крахмал → көк-қара. <b>Биурет</b> (CuSO₄ + NaOH) + белок → күлгін. <b>Бенедикт</b> + глюкоза, қыздырғанда → кірпіш-қызыл. <b>Судан III</b> майды қызылға бояйды, май бетке қабат болып шығады.</p>
      <p class="mute">Қауіпсіздік: көзілдірік, қолғап; ыстық су моншасына абай бол.</p></div></div></aside></div>`;
    st = K3.stage(r.querySelector('.ft3'), { cam: [.1, 2.55, 3.7], target: [0, .98, 0], fov: 40, orbit: { minDist: 1.3, maxDist: 5, maxPolar: 1.35, minAz: -1.2, maxAz: 1.2 }, shadowSize: 3, exposure: 1.0, ground: { color: 0x8c9fae } });
    const P = S.P = build(st.scene);
    st.tag('Тағамдар', P.foods.milk, .35, 'lite'); st.tag('Реактивтер', P.bottles.biu, .42, 'lite'); st.tag('Су моншасы', P.bath, .45, 'lite'); st.tag('Көзілдірік', P.gog, .16, 'lite', () => !S.goggles);
    st.onFrame((dt, t) => {
      stepAnims(dt);
      const gp = .5 + .5 * Math.sin(t * 5); P.gogMat.emissive.set(0x0ea5b7); P.gogMat.emissiveIntensity = S.goggles ? 0 : gp * .9; P.gog.position.y = .94 + (S.goggles ? 0 : Math.abs(Math.sin(t * 2.5)) * .03);
      [...Object.values(P.foods), ...Object.values(P.bottles)].forEach(g => { if (g.userData.ring.visible) g.userData.ring.material.emissiveIntensity = 1 + gp; });
      P.steam.forEach(s => { s.userData.p = (s.userData.p + dt * .4) % 1; s.position.y = .3 + s.userData.p * .35; s.material.opacity = (P.heat || 0) * .35 * (1 - s.userData.p); });
    });
    const picks = []; [...Object.values(P.foods), ...Object.values(P.bottles), P.gog].forEach(g => g.traverse(o => { if (o.isMesh) picks.push(o); }));
    st.onClick(e => { const h = st.pick(e, picks, false); if (!h) return; let o = h.object; while (o && !o.userData.food && !o.userData.test && o !== P.gog) o = o.parent; if (!o) return; if (o === P.gog) { if (!S.goggles) wear(); return; } if (S.step !== 0) return; if (o.userData.food) S.food = o.userData.food; else S.test = o.userData.test; drawSide(); });
    r.querySelector('.lab-side').addEventListener('click', onSide);
    r.querySelector('.lab-side').addEventListener('change', e => { const q = e.target.dataset.q; if (q) { if (e.target.value) S.concl[q] = e.target.value; else delete S.concl[q]; drawSide(); } });
    drawSide();
    window.__ft = { S, run: (f, t) => { S.food = f; S.test = t; S.goggles = true; P.gog.visible = false; S.busy = false; experiment(); }, step: setStep, fillTruth: () => { Object.keys(S.done).forEach(k => { const [f, t] = k.split('|'); S.grid[k] = (TRUTH[f] && TRUTH[f][t]) ? '+' : '−'; }); drawSide(); }, finish, cam: (p, t) => st.focus(p, t, true) };
  }
  function unmount() { anims.length = 0; timers.forEach(clearTimeout); timers = []; if (st) { st.dispose(); st = null; } root = null; delete window.__ft; }
  BS.lab.register('foodtest', { mount, unmount });
})();
