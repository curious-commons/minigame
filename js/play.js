// 톡톡 오락실 — 참가자 화면 컨트롤러 (+ 미리보기 / 단독 테스트 지원)
(function () {
  const A = window.ARCADE;
  const db = A.db;
  const G = A.GAMES;
  const $ = (id) => document.getElementById(id);

  const qs = new URLSearchParams(location.search);
  const show = (id) => document.querySelectorAll('.scr').forEach((s) => s.classList.toggle('on', s.id === id));

  document.addEventListener('gesturestart', (e) => e.preventDefault());
  document.addEventListener('dblclick', (e) => e.preventDefault());

  // ---------- 1) 진행 화면 미리보기(?preview=ID) 또는 단독 테스트(?test=ID) ----------
  const previewId = qs.get('preview');
  const testId = qs.get('test');
  if (previewId || testId) {
    runLocalMode(previewId || testId, !!previewId);
    return;
  }

  function runLocalMode(gameId, isAutoPreview) {
    const g = G[gameId];
    const implFn = A.IMPL[gameId];
    if (!g || !implFn) {
      $('errWhy').textContent = '존재하지 않는 게임 ID입니다: ' + gameId;
      show('v-err');
      return;
    }
    if (isAutoPreview) { A.muted = true; }
    $('myTag').style.display = '';
    $('myTag').textContent = isAutoPreview ? '미리보기' : '단독 체험';

    const durMs = (+qs.get('d')) || (g.dur * 1000);
    const waitMs = qs.has('s') ? (+qs.get('s')) : (isAutoPreview ? 0 : 2500);
    const round = (+qs.get('round')) || 1;
    const startAt = Date.now() + waitMs;
    const endAt = startAt + durMs;

    const area = $('gameArea');
    area.innerHTML = '';
    show('v-game');
    $('cdGame').textContent = `${g.emoji} ${g.name}`;

    let latestVal = 0;
    const impl = implFn(area, { set(v) { latestVal = v; } }, round, startAt);
    let started = false, ended = false, raf = null;

    const loop = () => {
      const now = Date.now();
      if (now < startAt) {
        $('cdp').classList.add('on');
        $('cdNum').textContent = Math.ceil((startAt - now) / 1000);
      } else if (now < endAt) {
        if (!started) {
          started = true;
          $('cdp').classList.remove('on');
          impl.start(now);
        }
        impl.tick && impl.tick(now);
        $('gBar').style.width = Math.max(0, ((endAt - now) / durMs) * 100) + '%';
      } else {
        if (!ended) {
          ended = true;
          impl.finish && impl.finish();
          $('myRec').textContent = impl.record ? impl.record() : A.formatVal(gameId, latestVal);
          $('doneSub').textContent = isAutoPreview ? '라운드 종료' : '체험이 끝났어요!';
          $('btnRetryTest').style.display = isAutoPreview ? 'none' : '';
          $('btnRetryTest').onclick = () => location.reload();
          show('v-done');
        }
        return;
      }
      raf = requestAnimationFrame(loop);
    };
    loop();

    // 호스트 미리보기 화면에서 살짝 움직여 보이도록 간단한 자동 시뮬레이션
    if (isAutoPreview) {
      setInterval(() => {
        if (!started || ended) return;
        const btns = [...area.querySelectorAll('button')].filter((b) => b.offsetParent !== null && !b.classList.contains('done'));
        if (btns.length && Math.random() < 0.45) {
          const b = A.H.pick(btns);
          b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));
          b.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, cancelable: true }));
        }
      }, 280);
    }
  }

  // ---------- 2) 실제 방 접속 모드 (?r=CODE) ----------
  const fail = (msg) => { $('errWhy').innerHTML = msg; show('v-err'); };
  $('btnManualJoin').onclick = () => {
    const c = ($('manualCode').value || '').trim();
    if (c) location.search = '?r=' + encodeURIComponent(c);
  };

  const code = qs.get('r');
  if (!code) {
    fail('진행 화면의 QR 코드를 스캔하거나 아래에 4자리 방 코드를 입력하세요.');
    return;
  }

  A.onError = (e) => fail('⚠️ ' + A.esc(A.errText(e)));

  const R = A.DB_PREFIX + '/' + code;
  const store = A.isDemo ? sessionStorage : localStorage;
  let pid = store.getItem('toktok-pid');
  if (!pid) {
    pid = 'p' + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
    store.setItem('toktok-pid', pid);
  }

  const TKEY = 'toktok-team-' + code;
  const NKEY = 'toktok-name-' + code;
  const KKEY = 'toktok-nick-' + code;

  let myTeam = store.getItem(TKEY);
  myTeam = myTeam === null ? null : +myTeam;
  let myName = store.getItem(NKEY) || null;
  let myNick = store.getItem(KKEY) || '';
  let myWant = null, myWantT = 0, joinT = 0;

  let config = null;
  let state = { phase: 'lobby', round: 0 };
  let results = {};
  let curRun = null;
  let doneRound = null;
  const lastRecord = {};
  const seenBonus = new Set();
  let bonusReady = false;
  let motionOK = typeof DeviceMotionEvent === 'undefined' || typeof DeviceMotionEvent.requestPermission !== 'function';

  const N = () => (config && config.teams) || 6;
  const isSolo = () => A.isSolo(config);
  const isJoined = () => (isSolo() ? !!myName : myTeam != null);
  const capOn = () => !isSolo() && (state.cap || 0) > 0;
  const mySel = () => (state.sel && state.sel.r === state.round && state.sel.p && state.sel.p[pid]) || null;
  const canPlay = () => !capOn() || !!mySel();

  function teamSelCount() {
    const p = (state.sel && state.sel.r === state.round && state.sel.p) || {};
    return Object.values(p).filter((x) => x.t === myTeam).length;
  }

  function register() {
    if (!config || !isJoined()) return;
    const payload = isSolo()
      ? { name: myName, t: joinT || (joinT = db.now()) }
      : Object.assign(
          { team: myTeam, t: joinT || (joinT = db.now()) },
          myWant === state.round ? { want: myWant, wt: myWantT } : {}
        );
    db.set(R + '/players/' + pid, payload);
    db.removeOnDisconnect(R + '/players/' + pid);
  }

  function setTagUI() {
    const tag = $('myTag');
    if (!isJoined()) { tag.style.display = 'none'; return; }
    const color = isSolo() ? A.pidColor(pid) : A.TEAM_COLORS[myTeam % A.TEAM_COLORS.length];
    document.documentElement.style.setProperty('--team', color);
    tag.style.display = '';
    tag.textContent = isSolo() ? myName : A.teamName(config, myTeam);
  }

  function showBonusToast(reason, pts, targetLabel) {
    const t = $('bnToast');
    t.innerHTML = `<div class="muted" style="font-size:16px;font-weight:800">${A.esc(reason)}</div>
      <div class="disp" style="font-size:26px;margin-top:4px">${A.esc(targetLabel)}</div>
      <div class="disp" style="font-size:54px;color:${pts < 0 ? '#fb7185' : 'var(--accent)'}">${pts > 0 ? '+' : ''}${pts}점</div>`;
    t.classList.add('on');
    A.H.vib(pts > 0 ? [60, 40, 120] : 240);
    clearTimeout(t._h);
    t._h = setTimeout(() => t.classList.remove('on'), 2500);
  }

  // ---------- DB 구독 ----------
  db.on(R + '/config', (v) => {
    config = v;
    if (!v) {
      fail(`방 코드 <b>${A.esc(code)}</b>를 찾을 수 없어요.<br>진행 화면이 열려 있는지, 같은 서버(Firebase/데모)인지 확인해 주세요.`);
      return;
    }
    document.querySelectorAll('.brandEl').forEach((el) => { el.innerHTML = A.brandHTML(v.title, false); });
    document.title = A.brandText(v.title);
    view();
  });

  db.on(R + '/state', (v) => {
    state = v || { phase: 'lobby', round: 0 };
    view();
  });

  db.on(R + '/results', (v) => {
    results = v || {};
    for (const k in results) {
      const r = results[k];
      if (!r || r.game !== 'bonus' || seenBonus.has(k)) continue;
      seenBonus.add(k);
      if (!bonusReady) continue;
      if (r.players && r.players[pid]) showBonusToast(r.reason, r.players[pid].pts, '나에게');
      else if (r.teams && myTeam != null && r.teams['t' + myTeam]) showBonusToast(r.reason, r.teams['t' + myTeam].pts, '우리 팀');
    }
    bonusReady = true;
    view();
  });

  db.onConnected(register);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') register();
  });

  // ---------- 참가 및 권한 버튼 ----------
  async function chooseTeam(i) {
    myTeam = i;
    store.setItem(TKEY, String(i));
    try { if (!motionOK && DeviceMotionEvent.requestPermission) motionOK = (await DeviceMotionEvent.requestPermission()) === 'granted'; } catch (e) {}
    try { if (navigator.wakeLock) await navigator.wakeLock.request('screen'); } catch (e) {}
    register();
    view();
  }

  async function submitSoloName() {
    const raw = ($('soloName').value || '').replace(/\s+/g, ' ').trim().slice(0, 10);
    if (!raw) { $('soloMsg').textContent = '닉네임을 입력해 주세요'; return; }
    myName = raw;
    store.setItem(NKEY, myName);
    try { if (navigator.wakeLock) await navigator.wakeLock.request('screen'); } catch (e) {}
    register();
    view();
  }

  $('teamGrid').onclick = (e) => {
    const b = e.target.closest('.p-tbtn');
    if (b) chooseTeam(+b.dataset.i);
  };
  $('btnSoloGo').onclick = submitSoloName;
  $('soloName').addEventListener('keydown', (e) => { if (e.key === 'Enter') submitSoloName(); });

  $('btnNickSave').onclick = () => {
    myNick = ($('nickIn').value || '').replace(/\s+/g, ' ').trim().slice(0, 10);
    if (myNick) store.setItem(KKEY, myNick);
    else store.removeItem(KKEY);
    $('nickMsg').textContent = myNick ? `✅ ${myNick} 님으로 저장되었어요` : '닉네임 없이 참여합니다';
    $('nickIn').blur();
  };

  $('btnChangeTeam').onclick = () => {
    if (isSolo()) { myName = null; store.removeItem(NKEY); }
    else { myTeam = null; store.removeItem(TKEY); myWant = null; }
    db.remove(R + '/players/' + pid);
    view();
  };

  $('btnMotion').onclick = async () => {
    try { motionOK = (await DeviceMotionEvent.requestPermission()) === 'granted'; } catch (e) {}
    try { if (window.DeviceOrientationEvent && DeviceOrientationEvent.requestPermission) await DeviceOrientationEvent.requestPermission(); } catch (e) {}
    view();
  };
  $('btnMic').onclick = async () => {
    $('btnMic').textContent = '🎤 권한 팝업에서 허용을 눌러주세요';
    try { await A.Mic.get(); $('btnMic').textContent = '✅ 마이크 준비 완료!'; setTimeout(view, 500); }
    catch (e) { $('btnMic').textContent = '😢 마이크 권한을 허용해 주세요'; }
  };

  function renderCapCard() {
    const cc = $('capCard');
    if (!capOn()) { cc.style.display = 'none'; $('rWait').style.display = ''; return; }
    $('rWait').style.display = 'none';
    cc.style.display = '';
    const cap = state.cap;
    const me = mySel();
    const k = teamSelCount();
    if (me) {
      cc.innerHTML = `<div style="font-size:20px;font-weight:900;color:var(--green)">✅ 이번 게임 선수 확정! (${me.n}번)</div>
        <div class="muted" style="margin:6px 0 12px">우리 팀 선수 ${k}/${cap}명</div>
        <button class="btn-ghost" id="capCancel" style="width:100%">다른 팀원에게 양보하기</button>`;
    } else if (myWant === state.round) {
      cc.innerHTML = `<div style="font-size:19px;font-weight:900">📣 대기 중 (${k}/${cap})</div>
        <div class="muted" style="margin:6px 0 12px">선수가 양보하면 자동으로 배정돼요</div>
        <button class="btn-ghost" id="capCancel" style="width:100%">대기 취소</button>`;
    } else {
      cc.innerHTML = `<div style="font-size:18px;font-weight:900;margin-bottom:10px">팀당 ${cap}명 대표 출전 (${k}/${cap})</div>
        <button class="btn-primary" id="capJoin" style="width:100%">🎮 이번 게임 할래요!</button>`;
    }
    const j = $('capJoin'), c = $('capCancel');
    if (j) j.onclick = () => { myWant = state.round; myWantT = db.now(); db.update(R + '/players/' + pid, { want: myWant, wt: myWantT }); view(); };
    if (c) c.onclick = () => { myWant = null; db.update(R + '/players/' + pid, { want: null, wt: null }); view(); };
  }

  // ---------- 화면 전환 ----------
  function view() {
    if (!config) return;
    if (!isSolo() && myTeam != null && myTeam >= N()) { myTeam = null; store.removeItem(TKEY); }
    setTagUI();

    const ph = state.phase;
    if (curRun && (ph !== 'playing' || curRun.round !== state.round)) curRun.stop();

    if (isSolo() && !myName) { show('v-solo'); return; }
    if (!isSolo() && myTeam == null) {
      const grid = $('teamGrid');
      grid.classList.toggle('many', N() > 12);
      grid.innerHTML = Array.from({ length: N() }, (_, i) => `
        <button class="p-tbtn" data-i="${i}">
          <span class="dot" style="background:${A.TEAM_COLORS[i % A.TEAM_COLORS.length]}"></span>
          ${A.esc(A.teamName(config, i))}
        </button>
      `).join('');
      show('v-team');
      return;
    }

    if (ph === 'lobby' || ph === 'menu') {
      $('waitTitle').textContent = isSolo() ? `${myName}님 입장 완료!` : `${A.teamName(config, myTeam)} 입장 완료!`;
      $('nickCard').style.display = isSolo() ? 'none' : '';
      if (document.activeElement !== $('nickIn')) $('nickIn').value = myNick;
      show('v-wait');
    } else if (ph === 'ready') {
      const g = G[state.game];
      if (!g) return;
      $('rEm').textContent = g.emoji;
      $('rName').textContent = g.name;
      $('rDesc').textContent = g.desc;
      $('rTip').textContent = '💡 ' + g.tip;
      $('btnMotion').style.display = g.motion && !motionOK ? '' : 'none';
      $('btnMic').style.display = g.mic && !A.Mic.ready() && canPlay() ? '' : 'none';
      renderCapCard();
      show('v-ready');
    } else if (ph === 'playing') {
      if (!canPlay() && !(curRun && curRun.round === state.round)) {
        const g = G[state.game];
        $('chMsg').textContent = `${A.teamName(config, myTeam)} 대표 선수 ${teamSelCount()}명이 출전 중이에요!`;
        $('chGame').textContent = g ? `${g.emoji} ${g.name}` : '';
        show('v-cheer');
        return;
      }
      if (doneRound === state.round) show('v-done');
      else if (!curRun || curRun.round !== state.round) curRun = startGameSession();
    } else if (ph === 'result') {
      const r = results[state.round];
      if (!r || !G[r.game]) { show('v-done'); return; }
      const g = G[r.game];
      if (r.players) {
        const me = r.players[pid];
        if (!me) { show('v-done'); return; }
        $('resGame').textContent = `${g.emoji} ${g.name} · 참가 ${r.n || 0}명`;
        $('resRank').textContent = me.rank === 1 ? '🥇 1위!' : me.rank === 2 ? '🥈 2위' : me.rank === 3 ? '🥉 3위' : me.rank + '위';
        $('resPts').textContent = `+${me.pts}점 획득`;
        $('resValLab').textContent = '내 기록';
        $('resVal').textContent = A.formatVal(r.game, me.val);
        $('resMineRow').style.display = 'none';
      } else {
        const mine = r.teams && r.teams['t' + myTeam];
        if (!mine) { show('v-done'); return; }
        $('resGame').textContent = `${g.emoji} ${g.name} 결과`;
        $('resRank').textContent = mine.rank === 1 ? '🥇 1위!' : mine.rank === 2 ? '🥈 2위' : mine.rank === 3 ? '🥉 3위' : mine.rank + '위';
        $('resPts').innerHTML = `+${mine.pts}점 획득` +
          (r.mvp && r.mvp.pid === pid ? '<br><span style="color:var(--accent)">🏅 이번 판 MVP는 나!</span>' : '');
        $('resValLab').textContent = '우리 팀 평균';
        $('resVal').textContent = mine.cnt ? A.formatVal(r.game, mine.val) : '-';
        $('resMineRow').style.display = '';
        $('resMine').textContent = lastRecord[state.round] || '-';
      }
      show('v-result');
    } else if (ph === 'final') {
      const rev = state.reveal || 0;
      if (isSolo()) {
        const tot = A.soloTotals(results);
        const order = Object.keys(tot).map((id) => ({ id, pts: tot[id].pts })).sort((a, b) => b.pts - a.pts);
        const fc = Math.min(10, order.length);
        const k = order.findIndex((o) => o.id === pid);
        const revealed = k >= 0 && (k < fc ? k >= fc - rev : rev >= fc);
        $('finEm').textContent = revealed ? (k === 0 ? '👑' : k < 3 ? '🏆' : '👏') : '🥁';
        $('finRank').textContent = revealed ? `최종 ${k + 1}위` : '두근두근...';
        $('finMsg').textContent = revealed ? `${order[k].pts}점 · 수고하셨어요!` : '큰 화면에서 순위를 발표 중입니다!';
      } else {
        const tot = A.totals(results, N());
        const order = tot.map((pts, i) => ({ pts, i })).sort((a, b) => b.pts - a.pts);
        const k = order.findIndex((o) => o.i === myTeam);
        const revealed = k >= N() - rev;
        $('finEm').textContent = revealed ? (k === 0 ? '👑' : k < 3 ? '🏆' : '👏') : '🥁';
        $('finRank').textContent = revealed ? `최종 ${k + 1}위` : '두근두근...';
        $('finMsg').textContent = revealed ? `${order[k].pts}점 · 수고하셨어요!` : '큰 화면에서 최종 순위를 발표 중입니다!';
      }
      show('v-final');
    }
  }

  // ---------- 게임 세션 실행 ----------
  function startGameSession() {
    const gameId = state.game;
    const round = state.round;
    const startAt = state.startAt;
    const endAt0 = state.endAt;
    const g = G[gameId];
    const curEnd = () => (state.round === round && state.endAt ? state.endAt : endAt0);

    const area = $('gameArea');
    area.innerHTML = '';
    show('v-game');

    if (db.now() >= curEnd()) {
      doneRound = round;
      $('myRec').textContent = '이번 판은 종료되었어요';
      show('v-done');
      return { round, stop() {} };
    }

    let val = 0, done = false, dirty = true, ended = false, started = false, raf = null;
    const scorePath = `${R}/scores/${round}/${pid}`;
    const send = () => {
      if (!dirty) return;
      dirty = false;
      const body = isSolo()
        ? { name: myName, v: val, done }
        : Object.assign({ team: myTeam, v: val, done }, myNick ? { nm: myNick } : {});
      db.set(scorePath, body);
    };
    const api = {
      set(nv, isDone) {
        if (ended) return;
        val = nv;
        if (isDone) done = true;
        dirty = true;
        if (isDone) send();
      }
    };

    const impl = A.IMPL[gameId](area, api, round, startAt);
    send();
    const syncIv = setInterval(send, 900);
    $('cdGame').textContent = `${g.emoji} ${g.name}`;
    let lastN = null;

    const loop = () => {
      const now = db.now();
      const endAt = curEnd();
      if (now < startAt) {
        const n = Math.ceil((startAt - now) / 1000);
        if (n !== lastN) { lastN = n; $('cdNum').textContent = n; A.H.vib(50); }
        $('cdp').classList.add('on');
      } else if (now < endAt) {
        if (!started) {
          started = true;
          $('cdp').classList.remove('on');
          A.H.vib(140);
          impl.start(now);
        }
        impl.tick && impl.tick(now);
        $('gBar').style.width = Math.max(0, ((endAt - now) / (endAt0 - startAt)) * 100) + '%';
      } else {
        stop();
        return;
      }
      raf = requestAnimationFrame(loop);
    };

    function stop() {
      if (ended) return;
      if (started && impl.finish) impl.finish();
      ended = true;
      doneRound = round;
      cancelAnimationFrame(raf);
      clearInterval(syncIv);
      $('cdp').classList.remove('on');
      dirty = true;
      send();
      const rec = impl.record ? impl.record() : A.formatVal(gameId, val);
      lastRecord[round] = rec;
      $('myRec').textContent = rec;
      if (state.phase === 'playing' && state.round === round) show('v-done');
      curRun = null;
      view();
    }

    loop();
    return { round, stop };
  }
})();
