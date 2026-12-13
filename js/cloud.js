/* BIOSTEAM LAB — Firebase sync (optional). Local store stays the source for the UI;
   this layer mirrors it to Firestore and pulls others' data in:
   students/{id}  — оқушы профилі (кіріс/шығыс, зертханалар, XP)
   hands/{userId} — «қол көтеру»
   feedback/{id}  — «BIOSTEAM жасушасы» жауаптары
   shared/session — мұғалімнің тақтадағы тапсырмасы */
(function () {
  const BS = window.BS; const cfg = window.BS_FIREBASE;
  BS.cloud = null;
  if (!cfg || !cfg.apiKey || (BS.TEST && !BS.Q.has('cloud'))) return;
  const V = '10.12.2';
  const C = BS.cloud = { ready: false, failed: false };
  let db = null; const pend = [];
  const did = id => String(id).replace(/\//g, '∕');
  const clean = o => JSON.parse(JSON.stringify(o));
  const LSw = (k, v) => { try { localStorage.setItem('bs_' + k, JSON.stringify(v)); } catch (e) { } };
  C.do = fn => { if (db) { try { fn(db); } catch (e) { console.warn(e); } } else if (!C.failed) pend.push(fn); };
  const whenReady = (ms = 6000) => new Promise(ok => { if (db || C.failed) return ok(!!db); const t0 = Date.now(); const iv = setInterval(() => { if (db || C.failed || Date.now() - t0 > ms) { clearInterval(iv); ok(!!db); } }, 100); });
  function load(src) { return new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); }); }

  /* ---------- re-render the open view when shared data changes ---------- */
  let rt = 0;
  function refresh(views) {
    clearTimeout(rt); rt = setTimeout(() => {
      const v = BS.curView && BS.curView(); if (!views.includes(v)) return;
      const a = document.activeElement; if (a && /INPUT|TEXTAREA|SELECT/.test(a.tagName) && a.closest('#main')) return;
      BS.route();
    }, 400);
  }

  /* ---------- students ---------- */
  C.pushUser = u => { if (u && u.id) C.do(d => d.collection('students').doc(did(u.id)).set(clean(u))); };
  function mergeUsers(list) {
    const all = BS.store.users(); let ch = false;
    list.forEach(u => { if (!u || !u.id) return; const l = all[u.id]; if (!l || (u.seen || 0) > (l.seen || 0)) { all[u.id] = u; ch = true; } });
    if (ch) { LSw('users', all); BS.emit('sync', 'users'); }
    return ch;
  }
  C.pullUser = async id => {
    if (!(await whenReady())) return null;
    try { const s = await db.collection('students').doc(did(id)).get(); if (s.exists) { mergeUsers([s.data()]); return s.data(); } } catch (e) { console.warn(e); }
    return null;
  };
  let stuUnsub = null, lastIds = '';
  C.watchStudents = () => {
    if (stuUnsub) return; stuUnsub = true;
    C.do(d => {
      stuUnsub = d.collection('students').onSnapshot(q => {
        mergeUsers(q.docs.map(x => x.data()));
        const ids = q.docs.map(x => x.id).sort().join(',');
        if (BS.curView() === 'teacher') refresh(['teacher']);
        else if (ids !== lastIds) refresh(['classroom']);
        lastIds = ids;
      }, e => console.warn('students', e));
    });
  };

  /* ---------- shared: session, hands, feedback ---------- */
  let cloudHands = new Set(), cloudFb = new Set();
  const fbId = x => BS.hash((x.t || 0) + '|' + (x.who || '') + '|' + x.k + '|' + x.v);
  C.onSet = (k, v) => {
    if (k === 'session') C.do(d => d.collection('shared').doc('session').set({ v: v ? clean(v) : null, t: Date.now() }));
    if (k === 'hands') {
      const now = new Set(v || []);
      now.forEach(id => { if (!cloudHands.has(id)) C.do(d => d.collection('hands').doc(did(id)).set({ id, t: Date.now() })); });
      cloudHands.forEach(id => { if (!now.has(id)) C.do(d => d.collection('hands').doc(did(id)).delete()); });
      cloudHands = now;
    }
    if (k === 'feedback') (v || []).forEach(x => { const id = fbId(x); if (!cloudFb.has(id)) { cloudFb.add(id); C.do(d => d.collection('feedback').doc(id).set(clean(x))); } });
  };
  function listenShared(d) {
    d.collection('shared').doc('session').onSnapshot(s => {
      const v = s.exists ? s.data().v : null; LSw('session', v); BS.emit('sync', 'session'); refresh(['teacher']);
    });
    d.collection('hands').onSnapshot(q => {
      const ids = q.docs.map(x => x.data().id); cloudHands = new Set(ids); LSw('hands', ids); BS.emit('sync', 'hands'); refresh(['classroom', 'teacher']);
    });
    d.collection('feedback').orderBy('t').onSnapshot(q => {
      const list = q.docs.map(x => x.data()); cloudFb = new Set(q.docs.map(x => x.id)); LSw('feedback', list); BS.emit('sync', 'feedback'); refresh(['feedback']);
    });
  }

  /* ---------- teacher: wipe everything in the cloud ---------- */
  C.wipe = async () => {
    if (!(await whenReady())) return;
    for (const col of ['students', 'hands', 'feedback']) { const q = await db.collection(col).get(); await Promise.all(q.docs.map(x => x.ref.delete())); }
    await db.collection('shared').doc('session').delete();
  };

  /* ---------- presence: keep "seen" fresh while a student is on the site ---------- */
  setInterval(() => { const id = BS.store.curId(); if (id && !document.hidden) C.do(d => d.collection('students').doc(did(id)).set({ seen: Date.now() }, { merge: true })); }, 60000);

  C.status = () => db ? 'on' : C.failed ? 'off' : 'wait';
  (async () => {
    try {
      if (!window.firebase) for (const m of ['app', 'auth', 'firestore']) await load(`https://www.gstatic.com/firebasejs/${V}/firebase-${m}-compat.js`);
      firebase.initializeApp(cfg);
      await firebase.auth().signInAnonymously();
      db = firebase.firestore(); C.ready = true;
      pend.splice(0).forEach(fn => { try { fn(db); } catch (e) { console.warn(e); } });
      listenShared(db);
      const u = BS.store.cur(); if (u) C.pushUser(u);
      BS.emit('cloud', 'on');
    } catch (e) { console.warn('Firebase қосылмады:', e); C.failed = true; BS.emit('cloud', 'off'); }
  })();
})();
