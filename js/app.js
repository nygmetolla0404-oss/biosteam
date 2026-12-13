/* BIOSTEAM LAB — boot: menu, profile chip, guide, test hook
   Test hook: index.html?test=<view>[/<arg>]&eval=<js>&wait=<ms>  → result/errors in document.title */
(function () {
  const BS = window.BS, $ = BS.$, $$ = BS.$$, I = BS.icon;
  const NAV = {
    home: ['home', 'Басты бет'], reg: ['user', 'Тіркелу / Кіру'], route: ['route', 'Менің траекториям'],
    m1: ['micro', '1. BIOSTEAM тәсілі'], m2: ['sprout', '2. «Жасыл болашақ»'], m3: ['atom', '3. STEAM байланысы'], x: ['globe', 'BioAtlas 3D'],
    classroom: ['users', 'Онлайн зертхана 3D'], cabinet: ['award', 'Оқушы кабинеті'], exit: ['target', 'Шығыс бақылау'], teacher: ['teacher', 'Мұғалім кабинеті'],
    plan: ['calendar', 'Шебер класс жоспары'], feedback: ['chat', '«BIOSTEAM жасушасы»'], author: ['book', 'Автор туралы']
  };
  const errs = [];
  BS.err = e => { errs.push(String(e && (e.stack || e.message) || e).slice(0, 300)); if (BS.TEST) document.title = 'ERR ' + errs.join(' | '); };
  window.addEventListener('error', e => BS.err(e.error || e.message));
  window.addEventListener('unhandledrejection', e => BS.err(e.reason));

  function drawMe() {
    const u = BS.store.cur(); const me = $('#me');
    if (!u) { me.innerHTML = `<div class="av">?</div><div><b>Қонақ</b><span><a href="#reg">Тіркелу</a></span></div>`; return; }
    const L = BS.levelOf(u.xp);
    me.innerHTML = `<div class="av">${BS.esc((u.name[0] || '') + (u.surname[0] || ''))}</div><div style="min-width:0;flex:1"><b>${BS.esc(u.name)} ${BS.esc(u.surname)}</b><span>${u.xp} XP · ${L.name}</span>
      <div class="meter" style="height:5px;margin-top:4px"><i style="width:${Math.round(L.pct * 100)}%"></i></div></div>`;
    me.style.cursor = 'pointer'; me.onclick = () => BS.go('cabinet');
  }
  BS.drawMe = drawMe;

  /* ---------- every material card folds by its heading ---------- */
  document.addEventListener('click', e => {
    const h = e.target.closest('#main .card > h2, #main .card > h3, #main .card > h4'); if (!h || e.target.closest('button,a,input,select,label,textarea')) return;
    const c = h.parentElement; if (c.querySelector(':scope > .fold-h')) return;
    c.classList.toggle('cfold');
  });
  document.addEventListener('click', e => { const c = e.target.closest('.coach'); if (c) c.classList.toggle('cmin'); });
  /* ---------- fullscreen for every 3D view ---------- */
  BS.isFs = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
  BS.exitFs = () => { const f = document.exitFullscreen || document.webkitExitFullscreen; if (f) f.call(document); };
  BS.fullscreen = el => { if (BS.isFs()) { BS.exitFs(); return; } const f = el.requestFullscreen || el.webkitRequestFullscreen; if (f) f.call(el); };
  BS.zoom3d = (box, k) => {
    const c = [...box.querySelectorAll('canvas')].find(c => c.__k3); const st = c && c.__k3; if (!st) return;
    const o = st.orbit;
    const g0 = o && o.gr; if (o && !o.noZoom) { o.gr = BS.clamp(o.gr * k, o.min, o.max); o.idle = 0; }
    if (!o || o.noZoom || Math.abs(o.gr - g0) < 1e-3) { const cam = st.camera; cam.zoom = BS.clamp(cam.zoom / k, .5, 4); cam.updateProjectionMatrix(); }
  };
  function addFs(box) {
    if (box.querySelector(':scope > .fsb')) return;
    const target = box.closest('.labroot') || box;
    const b = BS.h(`<button class="fsb" title="Толық экран">${I('expand')}<span>Толық экран</span></button>`); b.onclick = e => { e.stopPropagation(); BS.fullscreen(target); };
    if (box.classList.contains('hero')) { b.style.bottom = 'auto'; b.style.top = '12px'; }
    box.appendChild(b);
    const z = BS.h(`<div class="zoomb"><button title="Жақындату">+</button><button title="Алыстату">−</button></div>`);
    z.querySelectorAll('button').forEach((zb, i) => zb.onclick = e => { e.stopPropagation(); BS.zoom3d(box, i ? 1.25 : .8); });
    box.appendChild(z);
    if (target.classList.contains('labroot')) { const p = BS.h(`<button class="fsb fsside" title="Басқару панелін жию / ашу">${I('layers')}<span>Панель</span></button>`); p.onclick = e => { e.stopPropagation(); target.classList.toggle('sidehid'); BS.store.set('sidehid', target.classList.contains('sidehid')); window.dispatchEvent(new Event('resize')); };
      if (BS.store.get('sidehid', false)) target.classList.add('sidehid'); box.appendChild(p); }
  }
  const fsUpd = () => { const on = BS.isFs(); $$('.fsb:not(.fsside)').forEach(b => { b.innerHTML = I(on ? 'shrink' : 'expand') + `<span>${on ? 'Шығу' : 'Толық экран'}</span>`; }); $$('[data-a=fs]').forEach(b => { b.innerHTML = I(on ? 'shrink' : 'expand') + (on ? ' Шығу' : ' Толық экран'); }); };
  document.addEventListener('fullscreenchange', fsUpd); document.addEventListener('webkitfullscreenchange', fsUpd);
  new MutationObserver(() => $$('#main .lab-3d, #main .hero, #main .cab3d').forEach(addFs)).observe(document.getElementById('main') || document.body, { childList: true, subtree: true });

  function boot() {
    $$('#rail a.nv').forEach(a => { const n = NAV[a.dataset.v]; if (n) a.innerHTML = I(n[0]) + `<span>${n[1]}</span>`; a.title = n ? n[1] : ''; });
    $('#rail .fold').onclick = () => { document.body.classList.toggle('railmin'); BS.store.set('railmin', document.body.classList.contains('railmin')); };
    if (BS.store.get('railmin', false)) document.body.classList.add('railmin');
    $('#rail .brand').onclick = () => BS.go('home');
    BS.guide.init(); drawMe();
    BS.on(t => { if (t === 'user' || t === 'login' || t === 'logout' || t === 'sync') drawMe(); });
    if (BS.TEST) {
      document.body.classList.add('notr');
      if (BS.Q.has('seed')) { localStorage.clear(); const r = BS.store.register({ name: 'Айару', surname: 'Серікова', cls: '8А', school: '№72 IT мектеп-лицейі', pin: '1234' });
        BS.store.update(u => { u.entry = { ans: [], total: 50, ok: 4, n: 8, dom: { cell: 50, plant: 100, human: 0, gen: 0, chem: 100, eng: 50 }, interest: 'eng', t: Date.now() }; u.route = BS.buildRoute(u.entry.dom, 'eng'); });
        ['microscope', 'greenhouse', 'cell3d', 'photo', 'pulse', 'bioart'].forEach((k, i) => BS.reward(k, 60 + i * 7));
        if (BS.Q.get('seed') === '2') BS.store.update(u => { u.exit = { ans: BS.QB.map((q, i) => i === 6 ? 0 : q[3]), total: 88, ok: 7, n: 8, dom: { cell: 100, plant: 100, human: 100, gen: 100, chem: 0, eng: 100 }, t: Date.now() }; }); }
      const t = BS.Q.get('test'); if (t && t !== '1' && location.hash !== '#' + t) history.replaceState(null, '', '#' + t);
    }
    BS.route();
    if (BS.TEST) {
      const ev = BS.Q.get('eval'); const wait = +(BS.Q.get('wait') || 0);
      setTimeout(() => {
        let r = ''; if (ev) try { r = String(eval(ev)); } catch (e) { BS.err(e); }
        document.title = (errs.length ? 'ERR ' + errs.join(' | ') : 'OK') + (r ? ' :: ' + r : '');
      }, wait);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
