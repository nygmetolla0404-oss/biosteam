/* BIOSTEAM LAB — student cabinet: level, XP, badges, personal 3D BIOSTEAM cell (organelles = rewards), journal, result code */
(function () {
  const BS = window.BS, T = window.THREE, K3 = BS.K3, I = BS.icon, esc = BS.esc;
  let st = null;

  // build one organelle mesh group by key
  BS.organelle = function (k) {
    const g = new T.Group(); const M = (c, o) => K3.mat(c, Object.assign({ clearcoat: 1, clearcoatRoughness: .15 }, o || {}));
    switch (k) {
      case 'nucleus': { K3.mesh(new T.SphereGeometry(.5, 48, 32), K3.glass(0xb59cff, { opacity: .45 }), 0, 0, 0, g); K3.mesh(new T.SphereGeometry(.2, 32, 24), M(0x5b3fd0), .08, .05, 0, g); for (let i = 0; i < 14; i++) { const a = Math.random() * 6.28, b = Math.random() * 3.14; K3.mesh(new T.SphereGeometry(.035, 8, 6), M(0x8a63e6), Math.cos(a) * Math.sin(b) * .48, Math.cos(b) * .48, Math.sin(a) * Math.sin(b) * .48, g); } break; }
      case 'mito': { const c = K3.mesh(new T.CapsuleGeometry(.16, .5, 10, 24), M(0xf08a24), 0, 0, 0, g); c.rotation.z = Math.PI / 2; for (let i = 0; i < 6; i++) { const r = K3.mesh(new T.TorusGeometry(.12, .018, 6, 20, Math.PI), M(0xffd08a), -.25 + i * .1, 0, 0, g); r.rotation.y = Math.PI / 2; } break; }
      case 'chloro': { const c = K3.mesh(new T.SphereGeometry(.3, 32, 20), M(0x22a35a, { transparent: true, opacity: .8 }), 0, 0, 0, g); c.scale.set(1.4, .6, .8); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) K3.mesh(new T.CylinderGeometry(.06, .06, .025, 16), M(0x0f6e34), -.24 + i * .16, -.06 + j * .035, 0, g); break; }
      case 'er': { for (let i = 0; i < 4; i++) { const t = K3.mesh(new T.TorusGeometry(.25 + i * .07, .03, 8, 40, Math.PI * 1.3), M(0x2fb5c9), 0, 0, 0, g); t.rotation.x = Math.PI / 2; t.rotation.z = i * .3; } break; }
      case 'golgi': { for (let i = 0; i < 5; i++) { const t = K3.mesh(new T.TorusGeometry(.3 - i * .03, .035, 8, 32, Math.PI * .8), M(0xe0458b), 0, i * .07, 0, g); t.rotation.z = Math.PI * .1; } break; }
      case 'ribo': { for (let i = 0; i < 18; i++) K3.mesh(new T.SphereGeometry(.045, 12, 8), M(0x2563eb), (Math.random() - .5) * .6, (Math.random() - .5) * .4, (Math.random() - .5) * .6, g); break; }
      case 'vacuole': { K3.mesh(new T.SphereGeometry(.38, 40, 28), K3.glass(0x7fd3ff, { opacity: .45 }), 0, 0, 0, g); break; }
      case 'membrane': { const t = K3.mesh(new T.TorusGeometry(.35, .07, 16, 48), M(0x0ea5b7), 0, 0, 0, g); t.rotation.x = Math.PI / 2; for (let i = 0; i < 24; i++) { const a = i / 24 * 6.28; K3.mesh(new T.SphereGeometry(.03, 8, 6), M(0xffffff), Math.cos(a) * .42, 0, Math.sin(a) * .42, g); } break; }
      case 'cyto': { for (let i = 0; i < 7; i++) { const c = K3.mesh(new T.CylinderGeometry(.012, .012, .8, 6), M(0x9fb3c4), 0, 0, 0, g); c.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3); } break; }
      case 'lyso': { K3.mesh(new T.SphereGeometry(.18, 24, 16), M(0xc23b6e), 0, 0, 0, g); for (let i = 0; i < 6; i++) K3.mesh(new T.SphereGeometry(.04, 8, 6), M(0xffb3cf), (Math.random() - .5) * .2, (Math.random() - .5) * .2, .15, g); break; }
      case 'centro': { [0, 1].forEach(j => { for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; const c = K3.mesh(new T.CylinderGeometry(.018, .018, .3, 6), M(0x7c4ddb), Math.cos(a) * .08, 0, Math.sin(a) * .08, g); if (j) { c.position.set(.25, Math.cos(a) * .08, Math.sin(a) * .08); c.rotation.z = Math.PI / 2; } } }); break; }
      case 'cilia': { for (let i = 0; i < 9; i++) { const pts = [0, 1, 2, 3].map(j => new T.Vector3((i - 4) * .07, j * .12, Math.sin(j + i) * .05)); g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 12, .014, 6), M(0x0ea5b7))); } break; }
      case 'dna': { for (let i = 0; i < 26; i++) { const a = i * .5; [0, Math.PI].forEach(o => K3.mesh(new T.SphereGeometry(.035, 8, 6), M(o ? 0x2563eb : 0xe0458b), Math.cos(a + o) * .13, -.4 + i * .032, Math.sin(a + o) * .13, g)); } break; }
      case 'perox': { K3.mesh(new T.SphereGeometry(.16, 24, 16), M(0xf2c94c), 0, 0, 0, g); K3.mesh(new T.BoxGeometry(.12, .12, .12), M(0xd99a1e), 0, 0, 0, g).rotation.set(.5, .5, 0); break; }
    }
    g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return g;
  };
  const SLOT = { nucleus: [0, .1, 0, 1], mito: [1.25, .25, .5, .9], chloro: [-1.2, .3, .6, .9], er: [.65, -.1, -.6, 1], golgi: [-.8, -.25, -.75, .9], ribo: [.4, .45, .9, 1], vacuole: [-.5, -.35, 1.0, 1.1], membrane: [1.55, -.45, -.35, .7], cyto: [0, -.55, .3, 1.2], lyso: [1.0, .6, -.75, 1], centro: [-1.45, .5, -.3, .9], cilia: [0, 1.0, -.6, .8], dna: [.15, .1, -.05, .9], perox: [-1.0, .75, .5, 1] };

  function cellStage(host, orgs) {
    const s = K3.stage(host, { cam: [0, 2.6, 6.2], target: [0, 0, 0], ground: false, orbit: { autoRotate: .2, minDist: 3.5, maxDist: 10 }, exposure: 1.05 });
    const W = new T.Group(); s.scene.add(W);
    const mem = new T.Mesh(new T.SphereGeometry(2.1, 72, 48), K3.glass(0xbfeaf2, { opacity: .2 })); mem.scale.set(1.2, .75, 1); W.add(mem);
    const inner = new T.Mesh(new T.SphereGeometry(2.06, 48, 32), new T.MeshPhysicalMaterial({ color: 0xdaf5f9, transparent: true, opacity: .25, side: T.BackSide, depthWrite: false })); inner.scale.copy(mem.scale); W.add(inner);
    const items = [];
    Object.keys(BS.ORGANELLES).forEach(k => {
      const sl = SLOT[k]; const has = orgs.includes(k);
      if (has) { const o = BS.organelle(k); o.position.set(sl[0], sl[1], sl[2]); o.scale.setScalar(sl[3]); o.userData.k = k; o.userData.p = Math.random() * 6; W.add(o); items.push(o); s.tag(BS.ORGANELLES[k], o, .45, 'lite'); }
      else { const gh = new T.Mesh(new T.IcosahedronGeometry(.16, 1), new T.MeshBasicMaterial({ color: 0x9fb3c4, wireframe: true, transparent: true, opacity: .5 })); gh.position.set(sl[0], sl[1], sl[2]); W.add(gh); items.push(gh); gh.userData.p = Math.random() * 6; }
    });
    s.onFrame((dt, t) => { mem.scale.y = .75 + Math.sin(t) * .012; items.forEach(o => { o.rotation.y += dt * .3; o.position.y += Math.sin(t * 1.3 + o.userData.p) * .0012; }); });
    return s;
  }

  BS.view('cabinet', {
    enter(a, el) {
      const u = BS.store.cur();
      if (!u) { el.innerHTML = `<div class="card" style="max-width:640px"><h2>Оқушы кабинеті</h2><p>Кабинетке кіру үшін тіркеліңіз немесе жүйеге кіріңіз.</p><a class="btn" href="#reg">${I('user')} Тіркелу / Кіру</a></div>`; return; }
      const L = BS.levelOf(u.xp); const nDone = Object.keys(u.done).length; const allB = Object.values(BS.LABS).map(l => l.badge).concat(['Шығыс бақылау']);
      const code = btoa(unescape(encodeURIComponent(JSON.stringify({ v: 1, id: u.id, name: u.name, surname: u.surname, cls: u.cls, school: u.school, xp: u.xp, done: u.done, badges: u.badges, orgs: u.orgs, entry: u.entry && { total: u.entry.total, dom: u.entry.dom, interest: u.entry.interest, t: u.entry.t }, exit: u.exit && { total: u.exit.total, dom: u.exit.dom, t: u.exit.t } }))));
      el.innerHTML = `<div class="phead"><div><div class="eyebrow">${I('award')} Оқушы кабинеті</div><h2>${esc(u.name)} ${esc(u.surname)} · ${esc(u.cls)}</h2><p>${esc(u.school)}</p></div><span class="sp"></span><a class="btn" href="#route">${I('route')} Траектория</a><button class="btn ghost" data-a="out">${I('logout')} Шығу</button></div>
        <div class="grid g4" style="margin-bottom:16px"><div class="kpi"><span>Деңгей</span><b style="font-size:15px">${L.name}</b><div class="meter" style="margin-top:6px"><i style="width:${Math.round(L.pct * 100)}%"></i></div></div><div class="kpi"><span>Тәжірибе ұпайы</span><b>${u.xp} XP</b></div><div class="kpi"><span>Зертханалар</span><b>${nDone} / ${Object.keys(BS.LABS).length}</b></div><div class="kpi"><span>Кіріс → шығыс</span><b>${u.entry ? u.entry.total + '%' : '—'} → ${u.exit ? u.exit.total + '%' : '—'}</b></div></div>
        <div class="grid" style="grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);align-items:start">
          <div class="card" style="padding:0;overflow:hidden"><div style="padding:16px 18px 0"><h3>${I('cell')} Менің BIOSTEAM жасушам · ${u.orgs.length}/14 органоид</h3><p class="small mute">Әр орындалған зертхана жасушаңа бір органоид қосады. Сұр «торлар» — әлі ашылмаған органоидтар.</p></div><div class="cab3d" style="position:relative;height:440px"></div></div>
          <div class="grid"><div class="card"><h3>${I('star')} Белгілер</h3><div class="badges">${allB.map((b, i) => { const on = u.badges.includes(b); const lab = Object.values(BS.LABS).find(l => l.badge === b); const c = lab ? lab.col : ['#7c4ddb', '#e0458b']; return `<div class="badge ${on ? '' : 'off'}"><div class="hx" style="background:linear-gradient(135deg,${c[0]},${c[1]})">${I(lab ? lab.icon : 'target')}</div>${esc(b)}</div>`; }).join('')}</div></div>
            <div class="card"><h3>${I('book')} Зерттеу күнделігі</h3><div class="small" style="display:flex;flex-direction:column;gap:6px;max-height:220px;overflow:auto">${u.journal.length ? u.journal.map(j => `<div class="row" style="gap:8px"><span class="mute" style="width:92px">${new Date(j.t).toLocaleString('kk-KZ', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</span><b style="flex:1">${esc((BS.LABS[j.lab] || {}).title || j.lab)}</b><span class="chip">${j.score}%</span></div>`).join('') : '<span class="mute">Әзірге жазба жоқ — алғашқы зертханаңды баста!</span>'}</div></div>
            <div class="card"><h3>${I('upload')} Нәтиже коды мұғалімге</h3><p class="small mute">Басқа құрылғыда отырған мұғалімге нәтижеңді жіберу үшін кодты көшіріп, мұғалім кабинетіне қойдырыңыз.</p><textarea class="inp" rows="3" readonly style="font-size:11px">${code}</textarea><button class="btn sm" style="margin-top:8px" data-a="copy">${I('download')} Көшіру</button>${u.exit ? ` <a class="btn sm g" style="margin-top:8px" href="#result">${I('award')} Сертификат</a>` : ''}</div></div></div>`;
      el.querySelector('[data-a=out]').onclick = () => { BS.store.logout(); BS.go('reg'); };
      el.querySelector('[data-a=copy]').onclick = () => { const t = el.querySelector('textarea'); t.select(); (navigator.clipboard ? navigator.clipboard.writeText(t.value) : Promise.reject()).then(() => BS.toast(I('check') + ' Код көшірілді'), () => { document.execCommand('copy'); BS.toast(I('check') + ' Код көшірілді'); }); };
      st = cellStage(el.querySelector('.cab3d'), u.orgs);
      BS.guide && BS.guide.say('cabinet');
    },
    leave() { if (st) { st.dispose(); st = null; } }
  });
})();
