/* BIOSTEAM LAB — pages: module hubs, lab wrapper, master-class plan, author, feedback cell */
(function () {
  const BS = window.BS, T = window.THREE, K3 = BS.K3, $ = BS.$, I = BS.icon, esc = BS.esc;

  BS.AUTHOR = {
    name: 'Асабаева Алтынай Канатовна', role: 'Биология пәні мұғалімі, педагог-сарапшы',
    school: '«Әбіш Кекілбайұлы атындағы №72 жалпы білім беретін орта IT мектеп-лицейі» КММ', photo: 'assets/author.jpg'
  };
  BS.labsOf = m => Object.keys(BS.LABS).filter(k => BS.LABS[k].m === m);
  BS.labOrder = () => ['m1', 'm2', 'm3', 'x'].flatMap(BS.labsOf);
  BS.nextLab = function (id) {
    const u = BS.store.cur(); const order = (u && u.route && u.route.length) ? u.route : BS.labOrder();
    const done = u ? u.done : {}; const i = order.indexOf(id);
    for (let k = 1; k <= order.length; k++) { const c = order[(i + k) % order.length]; if (!done[c] && c !== id) return c; }
    return null;
  };
  // labs call this after BS.reward to show a result card. side = container element
  BS.labDone = function (side, id, score, html) {
    const r = BS.reward(id, score, { note: html ? html.replace(/<[^>]+>/g, ' ').slice(0, 140) : '' });
    const nx = BS.nextLab(id);
    const el = BS.h(`<div class="card done-card"><div class="big">${score}%</div><div style="color:#f2b01e;font-size:22px;letter-spacing:3px">${'★'.repeat(r.stars)}${'☆'.repeat(3 - r.stars)}</div>
      <p style="margin:8px 0 4px"><b>${r.guest ? 'Тапсырма орындалды!' : '+' + r.xp + ' XP'}</b></p><div class="small mute" style="margin-bottom:12px">${html || ''}</div>
      <div class="row" style="justify-content:center"><button class="btn ghost sm" data-a="again">${I('refresh')} Қайталау</button>${nx ? `<a class="btn sm" href="#lab/${nx}">${I('next')} Келесі: ${esc(BS.LABS[nx].title)}</a>` : `<a class="btn sm g" href="#exit">${I('award')} Шығыс бақылау</a>`}</div></div>`);
    el.querySelector('[data-a=again]').onclick = () => BS.route();
    side.prepend(el); el.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); return r;
  };

  /* ---------- lab card + module hub ---------- */
  function labCard(id, n) {
    const L = BS.LABS[id]; const u = BS.store.cur(); const d = u && u.done[id]; const rec = u && u.route && u.route.slice(0, 5).includes(id) && !d;
    return `<a class="labcard ${d ? 'done' : ''} ${rec ? 'rec' : ''}" href="#lab/${id}" style="text-decoration:none;color:inherit">
      <div class="pic" style="background:linear-gradient(135deg,${L.col[0]},${L.col[1]})"><span class="no">${L.steam ? L.steam + ' · ' : ''}${String(n).padStart(2, '0')}</span>${I(L.icon)}</div>
      ${rec ? '<span class="recb">Маршрутта ұсынылады</span>' : ''}
      <div class="bd"><b>${esc(L.title)}</b><span>${esc(L.desc)}</span>
      <div class="ft"><span class="chip" style="background:${BS.DOMAINS[L.d].color}18;color:${BS.DOMAINS[L.d].color}">${BS.DOMAINS[L.d].short}</span><span class="sp"></span>${d ? `<span class="stars">${'★'.repeat(d.stars)}${'☆'.repeat(3 - d.stars)}</span>` : `<span class="small mute">Симулятор ${I('next')}</span>`}</div></div></a>`;
  }
  BS.labCard = labCard;

  const THEORY = {
    m1: `<div class="grid g3">
        <div class="card task"><h4>${I('eye')} Бақылау</h4><p class="small">Сапалық: түсі, иісі, пішіні. Сандық: °C, мг/л, саны.</p></div>
        <div class="card task" style="border-color:var(--e)"><h4>${I('target')} Мәселе</h4><p class="small">«Қалыпты» күй мен бақыланған күйдің айырмасы.</p></div>
        <div class="card task" style="border-color:var(--m)"><h4>${I('bulb')} Зерттеу сұрағы</h4><p class="small"><b>[Тәуелсіз айнымалы] [тәуелді айнымалыға] қалай әсер етеді?</b></p></div></div>
      <div class="steps" style="margin-top:12px">${['Бақылау', 'Мәселе', 'Зерттеу сұрағы', 'Болжам, тәжірибе', 'Дерек, талдау', 'Инженерлік шешім'].map((x, i) => `<i class="${i < 3 ? 'on' : ''}">${i + 1} · ${x}</i>`).join('')}</div>`,
    m2: `<div class="grid g4">${[['S', 'Зерттеуші', 'болжам, тәжірибе'], ['T', 'Технолог', 'датчик, дерек'], ['E', 'Инженер', 'жобалау, автоматика'], ['A+M', 'Спикер', 'график, таныстыру']].map(r => `<div class="kpi"><span>${r[0]} · ${r[1]}</span><b style="font-size:13px">${r[2]}</b></div>`).join('')}</div>
      <p class="small mute" style="margin-top:10px">Мәселе: «Мектеп ауласын қалай жасылдандырамыз, суды үнемдейміз және тазартамыз, құстарға қалай көмектесеміз?»</p>`,
    m3: `<table class="tb"><tbody>
        <tr><td><span class="chip s">S</span></td><td>Жасуша құрылысы мен қызметі</td></tr><tr><td><span class="chip t">T</span></td><td>Датчиктер, цифрлық өлшеу</td></tr>
        <tr><td><span class="chip e">E</span></td><td>Бионика, экожүйені жобалау</td></tr><tr><td><span class="chip a">A</span></td><td>Табиғаттағы симметрия мен алтын бұрыш</td></tr>
        <tr><td><span class="chip m">M</span></td><td>Модельдеу, ықтималдық</td></tr></tbody></table>`,
    x: `<p class="small">Адам ағзасы, эволюция және биохимия бойынша қосымша зертханалар.</p>`
  };

  function moduleHeadStage(cv, m) {
    const st = K3.stage(cv, { cam: [0, 1.2, 4.2], target: [0, .5, 0], ground: false, shadows: false, orbit: { autoRotate: .5, minDist: 2.5, maxDist: 7, pan: false }, exposure: 1.1 });
    const g = new T.Group(); st.scene.add(g);
    if (m === 'm1') { const mc = K3.microscope(2.4, 0x0ea5b7); mc.position.y = -.2; g.add(mc); }
    else if (m === 'm2') {
      const pot = K3.mesh(new T.CylinderGeometry(.5, .38, .55, 40), K3.mat(0xf0f4f6, { clearcoat: .8 }), 0, 0, 0, g);
      K3.mesh(new T.CylinderGeometry(.47, .47, .05, 40), K3.mat(0x5a3d2b, { roughness: .9 }), 0, .26, 0, g);
      const stem = K3.mesh(new T.CylinderGeometry(.025, .035, 1.1, 10), K3.mat(0x2f8f46), 0, .8, 0, g);
      for (let i = 0; i < 9; i++) { const lf = new T.Mesh(new T.SphereGeometry(.22, 20, 12), K3.mat(0x34b35a, { sheen: .5, side: T.DoubleSide })); lf.scale.set(1, .12, .5); const a = i * 2.4; lf.position.set(Math.cos(a) * .2, .45 + i * .1, Math.sin(a) * .2); lf.rotation.y = -a; lf.rotation.z = .4; g.add(lf); }
    } else {
      const cols = [0x2563eb, 0x0ea5b7, 0xf08a24, 0xe0458b, 0x7c4ddb];
      cols.forEach((c, i) => { const h = K3.mesh(new T.CylinderGeometry(.42, .42, .18, 6), K3.mat(c, { clearcoat: 1 }), 0, 0, 0, g); const a = i / 5 * Math.PI * 2; h.position.set(Math.cos(a) * .9, .5 + Math.sin(i) * .2, Math.sin(a) * .9); h.rotation.x = Math.PI / 2; h.lookAt(0, .5, 0); h.rotateX(Math.PI / 2); h.userData.a = a; });
      const core = K3.mesh(new T.IcosahedronGeometry(.38, 3), K3.mat(0xffffff, { transmission: 0, clearcoat: 1, roughness: .1 }), 0, .5, 0, g);
      st.onFrame((dt, t) => { g.children.forEach((h, i) => { if (h.userData.a != null) h.position.y = .5 + Math.sin(t * 1.4 + i) * .15; }); core.rotation.y = t * .4; });
    }
    st.onFrame((dt, t) => { g.rotation.y = Math.sin(t * .2) * .3; });
    return st;
  }

  ['m1', 'm2', 'm3', 'x'].forEach(m => {
    let st = null;
    BS.view(m, {
      enter(arg, el) {
        const M = BS.MODULES[m]; const labs = BS.labsOf(m);
        el.innerHTML = `<div class="modhead ${m}" style="padding:20px 26px"><div class="hd3" style="position:absolute;right:0;top:0;bottom:0;width:38%"></div>
          <div style="position:relative;max-width:60%"><div class="time">${I(M.icon)} ${M.kind}</div><h2 style="margin-bottom:6px">${esc(M.title)}</h2><p style="margin:0">${esc(M.sub)}</p></div></div>
          <div class="row" style="margin:4px 0 12px"><h3 style="margin:0">${I('flask')} Симуляторлар</h3><span class="small mute">Карточканы басып, зертханаға кір. Әр зертханада «Не істеу керек?» нұсқауы бар.</span></div>
          <div class="labcards">${labs.map((id, i) => labCard(id, i + 1)).join('')}</div>
          <div class="card folded" style="margin-top:18px"><div class="fold-h"><h3 style="margin:0">${I('book')} Қысқаша теория</h3></div><div class="fold-b" style="margin-top:12px">${THEORY[m]}</div></div>`;
        st = moduleHeadStage(el.querySelector('.hd3'), m);
        BS.guide && BS.guide.say('mod_' + m);
      },
      leave() { if (st) { st.dispose(); st = null; } }
    });
  });

  /* ---------- coach bar: goal + instruction of the active step (BS.HOWTO[id], aligned with .steps chips) ---------- */
  let coachObs = null;
  function coach(wrap, root, id) {
    const bar = wrap.querySelector('.coach'); const H = (BS.HOWTO || {})[id];
    if (!H) { bar.style.display = 'none'; return; }
    let last = '';
    const upd = () => {
      const chips = [...root.querySelectorAll('.steps i')]; let i = chips.findIndex(c => c.classList.contains('on'));
      if (i < 0) i = chips.filter(c => c.classList.contains('ok')).length; i = Math.max(0, Math.min(i, H.steps.length - 1));
      const done = root.querySelector('.done-card'); const key = i + '|' + !!done; if (key === last) return; last = key;
      bar.querySelector('.cn').textContent = done ? '✓' : (i + 1);
      bar.querySelector('small').textContent = done ? 'Тапсырма орындалды' : `${i + 1}-қадам / ${H.steps.length} · ${H.goal}`;
      bar.querySelector('.ct span').textContent = done ? 'Нәтижеңді қара немесе келесі зертханаға өт.' : (H.steps[i] || '');
      bar.querySelector('.cd').innerHTML = H.steps.map((_, k) => `<i class="${done || k < i ? 'ok' : k === i ? 'on' : ''}"></i>`).join('');
    };
    if (coachObs) coachObs.disconnect(); coachObs = new MutationObserver(upd); coachObs.observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] }); upd();
  }

  /* ---------- lab wrapper ---------- */
  let curLab = null;
  BS.view('lab', {
    enter(id, el) {
      const L = BS.LABS[id]; if (!L) { BS.go('m1'); return; }
      const M = BS.MODULES[L.m]; const impl = BS.lab.get(id); const u = BS.store.cur(); const d = u && u.done[id];
      el.innerHTML = `<div class="labbar"><a class="btn ghost sm" href="#${L.m}">${I('back')} ${M.no}-бөлім</a><h2>${esc(L.title)}</h2>
        ${L.steam ? `<span class="chip ${L.steam.toLowerCase()}">${L.steam}</span>` : ''}<span class="chip" style="background:${BS.DOMAINS[L.d].color}18;color:${BS.DOMAINS[L.d].color}">${BS.DOMAINS[L.d].name}</span>
        <span class="sp"></span>${d ? `<span class="chip leaf">${I('check')} Орындалған: ${d.score}%</span>` : ''}${!u ? `<a class="chip" href="#reg">${I('user')} Нәтижені сақтау үшін тіркел</a>` : ''}
        <button class="btn ghost sm" data-a="voice">${I('sound')} Нұсқау</button><button class="btn sm" data-a="fs">${I('expand')} Толық экран</button></div>
        <div class="labroot"><div class="coach"><span class="cn">1</span><div class="ct"><small></small><span></span></div><span class="cd"></span></div><div class="labmount"></div></div>`;
      el.querySelector('[data-a=voice]').onclick = () => BS.guide.say('lab_' + id, { force: true });
      el.querySelector('[data-a=fs]').onclick = () => BS.fullscreen(el.querySelector('.labroot'));
      const root = el.querySelector('.labmount'); coach(el.querySelector('.labroot'), root, id);
      if (!impl) { root.innerHTML = `<div class="card">Бұл симулятор дайындалуда.</div>`; return; }
      curLab = impl; try { impl.mount(root, { id }); } catch (e) { console.error(e); BS.err && BS.err(e); }
      BS.guide && BS.guide.say('lab_' + id);
    },
    leave() { if (coachObs) { coachObs.disconnect(); coachObs = null; } if (BS.isFs()) BS.exitFs(); if (curLab && curLab.unmount) try { curLab.unmount(); } catch (e) { console.error(e); } curLab = null; }
  });

  /* ---------- master-class plan ---------- */
  const PLAN = [
    ['09:00–09:30', 'Қатысушыларды тіркеу', ''],
    ['09:30–09:40', 'Алғы сөз', '«Әбіш Кекілбайұлы атындағы №72 ЖББО IT МЛ» КММ директоры С.К. Тойшыманов; «BILIM QAZYNA» КММ әдіскері А.С. Садыкова; директордың ғылыми-әдістемелік жөніндегі орынбасары Л.Ә. Нұрманова'],
    ['09:50–10:00', '«Start with Smile» тренингі', 'Мектеп психологтары Ахмедиева Гүлназ Асхатқызы, Қабдол Гүлсезім Құлмұхамбетқызы'],
    ['10:00–10:15', 'Теориялық бөлім. «BIOSTEAM» тәсілі: биологияны STEAM бағытында оқыту', 'Биологиялық мәселені анықтау, бақылау жүргізу және зерттеу сұрағын қою. Спикер: А.К. Асабаева', 'm1'],
    ['10:15–10:45', 'Практикалық бөлім. Практикум «Жасыл болашақ»', 'Ақылды жылыжай, фотосинтез, био-сүзгі. Спикер: А.К. Асабаева', 'm2'],
    ['10:45–10:55', '«Биология сабағында STEAM құрамдастарының биологиямен байланысы»', 'S·T·E·A·M симуляторлары. Спикер: А.К. Асабаева', 'm3'],
    ['11:05–11:20', '«Биология сабағындағы инновациялық ойын технологиялары: AR және қол трекингі мүмкіндіктері»', 'Биология пәні мұғалімі Жубаева Әсем Серіковна', ''],
    ['11:20–11:25', 'Кері байланыс «BIOSTEAM жасушасы»', 'Әр қатысушы өз «органоидын» толтырады', 'feedback'],
    ['11:25–11:35', 'Қорытынды сөз', 'Директордың ғылыми-әдістемелік жөніндегі орынбасары Л.Ә. Нұрманова', '']
  ];
  BS.PLAN = PLAN;
  BS.view('plan', {
    enter(a, el) {
      el.innerHTML = `<div class="phead"><div><div class="eyebrow">${I('calendar')} 14.12.2026 · 09:00 · №72 IT мектеп-лицейі</div><h2>Шебер класс жоспары</h2>
        <p>«BIOSTEAM LAB: биологияны зерттеуден инженерлік шешімге дейін» тақырыбындағы шебер класының №1 отырысы. <b>Мақсаты:</b> мұғалім қызметінің кәсіби құзыреттілігін қалыптастыруда заманауи әдіс-тәсілдерді қолданудың тиімділігін арттыру, тәжірибе алмасу, қатысушыларға әдістемелік көмек көрсету.</p></div></div>
        <div class="timeline">${PLAN.map(p => `<div class="tl-it ${p[3] ? 'me' : ''}"><div class="tm">${p[0]}</div><div><b>${esc(p[1])}</b><div class="small mute">${esc(p[2])}</div>${p[3] ? `<a class="btn sm" style="margin-top:8px" href="#${p[3]}">${I('next')} Платформада ашу</a>` : ''}</div></div>`).join('')}</div>
        <div class="row" style="margin:16px 0"><a class="btn" href="docs/01_Шебер_класс_сценарийі.docx" download>${I('download')} Шебер класс сценарийі (Word)</a><a class="btn v" href="docs/02_BIOSTEAM_LAB_презентация.pptx" download>${I('download')} Презентация (PowerPoint)</a></div>
        <div class="card" style="margin-top:16px"><h3>${I('target')} А.К. Асабаеваның 55 минуттық бөлімі: сценарий</h3>
        <table class="tb"><thead><tr><th>Уақыт</th><th>Спикер не істейді</th><th>Қатысушылар не істейді</th><th>Платформа</th></tr></thead><tbody>
        <tr><td>10:00–10:03</td><td>Ілмек: көл суының 3D сахнасы, «Не болды?» сұрағы</td><td>Болжам айтады</td><td>Мәселе детективі</td></tr>
        <tr><td>10:03–10:08</td><td>BIOSTEAM циклі, бақылау түрлері</td><td>Сапалық/сандық бақылауды ажыратады</td><td>1-бөлім теориясы</td></tr>
        <tr><td>10:08–10:15</td><td>Микроскоппен бақылау және зерттеу сұрағын құрастыру</td><td>Жұппен симуляторда жұмыс</td><td>Цифрлық микроскоп, сұрақ конструкторы</td></tr>
        <tr><td>10:15–10:45</td><td>Практикум «Жасыл болашақ»: топтарды үйлестіру</td><td>Топпен жылыжай, элодея, био-сүзгі симуляторлары</td><td>2-бөлім</td></tr>
        <tr><td>10:45–10:55</td><td>STEAM құрамдастарын биологиямен байланыстыру</td><td>Әр топ бір құрамдасты таныстырады</td><td>3-бөлім: S·T·E·A·M</td></tr>
        </tbody></table></div>`;
    }
  });

  /* ---------- author ---------- */
  BS.view('author', {
    enter(a, el) {
      const A = BS.AUTHOR;
      el.innerHTML = `<div class="grid" style="grid-template-columns:minmax(0,340px) minmax(0,1fr);align-items:start">
        <div class="card" style="padding:0;overflow:hidden"><img src="${A.photo}" alt="${A.name}" style="width:100%;display:block;aspect-ratio:3/4;object-fit:cover;object-position:50% 15%">
          <div style="padding:18px"><h3>${A.name}</h3><p class="small">${A.role}</p><p class="small mute">${A.school}</p></div></div>
        <div class="grid">
          <div class="card"><div class="eyebrow" style="color:var(--t);font-weight:700;font-size:12px;letter-spacing:.1em">ПЛАТФОРМА АВТОРЫ</div><h2>BIOSTEAM LAB</h2>
            <p>Платформа «BIOSTEAM LAB: биологияны зерттеуден инженерлік шешімге дейін» шебер класына арналып әзірленді. Мұнда биологиялық зерттеу циклі (бақылау → мәселе → зерттеу сұрағы → тәжірибе → инженерлік шешім) 3D симуляторлар арқылы іске асады.</p>
            <p>Оқушы тіркеліп, кіріс диагностикасынан өтеді; нәтижесіне қарай жеке оқу траекториясы құрылады. Әр симулятор үшін XP, белгі және «BIOSTEAM жасушасының» органоиды беріледі. Соңында шығыс бақылау өсу динамикасын көрсетеді.</p></div>
          <div class="grid g3"><div class="kpi"><span>Симуляторлар</span><b>${Object.keys(BS.LABS).length}</b></div><div class="kpi"><span>Шебер класс бөлімдері</span><b>3</b></div><div class="kpi"><span>Диагностика</span><b>8 + 8</b></div></div>
          <div class="card"><h3>${I('bulb')} Педагогикалық идея</h3><p class="small">Биология сабағында оқушы «зерттеуші-инженер» рөлінде болады: тірі табиғаттағы мәселені бақылап, деректі цифрлық құралмен жинап, математикалық модель құрып, шешімін көркем (Art) түрде таныстырады. Симуляторлар тест емес: оқушы параметрді өзі таңдап, нәтижесін өзі байқайды, қатесінен үйренеді.</p></div>
        </div></div>`;
    }
  });

  /* ---------- feedback «BIOSTEAM жасушасы» ---------- */
  const FB = [
    ['nucleus', 'Ядро', 'Бүгін меңгерген басты идея', '#7c4ddb'],
    ['mito', 'Митохондрия', 'Маған күш-қуат берген сәт', '#f08a24'],
    ['ribo', 'Рибосома', 'Сабағымда бірден «құрастыратын» тәсіл', '#2563eb'],
    ['chloro', 'Хлоропласт', 'Жаңа «жасыл» идея', '#22a35a'],
    ['membrane', 'Мембрана', 'Әлі де сұрағым / күмәнім', '#0ea5b7'],
    ['vacuole', 'Вакуоль', 'Ойымда сақтап қалатыным', '#e0458b']
  ];
  let fbSt = null;
  BS.view('feedback', {
    enter(a, el) {
      const all = BS.store.get('feedback', []);
      el.innerHTML = `<div class="phead"><div><div class="eyebrow">${I('chat')} 11:20–11:25 · Кері байланыс</div><h2>«BIOSTEAM жасушасы»</h2><p>Жасушаның әр органоиды — бір рефлексия сұрағы. Органоидты басып, жауабыңызды жазыңыз. Жауаптар жасушаға «тірі» түйіршік болып қосылады.</p></div></div>
        <div class="lab-grid"><div class="lab-3d fb3"></div><aside class="lab-side"><div class="card"><h4 class="q">Органоидты таңдаңыз</h4><p class="small mute qh">3D жасушадағы кез келген органоидты басыңыз.</p>
          <textarea class="inp" rows="3" placeholder="Жауабыңыз…" disabled></textarea><button class="btn g" style="margin-top:10px" disabled>${I('check')} Жасушаға қосу</button></div>
          <div class="card"><h4>Жауаптар (${all.length})</h4><div class="ans small" style="display:flex;flex-direction:column;gap:6px;max-height:300px;overflow:auto"></div></div></aside></div>`;
      const ansBox = el.querySelector('.ans'); const draw = () => { const a2 = BS.store.get('feedback', []); ansBox.innerHTML = a2.slice().reverse().map(x => { const f = FB.find(f => f[0] === x.k) || FB[0]; return `<div style="padding:8px 10px;border-radius:10px;background:${f[3]}12;border-left:3px solid ${f[3]}"><b>${f[1]}:</b> ${esc(x.v)}</div>`; }).join('') || '<span class="mute">Әзірге жауап жоқ.</span>'; };
      draw();
      const st = fbSt = K3.stage(el.querySelector('.fb3'), { cam: [0, 3.4, 8.4], target: [0, 0, 0], ground: false, orbit: { autoRotate: .25, minDist: 4, maxDist: 12 }, exposure: 1.05 });
      const cell = new T.Group(); st.scene.add(cell);
      const mem = new T.Mesh(new T.SphereGeometry(2, 64, 48), K3.glass(0xbfeaf2, { opacity: .22 })); mem.scale.set(1.25, .8, 1); cell.add(mem);
      const cyt = new T.Mesh(new T.SphereGeometry(1.95, 48, 32), new T.MeshPhysicalMaterial({ color: 0xe9f8fb, transparent: true, opacity: .18, roughness: .3, side: T.BackSide, depthWrite: false })); cyt.scale.copy(mem.scale); cell.add(cyt);
      const pick = [];
      const mk = (k, geo, mat, x, y, z, s) => { const m = K3.mesh(geo, mat, x, y, z, cell); m.scale.setScalar(s || 1); m.userData.k = k; pick.push(m); return m; };
      mk('nucleus', new T.SphereGeometry(.55, 48, 32), K3.mat(0x8a63e6, { clearcoat: 1, roughness: .25 }), 0, .05, 0);
      [[1.1, .2, .4], [-1.1, -.15, .5], [.4, -.3, -1.1]].forEach(p => { const m = mk('mito', new T.CapsuleGeometry(.14, .45, 8, 16), K3.mat(0xf08a24, { clearcoat: .8 }), ...p); m.rotation.z = 1.2; m.rotation.y = Math.random() * 3; });
      for (let i = 0; i < 26; i++) { const a = Math.random() * 6.28, r = .8 + Math.random() * 1.2; mk('ribo', new T.SphereGeometry(.05, 12, 8), K3.mat(0x2563eb), Math.cos(a) * r * 1.1, (Math.random() - .5) * .9, Math.sin(a) * r * .8); }
      [[-.9, .35, -.5], [.9, -.2, -.6]].forEach(p => { const m = mk('chloro', new T.SphereGeometry(.28, 32, 16), K3.mat(0x22a35a, { clearcoat: .7 }), ...p); m.scale.set(1, .45, .65); });
      const memPick = mk('membrane', new T.TorusGeometry(2, .035, 8, 96), K3.mat(0x0ea5b7, { transparent: true, opacity: .7 }), 0, 0, 0); memPick.rotation.x = Math.PI / 2; memPick.scale.set(1.25, 1, 1);
      mk('vacuole', new T.SphereGeometry(.42, 32, 24), K3.glass(0xff8fbf, { opacity: .45 }), -.2, -.35, .95);
      FB.forEach(f => { const o = pick.find(p => p.userData.k === f[0]); st.tag(f[1], o, .35, 'lite'); });
      // existing answers become glowing granules
      const gran = new T.Group(); cell.add(gran);
      const addGran = k => { const f = FB.find(f => f[0] === k) || FB[0]; const a = Math.random() * 6.28, r = .8 + Math.random() * 1.1; const s = K3.mesh(new T.SphereGeometry(.07, 16, 12), K3.emis(new T.Color(f[3]), 1.2), Math.cos(a) * r * 1.15, (Math.random() - .5) * 1, Math.sin(a) * r * .85, gran); s.userData.p = Math.random() * 6; };
      all.forEach(x => addGran(x.k));
      st.onFrame((dt, t) => { mem.scale.y = .8 + Math.sin(t * 1.2) * .015; gran.children.forEach(s => s.position.y += Math.sin(t * 2 + s.userData.p) * .0015); });
      let sel = null; const ta = el.querySelector('textarea'), bt = el.querySelector('.lab-side .btn');
      st.onClick(e => { const h = st.pick(e, pick, false); if (!h) return; sel = FB.find(f => f[0] === h.object.userData.k); el.querySelector('.q').innerHTML = `<span style="color:${sel[3]}">${sel[1]}</span>`; el.querySelector('.qh').textContent = sel[2]; ta.disabled = bt.disabled = false; ta.focus(); });
      bt.onclick = () => { const v = ta.value.trim(); if (!v || !sel) return; const a2 = BS.store.get('feedback', []); const u = BS.store.cur(); a2.push({ k: sel[0], v, who: u ? u.name : '', t: Date.now() }); BS.store.set('feedback', a2); ta.value = ''; addGran(sel[0]); draw(); BS.toast(I('cell') + ' Жауабыңыз жасушаға қосылды'); };
    },
    leave() { if (fbSt) { fbSt.dispose(); fbSt = null; } }
  });
})();
