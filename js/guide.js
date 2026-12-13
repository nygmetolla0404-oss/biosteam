/* BIOSTEAM LAB — audio guide: Kazakh narration (assets/audio/<id>.mp3, texts in BS.TEXTS),
   the transparent video assistant plays only while her voice speaks. */
(function () {
  const BS = window.BS; const $ = BS.$;
  const G = BS.guide = {};
  let audio = null, video, box, bubble, txt, muted = BS.store.get('mute', false), unlocked = false, queue = [], curId = null, pending = null;
  const canHevc = () => { const v = document.createElement('video'); const ua = navigator.userAgent; return /Safari/.test(ua) && !/Chrome|Chromium|Edg/.test(ua) && v.canPlayType('video/mp4; codecs="hvc1"'); };

  G.init = function () {
    box = BS.h(`<div id="guide" class="idle">
      <button class="gmini" title="Гидті ашу"><img src="assets/guide/poster.png" alt=""><i></i></button>
      <video playsinline muted loop preload="auto" poster="assets/guide/poster.png" title="Гид-көмекші"></video>
      <div class="bubble glass"><div class="bh"><span class="grip" title="Сүйреп жылжыту">⋮⋮</span>${BS.icon('sound')}<span>Гид-көмекші · BIOSTEAM</span><span class="sp"></span>
        <button data-a="min">Мәтін</button><button data-a="mute">Дыбыс</button><button data-a="stop">Тоқтату</button><button data-a="fold" title="Гидті жию (кішкентай белгіше)">Жию</button></div><div class="tx"></div><div class="tap">▶ Дыбысты қосу үшін экранның кез келген жерін басыңыз</div></div></div>`);
    document.body.appendChild(box); video = box.querySelector('video'); bubble = box.querySelector('.bubble'); txt = box.querySelector('.tx');
    video.src = canHevc() ? 'assets/guide/guide_hevc.mov' : 'assets/guide/guide.webm';
    const btn = BS.h(`<button id="gbtn" title="Гидті шақыру"><img src="assets/guide/poster.png" alt=""></button>`); document.body.appendChild(btn);
    btn.onclick = () => G.say(curId || 'hello');
    G.fold = on => { box.classList.toggle('mini', on); BS.store.set('gmini', on); };
    if (BS.store.get('gmini', false)) box.classList.add('mini');
    video.onclick = () => G.fold(true);
    box.querySelector('.gmini').onclick = () => G.fold(false);
    if (BS.store.get('gmin', true)) bubble.classList.add('min');
    bubble.onclick = e => {
      const a = e.target.closest('button'); if (!a) return; const k = a.dataset.a;
      if (k === 'min') { bubble.classList.toggle('min'); BS.store.set('gmin', bubble.classList.contains('min')); }
      if (k === 'mute') { muted = !muted; BS.store.set('mute', muted); if (audio) audio.muted = muted; a.textContent = muted ? 'Дыбыс қос' : 'Дыбыс'; }
      if (k === 'stop') G.stop();
      if (k === 'fold') G.fold(true);
    };
    document.body.classList.add('gidle');
    /* draggable: hold the guide (video, mini face, button or bubble header) and move it anywhere */
    let pos = BS.store.get('gpos', null); let dragged = false;
    const place = () => {
      if (!pos) { [box, btn].forEach(el => { el.style.right = el.style.bottom = el.style.left = el.style.top = ''; }); box.classList.remove('left'); return; }
      const W = innerWidth, H = innerHeight; pos.r = BS.clamp(pos.r, 0, W - 70); pos.b = BS.clamp(pos.b, 0, H - 70);
      box.style.right = pos.r + 'px'; box.style.bottom = pos.b + 'px'; btn.style.right = (pos.r + 2) + 'px'; btn.style.bottom = (pos.b + 16) + 'px';
      box.classList.toggle('left', pos.r > W / 2);
    };
    const startDrag = e => {
      if (e.button) return; if (e.target.closest('.bh button')) return;
      const r0 = pos ? pos.r : 14, b0 = pos ? pos.b : 0, x0 = e.clientX, y0 = e.clientY; dragged = false;
      const mv = ev => { const dx = ev.clientX - x0, dy = ev.clientY - y0; if (!dragged && Math.hypot(dx, dy) < 6) return; dragged = true; box.classList.add('dragging'); pos = { r: r0 - dx, b: b0 - dy }; place(); };
      const upf = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', upf); box.classList.remove('dragging'); if (dragged) BS.store.set('gpos', pos); setTimeout(() => dragged = false, 0); };
      addEventListener('pointermove', mv); addEventListener('pointerup', upf);
    };
    [video, box.querySelector('.gmini'), btn, box.querySelector('.bh')].forEach(el => {
      el.addEventListener('pointerdown', startDrag);
      el.addEventListener('click', e => { if (dragged) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
    });
    btn.addEventListener('dblclick', () => { pos = null; BS.store.set('gpos', null); place(); });
    addEventListener('resize', place); place();
    /* in fullscreen the guide moves inside the fullscreen element so it stays visible */
    const fsMove = () => { const f = document.fullscreenElement || document.webkitFullscreenElement; const host = f || document.body; if (box.parentNode !== host) { host.appendChild(btn); host.appendChild(box); } };
    document.addEventListener('fullscreenchange', fsMove); document.addEventListener('webkitfullscreenchange', fsMove);
    const unlock = () => { unlocked = true; window.removeEventListener('pointerdown', unlock, true); window.removeEventListener('keydown', unlock, true);
      if (pending) { const ids = pending; pending = null; box.classList.remove('wait'); setTimeout(() => G.say(ids, { force: true }), 30); } };
    window.addEventListener('pointerdown', unlock, true); window.addEventListener('keydown', unlock, true);
  };
  G.unlocked = () => unlocked;
  function showSpeaking(on) {
    box.classList.toggle('idle', !on); document.body.classList.toggle('gidle', !on);
    if (on) { video.currentTime = video.currentTime || 0; const p = video.play(); p && p.catch(() => { }); } else video.pause();
  }
  // say(id | [ids], {force}) — ids are keys of BS.TEXTS; missing audio falls back to a timed subtitle
  G.say = function (ids, opt = {}) {
    if (!Array.isArray(ids)) ids = [ids]; ids = ids.filter(i => BS.TEXTS && BS.TEXTS[i]);
    if (!ids.length) return;
    if (BS.TEST && !opt.force) { txt.textContent = BS.TEXTS[ids[0]]; return; }
    G.stop(true); queue = ids.slice(); next();
  };
  function next() {
    const id = queue.shift(); if (!id) { showSpeaking(false); return; }
    curId = id; const text = BS.TEXTS[id]; txt.textContent = text;
    audio = new Audio('assets/audio/' + id + '.mp3'); audio.muted = muted;
    let fallback = null;
    audio.onended = () => { clearTimeout(fallback); next(); };
    audio.onerror = () => { fallback = setTimeout(next, Math.min(9000, 1500 + text.length * 45)); };
    showSpeaking(true);
    const p = audio.play(); if (p) p.catch(() => { if (!unlocked) { pending = [id].concat(queue); queue = []; audio = null; video.pause(); box.classList.add('wait'); } else fallback = setTimeout(next, 1500 + text.length * 45); });
  }
  G.stop = function (keep) { queue = []; if (!keep) { pending = null; box.classList.remove('wait'); } if (audio) { audio.onended = null; audio.onerror = null; audio.pause(); audio = null; } if (!keep) showSpeaking(false); };
  G.speaking = () => !!audio && !audio.paused;
})();
