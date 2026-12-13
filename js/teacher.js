/* BIOSTEAM LAB — teacher cabinet: class monitor, analytics, session control (3D board), result-code import, CSV export */
(function () {
  const BS = window.BS, I = BS.icon, esc = BS.esc;
  let tab = 'class';
  const DEF_PIN = '7272';

  function students() {
    const local = Object.values(BS.store.users()).map(u => Object.assign({ src: BS.cloud ? 'бұлт' : 'құрылғы' }, u));
    const imp = Object.values(BS.store.get('imported', {})).map(u => Object.assign({ src: 'код', journal: [], route: [] }, u));
    const map = {}; local.concat(imp).forEach(u => { if (!map[u.id] || (u.xp || 0) > (map[u.id].xp || 0)) map[u.id] = u; });
    return Object.values(map).sort((a, b) => (a.cls + a.surname).localeCompare(b.cls + b.surname, 'kk'));
  }
  const fs = u => { try { return BS.finalScore(u).f; } catch (e) { return 0; } };

  function bars(cv, rows, color) { // rows: [[label, value 0..100]]
    const dpr = Math.min(2, devicePixelRatio || 1), W = cv.clientWidth, H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const lh = H / rows.length; c.font = '600 11.5px Inter,sans-serif';
    rows.forEach((r, i) => { const y = i * lh; c.fillStyle = '#38506b'; c.textAlign = 'left'; c.fillText(r[0], 0, y + lh / 2 + 4); const x0 = 190, w = (W - x0 - 40) * r[1] / 100; c.fillStyle = '#eef3f7'; c.fillRect(x0, y + lh * .2, W - x0 - 40, lh * .6); c.fillStyle = r[2] || color; c.fillRect(x0, y + lh * .2, w, lh * .6); c.fillStyle = '#0d2238'; c.fillText(Math.round(r[1]) + (r[3] || '%'), x0 + w + 6, y + lh / 2 + 4); });
  }

  function login(el) {
    el.innerHTML = `<div class="card" style="max-width:520px"><div class="eyebrow" style="color:var(--t);font-weight:700;font-size:12px;letter-spacing:.1em">${I('lock')} МҰҒАЛІМ КАБИНЕТІ</div><h2>Кіру</h2>
      <p class="small">Мұғалім кабинетінде сынып оқушыларының кіріс/шығыс бақылау нәтижелері, траекториялары, зертхана нәтижелері және онлайн сабақты басқару бар.</p>
      <form><label class="f">Мұғалім PIN-коды</label><input class="inp" name="pin" type="password" inputmode="numeric" maxlength="8" placeholder="••••">
      <div class="msg small" style="color:var(--bad);min-height:20px;margin-top:6px"></div><button class="btn" type="submit">${I('next')} Кіру</button></form>
      <p class="small mute" style="margin-top:12px">Алғашқы кіру PIN-коды: <b>${DEF_PIN}</b>. Кіргеннен кейін «Баптаулар» бөлімінде өзгертіңіз.</p></div>`;
    el.querySelector('form').onsubmit = e => { e.preventDefault(); const p = e.target.pin.value; const h = BS.store.get('tpin', BS.hash(DEF_PIN)); if (BS.hash(p) === h) { sessionStorage.setItem('bs_t', '1'); BS.route(); } else el.querySelector('.msg').textContent = 'PIN-код қате.'; };
  }

  BS.view('teacher', {
    enter(a, el) {
      BS.cloud && BS.cloud.watchStudents();
      if (!sessionStorage.getItem('bs_t') && !BS.TEST) { login(el); return; }
      const S = students(); const withEntry = S.filter(u => u.entry), withExit = S.filter(u => u.exit);
      const avg = (arr, f) => arr.length ? Math.round(arr.reduce((s, x) => s + f(x), 0) / arr.length) : 0;
      el.innerHTML = `<div class="phead"><div><div class="eyebrow">${I('teacher')} Мұғалім кабинеті</div><h2>${BS.AUTHOR.name}</h2><p>Сынып мониторингі, аналитика және онлайн сабақты басқару.</p></div><span class="sp"></span><button class="btn ghost sm" data-a="out">${I('logout')} Шығу</button></div>
        <div class="grid g4" style="margin-bottom:16px"><div class="kpi"><span>Оқушылар</span><b>${S.length}</b></div><div class="kpi"><span>Кіріс бақылау (орт.)</span><b>${avg(withEntry, u => u.entry.total)}%</b></div><div class="kpi"><span>Шығыс бақылау (орт.)</span><b>${avg(withExit, u => u.exit.total)}%</b></div><div class="kpi"><span>Орындалған зертханалар</span><b>${S.reduce((s, u) => s + Object.keys(u.done || {}).length, 0)}</b></div></div>
        <div class="cloudst small">${BS.cloud ? (BS.cloud.status() === 'on' ? '☁ Firebase қосулы — барлық құрылғылардағы оқушылар көрінеді' : BS.cloud.status() === 'off' ? '⚠ Firebase қосылмады — интернетті тексеріңіз' : '☁ Firebase қосылуда…') : '💾 Тек осы құрылғы (Firebase баптауы жоқ)'}</div>
        <div class="seg tabs" style="margin-bottom:14px">${[['class', 'Сынып'], ['stats', 'Аналитика'], ['live', 'Онлайн сабақ'], ['import', 'Код импорты'], ['set', 'Баптаулар']].map(t => `<button data-t="${t[0]}" class="${tab === t[0] ? 'on' : ''}">${t[1]}</button>`).join('')}</div><div class="tb-body"></div>`;
      el.querySelector('[data-a=out]').onclick = () => { sessionStorage.removeItem('bs_t'); BS.route(); };
      el.querySelector('.tabs').onclick = e => { const b = e.target.closest('button'); if (!b) return; tab = b.dataset.t; BS.route(); };
      const body = el.querySelector('.tb-body');
      if (tab === 'class') {
        body.innerHTML = `<div class="card"><div class="row" style="margin-bottom:8px"><h3 style="margin:0">Оқушылар тізімі</h3><span class="sp"></span><button class="btn sm ghost" data-a="csv">${I('download')} CSV (Excel)</button></div>
          ${S.length ? `<div style="overflow:auto"><table class="tb"><thead><tr><th>Оқушы</th><th>Сынып</th><th>Кіріс</th><th>Шығыс</th><th>Өсу</th><th>Зертхана</th><th>XP</th><th>Қорытынды</th><th>Дерек көзі</th></tr></thead><tbody>
          ${S.map(u => { const g = u.exit && u.entry ? u.exit.total - u.entry.total : null; return `<tr data-id="${esc(u.id)}" style="cursor:pointer"><td><b>${esc(u.name)} ${esc(u.surname)}</b></td><td>${esc(u.cls)}</td><td>${u.entry ? u.entry.total + '%' : '—'}</td><td>${u.exit ? u.exit.total + '%' : '—'}</td><td style="color:${g == null ? '' : g >= 0 ? 'var(--good)' : 'var(--bad)'}">${g == null ? '—' : (g >= 0 ? '+' : '') + g + '%'}</td><td>${Object.keys(u.done || {}).length}/${Object.keys(BS.LABS).length}</td><td>${u.xp || 0}</td><td>${u.exit ? '<b>' + fs(u) + '</b>' : '—'}</td><td><span class="chip">${u.src}</span></td></tr>`; }).join('')}</tbody></table></div>` : '<p class="mute">Әзірге тіркелген оқушы жоқ. Оқушылар «Тіркелу» бөлімінде тіркеледі немесе нәтиже кодын «Код импорты» арқылы қосыңыз.</p>'}</div><div class="det" style="margin-top:16px"></div>`;
        body.querySelector('[data-a=csv]').onclick = () => {
          const head = ['Аты', 'Тегі', 'Сынып', 'Кіріс %', 'Шығыс %', 'Зертханалар', 'XP', 'Қорытынды'].concat(Object.values(BS.LABS).map(l => l.title));
          const rows = S.map(u => [u.name, u.surname, u.cls, u.entry ? u.entry.total : '', u.exit ? u.exit.total : '', Object.keys(u.done || {}).length, u.xp || 0, u.exit ? fs(u) : ''].concat(Object.keys(BS.LABS).map(k => u.done && u.done[k] ? u.done[k].score : '')));
          const csv = '﻿' + [head].concat(rows).map(r => r.map(x => '"' + String(x).replace(/"/g, '""') + '"').join(';')).join('\n');
          const a2 = document.createElement('a'); a2.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a2.download = 'BIOSTEAM_нәтижелер.csv'; a2.click();
        };
        body.querySelectorAll('tr[data-id]').forEach(tr => tr.onclick = () => {
          const u = S.find(x => x.id === tr.dataset.id); const det = body.querySelector('.det');
          det.innerHTML = `<div class="grid g2" style="align-items:start"><div class="card"><h3>${esc(u.name)} ${esc(u.surname)} · ${esc(u.cls)}</h3><canvas class="rad" style="width:100%;height:300px"></canvas></div>
            <div class="card"><h4>Зертханалар</h4><table class="tb"><tbody>${Object.keys(BS.LABS).map(k => { const d = (u.done || {})[k]; return `<tr><td>${esc(BS.LABS[k].title)}</td><td>${d ? `<span style="color:#f2b01e">${'★'.repeat(d.stars)}</span> ${d.score}%` : '<span class="mute">—</span>'}</td></tr>`; }).join('')}</tbody></table>
            ${u.entry && u.entry.interest ? `<p class="small mute" style="margin-top:8px">Қызығушылығы: ${BS.DOMAINS[u.entry.interest].name}</p>` : ''}</div></div>`;
          const sets = []; if (u.entry) sets.push({ dom: u.entry.dom, color: '#0ea5b7', label: 'Кіріс' }); if (u.exit) sets.push({ dom: u.exit.dom, color: '#7c4ddb', label: 'Шығыс' });
          BS.radar(det.querySelector('.rad'), sets); det.scrollIntoView({ behavior: 'smooth' });
        });
      }
      if (tab === 'stats') {
        const domAvg = (arr, key) => { const o = {}; Object.keys(BS.DOMAINS).forEach(k => o[k] = avg(arr, u => u[key].dom[k] || 0)); return o; };
        body.innerHTML = `<div class="grid g2" style="align-items:start"><div class="card"><h3>Бағыттар бойынша сынып профилі</h3><canvas class="rad" style="width:100%;height:340px"></canvas><p class="small mute">Кіріс: ${withEntry.length} оқушы, шығыс: ${withExit.length} оқушы.</p></div>
          <div class="card"><h3>Зертханалардың орындалуы</h3><canvas class="bars" style="width:100%;height:420px"></canvas></div></div>`;
        const sets = []; if (withEntry.length) sets.push({ dom: domAvg(withEntry, 'entry'), color: '#0ea5b7', label: 'Кіріс (орт.)' }); if (withExit.length) sets.push({ dom: domAvg(withExit, 'exit'), color: '#7c4ddb', label: 'Шығыс (орт.)' });
        BS.radar(body.querySelector('.rad'), sets);
        bars(body.querySelector('.bars'), Object.keys(BS.LABS).map(k => { const dd = S.filter(u => u.done && u.done[k]); return [BS.LABS[k].title.slice(0, 26), S.length ? dd.length / S.length * 100 : 0, BS.DOMAINS[BS.LABS[k].d].color]; }), '#0ea5b7');
      }
      if (tab === 'live') {
        const sess = BS.store.get('session', {}) || {}; const hands = BS.store.get('hands', []); const users = BS.store.users();
        body.innerHTML = `<div class="grid g2" style="align-items:start"><div class="card"><h3>${I('teacher')} Тақтаға тапсырма жіберу</h3>
          <label class="f">Тақырып</label><input class="inp" name="title" value="${esc(sess.title || 'Биологиялық мәселені анықтау және зерттеу сұрағын қою')}">
          <label class="f">Нұсқау</label><textarea class="inp" name="msg" rows="3">${esc(sess.msg || 'Микроскоппен препаратты бақылап, байқағаныңды зерттеу күнделігіне жаз.')}</textarea>
          <label class="f">Симулятор</label><select class="inp" name="lab"><option value="">— таңдалмаған —</option>${Object.keys(BS.LABS).map(k => `<option value="${k}" ${sess.lab === k ? 'selected' : ''}>${esc(BS.LABS[k].title)}</option>`).join('')}</select>
          <div class="row" style="margin-top:12px"><button class="btn g" data-a="send">${I('upload')} Тақтаға жіберу</button><a class="btn ghost" href="#classroom">${I('users')} 3D зертхананы ашу</a><button class="btn ghost sm" data-a="clr">Тазалау</button></div>
          <p class="small mute" style="margin-top:10px">Тапсырма 3D зертхананың интерактивті тақтасында және оқушылардың «Мұғалімнің тапсырмасы» панелінде бірден көрінеді (осы құрылғыдағы барлық ашық қойындыларда).</p></div>
          <div class="card"><h3>✋ Қол көтергендер (${hands.length})</h3>${hands.length ? hands.map(id => `<div class="row" style="padding:6px 0;border-bottom:1px solid var(--line)"><b>${esc(users[id] ? users[id].name + ' ' + users[id].surname : id)}</b><span class="sp"></span><button class="btn sm ghost" data-h="${esc(id)}">Жауап берілді</button></div>`).join('') : '<p class="mute small">Сұрақ қойған оқушы жоқ.</p>'}</div></div>`;
        body.querySelector('[data-a=send]').onclick = () => { BS.store.set('session', { title: body.querySelector('[name=title]').value, msg: body.querySelector('[name=msg]').value, lab: body.querySelector('[name=lab]').value, t: Date.now() }); BS.toast(I('check') + ' Тапсырма тақтаға жіберілді'); };
        body.querySelector('[data-a=clr]').onclick = () => { BS.store.set('session', null); BS.route(); };
        body.querySelectorAll('[data-h]').forEach(b => b.onclick = () => { BS.store.set('hands', hands.filter(h => h !== b.dataset.h)); BS.route(); });
      }
      if (tab === 'import') {
        body.innerHTML = `<div class="card" style="max-width:820px"><h3>${I('upload')} Оқушы нәтиже кодын қосу</h3><p class="small">Оқушы өз кабинетіндегі «Нәтиже коды мұғалімге» өрісінен кодты көшіріп жібереді. Бірнеше кодты әр жолға бір-бірден қоюға болады.</p>
          <textarea class="inp" rows="6" placeholder="Кодтарды осында қойыңыз…"></textarea><div class="row" style="margin-top:10px"><button class="btn" data-a="imp">${I('plus')} Қосу</button><span class="msg small"></span></div></div>`;
        body.querySelector('[data-a=imp]').onclick = () => {
          const imp = BS.store.get('imported', {}); let n = 0, bad = 0;
          body.querySelector('textarea').value.split(/\s+/).filter(Boolean).forEach(c => { try { const d = JSON.parse(decodeURIComponent(escape(atob(c)))); if (!d.id || !d.name) throw 0; imp[d.id] = d; n++; } catch (e) { bad++; } });
          BS.store.set('imported', imp); body.querySelector('.msg').textContent = `Қосылды: ${n}${bad ? ', қате код: ' + bad : ''}`;
        };
      }
      if (tab === 'set') {
        body.innerHTML = `<div class="card" style="max-width:600px"><h3>${I('lock')} PIN-кодты өзгерту</h3><input class="inp" type="password" inputmode="numeric" maxlength="8" placeholder="Жаңа PIN (4–8 сан)"><button class="btn sm" style="margin-top:10px" data-a="pin">Сақтау</button>
          <h3 style="margin-top:22px">${I('refresh')} Деректерді тазалау</h3><p class="small mute">${BS.cloud ? 'Барлық оқушы деректерін өшіру: осы құрылғыда және Firebase бұлтында.' : 'Осы құрылғыдағы барлық оқушы деректерін өшіру (шебер кластан кейін).'}</p><button class="btn sm o" data-a="wipe">Барлық деректерді өшіру</button></div>`;
        body.querySelector('[data-a=pin]').onclick = () => { const v = body.querySelector('input').value; if (!/^\d{4,8}$/.test(v)) { BS.toast('PIN 4–8 саннан тұруы керек'); return; } BS.store.set('tpin', BS.hash(v)); BS.toast(I('check') + ' PIN сақталды'); };
        body.querySelector('[data-a=wipe]').onclick = () => { if (!confirm('Барлық оқушы деректерін өшіру керек пе?')) return; ['users', 'imported', 'hands', 'session', 'feedback', 'cur'].forEach(k => localStorage.removeItem('bs_' + k)); BS.cloud && BS.cloud.wipe().then(() => BS.toast('Бұлттағы деректер де өшірілді')); BS.toast('Деректер өшірілді'); BS.route(); };
      }
      BS.guide && BS.guide.say('teacher');
    }
  });
})();
