/* BIOSTEAM LAB — T: «Пульс датчигі» (chest-strap sensor → laptop ECG, load & recovery experiment, student computes indicators) */
(function () {
  const BS = window.BS, T = window.THREE, K3 = BS.K3, I = BS.icon;
  if (!document.getElementById('pulse-css')) {
    const s = document.createElement('style'); s.id = 'pulse-css';
    s.textContent = `.pulse-big{font-family:Unbounded,Inter,sans-serif;font-size:30px;font-weight:700;color:#e0458b;display:flex;align-items:center;gap:8px}
    .pulse-big svg{width:26px;height:26px;stroke:#e0458b}.pulse-ph{display:flex;height:10px;border-radius:8px;overflow:hidden;margin:6px 0 2px}.pulse-ph i{display:block;height:100%}
    .pulse-tbl{max-height:150px;overflow:auto;font-size:12.5px}.pulse-tbl table{width:100%;border-collapse:collapse}.pulse-tbl td,.pulse-tbl th{padding:3px 6px;border-bottom:1px solid #edf2f6;text-align:left}
    .pulse-in{display:grid;grid-template-columns:1fr 90px;gap:6px 10px;align-items:center;font-size:13px}.pulse-in input{padding:7px 9px}
    .pulse-hud{background:rgba(13,34,56,.84);color:#fff;border-radius:14px;padding:10px 14px;font-size:12px;min-width:170px}.pulse-hud b{font-family:Unbounded,Inter,sans-serif;font-size:22px;color:#ff7fb2}`;
    document.head.appendChild(s);
  }
  const ACT = { rest: ['Тыныштық (жүктемесіз)', 0], walk: ['Жүру 5 км/сағ', 28], run: ['Жүгіру 9 км/сағ', 92], squat: ['Отырып-тұру (20 рет/мин)', 60] };
  let st = null, alive = false, cleanup = [];

  BS.lab.register('pulse', {
    mount(root) {
      alive = true;
      let act = 'run', loadDur = 120, every = 15, age = 15, speed = BS.TEST ? 60 : 10, running = false, simT = 0, hr = 0, rest0 = 66 + Math.round(Math.random() * 12);
      let rec = [], live = [], runs = [], step = 0, checked = false;
      const REST = 60, RECOV = 180;
      root.innerHTML = `<div class="lab-grid"><div class="lab-3d p3"><div class="ov tl pulse-hud"><div>Жүрек соғу жиілігі</div><b class="hudBpm">--</b> <span>соқ/мин</span><div class="hudPh" style="margin-top:4px;opacity:.8">Дайын</div></div></div>
        <aside class="lab-side"><div class="steps"><i class="on">1 · Жоспарлау</i><i>2 · Өлшеу</i><i>3 · Есептеу</i></div>
        <div class="card task"><h4>${I('heart')} Тапсырма</h4><p class="small pl-tx">Жүктемені таңда → <b>«Тәжірибені бастау»</b>.</p><span class="bs-hint pl-why"></span></div>
        <div class="card plan"><h4>${I('gear')} Тәжірибе жоспары</h4><div class="small" style="margin:6px 0 4px">Жүктеме түрі</div><div class="sAct"></div>
          <div class="small" style="margin:10px 0 4px">Жүктеме ұзақтығы</div><div class="sDur"></div><div class="small" style="margin:10px 0 4px">Өлшеу аралығы</div><div class="sEv"></div><div class="cAge"></div>
          <div class="row" style="margin-top:8px"><button class="btn go">${I('play')} Тәжірибені бастау</button><div class="sSp"></div></div></div>
        <div class="card"><div class="row"><h4 style="margin:0">${I('chart')} Пульс графигі</h4><span class="sp"></span><span class="small mute ttxt">0 с</span></div>
          <div class="pulse-ph"></div><canvas class="chart pc"></canvas><div class="pulse-tbl"></div></div>
        <div class="card calc" style="display:none"><h4>${I('sigma')} Көрсеткіштерді есепте</h4><p class="small mute">Кестеге қарап, 3 санды жаз.</p>
          <div class="pulse-in"><span>Тыныштықтағы орташа пульс (алғашқы 60 с)</span><input class="inp iRest" type="number"><span>Максимал пульс</span><input class="inp iMax" type="number"><span>Қалпына келу, с (пульс тыныштыққа ±5 қайтқанша)</span><input class="inp iRec" type="number"></div>
          <button class="btn g chk" style="margin-top:10px">${I('check')} Тексеру</button><div class="res"></div></div></aside></div>`;
      const q = s => root.querySelector(s), side = root.querySelector('.lab-side');
      const sAct = BS.seg(Object.keys(ACT).map(k => [k, ACT[k][0].split(' (')[0]]), act, v => act = v); q('.sAct').appendChild(sAct);
      const sDur = BS.seg([[60, '1 мин'], [120, '2 мин'], [180, '3 мин']], loadDur, v => loadDur = +v); q('.sDur').appendChild(sDur);
      const sEv = BS.seg([[10, '10 с'], [15, '15 с'], [30, '30 с']], every, v => every = +v); q('.sEv').appendChild(sEv);
      q('.cAge').appendChild(BS.ctl('Оқушы жасы', { min: 11, max: 18, value: age, unit: 'жас' }, v => age = v));
      q('.sSp').appendChild(BS.seg([[5, '×5'], [10, '×10'], [20, '×20']], speed > 20 ? 20 : speed, v => speed = +v));
      const setSteps = () => { root.querySelectorAll('.steps i').forEach((s, i) => s.className = i < step ? 'ok' : i === step ? 'on' : ''); guideNext(); };
      function guideNext() {
        const tx = q('.pl-tx'), why = q('.pl-why'); if (!tx) return; let el = null, t = '';
        if (step === 0) { tx.innerHTML = 'Жүктемені таңда → <b>«Тәжірибені бастау»</b>.'; el = q('.go'); }
        else if (step === 1) { tx.innerHTML = 'Датчик пульсті жазып жатыр — графикті бақыла.'; t = 'Өлшеу біткенше күт (жылдамдықты ×20 қоюға болады)'; }
        else if (step === 2) { tx.innerHTML = 'Кестеден тыныштық, максимум және қалпына келуді тап.'; const e = [...root.querySelectorAll('.pulse-in input')].find(i => !i.value); el = e || q('.chk'); t = e ? 'Үш өрісті толтыр, сосын «Тексеру»' : ''; }
        else tx.innerHTML = 'Дайын! Тағы бір жүктемені де сынап көр.';
        if (why) why.textContent = t; if (BS.goHi) BS.goHi(side, el);
      }

      /* ---------- 3D scene ---------- */
      st = K3.stage(q('.p3'), { cam: [3.4, 2.3, 4.6], target: [.3, 1.0, 0], fov: 40, ground: { color: 0xdfe8ee, size: 30 }, orbit: { minDist: 2.5, maxDist: 10, maxPolar: 1.45 }, shadowSize: 5 });
      const room = new T.Group(); st.scene.add(room);
      const mat = K3.mesh(K3.rb(3.2, .03, 2.4, .015), K3.mat(0x2b5f8a, { roughness: .7, clearcoat: 0 }), .4, .015, 0, room);
      // treadmill
      const tm = new T.Group(); tm.position.set(0, 0, 0); room.add(tm);
      const dark = K3.mat(0x1c2633, { roughness: .35, clearcoat: .6 }), body = K3.mat(0xe9eef3, { clearcoat: 1, roughness: .2 }), acc = K3.mat(0xe0458b, { clearcoat: 1 });
      K3.mesh(K3.rb(.95, .16, 2.0, .06), body, 0, .1, 0, tm);
      const beltTex = K3.canvasTex(64, 256, (x, w, h) => { x.fillStyle = '#1b222b'; x.fillRect(0, 0, w, h); x.fillStyle = '#26303c'; for (let i = 0; i < 16; i++) x.fillRect(0, i * 16, w, 3); });
      beltTex.wrapS = beltTex.wrapT = T.RepeatWrapping; beltTex.repeat.set(1, 3);
      K3.mesh(new T.BoxGeometry(.7, .02, 1.8), new T.MeshStandardMaterial({ map: beltTex, roughness: .85 }), 0, .19, 0, tm);
      [-.44, .44].forEach(x => { K3.mesh(new T.BoxGeometry(.06, .05, 1.9), acc, x, .2, 0, tm); const up = K3.mesh(new T.CylinderGeometry(.03, .03, 1.1, 16), K3.metal(), x, .72, -.88, tm); up.rotation.x = .18; const hr2 = K3.mesh(new T.CylinderGeometry(.025, .025, .5, 16), dark, x, 1.18, -.68, tm); hr2.rotation.x = Math.PI / 2; });
      const cons = K3.mesh(K3.rb(.9, .32, .1, .04), dark, 0, 1.32, -1.0, tm); cons.rotation.x = -.5;
      const conTex = K3.canvasTex(256, 96, (x, w, h) => { x.fillStyle = '#0b1a26'; x.fillRect(0, 0, w, h); }); const conScr = K3.mesh(new T.PlaneGeometry(.6, .2), new T.MeshBasicMaterial({ map: conTex }), 0, 1.335, -.94, tm); conScr.rotation.x = -.5;
      // desk + laptop
      const desk = new T.Group(); desk.position.set(1.65, 0, -.3); desk.rotation.y = .35; room.add(desk);
      K3.mesh(K3.rb(1.2, .05, .7, .02), K3.mat(0xf6f1e9, { clearcoat: .6 }), 0, .76, 0, desk);
      [[-.55, -.3], [.55, -.3], [-.55, .3], [.55, .3]].forEach(p => K3.mesh(new T.CylinderGeometry(.025, .025, .75, 12), K3.metal(), p[0], .38, p[1], desk));
      K3.mesh(K3.rb(.56, .02, .38, .01), K3.metal(0xb8c2cc), 0, .8, .05, desk);
      const lid = new T.Group(); lid.position.set(0, .81, -.14); lid.rotation.x = -.22; lid.scale.setScalar(1.35); desk.add(lid);
      K3.mesh(K3.rb(.56, .37, .015, .01), K3.metal(0xb8c2cc), 0, .185, 0, lid);
      const ecgC = document.createElement('canvas'); ecgC.width = 512; ecgC.height = 330; const ex = ecgC.getContext('2d'); const ecgTex = new T.CanvasTexture(ecgC); ecgTex.encoding = T.sRGBEncoding;
      K3.mesh(new T.PlaneGeometry(.52, .335), new T.MeshBasicMaterial({ map: ecgTex, toneMapped: false }), 0, .185, .021, lid);
      const sensor = K3.mesh(K3.rb(.07, .045, .02, .008), acc, .35, .82, .1, desk);
      // laptop-side port, cable updated each frame
      const cableMat = K3.mat(0x22303e, { roughness: .5 }); let cable = null;
      const ecgBuf = new Array(240).fill(0); let beatPh = 0;
      function ecgShape(p) { const g = (c, w, a) => a * Math.exp(-((p - c) ** 2) / (2 * w * w)); return g(.12, .025, .12) - g(.27, .008, .15) + g(.3, .01, 1) - g(.33, .01, .28) + g(.58, .05, .3); }
      function drawEcg() {
        const W = 512, H = 330; ex.fillStyle = '#07141f'; ex.fillRect(0, 0, W, H);
        ex.strokeStyle = 'rgba(46,200,140,.12)'; ex.lineWidth = 1; for (let x = 0; x < W; x += 24) { ex.beginPath(); ex.moveTo(x, 50); ex.lineTo(x, H); ex.stroke(); } for (let y = 50; y < H; y += 24) { ex.beginPath(); ex.moveTo(0, y); ex.lineTo(W, y); ex.stroke(); }
        ex.fillStyle = '#7fe0b0'; ex.font = '600 20px Inter,sans-serif'; ex.fillText('BioSensor · ЭКГ / ЖСЖ', 14, 32);
        ex.fillStyle = '#ff6fa8'; ex.font = '700 46px Unbounded,Inter,sans-serif'; ex.textAlign = 'right'; ex.fillText(hr ? Math.round(hr) : '--', W - 70, 40); ex.font = '600 15px Inter'; ex.fillText('соқ/мин', W - 10, 38); ex.textAlign = 'left';
        ex.strokeStyle = '#3ef0a0'; ex.lineWidth = 3; ex.shadowColor = '#3ef0a0'; ex.shadowBlur = 8; ex.beginPath();
        ecgBuf.forEach((v, i) => { const x = i / (ecgBuf.length - 1) * W, y = 210 - v * 120; i ? ex.lineTo(x, y) : ex.moveTo(x, y); }); ex.stroke(); ex.shadowBlur = 0;
        ex.fillStyle = 'rgba(255,255,255,.6)'; ex.font = '500 15px Inter'; ex.fillText(phaseName() + '  ·  t = ' + Math.round(simT) + ' с', 14, H - 14);
        ecgTex.needsUpdate = true;
      }
      function drawConsole() { const x = conTex.image.getContext('2d'); x.fillStyle = '#0b1a26'; x.fillRect(0, 0, 256, 96); x.fillStyle = '#4fd6e3'; x.font = '700 30px Inter'; const sp = act === 'run' ? '9.0' : act === 'walk' ? '5.0' : '0.0'; x.fillText((inLoad() && (act === 'run' || act === 'walk') ? sp : '0.0') + ' км/сағ', 18, 42); x.fillStyle = '#ff7fb2'; x.font = '600 22px Inter'; x.fillText('♥ ' + (hr ? Math.round(hr) : '--'), 18, 80); conTex.needsUpdate = true; }
      // people
      let pStand = null, pWalk = null;
      K3.loadChars().then(() => {
        if (!alive) return;
        pStand = K3.person({ gender: 'boy', coat: false, shirt: '#2563eb', legs: '#1f2937', pose: 'stand', height: 1.62 });
        pWalk = K3.person({ gender: 'boy', coat: false, shirt: '#2563eb', legs: '#1f2937', pose: 'walk', height: 1.62 });
        [pStand, pWalk].forEach(p => { p.g.position.set(0, .2, .1); p.g.rotation.y = Math.PI; room.add(p.g); });
        pWalk.g.visible = false;
        [pStand, pWalk].forEach(p => { const ch = p.bones.Chest || p.bones.Torso; if (!ch) return; const ws = new T.Vector3(); ch.getWorldScale(ws); const strap = new T.Mesh(new T.TorusGeometry(.15, .018, 10, 40), K3.mat(0x1c2633)); strap.rotation.x = Math.PI / 2; strap.scale.setScalar(1 / ws.x); strap.scale.y *= .8; ch.add(strap); const pod = new T.Mesh(K3.rb(.07, .04, .025, .01), acc); pod.position.set(0, 0, .16 / ws.x); pod.scale.setScalar(1 / ws.x); ch.add(pod); p.pod = pod; });
      });

      /* ---------- physiology model ---------- */
      const maxHR = () => 220 - age;
      const phaseName = () => !running && !simT ? 'Дайын' : simT < REST ? 'Тыныштық' : simT < REST + loadDur ? 'Жүктеме: ' + ACT[act][0] : simT < REST + loadDur + RECOV ? 'Қалпына келу' : 'Аяқталды';
      const inLoad = () => running && simT >= REST && simT < REST + loadDur;
      function target() { if (!inLoad()) return rest0; const add = ACT[act][1] * (1 + (16 - age) * .02); return Math.min(rest0 + add, maxHR() * .93); }
      let noiseT = 0, nextRec = 0;
      function simStep(dt) {
        const tg = target(); const tau = tg > hr ? 22 : (simT > REST + loadDur ? 48 + (act === 'run' ? 20 : 0) : 30); hr += (tg - hr) * (1 - Math.exp(-dt / tau));
        noiseT += dt; simT += dt;
        if (simT >= nextRec) { const v = Math.round(hr + (Math.random() - .5) * 3); rec.push([Math.round(nextRec), v]); nextRec += every; drawTable(); }
        if (Math.floor(simT) % 2 === 0) live.push([simT, hr]);
        if (simT >= REST + loadDur + RECOV) finishRun();
      }
      function phaseBar() {
        const tot = REST + loadDur + RECOV; q('.pulse-ph').innerHTML = `<i style="width:${REST / tot * 100}%;background:#9fd8e0"></i><i style="width:${loadDur / tot * 100}%;background:#ff7fb2"></i><i style="width:${RECOV / tot * 100}%;background:#9be3b4"></i>`;
      }
      function drawChart() {
        const ser = runs.map((r, i) => ({ data: r.rec, color: ['#94a3b8', '#a78bfa', '#fbbf24'][i % 3], label: ACT[r.act][0].split(' ')[0], dash: true, width: 1.5 }));
        ser.push({ data: rec, color: '#e0458b', label: 'Қазір', dots: true, fill: true });
        BS.chart(q('.pc'), { series: ser, xMax: REST + loadDur + RECOV, yMin: 50, yMax: 200, xLabel: 'уақыт, с', yLabel: 'соқ/мин', bands: [{ from: 60, to: 90, color: 'rgba(34,163,90,.08)' }], marks: [{ x: REST, label: 'жүктеме' }, { x: REST + loadDur, label: 'демалыс' }] });
      }
      function drawTable() {
        q('.pulse-tbl').innerHTML = `<table><tr><th>t, с</th><th>Пульс</th><th>Кезең</th></tr>${rec.map(r => `<tr><td>${r[0]}</td><td><b>${r[1]}</b></td><td class="mute">${r[0] < REST ? 'тыныштық' : r[0] < REST + loadDur ? 'жүктеме' : 'қалпына келу'}</td></tr>`).join('')}</table>`;
        const t = q('.pulse-tbl'); t.scrollTop = t.scrollHeight;
      }
      function start() {
        if (running) return; if (rec.length) runs.push({ act: runs.length ? act : act, rec: rec.slice() }); runs = runs.slice(-3);
        rec = []; live = []; simT = 0; nextRec = 0; hr = rest0 + (Math.random() - .5) * 2; running = true; checked = false; step = 1; setSteps(); phaseBar();
        q('.go').disabled = true; q('.calc').style.display = 'none'; q('.res').innerHTML = ''; BS.guide && BS.guide.say('pulse_s1');
      }
      function finishRun() { running = false; q('.go').disabled = false; q('.go').innerHTML = I('refresh') + ' Тағы бір тәжірибе'; step = 2; setSteps(); q('.calc').style.display = ''; drawChart(); BS.guide && BS.guide.say('pulse_s2'); }
      q('.go').onclick = start;

      function truth() {
        const r0 = rec.filter(r => r[0] < REST); const restAvg = r0.reduce((a, b) => a + b[1], 0) / Math.max(1, r0.length);
        const mx = Math.max(...rec.map(r => r[1])); const end = REST + loadDur;
        const back = rec.find(r => r[0] > end && r[1] <= restAvg + 5); const recov = act === 'rest' ? 0 : back ? back[0] - end : RECOV;
        return { restAvg, mx, recov };
      }
      root.querySelectorAll('.pulse-in input').forEach(i => i.addEventListener('input', () => { if (step === 2) guideNext(); }));
      q('.chk').onclick = () => {
        const tr = truth(); const v = [+q('.iRest').value, +q('.iMax').value, +q('.iRec').value];
        const ok = [Math.abs(v[0] - tr.restAvg) <= 3, Math.abs(v[1] - tr.mx) <= 2, Math.abs(v[2] - tr.recov) <= every];
        const pct = Math.round(tr.mx / maxHR() * 100); const zone = pct < 60 ? 'жеңіл' : pct < 75 ? 'орташа (аэробты)' : pct < 90 ? 'жоғары' : 'максимал';
        const restNorm = tr.restAvg < 60 ? 'төмен (спортшыларда кездеседі)' : tr.restAvg <= 90 ? 'жасөспірім нормасында (60–90)' : 'нормадан жоғары';
        q('.res').innerHTML = `<div class="note ${ok.every(Boolean) ? 'ok' : 'warn'}" style="margin-top:10px">
          ${['Тыныштық пульсі', 'Максимал пульс', 'Қалпына келу'].map((n, i) => `${ok[i] ? '✓' : '✗'} ${n}: сіз — <b>${v[i] || '—'}</b>, дерек бойынша — <b>${i === 0 ? tr.restAvg.toFixed(1) : i === 1 ? tr.mx : tr.recov + ' с'}</b>`).join('<br>')}
          <hr style="border:0;border-top:1px solid #dce6ee"><b>Норма:</b> тыныштық пульсі ${restNorm}. Есептік максимум 220 − ${age} = <b>${maxHR()}</b>; жүктеме ${pct}% → <b>${zone}</b> аймақ. ${tr.recov <= 60 ? 'Жылдам қалпына келу — жақсы дайындық белгісі.' : 'Қалпына келу баяу — жүйелі аэробты жаттығу ұсынылады.'}</div>`;
        if (!checked) {
          checked = true; const score = Math.round(ok.filter(Boolean).length / 3 * 90 + (act !== 'rest' ? 10 : 0)); step = 3; setSteps();
          BS.labDone(side, 'pulse', score, `${ACT[act][0]}: max ${tr.mx} соқ/мин (${pct}%), қалпына келу ${tr.recov} с. Дұрыс есептелді: ${ok.filter(Boolean).length}/3.`);
        }
      };

      // rotate a bone about the character's own left-right axis (independent of the rig's local axes)
      const _q = new T.Quaternion(), _q2 = new T.Quaternion(), _ax = new T.Vector3();
      function bendW(P, name, ang) { const bn = P.bones[name]; if (!bn) return; bn.parent.updateMatrixWorld(true); bn.getWorldQuaternion(_q); P.g.getWorldQuaternion(_q2); _ax.set(1, 0, 0).applyQuaternion(_q2).applyQuaternion(_q.invert()).normalize(); bn.quaternion.multiply(_q2.setFromAxisAngle(_ax, ang)); bn.updateMatrixWorld(true); }
      /* ---------- squat: every frame starts from the rest pose (no accumulation), feet stay on the belt ---------- */
      const SQB = ['UpperLegL', 'UpperLegR', 'LowerLegL', 'LowerLegR', 'Torso', 'Chest', 'UpperArmL', 'UpperArmR', 'LowerArmL', 'LowerArmR'];
      let sqRest = null, footY0 = null, forceS = null; const _fw = new T.Vector3();
      function squatPose(dt) {
        const P = pStand; if (!P) return;
        if (!sqRest) { sqRest = {}; SQB.forEach(n => { if (P.bones[n]) sqRest[n] = P.bones[n].quaternion.clone(); }); ['FootL', 'FootR'].forEach(n => { if (P.bones[n]) sqRest[n] = P.bones[n].position.clone(); }); }
        Object.keys(sqRest).forEach(n => { const b = P.bones[n]; if (n.startsWith('Foot')) b.position.copy(sqRest[n]); else b.quaternion.copy(sqRest[n]); });
        P.update(dt);
        const on = forceS != null || (inLoad() && act === 'squat');
        if (on && forceS == null) squatPh += dt * 2.1;
        const s = forceS != null ? forceS : on ? (1 - Math.cos(squatPh)) / 2 : 0;
        P.g.position.y = .2; P.g.updateMatrixWorld(true);
        const inner = P.g.children[0];
        if (footY0 == null) { const e = inner.getObjectByName('LowerLegL_end'); if (e) { e.getWorldPosition(_fw); footY0 = _fw.y; } }
        if (s < .001) return;
        // signs measured on the rig: thigh −, knee +, torso +, arms − (about the character's left-right axis)
        bendW(P, 'UpperLegL', -1.4 * s); bendW(P, 'UpperLegR', -1.4 * s); bendW(P, 'LowerLegL', 2.0 * s); bendW(P, 'LowerLegR', 2.0 * s);
        bendW(P, 'Torso', .45 * s); bendW(P, 'UpperArmL', -1.3 * s); bendW(P, 'UpperArmR', -1.3 * s);
        inner.updateMatrixWorld(true);
        ['L', 'R'].forEach(sd => { const e = inner.getObjectByName('LowerLeg' + sd + '_end'), f = P.bones['Foot' + sd]; if (!e || !f) return; e.getWorldPosition(_fw); f.parent.worldToLocal(_fw); f.position.copy(_fw); });
        const e = inner.getObjectByName('LowerLegL_end'); if (e && footY0 != null) { inner.updateMatrixWorld(true); e.getWorldPosition(_fw); P.g.position.y = .2 + (footY0 - _fw.y); P.g.updateMatrixWorld(true); }
      }
      /* ---------- frame ---------- */
      let ecgAcc = 0, squatPh = 0;
      st.onFrame((dt, t) => {
        if (running) { const sdt = dt * speed; const n = Math.ceil(sdt / 1); for (let i = 0; i < n; i++) simStep(sdt / n); q('.ttxt').textContent = Math.round(simT) + ' с'; if (Math.random() < .2) drawChart(); }
        const b = hr || rest0; beatPh += dt * b / 60; ecgAcc += dt;
        while (ecgAcc > 1 / 60) { ecgAcc -= 1 / 60; ecgBuf.shift(); ecgBuf.push(running ? ecgShape(beatPh % 1) + (Math.random() - .5) * .03 : (Math.random() - .5) * .02); beatPh += 0; }
        if (Math.floor(t * 20) !== Math.floor((t - dt) * 20)) { drawEcg(); drawConsole(); q('.hudBpm').textContent = running || hr ? Math.round(hr) : '--'; q('.hudPh').textContent = phaseName(); }
        const moving = inLoad() && (act === 'walk' || act === 'run');
        beltTex.offset.y += moving ? dt * (act === 'run' ? 2.4 : 1.3) : 0;
        if (pStand && pWalk) {
          pWalk.g.visible = moving; pStand.g.visible = !moving;
          pWalk.mixer.timeScale = act === 'run' ? 1.9 : 1; pWalk.update(dt);
          squatPose(dt);
          // cable from chest pod to the laptop sensor dock
          const p = (pWalk.g.visible ? pWalk : pStand).pod;
          if (p && Math.floor(t * 30) !== Math.floor((t - dt) * 30)) {
            const a = new T.Vector3(); p.getWorldPosition(a); const bpos = new T.Vector3(); sensor.getWorldPosition(bpos);
            const mid = a.clone().lerp(bpos, .5); mid.y = Math.min(a.y, bpos.y) - .35;
            const geo = new T.TubeGeometry(new T.CatmullRomCurve3([a, a.clone().add(new T.Vector3(.15, -.25, .1)), mid, bpos.clone().add(new T.Vector3(0, -.05, .1)), bpos]), 40, .008, 6);
            if (cable) { cable.geometry.dispose(); cable.geometry = geo; } else { cable = new T.Mesh(geo, cableMat); st.scene.add(cable); }
          }
        }
      });
      drawEcg(); drawConsole(); phaseBar(); drawChart(); drawTable();
      guideNext();
      window.__pulse = { sq: v => { squatPh = v; return v; }, pose: v => { forceS = v; return v; }, run: (a) => { if (a) { act = a; sAct.set(a); } start(); return 'run'; }, ff: s => { const n = Math.ceil(s); for (let i = 0; i < n; i++) if (running) simStep(1); drawChart(); return Math.round(hr); }, fill: () => { const tr = truth(); q('.iRest').value = tr.restAvg.toFixed(0); q('.iMax').value = tr.mx; q('.iRec').value = tr.recov; q('.chk').click(); return JSON.stringify(tr); }, mid: () => { start(); for (let i = 0; i < 100; i++) simStep(1); drawChart(); return Math.round(hr); } };
    },
    unmount() { alive = false; if (st) { st.dispose(); st = null; } cleanup.forEach(f => f()); cleanup = []; delete window.__pulse; }
  });
})();
