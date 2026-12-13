/* BIOSTEAM LAB — 3D online laboratory classroom: students in white lab coats at microscopes, teacher at the smart board.
   Presence/session data come from this device (localStorage + BroadcastChannel between tabs); the teacher cabinet sets the session task. */
(function () {
  const BS = window.BS, T = window.THREE, K3 = BS.K3, I = BS.icon, esc = BS.esc;
  let st = null, unsub = false;
  const DEMO = [['Аружан', 'girl'], ['Нұрислам', 'boy'], ['Айым', 'girl'], ['Әлихан', 'boy'], ['Томирис', 'girl'], ['Ерасыл', 'boy'], ['Дильназ', 'girl'], ['Санжар', 'boy'], ['Мадина', 'girl'], ['Алмас', 'boy'], ['Жансая', 'girl']];
  const HAIR = ['#1b1410', '#2b1a10', '#120d0a', '#3a2414'];
  const ONLINE_MS = 15 * 60 * 1000;
  const isGirl = name => /а$|я$|ә$|сая$|ым$|ирис$|ана$|ия$/i.test(name.trim());

  function roster() {
    const users = Object.values(BS.store.users()).sort((a, b) => a.created - b.created); const me = BS.store.curId();
    const list = users.map(u => ({ id: u.id, name: u.name, surname: u.surname, real: true, me: u.id === me, online: Date.now() - (u.seen || 0) < ONLINE_MS || u.id === me, xp: u.xp, done: Object.keys(u.done).length, gender: isGirl(u.name) ? 'girl' : 'boy', u }));
    let k = 0; while (list.length < 12 && k < DEMO.length) { const d = DEMO[k++]; list.push({ id: 'demo' + k, name: d[0], surname: '', demo: true, online: k % 4 !== 0, xp: 80 + k * 37 % 300, done: 1 + k % 6, gender: d[1] }); }
    return list.slice(0, 12);
  }

  function boardTex(sess) {
    return K3.canvasTex(1024, 560, (x, w, h) => {
      const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#0d2238'); g.addColorStop(1, '#16506f'); x.fillStyle = g; x.fillRect(0, 0, w, h);
      x.fillStyle = 'rgba(255,255,255,.08)'; for (let i = 0; i < 12; i++) { x.beginPath(); x.arc(860 + Math.cos(i) * 90, 120 + Math.sin(i * 2) * 60, 30 + i * 3, 0, 7); x.fill(); }
      x.fillStyle = '#4fd6e3'; x.font = '700 30px Unbounded, Inter, sans-serif'; x.fillText('BIOSTEAM LAB · ОНЛАЙН ЗЕРТХАНА', 50, 72);
      x.fillStyle = '#fff'; x.font = '700 46px Inter, sans-serif';
      const title = sess && sess.title ? sess.title : 'Бүгінгі тақырып: биологиялық мәселені анықтау';
      wrap(x, title, 50, 150, 900, 56);
      x.font = '500 30px Inter, sans-serif'; x.fillStyle = 'rgba(255,255,255,.85)';
      wrap(x, sess && sess.msg ? sess.msg : 'Микроскоп арқылы препаратты бақылап, байқағаныңды зерттеу күнделігіне жаз.', 50, 300, 900, 40);
      if (sess && sess.lab && BS.LABS[sess.lab]) { x.fillStyle = '#22a35a'; rr(x, 50, 420, 600, 70, 18); x.fill(); x.fillStyle = '#fff'; x.font = '700 30px Inter, sans-serif'; x.fillText('Тапсырма: ' + BS.LABS[sess.lab].title, 74, 466); }
      x.fillStyle = 'rgba(255,255,255,.6)'; x.font = '500 24px Inter, sans-serif'; x.fillText('Мұғалім: ' + BS.AUTHOR.name, 50, 535);
    });
    function wrap(x, t, X, Y, W, LH) { const ws = t.split(' '); let line = ''; for (const w of ws) { const tt = line + w + ' '; if (x.measureText(tt).width > W && line) { x.fillText(line, X, Y); line = w + ' '; Y += LH; } else line = tt; } x.fillText(line, X, Y); }
    function rr(x, X, Y, W, H, r) { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + W, Y, X + W, Y + H, r); x.arcTo(X + W, Y + H, X, Y + H, r); x.arcTo(X, Y + H, X, Y, r); x.arcTo(X, Y, X + W, Y, r); }
  }

  function desk(parent, x, z, accent) {
    const g = new T.Group(); g.position.set(x, 0, z); parent.add(g);
    K3.mesh(K3.rb(1.5, .06, .72, .025), K3.mat(0xf7fafc, { clearcoat: .9, roughness: .25 }), 0, .76, 0, g);
    K3.mesh(new T.BoxGeometry(1.5, .02, .72), K3.mat(0x1d2a38), 0, .725, 0, g);
    const leg = K3.mat(0xb8c6d2, { metalness: .6, roughness: .3 });
    [[-.68, -.3], [.68, -.3], [-.68, .3], [.68, .3]].forEach(p => K3.mesh(new T.BoxGeometry(.05, .72, .05), leg, p[0], .36, p[1], g));
    K3.mesh(new T.BoxGeometry(1.36, .4, .03), K3.mat(accent, { clearcoat: .6 }), 0, .45, -.33, g); // modesty panel
    return g;
  }
  function chair(parent, x, z, col) {
    const g = new T.Group(); g.position.set(x, 0, z); parent.add(g); const m = K3.mat(col, { clearcoat: .7 }), mt = K3.metal(0x9aa9b6);
    K3.mesh(K3.rb(.46, .07, .44, .03), m, 0, .47, 0, g); K3.mesh(K3.rb(.44, .42, .05, .03), m, 0, .74, .22, g);
    K3.mesh(new T.CylinderGeometry(.03, .03, .4, 10), mt, 0, .25, 0, g);
    for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28; const l = K3.mesh(new T.BoxGeometry(.04, .03, .28), mt, Math.sin(a) * .13, .05, Math.cos(a) * .13, g); l.rotation.y = a; }
    return g;
  }

  async function build(host, side, tok) {
    const s = K3.stage(host, { cam: [5.4, 4.4, 7.0], target: [0, 1, -1], fov: 44, ground: false, orbit: { minDist: 3, maxDist: 16, maxPolar: 1.45 }, shadowSize: 9, exposure: .86, light: 'warm' });
    const W = new T.Group(); s.scene.add(W);
    W.add(K3.labRoom(16, 13));
    // ceiling light panels (emissive) + point lights
    for (let i = -1; i <= 1; i++) for (let j = 0; j < 2; j++) { const p = K3.mesh(new T.BoxGeometry(2, .04, .6), K3.emis(0xffffff, 1.2), i * 4, 3.98, -2 + j * 4, W); p.castShadow = false; }
    // smart board + teacher desk
    const board = new T.Group(); board.position.set(0, 0, -6.25); W.add(board);
    K3.mesh(K3.rb(5.2, 2.9, .12, .05), K3.mat(0x1d2a38), 0, 2.15, 0, board);
    let sess = BS.store.get('session', null);
    const screen = K3.mesh(new T.PlaneGeometry(5, 2.73), new T.MeshBasicMaterial({ map: boardTex(sess), toneMapped: false }), 0, 2.15, .07, board);
    K3.mesh(new T.BoxGeometry(5.4, .08, .25), K3.mat(0x0ea5b7), 0, .66, .1, board);
    const td = new T.Group(); td.position.set(-2.6, 0, -4.6); W.add(td);
    K3.mesh(K3.rb(2.2, .08, .9, .03), K3.mat(0x2b3a4c, { clearcoat: 1 }), 0, .8, 0, td); K3.mesh(new T.BoxGeometry(2.1, .76, .8), K3.mat(0xf4f7fa), 0, .38, 0, td);
    const lap = K3.mesh(new T.BoxGeometry(.5, .02, .34), K3.mat(0x9aa9b6, { metalness: .7 }), .4, .85, 0, td); const lscr = K3.mesh(new T.PlaneGeometry(.5, .32), K3.emis(0x4fd6e3, .6), .4, 1.01, -.16, td); lscr.rotation.x = -.25;
    const fl = K3.flask(0x7fd18b, .55); fl.position.set(-.5, .84, .1); fl.scale.setScalar(1.6); td.add(fl);
    // side shelves with jars & plants
    const shelf = new T.Group(); shelf.position.set(7.6, 0, -1); shelf.rotation.y = -Math.PI / 2; W.add(shelf);
    for (let r = 0; r < 3; r++) { K3.mesh(new T.BoxGeometry(4, .05, .45), K3.mat(0xffffff), 0, .7 + r * .7, 0, shelf); for (let k = 0; k < 6; k++) { const j = K3.tube([0x7fd3ff, 0xf2c94c, 0xe0458b, 0x22a35a, 0x7c4ddb][(k + r) % 5], .3); j.scale.setScalar(1.6); j.position.set(-1.7 + k * .65, .98 + r * .7, 0); shelf.add(j); } }
    const plantPot = (x, z) => { const p = new T.Group(); p.position.set(x, 0, z); W.add(p); K3.mesh(new T.CylinderGeometry(.3, .22, .5, 24), K3.mat(0xf0f4f6, { clearcoat: .8 }), 0, .25, 0, p); for (let i = 0; i < 14; i++) { const lf = new T.Mesh(new T.SphereGeometry(.2, 14, 8), K3.mat(0x2f9a4f, { sheen: .5 })); lf.scale.set(1, .15, .45); const a = i * 2.4; lf.position.set(Math.cos(a) * .18, .55 + i * .06, Math.sin(a) * .18); lf.rotation.y = -a; lf.rotation.z = .5; lf.castShadow = true; p.add(lf); } };
    plantPot(-7.2, -5.6); plantPot(7.2, 5.6); plantPot(-7.2, 5.6);
    // desks: 3 rows × 2 desks × 2 seats
    const list = roster(); const seats = [];
    let idx = 0; const accents = [0x2563eb, 0x0ea5b7, 0xf08a24, 0xe0458b, 0x7c4ddb, 0x22a35a];
    for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) {
      const dx = c ? 2.4 : -2.4, dz = -2.2 + r * 2.5; desk(W, dx, dz, accents[(r * 2 + c) % 6]);
      for (let k = 0; k < 2; k++) {
        const sx = dx + (k ? .4 : -.4); const mic = K3.microscope(1.3, accents[(idx) % 6]); mic.position.set(sx, .79, dz - .08); W.add(mic);
        chair(W, sx, dz + .72, 0x2b3a4c); seats.push({ x: sx, z: dz, mic, p: list[idx] }); idx++;
      }
    }
    await K3.loadChars();
    if (st !== tok) return s; // left the view meanwhile
    const people = [];
    seats.forEach((S, i) => {
      if (!S.p) return; const P = S.p;
      const per = K3.person({ gender: P.gender, coat: true, pose: 'sit', hair: HAIR[i % 4], legs: ['#27324a', '#1f2730', '#3b3f58'][i % 3], height: 1.5 });
      per.g.position.set(S.x, P.gender === 'girl' ? .05 : .6 - (per.g.userData.hipY || .75), S.z + (P.gender === 'girl' ? .62 : .7)); per.g.rotation.y = Math.PI; W.add(per.g);
      per.g.userData.seat = S; people.push(per); S.person = per;
      const dot = P.online ? '<i style="display:inline-block;width:8px;height:8px;border-radius:50%;background:#22c55e;margin-right:5px"></i>' : '<i style="display:inline-block;width:8px;height:8px;border-radius:50%;background:#9aa9b6;margin-right:5px"></i>';
      S.tagEl = s.tag(`${dot}${esc(P.name)}${P.me ? ' (сен)' : ''} · ${P.done} зерт.`, per.g, 1.55, P.me ? '' : 'lite');
      if (BS.store.get('hands', []).includes(P.id)) s.tag('✋ сұрағы бар', per.g, 1.85, '');
    });
    // teacher
    const teacher = K3.person({ gender: 'girl', coat: true, pose: 'stand', hair: '#120d0a', legs: '#1f2730', height: 1.68 });
    teacher.g.position.set(1.2, 0, -5.2); teacher.g.rotation.y = -.15; W.add(teacher.g); people.push(teacher);
    s.tag(`Мұғалім · ${BS.AUTHOR.name.split(' ').slice(0, 2).join(' ')}`, teacher.g, 1.85, '');
    s.onFrame(dt => people.forEach(p => p.update(dt)));
    // interaction
    const pickables = []; seats.forEach(S => { if (S.person) { S.person.g.traverse(o => { if (o.isMesh) { o.userData.seat = S; pickables.push(o); } }); } S.mic.traverse(o => { if (o.isMesh) { o.userData.seat = S; pickables.push(o); } }); });
    s.onClick(e => { const h = s.pick(e, pickables, false); if (!h) return; const S = h.object.userData.seat; showSeat(S); });
    function showSeat(S) {
      const P = S.p; s.focus([S.x + 1.6, 2.2, S.z + 2.6], [S.x, 1.1, S.z]);
      const u = P.u; side.querySelector('.seat').innerHTML = `<h4>${I('user')} ${esc(P.name)} ${esc(P.surname || '')} ${P.demo ? '<span class="chip">демо</span>' : ''}</h4>
        <div class="grid g2" style="gap:8px"><div class="kpi"><span>XP</span><b>${P.xp}</b></div><div class="kpi"><span>Зертханалар</span><b>${P.done}</b></div>${u ? `<div class="kpi"><span>Кіріс</span><b>${u.entry ? u.entry.total + '%' : '—'}</b></div><div class="kpi"><span>Шығыс</span><b>${u.exit ? u.exit.total + '%' : '—'}</b></div>` : ''}</div>
        <p class="small mute" style="margin-top:8px">${P.online ? 'Қазір онлайн' : 'Офлайн'}${u && u.done ? ' · Соңғы: ' + esc(((BS.LABS[(u.journal[0] || {}).lab] || {}).title) || '—') : ''}</p>
        ${P.me ? `<button class="btn sm" data-a="look">${I('micro')} Микроскопқа үңілу</button>` : ''}`;
      const b = side.querySelector('[data-a=look]'); if (b) b.onclick = () => { s.focus([S.x, 1.45, S.z + .25], [S.x, 1.0, S.z - .1]); setTimeout(() => BS.go('lab/microscope'), 900); };
    }
    s.refreshBoard = () => { sess = BS.store.get('session', null); screen.material.map.dispose(); screen.material.map = boardTex(sess); screen.material.needsUpdate = true; };
    const mine = seats.find(S => S.p && S.p.me); if (mine && !BS.TEST) setTimeout(() => showSeat(mine), 600);
    return s;
  }

  BS.view('classroom', {
    enter(a, el) {
      BS.cloud && BS.cloud.watchStudents();
      const u = BS.store.cur(); const sess = BS.store.get('session', null); const list = roster();
      el.innerHTML = `<div class="phead"><div><div class="eyebrow">${I('users')} Онлайн кабинет · 3D зертхана</div><h2>BIOSTEAM онлайн зертханасы</h2><p>Оқушылар ақ халатпен микроскоп алдында отыр. Оқушыны басып, оның прогресін көріңіз; өз орныңызды басып, микроскопқа үңіліңіз. Мұғалім тақтаға тапсырма жібереді.</p></div></div>
        <div class="lab-grid"><div class="lab-3d cr3d"><div class="ov tl glass" style="padding:8px 12px;font-size:12.5px;font-weight:600">${I('users')} ${list.filter(p => p.online).length} онлайн · ${list.filter(p => p.real).length} тіркелген оқушы</div></div>
        <aside class="lab-side">
          <div class="card task"><h4>${I('teacher')} Мұғалімнің тапсырмасы</h4><div class="sess small">${sess ? `<b>${esc(sess.title)}</b><p>${esc(sess.msg || '')}</p>${sess.lab ? `<a class="btn sm" href="#lab/${sess.lab}">${I('play')} ${esc(BS.LABS[sess.lab].title)}</a>` : ''}` : '<span class="mute">Мұғалім әзірге тапсырма жібермеді. Тақтадағы жалпы нұсқауды орында.</span>'}</div></div>
          <div class="card seat"><h4>${I('user')} Оқушыны таңдаңыз</h4><p class="small mute">3D сахнадағы оқушыны немесе микроскопты басыңыз.</p></div>
          <div class="card"><h4>${I('hand')} Байланыс</h4>${u ? `<button class="btn sm o" data-a="hand">${BS.store.get('hands', []).includes(u.id) ? 'Қолды түсіру' : '✋ Қол көтеру (сұрағым бар)'}</button>` : `<a class="btn sm" href="#reg">${I('user')} Сабаққа қосылу үшін тіркел</a>`}
            <p class="small mute" style="margin-top:8px">Онлайн-күй осы құрылғыдағы және ашық қойындылардағы оқушылар бойынша жаңарады. Әр түрлі құрылғыларды біріктіру үшін нәтиже кодын мұғалім кабинетіне жіберіңіз.</p></div></aside></div>`;
      const side = el.querySelector('.lab-side');
      const hb = el.querySelector('[data-a=hand]'); if (hb) hb.onclick = () => { const h = BS.store.get('hands', []); const i = h.indexOf(u.id); if (i >= 0) h.splice(i, 1); else h.push(u.id); BS.store.set('hands', h); BS.route(); };
      const host = el.querySelector('.cr3d'); const tok = st = { pending: true };
      build(host, side, tok).then(s => { if (st === tok) st = s; else s.dispose(); }).catch(e => BS.err(e));
      if (!unsub) { unsub = true; BS.on(t => { if (t === 'sync' && BS.curView() === 'classroom' && st && st.refreshBoard) st.refreshBoard(); }); }
      BS.guide && BS.guide.say('classroom');
    },
    leave() { if (st && st.dispose) st.dispose(); st = null; }
  });
})();
