/* BIOSTEAM LAB — 3D kit on three r149 (classic script): stages, orbit, env, materials, tags, people */
(function () {
  const BS = window.BS; const T = window.THREE;
  T.ColorManagement.legacyMode = false; // r149: without this all hex colours look washed out
  const K3 = BS.K3 = {};
  const stages = new Set();

  /* ---------- environment map: soft studio room, built once per renderer ---------- */
  function roomScene() {
    const s = new T.Scene(); const box = new T.BoxGeometry();
    const room = new T.Mesh(box, new T.MeshStandardMaterial({ side: T.BackSide, color: 0xdfe8ef }));
    room.scale.set(30, 16, 30); room.position.y = 6; s.add(room);
    const L = (c, i, x, y, z, sx, sy, sz) => { const m = new T.Mesh(box, new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i) })); m.position.set(x, y, z); m.scale.set(sx, sy, sz); s.add(m); };
    L(0xffffff, 6, 0, 13.5, 0, 12, .2, 8);          // big ceiling softbox
    L(0xdff6ff, 3, -14, 6, 0, .2, 6, 10);           // cool side window
    L(0xfff1dc, 2.4, 14, 5, -4, .2, 5, 6);          // warm side
    L(0xffffff, 2, 0, 5, -14, 10, 4, .2);           // back strip
    L(0x9fe7f0, 1.2, 0, 1, 14, 14, 1.4, .2);        // teal floor bounce
    return s;
  }
  K3.env = function (renderer) {
    if (renderer.__env) return renderer.__env;
    const pm = new T.PMREMGenerator(renderer); const rt = pm.fromScene(roomScene(), .035); pm.dispose();
    renderer.__env = rt.texture; return rt.texture;
  };

  /* ---------- materials ---------- */
  K3.mat = (color, o = {}) => new T.MeshPhysicalMaterial(Object.assign({ color, roughness: .42, metalness: 0, clearcoat: .35, clearcoatRoughness: .25, envMapIntensity: 1 }, o));
  K3.glass = (color = 0xdff4ff, o = {}) => new T.MeshPhysicalMaterial(Object.assign({ color, roughness: .05, metalness: 0, transparent: true, opacity: .32, clearcoat: 1, clearcoatRoughness: .04, envMapIntensity: 1.6, depthWrite: false, side: T.DoubleSide }, o));
  K3.metal = (color = 0xc9d3dc, o = {}) => new T.MeshPhysicalMaterial(Object.assign({ color, roughness: .26, metalness: .9, envMapIntensity: 1.2 }, o));
  K3.emis = (color, i = 1.4) => new T.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: i, roughness: .4 });
  K3.basic = (color, o = {}) => new T.MeshBasicMaterial(Object.assign({ color }, o));
  K3.rb = (w, h, d, r = .05, seg = 3) => { // rounded box
    const g = new T.BoxGeometry(w, h, d, seg * 2, seg * 2, seg * 2); const p = g.attributes.position; const v = new T.Vector3();
    const hw = w / 2 - r, hh = h / 2 - r, hd = d / 2 - r;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i); const c = new T.Vector3(BS.clamp(v.x, -hw, hw), BS.clamp(v.y, -hh, hh), BS.clamp(v.z, -hd, hd));
      const n = v.clone().sub(c); if (n.lengthSq() > 0) n.normalize().multiplyScalar(r); p.setXYZ(i, c.x + n.x, c.y + n.y, c.z + n.z);
    }
    g.computeVertexNormals(); return g;
  };
  K3.mesh = (geo, mat, x = 0, y = 0, z = 0, parent) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; if (parent) parent.add(m); return m; };
  K3.canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
  K3.textSprite = (text, o = {}) => {
    const fs = o.size || 44, pad = 18; const c = document.createElement('canvas'); const x = c.getContext('2d'); x.font = `600 ${fs}px Inter,sans-serif`;
    const w = Math.ceil(x.measureText(text).width) + pad * 2, h = fs + pad * 1.4; c.width = w; c.height = h;
    x.font = `600 ${fs}px Inter,sans-serif`; x.fillStyle = o.bg || 'rgba(13,34,56,.86)';
    const r = h / 2; x.beginPath(); x.moveTo(r, 0); x.arcTo(w, 0, w, h, r); x.arcTo(w, h, 0, h, r); x.arcTo(0, h, 0, 0, r); x.arcTo(0, 0, w, 0, r); x.fill();
    x.fillStyle = o.color || '#fff'; x.textBaseline = 'middle'; x.fillText(text, pad, h / 2 + 2);
    const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; const s = new T.Sprite(new T.SpriteMaterial({ map: t, depthTest: o.depthTest !== false, transparent: true }));
    const k = (o.h || .3) / h; s.scale.set(w * k, h * k, 1); return s;
  };

  /* ---------- orbit controller (drag / wheel / pinch, damped) ---------- */
  function Orbit(cam, el, o) {
    const S = this; S.target = new T.Vector3().fromArray(o.target || [0, 0, 0]);
    const off = new T.Vector3().fromArray(o.cam || [0, 3, 8]).sub(S.target);
    S.r = off.length(); S.th = Math.atan2(off.x, off.z); S.ph = Math.acos(BS.clamp(off.y / S.r, -1, 1));
    S.gr = S.r; S.gth = S.th; S.gph = S.ph; S.gt = S.target.clone();
    S.min = o.minDist || 1; S.max = o.maxDist || 40; S.phMin = o.minPolar != null ? o.minPolar : .15; S.phMax = o.maxPolar != null ? o.maxPolar : 1.52;
    S.thMin = o.minAz != null ? o.minAz : -Infinity; S.thMax = o.maxAz != null ? o.maxAz : Infinity;
    S.enabled = true; S.auto = o.autoRotate || 0; S.pan = o.pan !== false; S.idle = 0;
    let drag = null; const pts = new Map();
    el.addEventListener('pointerdown', e => { if (!S.enabled) return; pts.set(e.pointerId, [e.clientX, e.clientY]); drag = { x: e.clientX, y: e.clientY, b: e.button, moved: 0 }; el.setPointerCapture(e.pointerId); S.idle = 0; });
    el.addEventListener('pointermove', e => {
      if (!drag || !pts.has(e.pointerId)) return; const prev = pts.get(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size === 2) { const [a, b] = [...pts.values()]; const d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (drag.pd) S.gr = BS.clamp(S.gr * drag.pd / d, S.min, S.max); drag.pd = d; return; }
      const dx = e.clientX - prev[0], dy = e.clientY - prev[1]; drag.moved += Math.abs(dx) + Math.abs(dy);
      if ((drag.b === 2 || e.shiftKey) && S.pan) {
        const k = S.r * .0016; const right = new T.Vector3().setFromMatrixColumn(cam.matrix, 0); const up = new T.Vector3().setFromMatrixColumn(cam.matrix, 1);
        S.gt.addScaledVector(right, -dx * k).addScaledVector(up, dy * k);
      } else { S.gth = BS.clamp(S.gth - dx * .006, S.thMin, S.thMax); S.gph = BS.clamp(S.gph - dy * .005, S.phMin, S.phMax); }
    });
    const up = e => { pts.delete(e.pointerId); if (!pts.size) { S.lastMoved = drag ? drag.moved : 0; drag = null; } };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('contextmenu', e => e.preventDefault());
    el.addEventListener('wheel', e => { if (!S.enabled || S.noZoom) return; e.preventDefault(); S.gr = BS.clamp(S.gr * Math.pow(1.0012, e.deltaY), S.min, S.max); S.idle = 0; }, { passive: false });
    S.wasDrag = () => (S.lastMoved || 0) > 6;
    S.set = (camPos, target, snap) => {
      if (target) S.gt.fromArray(target); const off = new T.Vector3().fromArray(camPos).sub(S.gt);
      S.gr = off.length(); let th = Math.atan2(off.x, off.z); while (th - S.th > Math.PI) th -= 2 * Math.PI; while (th - S.th < -Math.PI) th += 2 * Math.PI;
      S.gth = th; S.gph = Math.acos(BS.clamp(off.y / S.gr, -1, 1)); if (snap || BS.TEST) { S.r = S.gr; S.th = S.gth; S.ph = S.gph; S.target.copy(S.gt); }
    };
    S.update = dt => {
      S.idle += dt; if (S.auto && S.idle > 3 && !drag) S.gth += S.auto * dt;
      const k = 1 - Math.pow(.0009, dt); S.r += (S.gr - S.r) * k; S.th += (S.gth - S.th) * k; S.ph += (S.gph - S.ph) * k; S.target.lerp(S.gt, k);
      const sp = Math.sin(S.ph); cam.position.set(S.target.x + S.r * sp * Math.sin(S.th), S.target.y + S.r * Math.cos(S.ph), S.target.z + S.r * sp * Math.cos(S.th)); cam.lookAt(S.target);
    };
  }

  /* ---------- stage ----------
     K3.stage(hostEl, {cam, target, fov, shadows, orbit:{...}|false, bg, exposure, ground:{color,size}|false, light:'lab'|'warm'|'night'})
     returns {scene, camera, renderer, orbit, canvas, host, onFrame(fn), pick(e, list), tag(text, obj, offY, cls), focus(cam, target), dispose()} */
  K3.stage = function (host, o = {}) {
    const canvas = document.createElement('canvas'); host.prepend(canvas);
    const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: o.bg == null, preserveDrawingBuffer: BS.TEST, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.outputEncoding = T.sRGBEncoding; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = o.exposure || 1.0;
    renderer.physicallyCorrectLights = false;
    if (o.shadows !== false) { renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap; }
    const scene = new T.Scene(); if (o.bg != null) scene.background = new T.Color(o.bg);
    scene.environment = K3.env(renderer);
    if (o.fog) scene.fog = new T.Fog(o.fog[0], o.fog[1], o.fog[2]);
    const camera = new T.PerspectiveCamera(o.fov || 40, 1, .05, 400);
    const L = o.light || 'lab';
    const hemi = new T.HemisphereLight(L === 'night' ? 0x9db6ff : 0xffffff, L === 'warm' ? 0xd9c7a8 : 0xb9cbd6, L === 'night' ? .35 : .55); scene.add(hemi);
    const sun = new T.DirectionalLight(L === 'warm' ? 0xfff0d8 : 0xffffff, L === 'night' ? .5 : 1.25); sun.position.set(6, 12, 7);
    if (o.shadows !== false) { sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); const sc = o.shadowSize || 10; Object.assign(sun.shadow.camera, { left: -sc, right: sc, top: sc, bottom: -sc, near: .5, far: 60 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .02; sun.shadow.radius = 4; }
    scene.add(sun); scene.add(sun.target);
    const rim = new T.DirectionalLight(0xbfe9ff, .45); rim.position.set(-7, 5, -6); scene.add(rim);
    if (o.ground !== false) {
      const gc = (o.ground && o.ground.color) || 0xe7eef3, gs = (o.ground && o.ground.size) || 60;
      const gr = new T.Mesh(new T.CircleGeometry(gs / 2, 64), new T.MeshStandardMaterial({ color: gc, roughness: .9 })); gr.rotation.x = -Math.PI / 2; gr.receiveShadow = true; scene.add(gr);
      const sh = new T.Mesh(new T.PlaneGeometry(gs, gs), new T.ShadowMaterial({ opacity: .18 })); sh.rotation.x = -Math.PI / 2; sh.position.y = .002; sh.receiveShadow = true; scene.add(sh);
    }
    const orbit = o.orbit === false ? null : new Orbit(camera, canvas, Object.assign({ cam: o.cam, target: o.target }, o.orbit || {}));
    if (!orbit) { camera.position.fromArray(o.cam || [0, 3, 8]); camera.lookAt(new T.Vector3().fromArray(o.target || [0, 0, 0])); }
    const fns = []; const tags = []; let raf = 0, last = performance.now(), alive = true, vis = true;
    const st = { scene, camera, renderer, orbit, canvas, host, sun, hemi, rim, t: 0 }; canvas.__k3 = st;
    function resize() { const w = host.clientWidth || 300, h = host.clientHeight || 200; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
    const ro = new ResizeObserver(resize); ro.observe(host); resize();
    const io = new IntersectionObserver(es => { vis = es[0].isIntersecting; }); io.observe(host);
    const v3 = new T.Vector3();
    function frame(now) {
      if (!alive) return; raf = requestAnimationFrame(frame);
      if (!vis && !BS.TEST) { last = now; return; }
      let dt = Math.min(.05, (now - last) / 1000); last = now; if (BS.TEST) dt = 1 / 30; st.t += dt;
      orbit && orbit.update(dt);
      for (const f of fns) { try { f(dt, st.t); } catch (e) { console.error(e); } }
      renderer.render(scene, camera);
      const w = canvas.clientWidth, h = canvas.clientHeight;
      for (const tg of tags) {
        tg.obj.getWorldPosition(v3); v3.y += tg.dy; v3.project(camera);
        const show = v3.z < 1 && tg.obj.visible !== false && (!tg.when || tg.when());
        tg.el.style.display = show ? '' : 'none'; if (show) { tg.el.style.left = ((v3.x + 1) / 2 * w) + 'px'; tg.el.style.top = ((1 - v3.y) / 2 * h) + 'px'; }
      }
    }
    raf = requestAnimationFrame(frame);
    st.onFrame = f => { fns.push(f); return f; };
    st.offFrame = f => { const i = fns.indexOf(f); if (i >= 0) fns.splice(i, 1); };
    const ray = new T.Raycaster(), ndc = new T.Vector2();
    st.ray = (e) => { const r = canvas.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(ndc, camera); return ray; };
    st.pick = (e, list, rec = true) => { const hits = st.ray(e).intersectObjects(list || scene.children, rec); return hits[0] || null; };
    // click that was not an orbit drag
    st.onClick = fn => canvas.addEventListener('click', e => { if (orbit && orbit.wasDrag()) return; fn(e); });
    st.tag = (text, obj, dy = 0, cls = '', when) => { const el = BS.h(`<div class="tag3d ${cls}">${text}</div>`); host.appendChild(el); const tg = { el, obj, dy, when }; tags.push(tg); el.remove2 = () => { el.remove(); tags.splice(tags.indexOf(tg), 1); }; return el; };
    st.focus = (camPos, target, snap) => orbit ? orbit.set(camPos, target, snap) : (camera.position.fromArray(camPos), camera.lookAt(new T.Vector3().fromArray(target)));
    st.resize = resize;
    st.dispose = () => {
      alive = false; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); tags.forEach(t => t.el.remove());
      scene.traverse(x => { if (x.geometry) x.geometry.dispose(); if (x.material) (Array.isArray(x.material) ? x.material : [x.material]).forEach(m => { for (const k in m) if (m[k] && m[k].isTexture && m[k] !== scene.environment) m[k].dispose(); m.dispose(); }); });
      renderer.dispose(); if (renderer.forceContextLoss) renderer.forceContextLoss(); canvas.remove(); stages.delete(st);
    };
    stages.add(st); return st;
  };

  /* ---------- reusable 3D props ---------- */
  // detailed lab microscope (~0.55 tall), returns group; g.userData.stage = stage disc, .light = lamp mesh, .knob = focus knob, .turret
  K3.microscope = function (scale = 1, accent = 0x2563eb) {
    const g = new T.Group(); const body = K3.mat(0xf3f6f9, { roughness: .3, clearcoat: .8 }), dark = K3.mat(0x1d2a38, { roughness: .35 }), chrome = K3.metal(), acc = K3.mat(accent, { roughness: .3, clearcoat: 1 });
    K3.mesh(K3.rb(.34, .05, .26, .02), body, 0, .025, 0, g);                               // base
    const arm = new T.Mesh(new T.TorusGeometry(.16, .035, 16, 40, Math.PI * .75), body); arm.rotation.z = Math.PI * .1; arm.position.set(-.05, .26, -.02); arm.rotation.y = Math.PI / 2; arm.castShadow = true; g.add(arm);
    K3.mesh(new T.CylinderGeometry(.035, .045, .22, 20), body, 0, .15, -.08, g);           // pillar
    const stage = K3.mesh(K3.rb(.2, .018, .18, .006), dark, 0, .22, .03, g); g.userData.stage = stage;
    K3.mesh(new T.BoxGeometry(.07, .004, .025), K3.glass(0xffffff, { opacity: .6 }), 0, .232, .03, g); // slide
    const lamp = K3.mesh(new T.CylinderGeometry(.03, .03, .012, 24), K3.emis(0xfff6d6, .8), 0, .07, .03, g); g.userData.light = lamp;
    const tube = new T.Group(); tube.position.set(0, .4, .0); tube.rotation.x = -.42; g.add(tube);
    K3.mesh(new T.CylinderGeometry(.03, .03, .2, 24), body, 0, .07, 0, tube);
    K3.mesh(new T.CylinderGeometry(.022, .026, .05, 24), dark, 0, .19, 0, tube);            // eyepiece
    K3.mesh(new T.TorusGeometry(.024, .006, 10, 24), acc, 0, .215, 0, tube).rotation.x = Math.PI / 2;
    const tur = new T.Group(); tur.position.set(0, .33, .035); g.add(tur); g.userData.turret = tur;
    K3.mesh(new T.CylinderGeometry(.06, .05, .03, 28), chrome, 0, 0, 0, tur);
    [0, 2.1, 4.2].forEach((a, i) => { const ob = K3.mesh(new T.CylinderGeometry(.012, .016, .06 + i * .015, 16), chrome, Math.sin(a) * .035, -.04 - i * .006, Math.cos(a) * .035, tur); const ring = K3.mesh(new T.CylinderGeometry(.0165, .0165, .006, 16), [K3.mat(0xe04a4a), K3.mat(0xf2c94c), K3.mat(0x2563eb)][i], ob.position.x, ob.position.y + .01, ob.position.z, tur); });
    const knob = K3.mesh(new T.CylinderGeometry(.045, .045, .03, 28), acc, -.09, .2, -.08, g); knob.rotation.z = Math.PI / 2; g.userData.knob = knob;
    K3.mesh(new T.CylinderGeometry(.03, .03, .02, 24), dark, .09, .2, -.08, g).rotation.z = Math.PI / 2;
    g.scale.setScalar(scale); return g;
  };
  K3.lamp = (color = 0xffffff) => { const g = new T.Group(); K3.mesh(new T.CylinderGeometry(.08, .1, .02, 24), K3.mat(0x253446), 0, .01, 0, g); K3.mesh(new T.CylinderGeometry(.008, .008, .35, 8), K3.metal(), 0, .18, 0, g); const sh = K3.mesh(new T.ConeGeometry(.08, .1, 24, 1, true), K3.mat(0x253446, { side: T.DoubleSide }), 0, .36, .03, g); sh.rotation.x = .9; const b = K3.mesh(new T.SphereGeometry(.035, 16, 12), K3.emis(color, 2), 0, .34, .05, g); g.userData.bulb = b; return g; };
  K3.flask = (liquid = 0x7fd3ff, lvl = .5) => { const g = new T.Group(); const pts = []; for (let i = 0; i <= 20; i++) { const t = i / 20; const r = t < .6 ? .09 * Math.sin(Math.acos(1 - t / .6 * 2) ) + .02 : .025; pts.push(new T.Vector2(Math.max(.022, r), t * .24)); } g.add(new T.Mesh(new T.LatheGeometry(pts, 32), K3.glass())); const lq = new T.Mesh(new T.SphereGeometry(.085, 24, 16, 0, Math.PI * 2, Math.PI * (1 - lvl), Math.PI * lvl), K3.mat(liquid, { transparent: true, opacity: .75, roughness: .1 })); lq.position.y = .072; g.add(lq); g.userData.liquid = lq; return g; };
  K3.tube = (liquid = 0x7fd3ff, h = .22) => { const g = new T.Group(); g.add(new T.Mesh(new T.CylinderGeometry(.022, .022, h, 20, 1, true), K3.glass())); const b = new T.Mesh(new T.SphereGeometry(.022, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), K3.glass()); b.position.y = -h / 2; g.add(b); const lq = new T.Mesh(new T.CylinderGeometry(.019, .019, h * .5, 16), K3.mat(liquid, { transparent: true, opacity: .8 })); lq.position.y = -h / 4; g.add(lq); g.userData.liquid = lq; g.userData.h = h; return g; };
  K3.petri = (r = .2) => { const g = new T.Group(); g.add(K3.mesh(new T.CylinderGeometry(r, r, .03, 48, 1, true), K3.glass(0xffffff, { opacity: .4 }))); const agar = K3.mesh(new T.CylinderGeometry(r * .98, r * .98, .016, 48), K3.mat(0xf3e3a6, { transparent: true, opacity: .85, roughness: .2 }), 0, -.006, 0, g); g.userData.agar = agar; const lid = K3.mesh(new T.CylinderGeometry(r * 1.03, r * 1.03, .006, 48), K3.glass(0xffffff, { opacity: .18 }), 0, .02, 0, g); g.userData.lid = lid; return g; };
  // lab room shell: floor tiles, back wall with windows, benches. returns group
  K3.labRoom = function (w = 16, d = 12) {
    const g = new T.Group();
    const floorTex = K3.canvasTex(512, 512, (x, W, H) => { x.fillStyle = '#8fa6b8'; x.fillRect(0, 0, W, H); x.strokeStyle = '#7d95a8'; x.lineWidth = 3; for (let i = 0; i <= 8; i++) { x.beginPath(); x.moveTo(i * 64, 0); x.lineTo(i * 64, H); x.stroke(); x.beginPath(); x.moveTo(0, i * 64); x.lineTo(W, i * 64); x.stroke(); } });
    floorTex.wrapS = floorTex.wrapT = T.RepeatWrapping; floorTex.repeat.set(w / 4, d / 4);
    const fl = K3.mesh(new T.PlaneGeometry(w, d), new T.MeshStandardMaterial({ map: floorTex, roughness: .5, metalness: .05, envMapIntensity: .35, color: 0x9aa8b4 }), 0, 0, 0, g); fl.rotation.x = -Math.PI / 2;
    const wall = K3.mat(0xc4d8df, { roughness: .9, clearcoat: 0, envMapIntensity: .5 });
    K3.mesh(new T.BoxGeometry(w, 4, .2), wall, 0, 2, -d / 2, g);
    K3.mesh(new T.BoxGeometry(.2, 4, d), wall, -w / 2, 2, 0, g);
    K3.mesh(new T.BoxGeometry(.2, 4, d), wall, w / 2, 2, 0, g);
    for (let i = 0; i < 4; i++) { const win = K3.mesh(new T.PlaneGeometry(1.9, 1.9), K3.emis(0xcfefff, .55), -w / 2 + .12, 2.1, -d / 2 + 1.8 + i * 2.6, g); win.rotation.y = Math.PI / 2; K3.mesh(new T.BoxGeometry(.06, 2.05, 2.05), K3.mat(0xffffff), -w / 2 + .1, 2.1, win.position.z, g); win.position.x += .03; }
    K3.mesh(new T.BoxGeometry(w, .25, .22), K3.mat(0x0ea5b7), 0, .12, -d / 2 + .12, g);
    return g;
  };

  /* ---------- people (Quaternius CC0, embedded base64) ---------- */
  let charsP = null; const base = {};
  function parseB64(b64) { const bin = Uint8Array.from(atob(b64), c => c.charCodeAt(0)); return new Promise((res, rej) => new T.GLTFLoader().parse(bin.buffer, '', res, rej)); }
  K3.loadChars = function () {
    if (!charsP) charsP = Promise.all([parseB64(window.BS_MODELS.girl), parseB64(window.BS_MODELS.boy)]).then(([g, b]) => { base.girl = g; base.boy = b; return true; });
    return charsP;
  };
  function skClone(src) { // SkeletonUtils.clone
    const srcMap = new Map(), cloneMap = new Map(); const clone = src.clone();
    (function par(a, b, f) { f(a, b); for (let i = 0; i < a.children.length; i++) par(a.children[i], b.children[i], f); })(src, clone, (s, c) => { srcMap.set(c, s); cloneMap.set(s, c); });
    clone.traverse(n => { if (!n.isSkinnedMesh) return; const sm = srcMap.get(n); const bones = sm.skeleton.bones; n.skeleton = sm.skeleton.clone(); n.bindMatrix.copy(sm.bindMatrix); n.skeleton.bones = bones.map(b => cloneMap.get(b)); n.bind(n.skeleton, n.bindMatrix); });
    return clone;
  }
  const girlTexCache = {};
  function girlTex(srcTex, top, legs, hair) {
    const key = top + legs + hair; if (girlTexCache[key]) return girlTexCache[key];
    const img = srcTex.image; const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'); x.drawImage(img, 0, 0, 32, 32);
    const rowc = (y0, y1, col) => { x.fillStyle = col; x.fillRect(0, y0, 32, y1 - y0 + 1); };
    rowc(17, 22, top); rowc(23, 27, legs); rowc(6, 10, hair); rowc(11, 16, hair); rowc(28, 31, '#1f2730');
    const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.flipY = false; t.magFilter = T.NearestFilter; girlTexCache[key] = t; return t;
  }
  // K3.person({gender:'girl'|'boy', coat:true, pose:'sit'|'stand'|'wave'|'walk', hair, legs, shirt, height}) -> {g, mixer, update(dt), bones}
  K3.person = function (o = {}) {
    const gender = o.gender || 'girl'; const src = base[gender]; const inner = skClone(src.scene);
    const coat = o.coat !== false ? '#f7f9fb' : (o.shirt || '#5b8cff');
    inner.traverse(m => {
      if (!m.isMesh) return; m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false;
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      const nm = mats.map(om => {
        let col = om.color.clone(), map = null;
        if (gender === 'girl' && om.map) map = girlTex(om.map, coat, o.legs || '#27324a', o.hair || '#1b1410');
        if (gender === 'boy') { if (om.name === 'Purple') col = new T.Color(coat); if (om.name === 'LightBlue') col = new T.Color(o.legs || '#27324a'); if (om.name === 'White') col = new T.Color(o.coat !== false ? '#e8eef3' : '#dfe6ee'); if (om.name === 'Hair') col = new T.Color(o.hair || '#1b1410'); if (om.name === 'Skin') col = new T.Color(o.skin || '#e2b48c'); }
        const p = new T.MeshPhysicalMaterial({ color: map ? 0xffffff : col, map, roughness: om.name === 'Skin' ? .55 : .6, metalness: 0, clearcoat: om.name === 'Eye' ? 1 : .15, clearcoatRoughness: .4, sheen: (om.name === 'Purple' || gender === 'girl') ? .5 : 0, sheenColor: new T.Color('#ffffff'), envMapIntensity: .8 });
        p.name = om.name; return p;
      });
      m.material = Array.isArray(m.material) ? nm : nm[0];
      if (m.geometry && !m.geometry.__sm) { m.geometry = m.geometry.clone(); m.geometry.__sm = 1; }
    });
    // normalise height from bones
    inner.updateMatrixWorld(true); const v = new T.Vector3(); let lo = Infinity, hi = -Infinity;
    inner.traverse(n => { if (n.isBone) { n.getWorldPosition(v); lo = Math.min(lo, v.y); hi = Math.max(hi, v.y); } });
    const H = o.height || 1.62; inner.scale.multiplyScalar(H / ((hi - lo) * 1.04 || 1)); inner.updateMatrixWorld(true);
    lo = Infinity; inner.traverse(n => { if (n.isBone) { n.getWorldPosition(v); lo = Math.min(lo, v.y); } }); inner.position.y -= lo - .02;
    const g = new T.Group(); g.add(inner);
    const bones = {}; inner.traverse(n => { if (n.isBone) bones[n.name] = n; });
    const mixer = new T.AnimationMixer(inner);
    const clip = name => src.animations.find(a => a.name.split('|').pop() === name);
    const pose = o.pose || 'stand'; let act = null;
    const want = gender === 'girl' ? { sit: 'SitIdle', stand: 'Idle', wave: 'Idle', walk: 'Walking' } : { sit: 'Idle_Neutral', stand: 'Idle', wave: 'Wave', walk: 'Walk' };
    const c = clip(want[pose]) || clip('Idle'); if (c) { act = mixer.clipAction(c); act.play(); act.time = Math.random() * c.duration; }
    const P = { g, mixer, bones, gender, pose };
    // boy has no sit clip: bend legs procedurally after the mixer each frame; also lab-coat tails for both
    if (o.coat !== false) {
      const hips = bones.Hips; if (hips) {
        const tail = new T.Mesh(new T.CylinderGeometry(.16, .25, .5, 24, 1, true, Math.PI * .15, Math.PI * 1.7), new T.MeshPhysicalMaterial({ color: 0xf7f9fb, roughness: .65, sheen: .6, sheenColor: new T.Color('#fff'), side: T.DoubleSide }));
        tail.castShadow = true; const sw = new T.Vector3(); hips.getWorldScale(sw); tail.scale.setScalar(1 / sw.x * H / 1.62);
        tail.position.y = -.2 / sw.x * H / 1.62; tail.rotation.y = Math.PI; if (pose === 'sit') { tail.scale.y *= .55; tail.position.y *= .55; }
        hips.add(tail); P.tail = tail;
      }
    }
    const boySit = gender === 'boy' && pose === 'sit';
    const SA = BS.Q.get('sita') ? JSON.parse(BS.Q.get('sita')) : [[0, 0, 1], 1.5, 1.5, -1.5, -1.5];
    const qa = new T.Quaternion(), wv = new T.Vector3(), axv = new T.Vector3();
    const rest = {}; ['UpperLegL', 'UpperLegR', 'LowerLegL', 'LowerLegR'].forEach(n => { if (bones[n]) rest[n] = bones[n].quaternion.clone(); });
    const rot = (n, ax, ang) => { n = n.replace('.', ''); const b = bones[n]; if (b) b.quaternion.copy(rest[n]).multiply(qa.setFromAxisAngle(axv.set(...ax), ang)); };
    P.update = dt => {
      mixer.update(dt);
      if (boySit) {
        rot('UpperLeg.L', SA[0], SA[1]); rot('UpperLeg.R', SA[0], SA[2]); rot('LowerLeg.L', SA[0], SA[3]); rot('LowerLeg.R', SA[0], SA[4]);
        inner.updateMatrixWorld(true);
        ['L', 'R'].forEach(sd => { const e = inner.getObjectByName('LowerLeg' + sd + '_end'), f = bones['Foot' + sd]; if (!e || !f) return; e.getWorldPosition(wv); f.parent.worldToLocal(wv); f.position.copy(wv); });
      }
    };
    if (bones.Hips) { const w = new T.Vector3(); inner.updateMatrixWorld(true); bones.Hips.getWorldPosition(w); g.userData.hipY = w.y; }
    P.update(0); return P;
  };

  BS.K3.all = stages;
})();
