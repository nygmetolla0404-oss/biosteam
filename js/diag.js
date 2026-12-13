/* BIOSTEAM LAB — registration, entry/exit diagnostics (кіріс / шығыс бақылау), personal trajectory, final result */
(function () {
  const BS = window.BS, $ = BS.$, I = BS.icon, esc = BS.esc;

  // [domain, question, options[], correctIndex, explanation]
  const QA = [
    ['cell', 'Өсімдік жасушасын жануар жасушасынан ажырататын құрылым қайсы?', ['Ядро', 'Целлюлозалы жасуша қабырғасы', 'Митохондрия', 'Рибосома'], 1, 'Жасуша қабырғасы мен хлоропласт тек өсімдік жасушасында болады.'],
    ['cell', 'Микроскоптың окуляры 10×, объективі 40×. Жалпы үлкейту қанша?', ['50×', '40×', '400×', '4000×'], 2, 'Жалпы үлкейту = окуляр × объектив = 10 × 40 = 400.'],
    ['plant', 'Фотосинтез кезінде өсімдік қоршаған ортаға қандай газ бөледі?', ['Оттек (O₂)', 'Көмірқышқыл газы (CO₂)', 'Азот (N₂)', 'Сутек (H₂)'], 0, 'Жарықта хлоропластта су ыдырап, оттек бөлінеді.'],
    ['plant', 'Қайсысы дұрыс құрылған зерттеу сұрағы?', ['Өсімдіктер әдемі ме?', 'Элодея деген не?', 'Жарық қарқыны элодеяның оттек бөлу жылдамдығына қалай әсер етеді?', 'Су неге керек?'], 2, 'Зерттеу сұрағында өлшенетін тәуелсіз және тәуелді айнымалы болады.'],
    ['human', 'Қанды бүкіл денеге айдайтын мүше қайсы?', ['Өкпе', 'Жүрек', 'Бауыр', 'Бүйрек'], 1, 'Жүрек — қан айналым жүйесінің «сорғысы».'],
    ['gen', 'Aa × Aa будандастыруында рецессивті белгілі (aa) ұрпақтың үлесі қандай?', ['25%', '50%', '75%', '0%'], 0, 'Пеннет торы: AA, Aa, Aa, aa → 1/4 = 25%.'],
    ['chem', 'Каталаза ферменті сутек асқын тотығын (H₂O₂) неге ыдыратады?', ['Су мен сутекке', 'Көмірқышқыл газына', 'Су мен оттекке', 'Тұз бен суға'], 2, '2H₂O₂ → 2H₂O + O₂: көпіршік — бөлінген оттек.'],
    ['eng', 'Бионика дегеніміз не?', ['Тірі ағзалардың құрылысы мен қызметін техникада қолдану', 'Жасушаны бояу әдісі', 'Өсімдіктерді жіктеу', 'Химиялық реакция түрі'], 0, 'Мысалы: адам қолының сіңірлерінен протез қолға дейін.']
  ];
  const QB = [
    ['cell', 'Жасушаның тұқым қуалау ақпаратын сақтайтын органоид қайсы?', ['Вакуоль', 'Лизосома', 'Ядро', 'Хлоропласт'], 2, 'Ядрода хромосомалар (ДНҚ) орналасқан.'],
    ['cell', 'Окуляр 15×, объектив 10×. Жалпы үлкейту қанша?', ['25×', '150×', '15×', '1500×'], 1, '15 × 10 = 150.'],
    ['plant', 'Фотосинтез өсімдік жасушасының қай органоидында жүреді?', ['Митохондрия', 'Рибосома', 'Хлоропласт', 'Гольджи кешені'], 2, 'Хлоропласттағы хлорофилл жарық энергиясын сіңіреді.'],
    ['plant', 'Тәжірибеде зерттеуші әдейі өзгертетін бір фактор қалай аталады?', ['Тәуелді айнымалы', 'Тәуелсіз айнымалы', 'Бақыланатын шама', 'Қорытынды'], 1, 'Тәуелсіз айнымалыны зерттеуші өзі өзгертеді, тәуелдісін өлшейді.'],
    ['human', 'Газ алмасу (O₂ мен CO₂ алмасуы) негізінен қай мүшеде жүреді?', ['Асқазан', 'Бүйрек', 'Бауыр', 'Өкпе'], 3, 'Өкпе көпіршіктері — альвеолаларда газ алмасады.'],
    ['gen', 'AA × aa будандастыруында F₁ ұрпақтың генотипі қандай?', ['100% Aa', '50% AA, 50% aa', '100% aa', '25% AA'], 0, 'Бір ата-анадан A, екіншісінен a → барлығы Aa.'],
    ['chem', 'Ферменттің белсенділігі 70 °C-та неге күрт төмендейді?', ['Субстрат таусылады', 'Белок денатурацияланады', 'Су қатады', 'pH өседі'], 1, 'Жоғары температурада белоктың кеңістіктік құрылымы бұзылады.'],
    ['eng', 'Ақылды жылыжайда топырақ ылғалы 30% (норма 50–70%). Автоматика не істеуі керек?', ['Желдеткішті қосу', 'Жарықты сөндіру', 'Суару сорғысын қосу', 'Жылытқышты сөндіру'], 2, 'Ереже: ЕГЕР ылғал < 40% → сорғы ҚОС.']
  ];
  BS.QA = QA; BS.QB = QB;
  const INTEREST = [['cell', 'Микроәлем мен жасушалар'], ['plant', 'Өсімдік өсіру, экология'], ['human', 'Адам ағзасы, денсаулық'], ['gen', 'Генетика, эволюция'], ['chem', 'Химиялық тәжірибелер'], ['eng', 'Роботтар, датчиктер, өнер']];

  function scoreOf(Q, ans) {
    const dom = {}; let ok = 0;
    Q.forEach((q, i) => { const d = dom[q[0]] = dom[q[0]] || { ok: 0, n: 0 }; d.n++; if (ans[i] === q[3]) { d.ok++; ok++; } });
    const pct = {}; for (const k in BS.DOMAINS) pct[k] = dom[k] ? Math.round(dom[k].ok / dom[k].n * 100) : 50;
    return { total: Math.round(ok / Q.length * 100), ok, n: Q.length, dom: pct };
  }
  BS.buildRoute = function (dom, interest) {
    const order = BS.labOrder();
    const w = id => { const d = BS.LABS[id].d; return dom[d] - (d === interest ? 30 : 0) + order.indexOf(id) * .5; };
    return order.slice().sort((a, b) => w(a) - w(b));
  };

  /* ---------- registration / login ---------- */
  BS.view('reg', {
    enter(a, el) {
      const u = BS.store.cur();
      if (u) {
        el.innerHTML = `<div class="card" style="max-width:640px"><h2>Сәлем, ${esc(u.name)}!</h2><p>Сен жүйеге кірдің: ${esc(u.cls)} сынып. ${u.entry ? 'Кіріс диагностикасы өтілген, траекторияң дайын.' : 'Кіріс диагностикасын әлі өтпедің.'}</p>
          <div class="row"><a class="btn" href="${u.entry ? '#route' : '#diag'}">${I('route')} ${u.entry ? 'Траекторияма өту' : 'Кіріс диагностикасын бастау'}</a><a class="btn ghost" href="#cabinet">${I('award')} Кабинет</a><button class="btn ghost" data-a="out">${I('logout')} Шығу</button></div></div>`;
        el.querySelector('[data-a=out]').onclick = () => { BS.store.logout(); BS.route(); };
        return;
      }
      el.innerHTML = `<div class="phead"><div><div class="eyebrow">${I('user')} Оқушы жолы · 1-қадам</div><h2>Тіркелу және кіріс диагностикасы</h2>
        <p>Тіркел де, 8 қысқа сұраққа жауап бер. Жауаптарың бойынша платформа сенің <b>жеке траекторияңды</b> құрады: қай зертханадан бастаған дұрыс, қай бағытты күшейту керек. Әр тапсырма үшін XP, белгілер және BIOSTEAM жасушаңа органоидтар жинайсың. Соңында шығыс бақылау өсуіңді көрсетеді.</p></div></div>
        <div class="grid g2" style="max-width:1100px;align-items:start">
          <div class="card"><div class="seg" style="margin-bottom:6px"><button class="on" data-t="new">Жаңа оқушы</button><button data-t="old">Кіру</button></div>
            <form autocomplete="off"><label class="f">Аты</label><input class="inp" name="name" required maxlength="30">
            <label class="f">Тегі</label><input class="inp" name="surname" required maxlength="30">
            <div class="grid g2" style="gap:10px"><div><label class="f">Сынып</label><select class="inp" name="cls">${[7, 8, 9, 10, 11].map(n => ['А', 'Ә', 'Б', 'В'].map(l => `<option>${n}${l}</option>`).join('')).join('')}</select></div>
            <div><label class="f">PIN-код (4 сан)</label><input class="inp" name="pin" required pattern="[0-9]{4}" inputmode="numeric" maxlength="4" placeholder="••••"></div></div>
            <div class="nw"><label class="f">Мектеп</label><input class="inp" name="school" value="Ә. Кекілбайұлы атындағы №72 IT мектеп-лицейі"></div>
            <div class="msg small" style="color:var(--bad);min-height:20px;margin-top:8px"></div>
            <button class="btn" type="submit">${I('next')} <span>Тіркелу және диагностиканы бастау</span></button></form></div>
          <div class="card" style="background:linear-gradient(135deg,#f2fcfd,#f4f1ff)"><h3>${I('route')} Қалай жұмыс істейді?</h3>
            <div class="route small">${[['1', 'Тіркелу', (BS.cloud ? 'Аты-жөнің мен PIN-код. Нәтижелерің мұғалімге автоматты түрде жіберіледі.' : 'Аты-жөнің мен PIN-код. Деректер тек осы құрылғыда сақталады.')], ['2', 'Кіріс бақылау', '8 сұрақ + қызығушылығың (3–4 минут).'], ['3', 'Траектория', '6 бағыт бойынша профиль және зертханалар маршруты.'], ['4', 'Симуляторлар', 'XP, белгілер, органоидтар — BIOSTEAM жасушаң өседі.'], ['5', 'Шығыс бақылау', 'Өсу динамикасы, қорытынды балл және сертификат.']].map(s => `<div class="rstep"><div class="n">${s[0]}</div><div class="c"><b>${s[1]}</b><div class="mute">${s[2]}</div></div><div></div></div>`).join('')}</div>
            <p class="small mute" style="margin-top:8px">Мұғалімсіз бе? <a href="#teacher">Мұғалім кабинетіне</a> өтіңіз.</p></div></div>`;
      let mode = 'new'; const f = el.querySelector('form'), msg = el.querySelector('.msg');
      el.querySelector('.seg').onclick = e => { const b = e.target.closest('button'); if (!b) return; mode = b.dataset.t; el.querySelectorAll('.seg button').forEach(x => x.classList.toggle('on', x === b)); el.querySelector('.nw').style.display = mode === 'new' ? '' : 'none'; f.querySelector('button span').textContent = mode === 'new' ? 'Тіркелу және диагностиканы бастау' : 'Кіру'; };
      f.onsubmit = async e => {
        e.preventDefault(); const d = Object.fromEntries(new FormData(f)); for (const k of ['name', 'surname']) d[k] = d[k].trim();
        if (!/^\d{4}$/.test(d.pin)) { msg.textContent = 'PIN-код 4 саннан тұруы керек.'; return; }
        if (BS.cloud) { const sb = f.querySelector('[type=submit]'); sb.disabled = true; msg.textContent = 'Бұлтпен тексерілуде…'; await BS.cloud.pullUser(BS.store.idOf(d.name, d.surname, d.cls)); sb.disabled = false; msg.textContent = ''; }
        const r = mode === 'new' ? BS.store.register(d) : BS.store.login(d.name, d.surname, d.cls, d.pin);
        if (r.err) { msg.textContent = r.err; return; }
        BS.toast(I('check') + ` Қош келдің, ${esc(r.user.name)}!`); BS.go(r.user.entry ? 'route' : 'diag');
      };
      BS.guide && BS.guide.say('reg');
    }
  });

  /* ---------- diagnostic runner (entry & exit) ---------- */
  function runQuiz(el, Q, kind, onDone) {
    const ans = new Array(Q.length).fill(null); let i = 0; let interest = null; const N = Q.length + (kind === 'entry' ? 1 : 0);
    const draw = () => {
      const bar = `<div class="qbar">${Array.from({ length: N }, (_, k) => `<i class="${k <= i ? 'on' : ''}"></i>`).join('')}</div>`;
      if (i < Q.length) {
        const q = Q[i]; const D = BS.DOMAINS[q[0]];
        el.innerHTML = `<div class="card q-card"><div class="row"><span class="chip" style="background:${D.color}18;color:${D.color}">${D.name}</span><span class="sp"></span><span class="small mute">${i + 1} / ${N}</span></div>${bar}
          <h3 style="font-family:var(--fb);font-size:20px">${esc(q[1])}</h3><div class="q-opts">${q[2].map((o, k) => `<div class="q-opt ${ans[i] === k ? 'sel' : ''}" data-k="${k}"><span class="k">${'ABCD'[k]}</span>${esc(o)}</div>`).join('')}</div>
          <div class="row" style="margin-top:16px"><button class="btn ghost" data-a="prev" ${i ? '' : 'disabled'}>${I('back')} Артқа</button><span class="sp"></span><button class="btn" data-a="next" ${ans[i] == null ? 'disabled' : ''}>Келесі ${I('next')}</button></div></div>`;
      } else {
        el.innerHTML = `<div class="card q-card"><div class="row"><span class="chip t">Қызығушылық</span><span class="sp"></span><span class="small mute">${N} / ${N}</span></div>${bar}
          <h3 style="font-family:var(--fb);font-size:20px">Саған қай бағыт ең қызық?</h3><p class="small mute">Бұл сұраққа дұрыс/қате жауап жоқ: маршрутта осы бағыттың зертханалары алдыңғы қатарға шығады.</p>
          <div class="q-opts" style="grid-template-columns:1fr 1fr">${INTEREST.map(o => `<div class="q-opt ${interest === o[0] ? 'sel' : ''}" data-k="${o[0]}"><span class="k" style="background:${BS.DOMAINS[o[0]].color};color:#fff">${I(BS.LABS[Object.keys(BS.LABS).find(k => BS.LABS[k].d === o[0])].icon)}</span>${o[1]}</div>`).join('')}</div>
          <div class="row" style="margin-top:16px"><button class="btn ghost" data-a="prev">${I('back')} Артқа</button><span class="sp"></span><button class="btn g" data-a="next" ${interest ? '' : 'disabled'}>${I('route')} Траекториямды құру</button></div></div>`;
      }
    };
    el.onclick = e => {
      const o = e.target.closest('.q-opt'); if (o) { if (i < Q.length) ans[i] = +o.dataset.k; else interest = o.dataset.k; draw(); return; }
      const b = e.target.closest('button'); if (!b || b.disabled) return;
      if (b.dataset.a === 'prev') { i = Math.max(0, i - 1); draw(); }
      if (b.dataset.a === 'next') { if (i < N - 1) { i++; draw(); } else { el.onclick = null; onDone(ans, interest); } }
    };
    draw();
  }

  BS.view('diag', {
    enter(a, el) {
      const u = BS.store.cur(); if (!u) { BS.go('reg'); return; }
      el.innerHTML = `<div class="phead"><div><div class="eyebrow">${I('target')} Кіріс бақылау</div><h2>Бастапқы деңгейіңді анықтайық</h2><p>Сұрақтар 6 бағытты қамтиды. Ойланып жауап бер — бұл баға емес, маршрут құруға арналған.</p></div></div><div class="qz"></div>`;
      runQuiz(el.querySelector('.qz'), QA, 'entry', (ans, interest) => {
        const s = scoreOf(QA, ans);
        BS.store.update(us => { us.entry = { ans, ...s, interest, t: Date.now() }; us.route = BS.buildRoute(s.dom, interest); us.xp += 30; });
        BS.toast(I('award') + ' +30 XP · Кіріс бақылау аяқталды', 'rew'); BS.go('route');
      });
      BS.guide && BS.guide.say('diag');
    }
  });

  /* ---------- radar chart ---------- */
  BS.radar = function (cv, sets) { // sets: [{dom:{cell:..}, color, label}]
    const dpr = Math.min(2, devicePixelRatio || 1), W = cv.clientWidth || 320, H = cv.clientHeight || 320; cv.width = W * dpr; cv.height = H * dpr;
    const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); const cx = W / 2, cy = H / 2 + 4, R = Math.min(W, H) / 2 - 44; const ks = Object.keys(BS.DOMAINS);
    const pt = (k, v) => { const a = -Math.PI / 2 + ks.indexOf(k) / ks.length * Math.PI * 2; return [cx + Math.cos(a) * R * v, cy + Math.sin(a) * R * v]; };
    c.strokeStyle = '#dfe8ef'; for (let r = 1; r <= 4; r++) { c.beginPath(); ks.forEach((k, i) => { const p = pt(k, r / 4); i ? c.lineTo(...p) : c.moveTo(...p); }); c.closePath(); c.stroke(); }
    c.font = '600 11px Inter,sans-serif'; c.textAlign = 'center';
    ks.forEach(k => { c.beginPath(); c.moveTo(cx, cy); c.lineTo(...pt(k, 1)); c.stroke(); const p = pt(k, 1.2); c.fillStyle = BS.DOMAINS[k].color; c.fillText(BS.DOMAINS[k].short, p[0], p[1] + 4); });
    sets.forEach(s => { c.beginPath(); ks.forEach((k, i) => { const p = pt(k, Math.max(.04, (s.dom[k] || 0) / 100)); i ? c.lineTo(...p) : c.moveTo(...p); }); c.closePath(); c.fillStyle = s.color + '33'; c.fill(); c.strokeStyle = s.color; c.lineWidth = 2.4; c.stroke(); });
    let lx = 10; sets.forEach(s => { c.fillStyle = s.color; c.fillRect(lx, 8, 12, 4); c.fillStyle = '#38506b'; c.textAlign = 'left'; c.fillText(s.label, lx + 16, 13); lx += c.measureText(s.label).width + 36; });
  };

  /* ---------- trajectory / route ---------- */
  BS.view('route', {
    enter(a, el) {
      const u = BS.store.cur();
      if (!u) { el.innerHTML = `<div class="card" style="max-width:640px"><h2>Траектория</h2><p>Жеке маршрутыңды көру үшін алдымен тіркеліп, кіріс диагностикасынан өт.</p><a class="btn" href="#reg">${I('user')} Тіркелу</a></div>`; return; }
      if (!u.entry) { BS.go('diag'); return; }
      const done = u.done; const route = u.route.length ? u.route : BS.labOrder(); const firstOpen = route.find(id => !done[id]);
      const weak = Object.keys(u.entry.dom).sort((x, y) => u.entry.dom[x] - u.entry.dom[y]).slice(0, 2);
      el.innerHTML = `<div class="phead"><div><div class="eyebrow">${I('route')} Жеке оқу траекториясы</div><h2>${esc(u.name)}, сенің BIOSTEAM маршрутың</h2>
        <p>Кіріс бақылау: <b>${u.entry.total}%</b> (${u.entry.ok}/${u.entry.n}). Күшейтетін бағыттар: <b>${weak.map(k => BS.DOMAINS[k].name).join(', ')}</b>. Қызығушылығың: <b>${BS.DOMAINS[u.entry.interest] ? BS.DOMAINS[u.entry.interest].name : '—'}</b>.</p></div></div>
        <div class="grid" style="grid-template-columns:minmax(0,1fr) 360px;align-items:start">
          <div class="card"><div class="row" style="margin-bottom:6px"><h3 style="margin:0">Маршрут: ${Object.keys(done).length} / ${route.length} зертхана</h3><span class="sp"></span>${firstOpen ? `<a class="btn sm" href="#lab/${firstOpen}">${I('play')} Жалғастыру</a>` : `<a class="btn sm g" href="#exit">${I('target')} Шығыс бақылау</a>`}</div>
            <div class="route">${route.map((id, i) => { const L = BS.LABS[id]; const d = done[id]; return `<div class="rstep ${d ? 'ok' : id === firstOpen ? 'cur' : ''}"><div class="n">${d ? '✓' : i + 1}</div>
              <div class="c"><div class="row"><b>${esc(L.title)}</b>${i < 5 && !d ? '<span class="chip t">ұсынылады</span>' : ''}<span class="sp"></span><span class="chip" style="background:${BS.DOMAINS[L.d].color}18;color:${BS.DOMAINS[L.d].color}">${BS.DOMAINS[L.d].short}</span></div><div class="small mute">${esc(L.desc)} · ${BS.MODULES[L.m].no}-бөлім</div></div>
              <div>${d ? `<span class="stars" style="color:#f2b01e">${'★'.repeat(d.stars)}</span>` : `<a class="btn sm ${id === firstOpen ? '' : 'ghost'}" href="#lab/${id}">${I('next')}</a>`}</div></div>`; }).join('')}</div></div>
          <div class="grid"><div class="card"><h4>Бастапқы профиль</h4><canvas class="rad" style="width:100%;height:300px"></canvas></div>
            <div class="card"><h4>${I('target')} Шығыс бақылау</h4><p class="small">Кемінде 5 зертхананы орындаған соң шығыс бақылауды тапсыр — өсуіңді көресің және қорытынды балл аласың.</p><div class="meter"><i style="width:${Math.min(100, Object.keys(done).length / 5 * 100)}%"></i></div><a class="btn ${Object.keys(done).length >= 5 ? 'g' : 'ghost'} sm" style="margin-top:10px" href="#exit">Шығыс бақылауға өту</a></div>
            <button class="btn ghost sm" data-a="redo">${I('refresh')} Кіріс диагностикасын қайта өту</button></div></div>`;
      BS.radar(el.querySelector('.rad'), [{ dom: u.entry.dom, color: '#0ea5b7', label: 'Кіріс' }].concat(u.exit ? [{ dom: u.exit.dom, color: '#7c4ddb', label: 'Шығыс' }] : []));
      el.querySelector('[data-a=redo]').onclick = () => BS.go('diag');
      BS.guide && BS.guide.say('route');
    }
  });

  /* ---------- exit control ---------- */
  BS.view('exit', {
    enter(a, el) {
      const u = BS.store.cur();
      if (!u || !u.entry) { el.innerHTML = `<div class="card" style="max-width:640px"><h2>Шығыс бақылау</h2><p>Шығыс бақылау кіріс диагностикасынан өткен оқушыларға ашылады.</p><a class="btn" href="#reg">${I('user')} Тіркелу / кіру</a></div>`; return; }
      const n = Object.keys(u.done).length;
      el.innerHTML = `<div class="phead"><div><div class="eyebrow">${I('target')} Шығыс бақылау</div><h2>Қорытынды бақылау</h2><p>8 сұрақ кіріс бақылауымен параллель (сол бағыттар, басқа тапсырмалар). Нәтиже кіріс бақылауымен салыстырылып, өсу динамикасы мен қорытынды балл шығады.</p></div></div>
        ${n < 5 ? `<div class="note warn" style="max-width:820px;margin-bottom:14px">Сен әзірге ${n} зертхана орындадың. Кемінде 5 зертхана орындау ұсынылады — бірақ бақылауды қазір де тапсыра аласың.</div>` : ''}
        ${u.exit ? `<div class="note ok" style="max-width:820px;margin-bottom:14px">Сен шығыс бақылауды бұрын тапсырғансың (${u.exit.total}%). Қайта тапсырсаң, жаңа нәтиже сақталады. <a href="#result">Нәтижені көру</a></div>` : ''}
        <div class="qz"></div>`;
      runQuiz(el.querySelector('.qz'), QB, 'exit', ans => {
        const s = scoreOf(QB, ans);
        BS.store.update(us => { us.exit = { ans, ...s, t: Date.now() }; if (!us.badges.includes('Шығыс бақылау')) { us.badges.push('Шығыс бақылау'); us.xp += 50; } });
        BS.go('result');
      });
      BS.guide && BS.guide.say('exit');
    }
  });

  BS.finalScore = u => {
    const labs = Object.values(u.done); const labAvg = labs.length ? labs.reduce((s, d) => s + d.score, 0) / labs.length : 0;
    const cover = Math.min(1, labs.length / 8) * 100; const ex = u.exit ? u.exit.total : 0; const growth = u.exit ? Math.max(0, u.exit.total - u.entry.total) : 0;
    const f = Math.round(ex * .45 + labAvg * .3 + cover * .15 + Math.min(100, growth * 2) * .1);
    const grade = f >= 85 ? 'Өте жақсы (5)' : f >= 65 ? 'Жақсы (4)' : f >= 40 ? 'Қанағаттанарлық (3)' : 'Қайта пысықтау қажет';
    return { f, grade, labAvg: Math.round(labAvg), cover: Math.round(cover), growth };
  };

  BS.view('result', {
    enter(a, el) {
      const u = BS.store.cur(); if (!u || !u.exit) { BS.go('exit'); return; }
      const F = BS.finalScore(u); const d = new Date(u.exit.t).toLocaleDateString('kk-KZ');
      el.innerHTML = `<div class="phead noprint"><div><div class="eyebrow">${I('award')} Қорытынды</div><h2>Сенің BIOSTEAM нәтижең</h2></div><span class="sp"></span><button class="btn ghost" data-a="print">${I('print')} Сертификатты басып шығару</button></div>
        <div class="grid g4 noprint" style="margin-bottom:16px"><div class="kpi"><span>Кіріс бақылау</span><b>${u.entry.total}%</b></div><div class="kpi"><span>Шығыс бақылау</span><b>${u.exit.total}%</b></div><div class="kpi"><span>Өсу</span><b style="color:${u.exit.total >= u.entry.total ? 'var(--good)' : 'var(--bad)'}">${u.exit.total - u.entry.total >= 0 ? '+' : ''}${u.exit.total - u.entry.total}%</b></div><div class="kpi"><span>Зертханалар (орт.)</span><b>${Object.keys(u.done).length} · ${F.labAvg}%</b></div></div>
        <div class="grid g2 noprint" style="align-items:start;margin-bottom:16px"><div class="card"><h4>Кіріс және шығыс профилі</h4><canvas class="rad" style="width:100%;height:320px"></canvas></div>
          <div class="card"><h4>Сұрақтар талдауы</h4><div class="small" style="display:flex;flex-direction:column;gap:6px">${QB.map((q, i) => `<div style="display:flex;gap:8px"><b style="color:${u.exit.ans[i] === q[3] ? 'var(--good)' : 'var(--bad)'}">${u.exit.ans[i] === q[3] ? '✓' : '✗'}</b><div>${esc(q[1])}<div class="mute">${esc(q[4])}</div></div></div>`).join('')}</div></div></div>
        <div class="cert" id="cert"><div style="font-family:var(--fh);font-size:13px;letter-spacing:.2em;color:var(--t)">BIOSTEAM LAB</div><h1 style="font-size:40px;margin:10px 0">СЕРТИФИКАТ</h1>
          <p>Осы сертификат</p><h2 style="font-size:30px;margin:4px 0 8px">${esc(u.name)} ${esc(u.surname)}</h2><p>${esc(u.cls)} сынып оқушысына «BIOSTEAM LAB: биологияны зерттеуден инженерлік шешімге дейін» платформасында<br>${Object.keys(u.done).length} зертханалық симуляторды орындағаны және шығыс бақылауды тапсырғаны үшін берілді.</p>
          <div class="row" style="justify-content:center;gap:28px;margin:18px 0"><div><div class="mute small">Қорытынды балл</div><b style="font-family:var(--fh);font-size:34px">${F.f}</b></div><div><div class="mute small">Деңгей</div><b style="font-family:var(--fh);font-size:18px">${F.grade}</b></div><div><div class="mute small">XP</div><b style="font-family:var(--fh);font-size:28px">${u.xp}</b></div></div>
          <p class="small mute">Белгілер: ${u.badges.map(esc).join(' · ') || '—'}</p>
          <p class="small" style="margin-top:20px">Платформа авторы: <b>${BS.AUTHOR.name}</b>, ${BS.AUTHOR.role.toLowerCase()}<br>${BS.AUTHOR.school}<br>${d}</p></div>`;
      BS.radar(el.querySelector('.rad'), [{ dom: u.entry.dom, color: '#0ea5b7', label: 'Кіріс' }, { dom: u.exit.dom, color: '#7c4ddb', label: 'Шығыс' }]);
      el.querySelector('[data-a=print]').onclick = () => { el.classList.add('print'); window.print(); el.classList.remove('print'); };
      BS.guide && BS.guide.say('result');
    }
  });
})();
