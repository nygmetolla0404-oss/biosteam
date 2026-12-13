/* BIOSTEAM LAB — core: namespace, icons, store, router, rewards, UI helpers */
(function () {
  const BS = window.BS = window.BS || {};
  const $ = BS.$ = (s, r = document) => r.querySelector(s);
  const $$ = BS.$$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  BS.h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  BS.esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  BS.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  BS.lerp = (a, b, t) => a + (b - a) * t;
  BS.Q = new URLSearchParams(location.search);
  BS.TEST = BS.Q.has('test');

  /* ---------- line icons (24x24, stroke) ---------- */
  const P = {
    home: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
    dna: '<path d="M7 3c0 6 10 6 10 12s-10 6-10 6"/><path d="M17 3c0 6-10 6-10 12"/><path d="M8.5 6h7M8 10.5h8M8 13.5h8M8.5 18h7"/>',
    micro: '<path d="M9 3h4l-1 5h-2z"/><path d="M11 8v3"/><circle cx="11" cy="13" r="2"/><path d="M6 21h12"/><path d="M8 21c0-3 2-5 5-5 3 0 4-2 4-5"/><path d="M14 17h3"/>',
    leaf: '<path d="M5 19C5 9 11 4 20 4c0 9-5 15-15 15z"/><path d="M5 19l8-8"/>',
    sprout: '<path d="M12 21v-9"/><path d="M12 12C12 7 8 5 4 5c0 4 3 7 8 7z"/><path d="M12 10c0-4 3-6 8-6 0 4-3 7-8 6z"/><path d="M7 21h10"/>',
    flask: '<path d="M9 3h6"/><path d="M10 3v6L4.5 18.5A2 2 0 006.3 21h11.4a2 2 0 001.8-2.5L14 9V3"/><path d="M7 15h10"/>',
    atom: '<circle cx="12" cy="12" r="1.6"/><ellipse cx="12" cy="12" rx="10" ry="4"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(120 12 12)"/>',
    cell: '<ellipse cx="12" cy="12" rx="9.5" ry="8"/><circle cx="12.5" cy="11.5" r="3"/><circle cx="12.5" cy="11.5" r="1"/><path d="M6 9c1 .5 1.5 0 2 1M7 15c1-1 2 0 2.5-1M16.5 16c.5-1 1.5-.8 2-1.5"/>',
    heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z"/><path d="M3 12h4l2-3 3 6 2-3h7"/>',
    hand: '<path d="M8 13V5.5a1.5 1.5 0 013 0V12"/><path d="M11 11.5V4a1.5 1.5 0 013 0v7.5"/><path d="M14 11.5V6a1.5 1.5 0 013 0v8"/><path d="M8 13l-1.6-1.6a1.6 1.6 0 00-2.3 2.3L8 18c1.3 1.6 3 3 5.5 3H14a5 5 0 005-5v-4"/>',
    palette: '<path d="M12 3a9 9 0 100 18c1.2 0 2-.8 2-2 0-.6-.3-1-.6-1.4-.3-.4-.5-.8-.5-1.3 0-1 .8-1.8 1.8-1.8H17a4 4 0 004-4c0-4.2-4-7.5-9-7.5z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7" r="1"/><circle cx="15" cy="7" r="1"/>',
    chart: '<path d="M3 3v18h18"/><path d="M7 15l4-5 3 3 5-7"/>',
    sigma: '<path d="M18 5H6l6 7-6 7h12"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
    route: '<circle cx="6" cy="19" r="2"/><circle cx="18" cy="5" r="2"/><path d="M8 19h8a3 3 0 000-6H8a3 3 0 010-6h8"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><circle cx="17" cy="9" r="2.6"/><path d="M16 14.2c3 0 5.5 2 5.5 5"/>',
    teacher: '<rect x="3" y="4" width="18" height="11" rx="1.5"/><path d="M7 21l2-6M17 21l-2-6M8 8h5M8 11h8"/>',
    award: '<circle cx="12" cy="9" r="6"/><path d="M8.5 14L7 22l5-3 5 3-1.5-8"/><path d="M12 6.5l.9 1.8 2 .3-1.4 1.4.3 2-1.8-.9-1.8.9.3-2-1.4-1.4 2-.3z"/>',
    star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
    check: '<path d="M4 12l5 5L20 6"/>',
    play: '<path d="M7 4l13 8-13 8z"/>',
    pause: '<path d="M7 4h3v16H7zM14 4h3v16h-3z"/>',
    sound: '<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12"/>',
    mute: '<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M17 9l5 6M22 9l-5 6"/>',
    back: '<path d="M15 5l-7 7 7 7"/>',
    next: '<path d="M9 5l7 7-7 7"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    book: '<path d="M4 4.5A1.5 1.5 0 015.5 3H20v15H5.5A1.5 1.5 0 004 19.5z"/><path d="M4 19.5A1.5 1.5 0 005.5 21H20v-3"/><path d="M8 7h8M8 10.5h6"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
    bulb: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 00-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0012 3z"/>',
    drop: '<path d="M12 3s7 7.5 7 12a7 7 0 01-14 0c0-4.5 7-12 7-12z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    thermo: '<path d="M14 14.8V5a2 2 0 10-4 0v9.8a4 4 0 104 0z"/><path d="M12 9v7"/>',
    mush: '<path d="M3 12a9 7 0 0118 0z"/><path d="M9.5 12v6.5a2.5 2.5 0 005 0V12"/><circle cx="8" cy="8.5" r="1"/><circle cx="14" cy="7" r="1"/>',
    bone: '<path d="M17 3a2.5 2.5 0 012.3 3.6A2.5 2.5 0 0117.6 11L11 17.6a2.5 2.5 0 01-4.4 1.7A2.5 2.5 0 013 17a2.5 2.5 0 012.6-2.5L13 7.1A2.5 2.5 0 0117 3z"/>',
    tree: '<path d="M12 22v-6"/><path d="M12 16c-4 0-7-2.5-7-6a5 5 0 013-4.6A4 4 0 0112 2a4 4 0 014 3.4A5 5 0 0119 10c0 3.5-3 6-7 6z"/>',
    filter: '<path d="M4 4h16l-6 8v6l-4 2v-8z"/>',
    pulse: '<path d="M3 12h4l2-5 4 10 2-5h6"/>',
    eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/>',
    logout: '<path d="M15 4h4v16h-4"/><path d="M10 8l-4 4 4 4"/><path d="M6 12h11"/>',
    download: '<path d="M12 4v11"/><path d="M7 10l5 5 5-5"/><path d="M5 20h14"/>',
    upload: '<path d="M12 20V9"/><path d="M7 14l5-5 5 5"/><path d="M5 4h14"/>',
    print: '<path d="M7 9V3h10v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    chat: '<path d="M4 5h16v11H9l-5 4z"/>',
    rocket: '<path d="M5 15c-1.5 1.5-2 5-2 5s3.5-.5 5-2"/><path d="M9 15l-3-3c1.5-4 4.5-8 12-9 0 7.5-5 10.5-9 12z"/><circle cx="14.5" cy="9.5" r="1.6"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18"/>',
    wave: '<path d="M2 12c2-3 4-3 6 0s4 3 6 0 4-3 6 0"/><path d="M2 17c2-3 4-3 6 0s4 3 6 0 4-3 6 0"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    hex: '<path d="M7 3.5h10l5 8.5-5 8.5H7L2 12z"/>',
    layers: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
    vr: '<rect x="2" y="7" width="20" height="10" rx="3"/><circle cx="8" cy="12" r="2"/><circle cx="16" cy="12" r="2"/><path d="M10 12h4"/>',
    refresh: '<path d="M20 11a8 8 0 10-2.3 5.7"/><path d="M20 4v7h-7"/>',
    bird: '<path d="M16 7a3 3 0 00-5.6 1.5L4 14c2.5 2 6 2.5 9 1l3 4"/><path d="M16 7l4 1-3 2"/><circle cx="15.5" cy="7.5" r=".6"/><path d="M9 13l2 6"/>',
    expand: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
    shrink: '<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>'
  };
  BS.icon = (n, cls = '') => `<svg class="i ${cls}" viewBox="0 0 24 24">${P[n] || P.hex}</svg>`;

  /* ---------- domains & labs registry (metadata; implementations register mount/unmount) ---------- */
  BS.DOMAINS = {
    cell: { name: 'Жасуша және микроәлем', short: 'Жасуша', color: '#2563eb' },
    plant: { name: 'Өсімдік және экология', short: 'Экология', color: '#22a35a' },
    human: { name: 'Адам және жануар ағзасы', short: 'Ағза', color: '#e0458b' },
    gen: { name: 'Генетика және эволюция', short: 'Генетика', color: '#7c4ddb' },
    chem: { name: 'Биохимия және химия байланысы', short: 'Биохимия', color: '#f08a24' },
    eng: { name: 'Инженерия, технология, өнер', short: 'Инженерия', color: '#0ea5b7' }
  };
  BS.MODULES = {
    m1: { no: 1, title: '«BIOSTEAM» тәсілі', sub: 'Биологиялық мәселені анықтау, бақылау жүргізу және зерттеу сұрағын қою', time: '10:00–10:15', kind: 'Теориялық бөлім', icon: 'micro' },
    m2: { no: 2, title: 'Практикум «Жасыл болашақ»', sub: 'Өсіру, өлшеу, жобалау: зерттеуден инженерлік шешімге дейін', time: '10:15–10:45', kind: 'Практикалық бөлім', icon: 'sprout' },
    m3: { no: 3, title: 'STEAM құрамдастарының биологиямен байланысы', sub: 'S · T · E · A · M — әр құрамдасқа бір тірі симулятор', time: '10:45–10:55', kind: 'Практикалық бөлім', icon: 'atom' },
    x: { no: 4, title: 'BioAtlas: анатомия, эволюция, биохимия', sub: 'Қосымша 3D зертханалар: адам ағзасы, тіршілік тарихы, ферменттер', time: 'Өзіндік жұмыс', kind: 'Кеңейтілген бөлім', icon: 'globe' }
  };
  // order inside module = display order. organelle = reward collected into the personal BIOSTEAM cell.
  BS.LABS = {
    microscope: { m: 'm1', d: 'cell', icon: 'micro', col: ['#1d4ed8', '#0ea5b7'], title: 'Цифрлық микроскоп', desc: 'Препаратты фокустап, жасуша құрылымын тауып, мәселені анықта.', badge: 'Микроскопист', org: 'nucleus' },
    detective: { m: 'm1', d: 'plant', icon: 'search', col: ['#0d2238', '#16506f'], title: 'Мәселе детективі: көл', desc: 'Көлді бақыла, өлшеу жүргіз, зерттеу сұрағы мен болжам құрастыр.', badge: 'Зерттеуші', org: 'er' },
    fungi: { m: 'm1', d: 'cell', icon: 'mush', col: ['#5b3fd0', '#0ea5b7'], title: 'Зең саңырауқұлақ камерасы', desc: 'Температура мен ылғалдылықты таңдап, зең өсуін бақыла.', badge: 'Миколог', org: 'vacuole' },
    greenhouse: { m: 'm2', d: 'plant', icon: 'sprout', col: ['#167a4a', '#7fd18b'], title: 'Ақылды жылыжай', desc: 'Тұқым ек, жарық, су, температураны баптап, автоматика ереже жаз.', badge: 'Жасыл инженер', org: 'chloro' },
    photo: { m: 'm2', d: 'plant', icon: 'sun', col: ['#0e8f74', '#f2c94c'], title: 'Фотосинтез: элодея', desc: 'Шам қашықтығы мен жарық түсін өзгертіп, оттек көпіршіктерін сана.', badge: 'Фотосинтез зерттеушісі', org: 'mito' },
    biofilter: { m: 'm2', d: 'chem', icon: 'filter', col: ['#0ea5b7', '#2563eb'], title: 'Био-сүзгі: таза су', desc: 'Құм, көмір, өсімдік қабаттарынан сүзгі құрастыр, суды химиялық тексер.', badge: 'Су инженері', org: 'golgi' },
    cell3d: { m: 'm3', d: 'cell', icon: 'cell', col: ['#2563eb', '#5b8cff'], steam: 'S', title: 'S — Жасуша құрастырушы', desc: 'Органоидтарды орнына қойып, тірі 3D жасуша жина.', badge: 'Жасуша сәулетшісі', org: 'ribo' },
    pulse: { m: 'm3', d: 'human', icon: 'heart', col: ['#0ea5b7', '#4fd6e3'], steam: 'T', title: 'T — Пульс датчигі', desc: 'Сенсор арқылы жүрек соғысын өлшеп, жүктеме графигін тұрғыз.', badge: 'Дерек талдаушы', org: 'membrane' },
    bionic: { m: 'm3', d: 'eng', icon: 'hand', col: ['#f08a24', '#ffb45e'], steam: 'E', title: 'E — Бионикалық қол', desc: 'Сіңірлер мен буындарды жобалап, затты ұстайтын протез құрастыр.', badge: 'Бионик', org: 'cyto' },
    bioart: { m: 'm3', d: 'eng', icon: 'palette', col: ['#e0458b', '#ff7fb2'], steam: 'A', title: 'A — Табиғат өнері', desc: 'Алтын бұрыш, симметрия, фрактал: гүл мен жапырақты өзің жаса.', badge: 'Био-суретші', org: 'lyso' },
    population: { m: 'm3', d: 'gen', icon: 'sigma', col: ['#7c4ddb', '#a585f5'], steam: 'M', title: 'M — Популяция және тұқым қуалау', desc: 'Бактерия өсуінің моделі мен Пеннет торы бойынша болжам.', badge: 'Био-математик', org: 'centro' },
    anatomy: { m: 'x', d: 'human', icon: 'bone', col: ['#b8306c', '#e0458b'], title: 'Адам анатомиясы 3D', desc: 'Мүшелерді қабатпен ашып, жүйелерді зертте.', badge: 'Анатом', org: 'cilia' },
    evolution: { m: 'x', d: 'gen', icon: 'dna', col: ['#3a4f7a', '#7c4ddb'], title: 'Эволюция уақыт спиралі', desc: 'Тіршілік тарихын саяхатта, табиғи сұрыпталуды модельде.', badge: 'Эволюционист', org: 'dna' },
    enzyme: { m: 'x', d: 'chem', icon: 'flask', col: ['#f08a24', '#e0458b'], title: 'Фермент зертханасы', desc: 'Каталаза мен H₂O₂: температура мен pH реакцияға қалай әсер етеді?', badge: 'Биохимик', org: 'perox' },
    foodtest: { m: 'm1', d: 'chem', icon: 'flask', col: ['#e0458b', '#f08a24'], title: 'Тағам құрамы: химиялық реакциялар', desc: 'Реактивтермен тағамдағы крахмал, белок, қант және майды анықта.', badge: 'Тағам химигі' },
    birdhouse: { m: 'm2', d: 'plant', icon: 'bird', col: ['#0e8f74', '#4fd6e3'], title: 'Қыстағы құстарға қамқорлық', desc: 'Жемсауыт жобала, жем таңда, құстардың келуін зиянсыз бақыла.', badge: 'Табиғат досы' },
    aquarium: { m: 'm3', d: 'eng', icon: 'wave', col: ['#1d4ed8', '#22a35a'], title: 'Аквариум экожүйесі', desc: 'Балықтарға жайлы орта жаса: температура, оттек, өсімдік, сүзгі.', badge: 'Экожүйе инженері' },
    yeast: { m: 'x', d: 'chem', icon: 'flask', col: ['#7c4ddb', '#f2c94c'], title: 'Ашытқы және ашу реакциясы', desc: 'Қант пен температура ашытқының CO₂ бөлуіне қалай әсер етеді?', badge: 'Микробиолог' }
  };
  BS.ORGANELLES = {
    nucleus: 'Ядро', er: 'Эндоплазмалық тор', vacuole: 'Вакуоль', chloro: 'Хлоропласт', mito: 'Митохондрия', golgi: 'Гольджи кешені', ribo: 'Рибосомалар',
    membrane: 'Жасуша мембранасы', cyto: 'Цитоқаңқа', lyso: 'Лизосома', centro: 'Центриоль', cilia: 'Кірпікшелер', dna: 'ДНҚ', perox: 'Пероксисома'
  };
  const impl = {};
  BS.lab = {
    register(id, def) { impl[id] = def; },
    get(id) { return impl[id]; }
  };

  /* ---------- store (localStorage; all data stays on this device) ---------- */
  const LS = window.localStorage;
  const rd = (k, d) => { try { const v = JSON.parse(LS.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
  const wr = (k, v) => { try { LS.setItem(k, JSON.stringify(v)); } catch (e) { } };
  BS.hash = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
  const bc = ('BroadcastChannel' in window) ? new BroadcastChannel('biosteam') : null;
  const subs = [];
  BS.on = fn => subs.push(fn);
  const emit = (t, d) => { subs.forEach(f => { try { f(t, d); } catch (e) { console.error(e); } }); };
  BS.emit = emit;
  if (bc) bc.onmessage = e => emit(e.data.t, e.data.d);
  window.addEventListener('storage', e => { if (e.key && e.key.startsWith('bs_')) emit('sync', e.key); });

  BS.store = {
    users: () => rd('bs_users', {}),
    saveUsers(u) { wr('bs_users', u); bc && bc.postMessage({ t: 'sync', d: 'users' }); },
    cur() { const id = rd('bs_cur', null); const u = this.users(); return id && u[id] ? u[id] : null; },
    curId: () => rd('bs_cur', null),
    update(fn) { const id = this.curId(); if (!id) return null; const all = this.users(); if (!all[id]) return null; fn(all[id]); all[id].seen = Date.now(); this.saveUsers(all); BS.cloud && BS.cloud.pushUser(all[id]); emit('user', all[id]); return all[id]; },
    idOf: (name, surname, cls) => (name + '_' + surname + '_' + cls).toLowerCase().replace(/\s+/g, '_'),
    register(p) {
      const all = this.users(); const id = (p.name + '_' + p.surname + '_' + p.cls).toLowerCase().replace(/\s+/g, '_');
      if (all[id]) return { err: 'Бұл есіммен оқушы тіркелген. «Кіру» бөлімін қолданыңыз.' };
      all[id] = { id, name: p.name, surname: p.surname, cls: p.cls, school: p.school || '', pin: BS.hash(p.pin), created: Date.now(), seen: Date.now(), xp: 0, done: {}, badges: [], orgs: [], entry: null, exit: null, route: [], journal: [] };
      this.saveUsers(all); BS.cloud && BS.cloud.pushUser(all[id]); wr('bs_cur', id); emit('login', all[id]); return { user: all[id] };
    },
    login(name, surname, cls, pin) {
      const id = (name + '_' + surname + '_' + cls).toLowerCase().replace(/\s+/g, '_'); const all = this.users();
      if (!all[id]) return { err: 'Мұндай оқушы табылмады.' };
      if (all[id].pin !== BS.hash(pin)) return { err: 'PIN-код қате.' };
      wr('bs_cur', id); emit('login', all[id]); return { user: all[id] };
    },
    logout() { wr('bs_cur', null); emit('logout'); },
    get: (k, d) => rd('bs_' + k, d), set: (k, v) => { wr('bs_' + k, v); bc && bc.postMessage({ t: 'sync', d: k }); BS.cloud && BS.cloud.onSet(k, v); }
  };
  BS.levelOf = xp => {
    const L = [[0, 'Бастаушы зерттеуші'], [150, 'Жас биолог'], [450, 'BioSTEAM зерттеушісі'], [900, 'BioSTEAM инженері'], [1400, 'BioSTEAM шебері']];
    let i = 0; while (i + 1 < L.length && xp >= L[i + 1][0]) i++;
    const nx = L[i + 1]; return { i, name: L[i][1], next: nx ? nx[0] : null, base: L[i][0], pct: nx ? (xp - L[i][0]) / (nx[0] - L[i][0]) : 1 };
  };

  /* ---------- rewards: called by every lab when its task is completed ---------- */
  // score 0..100. returns {xp, stars, first}
  BS.reward = function (labId, score, extra) {
    score = Math.round(BS.clamp(score, 0, 100)); const stars = score >= 85 ? 3 : score >= 60 ? 2 : 1;
    const L = BS.LABS[labId] || {}; const u = BS.store.cur();
    if (!u) {
      BS.toast(BS.icon('award') + ` Тапсырма орындалды: ${score}%. Нәтижені сақтау үшін тіркеліңіз.`, 'rew');
      return { xp: 0, stars, first: false, guest: true };
    }
    let gained = 0, first = false, newBadge = null, newOrg = null;
    BS.store.update(us => {
      const prev = us.done[labId]; first = !prev;
      const best = Math.max(prev ? prev.score : 0, score);
      gained = first ? 60 + score : Math.max(0, best - (prev ? prev.score : 0));
      us.xp += gained;
      us.done[labId] = { score: best, stars: Math.max(stars, prev ? prev.stars : 0), t: Date.now(), tries: (prev ? prev.tries : 0) + 1, note: extra && extra.note || (prev && prev.note) || '' };
      if (first && L.badge && !us.badges.includes(L.badge)) { us.badges.push(L.badge); newBadge = L.badge; }
      if (first && L.org && !us.orgs.includes(L.org)) { us.orgs.push(L.org); newOrg = L.org; }
      us.journal.unshift({ t: Date.now(), lab: labId, score });
      us.journal = us.journal.slice(0, 60);
    });
    BS.toast(BS.icon('award') + ` +${gained} XP · ${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}`, 'rew');
    if (newBadge) setTimeout(() => BS.toast(BS.icon('star') + ` Жаңа белгі: «${newBadge}»`, 'rew'), 900);
    if (newOrg) setTimeout(() => BS.toast(BS.icon('cell') + ` BIOSTEAM жасушаңа қосылды: ${BS.ORGANELLES[newOrg]}`, 'rew'), 1800);
    emit('reward', { labId, score, stars });
    if (BS.guide) BS.guide.say(stars === 3 ? 'praise3' : stars === 2 ? 'praise2' : 'praise1');
    return { xp: gained, stars, first };
  };

  /* ---------- toast / modal / fold ---------- */
  BS.toast = (html, kind = '') => {
    const box = $('#toasts'); if (!box) return;
    const t = BS.h(`<div class="toast ${kind}">${html}</div>`); box.appendChild(t);
    setTimeout(() => { t.style.transition = 'opacity .4s'; t.style.opacity = 0; setTimeout(() => t.remove(), 450); }, 3200);
  };
  BS.modal = (html, onClose) => {
    const m = $('#modal'); m.innerHTML = `<div class="box"><button class="x" aria-label="Жабу">${BS.icon('close')}</button>${html}</div>`; m.classList.add('on');
    const close = () => { m.classList.remove('on'); m.innerHTML = ''; onClose && onClose(); };
    m.querySelector('.x').onclick = close; m.onclick = e => { if (e.target === m) close(); };
    return { el: m.querySelector('.box'), close };
  };
  document.addEventListener('click', e => { const h = e.target.closest('.fold-h'); if (h) h.parentElement.classList.toggle('folded'); });

  /* ---------- tiny line chart on a 2D canvas ----------
     BS.chart(canvas, {series:[{data:[[x,y],...], color, label, dash}], xLabel, yLabel, xMax, yMax, yMin, xMin, marks:[{x,label}] }) */
  BS.chart = function (cv, o) {
    const dpr = Math.min(2, window.devicePixelRatio || 1); const W = cv.clientWidth || 300, H = cv.clientHeight || 170;
    cv.width = W * dpr; cv.height = H * dpr; const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
    const pl = 38, pr = 10, pt = 14, pb = 26; const all = []; (o.series || []).forEach(s => s.data.forEach(p => all.push(p)));
    const xMin = o.xMin != null ? o.xMin : 0, xMax = o.xMax != null ? o.xMax : Math.max(1, ...all.map(p => p[0]));
    const yMin = o.yMin != null ? o.yMin : 0, yMax = o.yMax != null ? o.yMax : Math.max(1, ...all.map(p => p[1])) * 1.1;
    const X = x => pl + (x - xMin) / (xMax - xMin || 1) * (W - pl - pr), Y = y => H - pb - (y - yMin) / (yMax - yMin || 1) * (H - pt - pb);
    c.strokeStyle = '#e3eaf0'; c.lineWidth = 1; c.fillStyle = '#7b8da0'; c.font = '10px Inter,sans-serif';
    for (let i = 0; i <= 4; i++) { const y = yMin + (yMax - yMin) * i / 4; c.beginPath(); c.moveTo(pl, Y(y)); c.lineTo(W - pr, Y(y)); c.stroke(); c.fillText(+y.toFixed(yMax - yMin < 5 ? 1 : 0), 4, Y(y) + 3); }
    for (let i = 0; i <= 5; i++) { const x = xMin + (xMax - xMin) * i / 5; c.fillText(+x.toFixed(xMax - xMin < 5 ? 1 : 0), X(x) - 6, H - 9); }
    if (o.xLabel) { c.textAlign = 'right'; c.fillText(o.xLabel, W - pr, H - 1); c.textAlign = 'left'; }
    if (o.yLabel) c.fillText(o.yLabel, pl + 4, pt - 3);
    (o.bands || []).forEach(b => { c.fillStyle = b.color || 'rgba(34,163,90,.10)'; c.fillRect(pl, Y(b.to), W - pl - pr, Y(b.from) - Y(b.to)); });
    (o.series || []).forEach(s => {
      if (!s.data.length) return; c.strokeStyle = s.color || '#2563eb'; c.lineWidth = s.width || 2.4; c.setLineDash(s.dash ? [5, 4] : []);
      c.beginPath(); s.data.forEach((p, i) => i ? c.lineTo(X(p[0]), Y(p[1])) : c.moveTo(X(p[0]), Y(p[1]))); c.stroke(); c.setLineDash([]);
      if (s.dots) s.data.forEach(p => { c.fillStyle = s.color; c.beginPath(); c.arc(X(p[0]), Y(p[1]), 3.2, 0, 7); c.fill(); });
      if (s.fill) { c.lineTo(X(s.data[s.data.length - 1][0]), Y(yMin)); c.lineTo(X(s.data[0][0]), Y(yMin)); c.closePath(); c.globalAlpha = .12; c.fillStyle = s.color; c.fill(); c.globalAlpha = 1; }
    });
    let lx = pl + 6; (o.series || []).forEach(s => { if (!s.label) return; c.fillStyle = s.color; c.fillRect(lx, 4, 10, 3); c.fillStyle = '#38506b'; c.fillText(s.label, lx + 14, 9); lx += c.measureText(s.label).width + 28; });
    (o.marks || []).forEach(m => { c.strokeStyle = '#e04a4a'; c.setLineDash([3, 3]); c.beginPath(); c.moveTo(X(m.x), pt); c.lineTo(X(m.x), H - pb); c.stroke(); c.setLineDash([]); if (m.label) { c.fillStyle = '#e04a4a'; c.fillText(m.label, X(m.x) + 3, pt + 8); } });
  };

  /* range control helper: BS.ctl(label, {min,max,step,value,unit,fmt}, onInput) -> element */
  BS.ctl = function (label, o, cb) {
    const el = BS.h(`<div class="ctl"><label>${label} <b></b></label><input type="range" min="${o.min}" max="${o.max}" step="${o.step || 1}" value="${o.value}"></div>`);
    const inp = el.querySelector('input'), b = el.querySelector('b');
    const show = () => { const v = +inp.value; b.textContent = (o.fmt ? o.fmt(v) : v) + (o.unit ? ' ' + o.unit : ''); };
    inp.oninput = () => { show(); cb && cb(+inp.value); }; show();
    el.set = v => { inp.value = v; show(); }; el.val = () => +inp.value; return el;
  };
  BS.seg = function (opts, val, cb) {
    const el = BS.h(`<div class="seg">${opts.map(o => `<button data-v="${o[0]}">${o[1]}</button>`).join('')}</div>`);
    const set = v => { el.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v == v)); };
    el.onclick = e => { const b = e.target.closest('button'); if (!b) return; set(b.dataset.v); cb && cb(b.dataset.v); };
    set(val); el.set = set; return el;
  };

  /* ---------- router ---------- */
  const views = {};
  BS.view = (name, def) => { views[name] = def; };
  let curView = null, curArg = null;
  BS.go = (hash) => { if (location.hash === '#' + hash) route(); else location.hash = hash; };
  function route() {
    const raw = (location.hash || '#home').slice(1); const [name, ...rest] = raw.split('/'); const arg = rest.join('/');
    const def = views[name] ? name : 'home';
    if (curView && views[curView].leave) try { views[curView].leave(); } catch (e) { console.error(e); }
    $$('.view').forEach(v => v.classList.remove('on'));
    const el = $('#v-' + def); if (el) el.classList.add('on');
    $$('#rail a.nv').forEach(a => a.classList.toggle('on', a.dataset.v === def || (def === 'lab' && a.dataset.v === (BS.LABS[arg] || {}).m)));
    curView = def; curArg = arg; document.body.dataset.v = def;
    try { views[def].enter && views[def].enter(arg, el); } catch (e) { console.error(e); BS.err && BS.err(e); }
    window.scrollTo(0, 0);
  }
  BS.route = route;
  BS.curView = () => curView;
  window.addEventListener('hashchange', route);
  BS.emit = emit;
})();
