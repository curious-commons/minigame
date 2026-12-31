// 톡톡 오락실 — 진행자 화면 컨트롤러
(function () {
  const A = window.ARCADE;
  const db = A.db;
  const G = A.GAMES;
  const $ = (id) => document.getElementById(id);

  if (A.isDemo) {
    $('demoBadge').style.display = '';
    $('connChip').textContent = '🟡 로컬 데모 (같은 브라우저 탭 연동)';
  } else {
    db.onConnection((ok) => {
      $('connChip').textContent = ok ? '🟢 Firebase 연결됨' : '🔴 연결 끊김';
    });
  }
  A.onError = (e) => showToast('⚠️ 서버 오류', A.errText(e), '');

  const genCode = () => String(Math.floor(1000 + Math.random() * 9000));
  const genKey = () => Math.random().toString(36).slice(2, 8) + Math.random().toString(36).slice(2, 8);

  let code = localStorage.getItem('toktok-arcade-room') || genCode();
  localStorage.setItem('toktok-arcade-room', code);
  let R = A.DB_PREFIX + '/' + code;
  let rkey = genKey();
  let playURL = '';
  let remoteURL = '';

  let config = { teams: 6, mode: 'team', names: {}, title: '' };
  let state = { phase: 'lobby', round: 0 };
  let players = {};
  let results = {};
  let liveScores = {};

  let activeCat = 'all';
  let searchQ = '';
  let menuSel = 0;
  let spinning = false;
  let activeOv = null;
  let liveView = localStorage.getItem('toktok-live-view') || 'team'; // 'team' | 'indiv'
  let prefCap = 0;
  let prefDur = null;
  let liveUnsub = null;
  let liveRound = null;
  let playTickIv = null;
  let finishTo = null;
  let unsubs = [];
  const handledCmds = new Set();

  // ---------- 사회자 패스워드 게이트 ('minigameGo') ----------
  const HOST_PWD = 'minigameGo';
  const AUTH_KEY = 'toktok-host-auth-ok';
  let unlocked = sessionStorage.getItem(AUTH_KEY) === '1';
  if (unlocked) $('hostAuthGate').classList.remove('on');
  $('hostAuthForm').onsubmit = (e) => {
    e.preventDefault();
    const entered = ($('hostPwdIn').value || '').trim();
    if (entered === HOST_PWD) {
      unlocked = true;
      sessionStorage.setItem(AUTH_KEY, '1');
      $('hostAuthGate').classList.remove('on');
      A.unlockAudio();
      A.beep(784, 90, 0.12);
      setTimeout(() => A.beep(1046.5, 140, 0.12), 95);
    } else {
      $('hostAuthMsg').textContent = '❌ 패스워드가 올바르지 않습니다.';
      $('hostPwdIn').value = '';
      $('hostPwdIn').classList.remove('shake');
      void $('hostPwdIn').offsetWidth;
      $('hostPwdIn').classList.add('shake');
      $('hostPwdIn').focus();
    }
  };
  document.addEventListener('pointerdown', () => A.unlockAudio(), { once: true });

  // 보너스 기본 선택
  const BONUS_REASONS = ['응원상 📣', '매너상 💖', '깜짝 퀴즈 🎯', '팀워크상 🤝', '벌점 ⚠️'];
  const BONUS_PTS = [50, 30, 20, 10, -10, -20];
  let selBnReason = BONUS_REASONS[0];
  let selBnPts = 20;

  const N = () => (config && config.teams) || 6;
  const isSolo = () => A.isSolo(config);
  const tName = (i) => A.teamName(config, i);
  const tColor = (i) => A.TEAM_COLORS[i % A.TEAM_COLORS.length];
  const nameMap = {};
  const pName = (pid) => (players[pid] && players[pid].name) || nameMap[pid] || '참가자';

  function gameRounds() {
    return Object.keys(results).filter((k) => results[k] && results[k].game && results[k].game !== 'bonus');
  }

  function standings() {
    if (!isSolo()) {
      const tot = A.totals(results, N());
      return tot.map((pts, i) => ({ id: i, pts, name: tName(i), color: tColor(i) }))
        .sort((a, b) => b.pts - a.pts || a.id - b.id);
    }
    const tot = A.soloTotals(results);
    for (const pid in tot) if (tot[pid].name) nameMap[pid] = tot[pid].name;
    for (const pid in players) if (players[pid] && players[pid].name && !tot[pid]) tot[pid] = { pts: 0, name: players[pid].name };
    return Object.keys(tot)
      .map((pid) => ({ id: pid, pts: tot[pid].pts, name: pName(pid), color: A.pidColor(pid) }))
      .sort((a, b) => b.pts - a.pts || a.name.localeCompare(b.name));
  }

  function showToast(top, main, sub) {
    const t = $('toast');
    t.innerHTML = `<div class="muted" style="font-size:18px;font-weight:800">${A.esc(top)}</div>
      <div class="disp" style="font-size:48px;color:var(--accent);margin-top:4px">${A.esc(main)}</div>
      ${sub ? `<div style="font-size:20px;font-weight:800;margin-top:4px">${A.esc(sub)}</div>` : ''}`;
    t.classList.add('on');
    clearTimeout(t._h);
    t._h = setTimeout(() => t.classList.remove('on'), 2400);
  }

  function applyBrand() {
    const t = (config && config.title) || '';
    $('brandTop').innerHTML = A.brandHTML(t, false);
    $('brandBig').innerHTML = A.brandHTML(t, true);
    document.title = A.brandText(t) + ' · 진행 화면';
  }

  function drawQR(containerId, text, size) {
    const el = $(containerId);
    el.innerHTML = '';
    try {
      new QRCode(el, {
        text, width: size, height: size,
        colorDark: '#0b1026', colorLight: '#ffffff',
        correctLevel: QRCode.CorrectLevel.M
      });
    } catch (e) {
      el.textContent = text;
    }
  }

  function setupUrls() {
    const base = location.href.split('?')[0].replace(/\/index\.html$/i, '/');
    const dir = base.endsWith('/') ? base : base.replace(/\/[^/]*$/, '/');
    playURL = dir + 'play.html?r=' + code;
    remoteURL = dir + 'remote.html?r=' + code + '&k=' + rkey;
    $('codeTxt').textContent = code;
    $('ovCode').textContent = code;
    $('urlTxt').textContent = playURL;
    $('ovUrl').textContent = playURL;
    drawQR('qrMain', playURL, 260);
    drawQR('qrBig', playURL, 360);
    drawQR('qrRemote', remoteURL, 320);
  }

  function setState(patch) {
    const next = Object.assign({}, state, patch);
    for (const k in next) {
      if (next[k] === undefined) delete next[k];
    }
    state = next;
    render();
    return db.set(R + '/state', state);
  }

  // ---------- 방 초기화 & 구독 ----------
  async function initRoom(forceNew, customTitle) {
    unsubs.forEach((fn) => fn && fn());
    unsubs = [];
    if (liveUnsub) { liveUnsub(); liveUnsub = null; }
    clearInterval(playTickIv);
    clearTimeout(finishTo);

    if (forceNew) {
      code = genCode();
      localStorage.setItem('toktok-arcade-room', code);
      R = A.DB_PREFIX + '/' + code;
      rkey = genKey();
      config = { teams: 6, mode: 'team', names: {}, title: customTitle || '' };
      state = { phase: 'lobby', round: 0 };
      players = {}; results = {}; liveScores = {};
    }

    const existingCfg = await db.get(R + '/config');
    if (!existingCfg || forceNew) {
      await db.set(R + '/config', Object.assign({ created: db.now() }, config));
      await db.set(R + '/state', state);
      await db.set(R + '/rk', rkey);
    } else {
      config = Object.assign({ teams: 6, mode: 'team', names: {}, title: '' }, existingCfg);
      const exRk = await db.get(R + '/rk');
      if (exRk) rkey = exRk;
      else await db.set(R + '/rk', rkey);
    }

    setupUrls();
    applyBrand();

    unsubs.push(db.on(R + '/config', (v) => {
      if (!v) return;
      config = Object.assign({ teams: 6, mode: 'team', names: {}, title: '' }, v);
      applyBrand();
      render();
    }));
    unsubs.push(db.on(R + '/state', (v) => {
      state = v || { phase: 'lobby', round: 0 };
      syncPlayTimers();
      render();
    }));
    unsubs.push(db.on(R + '/players', (v) => {
      players = v || {};
      if (state.phase === 'ready' && (state.cap || 0) > 0) assignCapPlayers();
      render();
    }));
    unsubs.push(db.on(R + '/results', (v) => {
      results = v || {};
      render();
    }));
    unsubs.push(db.on(R + '/cmds', (v) => {
      if (!v) return;
      for (const id in v) {
        const c = v[id];
        db.remove(R + '/cmds/' + id).catch(() => {});
        if (handledCmds.has(id)) continue;
        handledCmds.add(id);
        if (!c || c.k !== rkey) continue;
        $('remoteStatus').textContent = '✅ 리모컨 연결됨';
        $('btnRemote').textContent = '🎮 리모컨 ✅';
        handleRemoteCmd(c.a, c.d);
      }
    }));
  }

  // 팀당 선수 인원 제한 자동 선착순 배정
  function computeCapSel(cap) {
    if (isSolo() || cap <= 0 || state.phase !== 'ready') return null;
    const round = state.round;
    const kicked = (state.kick && state.kick.r === round && state.kick.p) || {};
    const byTeam = {};
    for (const pid in players) {
      const p = players[pid];
      if (!p || p.team == null || p.want !== round || kicked[pid]) continue;
      (byTeam[p.team] = byTeam[p.team] || []).push({ pid, t: p.wt || p.t || 0, team: p.team });
    }
    const selMap = {};
    for (const t in byTeam) {
      byTeam[t].sort((a, b) => a.t - b.t).slice(0, cap).forEach((item, idx) => {
        selMap[item.pid] = { t: item.team, n: idx + 1 };
      });
    }
    return Object.keys(selMap).length ? { r: round, p: selMap } : null;
  }

  function assignCapPlayers() {
    const cap = state.cap || 0;
    if (isSolo() || cap <= 0 || state.phase !== 'ready') return;
    const nextSel = computeCapSel(cap);
    const curSel = (state.sel && state.sel.r === state.round && state.sel.p) || {};
    const nextMap = (nextSel && nextSel.p) || {};
    if (JSON.stringify(curSel) !== JSON.stringify(nextMap)) {
      db.set(R + '/state/sel', nextSel);
    }
  }

  // ---------- 화면 렌더링 ----------
  function showSection(id) {
    document.querySelectorAll('section.view').forEach((s) => s.classList.toggle('on', s.id === id));
  }

  function render() {
    const total = Object.keys(players).filter((k) => {
      const p = players[k];
      return p && (isSolo() ? !!p.name : p.team != null);
    }).length;
    $('totalTxt').textContent = total;
    $('lobbyTotal').textContent = total;
    $('ovTotal').textContent = total;

    const ph = state.phase || 'lobby';
    if (ph === 'lobby') { showSection('s-lobby'); renderLobby(); }
    else if (ph === 'menu') { showSection('s-menu'); renderMenu(); }
    else if (ph === 'ready') { showSection('s-ready'); renderReady(); }
    else if (ph === 'playing') { showSection('s-play'); renderPlaying(); }
    else if (ph === 'result') { showSection('s-result'); renderResult(); }
    else if (ph === 'final') { showSection('s-final'); renderFinal(); }

    if (activeOv === 'rank') renderRankOverlay();
    if (activeOv === 'bonus') renderBonusOverlay();
    renderHint();
  }

  function renderHint() {
    const hints = {
      lobby: '<kbd>SPACE</kbd> 게임 메뉴 · <kbd>Q</kbd> QR 크게 · <kbd>F</kbd> 전체화면',
      menu: '<kbd>R</kbd> 랜덤 뽑기 · <kbd>S</kbd> 순위 · <kbd>P</kbd> 보너스',
      ready: '<kbd>SPACE</kbd> 게임 시작 · <kbd>ESC</kbd> 메뉴로 돌아가기',
      playing: '<kbd>T</kbd> 팀/개인 실시간 순위 전환 · <kbd>E</kbd> 지금 종료 · <kbd>ESC</kbd> 라운드 무효',
      result: '<kbd>SPACE</kbd> 다음 게임 선택 · <kbd>S</kbd> 누적 순위',
      final: '<kbd>SPACE</kbd> 다음 순위 공개 · <kbd>A</kbd> 전체 공개'
    };
    $('hintBar').innerHTML = hints[state.phase] || '';
  }

  function renderLobby() {
    $('modeTeam').classList.toggle('on', !isSolo());
    $('modeSolo').classList.toggle('on', isSolo());
    $('teamStepper').style.display = isSolo() ? 'none' : '';
    $('lobbyTeams').style.display = isSolo() ? 'none' : '';
    $('soloBox').classList.toggle('on', isSolo());
    $('qrGuide').textContent = isSolo()
      ? '📱 QR을 스캔하고 닉네임을 입력하세요!'
      : '📱 QR을 스캔하고 우리 팀을 고르세요!';
    $('lobbySub').textContent = isSolo()
      ? '접속한 참가자 이름이 실시간으로 표시됩니다'
      : '팀 카드를 클릭하면 팀 이름을 바꿀 수 있어요 (최대 60팀)';

    if (isSolo()) {
      const list = Object.keys(players).filter((k) => players[k] && players[k].name);
      $('soloBox').innerHTML = list.length
        ? list.map((pid) => `<div class="player-pill" style="--cc:${A.pidColor(pid)}">${A.esc(players[pid].name)}</div>`).join('')
        : '<div class="muted" style="padding:40px;width:100%;text-align:center;font-size:18px">참가자를 기다리는 중입니다...</div>';
    } else {
      const n = N();
      $('teamCount').textContent = n;
      const counts = Array.from({ length: n }, () => 0);
      for (const pid in players) {
        const t = players[pid] && players[pid].team;
        if (t != null && t >= 0 && t < n) counts[t]++;
      }
      const grid = $('lobbyTeams');
      grid.classList.toggle('many', n > 16);
      grid.innerHTML = Array.from({ length: n }, (_, i) => `
        <div class="team-card" data-t="${i}">
          <span class="dot" style="background:${tColor(i)}"></span>
          <span class="nm">${A.esc(tName(i))}</span>
          <span class="ct">${counts[i]}<small>명</small></span>
        </div>
      `).join('');
    }
  }

  function filteredGames() {
    const q = searchQ.trim().toLowerCase();
    return A.GAME_ORDER.filter((id) => {
      const g = G[id];
      if (activeCat !== 'all' && g.cat !== activeCat) return false;
      if (q && !g.name.toLowerCase().includes(q) && !g.desc.toLowerCase().includes(q)) return false;
      return true;
    });
  }

  function renderMenu() {
    // 카테고리 탭
    const tabs = [{ k: 'all', name: `전체 (${A.GAME_ORDER.length})`, color: '#ff7a1a' }]
      .concat(Object.keys(A.CATS).map((k) => ({
        k,
        name: `${A.CATS[k].name} (${A.GAME_ORDER.filter((id) => G[id].cat === k).length})`,
        color: A.CATS[k].color
      })));
    $('catTabs').innerHTML = tabs.map((t) =>
      `<button class="cat-tab ${activeCat === t.k ? 'on' : ''}" data-cat="${t.k}"><i style="background:${t.color}"></i>${A.esc(t.name)}</button>`
    ).join('');

    const playedSet = new Set(gameRounds().map((k) => results[k].game));
    const list = filteredGames();
    if (menuSel >= list.length) menuSel = 0;

    $('gamesGrid').innerHTML = list.map((id, idx) => {
      const g = G[id];
      const cat = A.CATS[g.cat];
      const tags = (g.mic ? '🎤' : '') + (g.motion ? '📳' : '');
      return `
        <button class="game-tile ${idx === menuSel ? 'sel' : ''}" data-gid="${id}" style="--cc:${cat.color}">
          ${playedSet.has(id) ? '<span class="done-mark">✓ 완료</span>' : ''}
          <div class="em">${g.emoji}</div>
          <div class="gn">${A.esc(g.name)}</div>
          <div class="gc"><span>${cat.name}</span><span>${tags} ${g.dur}초</span></div>
        </button>
      `;
    }).join('');

    $('roundInfo').textContent = `${gameRounds().length}라운드 진행 완료`;
    const st = standings();
    $('sideBoard').innerHTML = st.map((row, idx) => `
      <div class="brow">
        <span class="rk">${idx + 1}</span>
        <span class="dot" style="background:${row.color}"></span>
        <span class="nm">${A.esc(row.name)}</span>
        <span class="pt">${row.pts}점</span>
      </div>
    `).join('') || '<div class="muted" style="padding:20px;text-align:center">아직 점수가 없어요</div>';
  }

  function renderReady() {
    const g = G[state.game];
    if (!g) return;
    $('rEmoji').textContent = g.emoji;
    $('rName').textContent = g.name;
    $('rDesc').textContent = g.desc;
    $('rTip').textContent = '💡 ' + g.tip;
    $('durVal').textContent = (state.dur || g.dur) + '초';

    const cap = state.cap || 0;
    $('capBox').style.display = isSolo() ? 'none' : '';
    $('capVal').textContent = cap > 0 ? `팀당 ${cap}명` : '제한 없음';

    if (!isSolo() && cap > 0) {
      const sel = (state.sel && state.sel.r === state.round && state.sel.p) || {};
      const perTeam = Array.from({ length: N() }, () => []);
      for (const pid in sel) {
        const s = sel[pid];
        if (s && s.t >= 0 && s.t < N()) perTeam[s.t].push({ pid, n: s.n });
      }
      $('slotWrap').innerHTML = perTeam.map((arr, t) => {
        const dots = Array.from({ length: cap }, (_, i) => {
          const item = arr[i];
          return item
            ? `<button class="pp" data-kick="${item.pid}" title="클릭하면 자리 비우기" style="background:${tColor(t)}">${i + 1}</button>`
            : `<span class="pp empty"></span>`;
        }).join('');
        return `<div class="slot-card ${arr.length >= cap ? 'full' : ''}"><span>${A.esc(tName(t))}</span>${dots}</div>`;
      }).join('');
      $('rMeta').textContent = '참가자 스마트폰에서 [이번 게임 할래요!] 버튼을 누르면 선착순으로 대표 선수가 배정됩니다.';
    } else {
      $('slotWrap').innerHTML = '';
      $('rMeta').textContent = (g.mic ? '🎤 마이크 권한이 필요한 게임입니다 · ' : '') +
        (g.motion ? '📳 움직임 센서가 필요한 게임입니다 · ' : '') +
        '모두 준비되면 시작 버튼을 눌러주세요!';
    }
  }

  function renderPlaying() {
    const g = G[state.game];
    if (!g) return;
    $('pTitle').textContent = `${g.emoji} ${g.name}`;
    $('pSub').textContent = g.desc;

    const showIndiv = isSolo() || liveView === 'indiv';
    $('liveViewSwitch').style.display = isSolo() ? 'none' : '';
    $('liveModeTeam').classList.toggle('on', !showIndiv);
    $('liveModeIndiv').classList.toggle('on', showIndiv);
    $('liveTitle').textContent = showIndiv ? '🔥 실시간 개인 순위' : '🏆 실시간 팀 순위';

    const totalScored = Object.keys(liveScores).length;
    $('liveSub').textContent = `참여 ${totalScored}명`;

    const low = g.better === 'low';
    // 팀 통계는 좌측 요약 카드용으로 항상 계산
    const teamRows = !isSolo()
      ? A.teamStats(liveScores, state.game, N())
          .filter((x) => x.cnt > 0)
          .sort((a, b) => (low ? a.val - b.val : b.val - a.val))
          .map((x) => ({
            key: 't_' + x.i,
            name: tName(x.i),
            color: tColor(x.i),
            val: x.val,
            cnt: x.cnt,
            teamTag: null
          }))
      : [];

    let rows = [];
    if (showIndiv) {
      for (const pid in liveScores) {
        const s = liveScores[pid];
        if (!s) continue;
        if (isSolo() && !s.name) continue;
        if (!isSolo() && (s.team == null || s.team < 0 || s.team >= N())) continue;
        const val = low && !s.done ? (g.penalty != null ? g.penalty : 999) : (Number(s.v) || 0);
        const displayName = s.nm || s.name || (players[pid] && players[pid].name) || (tName(s.team) + ' #' + pid.slice(-2).toUpperCase());
        rows.push({
          key: 'p_' + pid,
          name: displayName,
          color: isSolo() ? A.pidColor(pid) : tColor(s.team),
          val,
          cnt: null,
          teamTag: isSolo() ? null : tName(s.team),
          done: !!s.done
        });
      }
      rows.sort((a, b) => (low ? a.val - b.val : b.val - a.val));
    } else {
      rows = teamRows;
    }

    const maxVal = Math.max(1, ...rows.map((r) => Math.abs(r.val || 0)));
    const listEl = $('liveList');
    if (!rows.length) {
      listEl.innerHTML = '<div class="muted" style="padding:30px;text-align:center">참가자 기록을 기다리는 중...</div>';
    } else {
      let inner = listEl.querySelector('.live-inner');
      if (!inner) {
        listEl.innerHTML = '<div class="live-inner"></div>';
        inner = listEl.querySelector('.live-inner');
      }
      const total = rows.length;
      const twoCol = total > 10;
      const perCol = twoCol ? Math.ceil(total / 2) : total;
      const availH = Math.max(320, listEl.clientHeight || 620);
      const gap = total > 34 ? 3 : twoCol ? 5 : 7;
      const rowH = twoCol
        ? Math.max(22, Math.min(38, Math.floor((availH - gap * Math.max(0, perCol - 1)) / Math.max(1, perCol))))
        : Math.max(40, Math.min(52, Math.floor((availH - gap * Math.max(0, perCol - 1)) / Math.max(1, perCol))));
      const stepY = rowH + gap;
      const sizeCls = rowH <= 27 ? 'xs' : twoCol ? 'sm' : '';

      inner.style.height = (perCol * stepY) + 'px';
      const activeKeys = new Set();
      rows.forEach((r, i) => {
        const key = String(r.key);
        activeKeys.add(key);
        const col = twoCol && i >= perCol ? 1 : 0;
        const rowInCol = twoCol && i >= perCol ? i - perCol : i;
        const pct = g.better === 'low'
          ? Math.max(12, Math.min(100, 100 - (r.val / (maxVal || 1)) * 75))
          : Math.max(8, Math.min(100, (r.val / maxVal) * 100));
        let row = inner.querySelector(`.lrow[data-k="${CSS.escape(key)}"]`);
        if (!row) {
          row = document.createElement('div');
          row.className = 'lrow';
          row.dataset.k = key;
          row.innerHTML = `<div class="fill"></div><span class="rk"></span><span class="dot"></span><span class="tbadge"></span><span class="nm"></span><span class="ct"></span><span class="vl"></span>`;
          row.style.top = (rowInCol * stepY) + 'px';
          row.style.left = col === 1 ? 'calc(50% + 4px)' : '0px';
          inner.appendChild(row);
        }
        row.className = 'lrow' + (i === 0 ? ' first' : '') + (twoCol ? ' col2' : '') + (sizeCls ? ' ' + sizeCls : '');
        row.style.height = rowH + 'px';
        row.style.top = (rowInCol * stepY) + 'px';
        row.style.left = col === 1 ? 'calc(50% + 4px)' : '0px';
        const fill = row.querySelector('.fill');
        fill.style.width = pct.toFixed(1) + '%';
        fill.style.background = r.color;
        row.querySelector('.rk').textContent = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : (i + 1) + '위';
        row.querySelector('.dot').style.background = r.color;
        const tb = row.querySelector('.tbadge');
        if (r.teamTag) {
          tb.textContent = r.teamTag;
          tb.style.background = r.color;
          tb.style.display = '';
        } else {
          tb.style.display = 'none';
        }
        row.querySelector('.nm').textContent = r.name;
        const ctEl = row.querySelector('.ct');
        ctEl.textContent = r.cnt != null ? r.cnt + '명' : '';
        ctEl.style.display = r.cnt != null ? '' : 'none';
        row.querySelector('.vl').textContent = A.formatVal(state.game, r.val);
      });
      inner.querySelectorAll('.lrow').forEach((node) => {
        if (!activeKeys.has(node.dataset.k)) node.remove();
      });
    }

    const top1 = rows[0];
    const topTeam = teamRows[0];
    $('playStats').innerHTML = `
      <div class="stat-card hot">
        <div class="l">${showIndiv ? '현재 개인 1위 🔥' : '현재 팀 1위 🏆'}</div>
        <div class="v disp" style="color:var(--accent)">${top1 ? A.esc(top1.name) : '-'}</div>
        <div class="s">${top1 ? (top1.teamTag ? A.esc(top1.teamTag) + ' · ' : '') + A.esc(A.formatVal(state.game, top1.val)) : '집계 대기 중'}</div>
      </div>
      ${!isSolo() && showIndiv ? `
      <div class="stat-card">
        <div class="l">현재 팀 평균 1위</div>
        <div class="v disp" style="color:${topTeam ? topTeam.color : 'var(--text)'}">${topTeam ? A.esc(topTeam.name) : '-'}</div>
        <div class="s">${topTeam ? '평균 ' + A.esc(A.formatVal(state.game, topTeam.val)) : '집계 대기 중'}</div>
      </div>` : `
      <div class="stat-card">
        <div class="l">실시간 참여 인원</div>
        <div class="v disp">${totalScored}명</div>
        <div class="s">라운드 #${state.round}</div>
      </div>`}
      <div class="stat-card">
        <div class="l">기록 기준</div>
        <div class="v" style="font-size:20px;font-weight:800">${g.better === 'low' ? '낮을수록 우승 ⚡' : '높을수록 우승 🔥'}</div>
        <div class="s">${A.esc(g.tip)}</div>
      </div>
    `;
  }

  function renderResult() {
    const r = results[state.round];
    if (!r || !G[r.game]) return;
    const g = G[r.game];
    $('resTitle').textContent = `${g.emoji} ${g.name} 결과`;

    const mvpEl = $('resMvp');
    if (r.mvp) {
      mvpEl.classList.add('on');
      mvpEl.innerHTML = `<span>🏅 ROUND MVP</span><span style="color:${tColor(r.mvp.team)}">${A.esc(tName(r.mvp.team))}</span><span>${A.esc(r.mvp.name || '숨은 고수')}</span><span class="muted">(${A.esc(A.formatVal(r.game, r.mvp.val))})</span>`;
    } else {
      mvpEl.classList.remove('on');
    }

    let list = [];
    if (r.players) {
      list = Object.keys(r.players).map((pid) => ({
        name: r.players[pid].name,
        color: A.pidColor(pid),
        rank: r.players[pid].rank,
        val: A.formatVal(r.game, r.players[pid].val),
        pts: r.players[pid].pts
      })).sort((a, b) => a.rank - b.rank);
    } else if (r.teams) {
      list = Array.from({ length: N() }, (_, i) => {
        const t = r.teams['t' + i] || { rank: N(), val: null, pts: 0 };
        return {
          name: tName(i),
          color: tColor(i),
          rank: t.rank,
          val: t.val != null ? A.formatVal(r.game, t.val) : '미참여',
          pts: t.pts
        };
      }).sort((a, b) => a.rank - b.rank);
    }

    const grid = $('resGrid');
    grid.classList.toggle('one', list.length <= 6);
    grid.classList.toggle('compact', list.length > 16);
    grid.innerHTML = list.map((x) => `
      <div class="rrow ${x.rank === 1 ? 'first' : ''}">
        <span class="rk disp">${x.rank === 1 ? '🥇' : x.rank === 2 ? '🥈' : x.rank === 3 ? '🥉' : x.rank + '위'}</span>
        <span class="dot" style="background:${x.color}"></span>
        <span class="nm">${A.esc(x.name)}</span>
        <span class="val">${A.esc(x.val)}</span>
        <span class="pts">+${x.pts}점</span>
      </div>
    `).join('');
  }

  function renderFinal() {
    const order = standings();
    const fc = Math.min(isSolo() ? 10 : order.length, order.length);
    const rev = state.reveal || 0;
    const shownCount = Math.min(fc, rev);

    // 4위 이하 공개 목록
    const rest = [];
    for (let idx = fc - 1; idx >= 3; idx--) {
      if (idx >= fc - shownCount) rest.push({ rank: idx + 1, item: order[idx] });
    }
    $('finRest').innerHTML = rest.map(({ rank, item }) => `
      <div class="rrow pop-in">
        <span class="rk disp">${rank}위</span>
        <span class="dot" style="background:${item.color}"></span>
        <span class="nm">${A.esc(item.name)}</span>
        <span class="pts">${item.pts}점</span>
      </div>
    `).join('');

    [1, 2, 3].forEach((place) => {
      const pod = $('pod' + place);
      const idx = place - 1;
      const visible = idx < fc && idx >= fc - shownCount;
      pod.classList.toggle('show', visible);
      pod.querySelector('.crown').textContent = visible ? (place === 1 ? '👑' : place === 2 ? '🥈' : '🥉') : '';
      pod.querySelector('.who').textContent = visible && order[idx] ? order[idx].name : '???';
      pod.querySelector('.sc').textContent = visible && order[idx] ? order[idx].pts + '점' : '';
    });
  }

  // ---------- 게임 시작 / 카운트다운 / 종료 ----------
  function syncPlayTimers() {
    clearInterval(playTickIv);
    clearTimeout(finishTo);
    $('cdOv').classList.remove('on');

    if (state.phase !== 'playing') {
      A.BGM.stop();
      if (liveUnsub) { liveUnsub(); liveUnsub = null; liveRound = null; }
      $('pvFrame').src = 'about:blank';
      return;
    }

    if (liveRound !== state.round) {
      if (liveUnsub) liveUnsub();
      liveRound = state.round;
      liveScores = {};
      liveUnsub = db.on(R + '/scores/' + state.round, (v) => {
        liveScores = v || {};
        renderPlaying();
      });
      const durMs = Math.max(5000, (state.endAt - state.startAt) || 15000);
      const waitMs = Math.max(0, state.startAt - db.now());
      $('pvFrame').src = `play.html?preview=${encodeURIComponent(state.game)}&round=${state.round}&s=${waitMs}&d=${durMs}`;
    }

    const g = G[state.game];
    $('cdGame').textContent = g ? `${g.emoji} ${g.name}` : '';
    let lastSec = null;

    playTickIv = setInterval(() => {
      const now = db.now();
      if (now < state.startAt) {
        const s = Math.ceil((state.startAt - now) / 1000);
        $('cdOv').classList.add('on');
        if (s !== lastSec) { lastSec = s; $('cdNum').textContent = s; A.beep(520, 90, 0.12); }
      } else {
        if ($('cdOv').classList.contains('on')) {
          $('cdOv').classList.remove('on');
          A.beep(920, 180, 0.14);
          A.BGM.start();
        }
        const left = Math.max(0, Math.ceil((state.endAt - now) / 1000));
        $('pTimer').textContent = String(left).padStart(2, '0');
        if (now >= state.endAt) {
          clearInterval(playTickIv);
          finishRound();
        }
      }
    }, 100);
  }

  async function finishRound() {
    if (state.phase !== 'playing') return;
    A.BGM.stop();
    const round = state.round;
    const game = state.game;
    const latest = (await db.get(R + '/scores/' + round)) || liveScores || {};
    let resObj;
    if (isSolo()) {
      const ranked = A.rankSolo(latest, game);
      resObj = { game, at: db.now(), players: ranked.players, n: ranked.n };
    } else {
      const st = A.teamStats(latest, game, N());
      const teams = A.rankTeams(st, game, N());
      const mvp = A.findMvp(latest, game, N());
      resObj = { game, at: db.now(), teams, mvp };
    }
    await db.set(R + '/results/' + round, resObj);
    A.fanfare();
    setState({ phase: 'result' });
  }

  function pickGame(id) {
    if (!G[id]) return;
    const nextRound = (state.round || 0) + 1;
    const useDur = prefDur != null ? prefDur : G[id].dur;
    const useCap = isSolo() ? 0 : prefCap;
    setState({
      phase: 'ready',
      game: id,
      round: nextRound,
      dur: useDur,
      cap: useCap,
      sel: null,
      kick: null
    });
    if (useCap > 0) assignCapPlayers();
  }

  function startPlaying() {
    if (state.phase !== 'ready' || !G[state.game]) return;
    const dur = Math.max(10, state.dur || G[state.game].dur);
    const startAt = db.now() + 3400;
    const endAt = startAt + dur * 1000;
    setState({ phase: 'playing', startAt, endAt });
  }

  function stopNow() {
    if (state.phase !== 'playing') return;
    db.set(R + '/state/endAt', db.now() - 100);
    finishRound();
  }

  function cancelRound() {
    if (state.phase !== 'playing') return;
    A.BGM.stop();
    setState({ phase: 'menu', round: Math.max(0, (state.round || 1) - 1) });
  }

  function spinRandom() {
    if (spinning || state.phase !== 'menu') return;
    const list = filteredGames();
    if (!list.length) return;
    const played = new Set(gameRounds().map((k) => results[k].game));
    let pool = list.filter((id) => !played.has(id));
    if (!pool.length) pool = list;
    const targetId = A.H.pick(pool);
    const targetIdx = list.indexOf(targetId);

    spinning = true;
    const tiles = [...$('gamesGrid').querySelectorAll('.game-tile')];
    let step = 0, totalSteps = 18;
    const tick = () => {
      tiles.forEach((t) => t.classList.remove('spin'));
      const curIdx = step >= totalSteps ? targetIdx : A.H.rnd(tiles.length);
      if (tiles[curIdx]) {
        tiles[curIdx].classList.add('spin');
        tiles[curIdx].scrollIntoView({ block: 'nearest' });
      }
      A.beep(400 + step * 24, 45, 0.08);
      if (step >= totalSteps) {
        setTimeout(() => { spinning = false; pickGame(targetId); }, 420);
      } else {
        step++;
        setTimeout(tick, 55 + step * 10);
      }
    };
    tick();
  }

  function revealNext() {
    if (state.phase !== 'final') return;
    const fc = Math.min(isSolo() ? 10 : standings().length, standings().length);
    const next = Math.min(fc, (state.reveal || 0) + 1);
    setState({ reveal: next });
    if (next === fc && typeof confetti === 'function') {
      A.fanfare();
      confetti({ particleCount: 160, spread: 90, origin: { y: 0.6 } });
    } else {
      A.beep(660 + next * 40, 120, 0.12);
    }
  }

  function revealAll() {
    if (state.phase !== 'final') return;
    const fc = Math.min(isSolo() ? 10 : standings().length, standings().length);
    setState({ reveal: fc });
    A.fanfare();
    if (typeof confetti === 'function') confetti({ particleCount: 180, spread: 100, origin: { y: 0.55 } });
  }

  function advance() {
    const ph = state.phase;
    if (ph === 'lobby') setState({ phase: 'menu' });
    else if (ph === 'ready') startPlaying();
    else if (ph === 'result') setState({ phase: 'menu' });
    else if (ph === 'final') revealNext();
  }

  // ---------- 오버레이 ----------
  const OV_MAP = { qr: 'ovQR', rank: 'ovRank', bonus: 'ovBonus', remote: 'ovRemote', server: 'ovServer', newevent: 'ovNewEvent' };
  let neMode = 'new'; // 'new' | 'rename'
  let neSuffix = '오락실';

  function buildEventTitle() {
    const raw = ($('neOrgIn').value || '').replace(/\s+/g, ' ').trim().slice(0, 20);
    if (!raw) return '';
    if (!neSuffix) return raw;
    if (raw.endsWith(neSuffix)) return raw;
    return `${raw} ${neSuffix}`;
  }

  function updateEventPreview() {
    $('nePreview').innerHTML = A.brandHTML(buildEventTitle(), false);
  }

  function openEventModal(mode) {
    neMode = mode;
    const isRename = mode === 'rename';
    $('neModalTitle').textContent = isRename ? '✏️ 행사 이름 변경' : '🎉 새 행사 만들기';
    $('neModalSub').innerHTML = isRename
      ? '교회 · 학교 · 회사 이름을 바꾸면<br>진행 화면과 모든 참가자 화면의 제목이 즉시 반영됩니다.'
      : '진행하는 교회 · 학교 · 회사 이름을 입력하면<br>새 방 코드가 발급되고 화면 제목이 해당 행사 이름으로 바뀝니다.';
    $('neSubmitBtn').textContent = isRename ? '✅ 이름 적용하기' : '🚀 새 행사 시작하기';

    const curTitle = isRename ? ((config && config.title) || '') : '';
    const suffixes = ['오락실', '게임파티', '운동회', '축제'];
    const matchedSuf = suffixes.find((s) => curTitle.endsWith(' ' + s));
    if (isRename && curTitle) {
      if (matchedSuf) {
        neSuffix = matchedSuf;
        $('neOrgIn').value = curTitle.slice(0, -(matchedSuf.length + 1));
      } else {
        neSuffix = '';
        $('neOrgIn').value = curTitle;
      }
    } else {
      neSuffix = '오락실';
      $('neOrgIn').value = '';
    }
    $('neSuffixChips').querySelectorAll('button').forEach((b) => {
      b.classList.toggle('on', b.dataset.suf === neSuffix);
    });
    updateEventPreview();
    setOv('newevent');
    setTimeout(() => $('neOrgIn').focus(), 60);
  }
  function setOv(name) {
    activeOv = activeOv === name ? null : name;
    Object.keys(OV_MAP).forEach((k) => $(OV_MAP[k]).classList.toggle('on', activeOv === k));
    if (activeOv === 'rank') renderRankOverlay();
    if (activeOv === 'bonus') renderBonusOverlay();
    if (activeOv === 'server') fillServerForm();
  }

  function renderRankOverlay() {
    const st = standings();
    $('ovRankSub').textContent = `${gameRounds().length}라운드 누적 기준 · ${isSolo() ? '개인전' : N() + '팀'}`;
    $('ovRankGrid').classList.toggle('one', st.length <= 6);
    $('ovRankGrid').classList.toggle('compact', st.length > 16);
    $('ovRankGrid').innerHTML = st.map((x, idx) => `
      <div class="rrow ${idx === 0 ? 'first' : ''}">
        <span class="rk disp">${idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : (idx + 1) + '위'}</span>
        <span class="dot" style="background:${x.color}"></span>
        <span class="nm">${A.esc(x.name)}</span>
        <span class="pts">${x.pts}점</span>
      </div>
    `).join('');
  }

  function renderBonusOverlay() {
    $('bnReasons').innerHTML = BONUS_REASONS.map((r) =>
      `<button class="${selBnReason === r ? 'on' : ''}" data-br="${A.esc(r)}">${A.esc(r)}</button>`
    ).join('');
    $('bnPts').innerHTML = BONUS_PTS.map((p) =>
      `<button class="${selBnPts === p ? 'on' : ''}" data-bp="${p}">${p > 0 ? '+' : ''}${p}점</button>`
    ).join('');

    const st = standings();
    $('bnGrid').innerHTML = st.map((x) => `
      <button class="bn-btn" data-bt="${x.id}">
        <span class="dot" style="background:${x.color}"></span>
        <span class="nm">${A.esc(x.name)}</span>
        <span class="tp">${x.pts}점</span>
      </button>
    `).join('');

    const histKeys = Object.keys(results).filter((k) => results[k] && results[k].game === 'bonus').slice(-6);
    $('bnHist').innerHTML = histKeys.map((k) => {
      const b = results[k];
      return `<button data-undo-bn="${k}" title="클릭하면 취소">✕ ${A.esc(b.reason)} (${b.label} ${b.pts > 0 ? '+' : ''}${b.pts})</button>`;
    }).join('');
  }

  function giveBonus(targetId) {
    const key = 'b' + Date.now();
    const customPtsRaw = ($('bnCustomPts').value || '').trim();
    const customPts = customPtsRaw !== '' ? parseInt(customPtsRaw, 10) : NaN;
    const pts = isFinite(customPts) && customPts !== 0 ? customPts : selBnPts;
    const customReason = ($('bnCustomReason').value || '').trim();
    const reason = customReason || selBnReason;
    if (isSolo()) {
      const nm = pName(targetId);
      db.set(R + '/results/' + key, { game: 'bonus', at: db.now(), reason, pts, label: nm, players: { [targetId]: { name: nm, pts } } });
      showToast(reason, `${nm} ${pts > 0 ? '+' : ''}${pts}점`, '');
    } else {
      const t = +targetId;
      const nm = tName(t);
      db.set(R + '/results/' + key, { game: 'bonus', at: db.now(), reason, pts, label: nm, teams: { ['t' + t]: { pts } } });
      showToast(reason, `${nm} ${pts > 0 ? '+' : ''}${pts}점`, '');
    }
    A.beep(pts > 0 ? 880 : 220, 140, 0.12);
  }

  function fillServerForm() {
    const cur = A.getFirebaseConfig() || {};
    $('fbDbUrl').value = cur.databaseURL || '';
    $('fbApiKey').value = cur.apiKey || '';
    $('fbProjId').value = cur.projectId || '';
    $('fbAuthDom').value = cur.authDomain || '';
    $('fbAppId').value = cur.appId || '';
  }

  // ---------- 리모컨 명령 처리 ----------
  function applyDuration(nextDur, isDefault) {
    if (state.phase === 'playing') return;
    const val = Math.max(10, Math.min(120, nextDur));
    prefDur = isDefault ? null : val;
    setState({ dur: val });
    showToast('🎮 리모컨 설정', `⏱ 제한시간 ${val}초`, isDefault ? '기본값으로 복원됨' : '');
  }

  function applyCap(nextCap, silent) {
    if (state.phase === 'playing' || isSolo()) return;
    const val = Math.max(0, Math.min(10, Number(nextCap) || 0));
    prefCap = val;
    const nextSel = val > 0 ? computeCapSel(val) : null;
    setState({ cap: val, sel: nextSel });
    if (!silent) showToast('🎮 리모컨 설정', val > 0 ? `👥 팀당 ${val}명` : '👥 인원 제한 해제', '');
  }

  function handleRemoteCmd(action, data) {
    const curDur = state.dur || (state.game && G[state.game] && G[state.game].dur) || 15;
    if (action === 'advance') advance();
    else if (action === 'pick' && G[data]) pickGame(data);
    else if (action === 'random') { if (state.phase !== 'menu') setState({ phase: 'menu' }); setTimeout(spinRandom, 80); }
    else if (action === 'back') setState({ phase: 'menu' });
    else if (action === 'dur') applyDuration(curDur + (+data || 0), false);
    else if (action === 'durSet') applyDuration(+data || 15, false);
    else if (action === 'durDef') applyDuration((state.game && G[state.game] && G[state.game].dur) || 15, true);
    else if (action === 'cap') applyCap((state.cap != null ? state.cap : prefCap) + (+data || 0));
    else if (action === 'capSet') applyCap(+data || 0);
    else if (action === 'stop') stopNow();
    else if (action === 'cancel') cancelRound();
    else if (action === 'final') setState({ phase: 'final', reveal: 0 });
    else if (action === 'ov') setOv(data === 'close' ? null : data);
    else if (action === 'music') toggleMusic();
  }

  function toggleMusic() {
    const on = A.BGM.toggle();
    $('btnMusic').textContent = on ? '🎵 음악 ON' : '🔇 음악 OFF';
    if (on) {
      if (state.phase === 'playing') A.BGM.start();
      else { A.beep(523.25, 90, 0.1); setTimeout(() => A.beep(659.25, 110, 0.1), 90); }
    }
  }

  // ---------- 이벤트 바인딩 ----------
  $('btnGuide').onclick = () => window.open('guide.html', '_blank');
  $('btnTestPlayer').onclick = () => window.open(playURL, '_blank');
  $('btnMusic').onclick = toggleMusic;
  $('btnQR').onclick = () => setOv('qr');
  $('btnRank').onclick = () => setOv('rank');
  $('btnBonus').onclick = () => setOv('bonus');
  $('btnRemote').onclick = () => setOv('remote');
  $('btnServer').onclick = () => setOv('server');
  $('btnFull').onclick = () => {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {});
    else document.exitFullscreen().catch(() => {});
  };
  $('btnNewRoom').onclick = () => openEventModal('new');
  $('btnEditTitle').onclick = () => openEventModal('rename');

  $('neOrgIn').oninput = updateEventPreview;
  $('neSuffixChips').onclick = (e) => {
    const b = e.target.closest('button[data-suf]');
    if (!b) return;
    neSuffix = b.dataset.suf;
    $('neSuffixChips').querySelectorAll('button').forEach((btn) => btn.classList.toggle('on', btn === b));
    updateEventPreview();
  };
  $('neForm').onsubmit = (e) => {
    e.preventDefault();
    const title = buildEventTitle();
    setOv(null);
    if (neMode === 'rename') {
      db.set(R + '/config/title', title);
      showToast('행사 이름 변경', A.brandText(title), '');
    } else {
      initRoom(true, title);
      showToast('새 행사 시작!', A.brandText(title), '새 QR 코드가 발급되었어요');
    }
  };
  $('btnCopyJoin').onclick = () => {
    navigator.clipboard && navigator.clipboard.writeText(playURL);
    showToast('복사 완료', '입장 링크가 복사되었어요', playURL);
  };

  $('modeTeam').onclick = () => db.set(R + '/config/mode', 'team');
  $('modeSolo').onclick = () => db.set(R + '/config/mode', 'solo');
  $('teamMinus').onclick = () => db.set(R + '/config/teams', Math.max(2, N() - 1));
  $('teamPlus').onclick = () => db.set(R + '/config/teams', Math.min(A.MAX_TEAMS, N() + 1));
  $('lobbyTeams').onclick = (e) => {
    const card = e.target.closest('.team-card');
    if (!card) return;
    const i = +card.dataset.t;
    const nm = prompt(`${i + 1}팀의 새 이름을 입력하세요`, tName(i));
    if (nm !== null && nm.trim()) db.set(R + '/config/names/t' + i, nm.trim().slice(0, 12));
  };
  $('btnToMenu').onclick = () => setState({ phase: 'menu' });

  $('catTabs').onclick = (e) => {
    const btn = e.target.closest('.cat-tab');
    if (!btn) return;
    activeCat = btn.dataset.cat;
    menuSel = 0;
    renderMenu();
  };
  $('gameSearch').oninput = (e) => { searchQ = e.target.value; menuSel = 0; renderMenu(); };
  $('gamesGrid').onclick = (e) => {
    const tile = e.target.closest('.game-tile');
    if (tile && !spinning) pickGame(tile.dataset.gid);
  };
  $('btnRandom').onclick = spinRandom;
  $('btnToFinal').onclick = () => setState({ phase: 'final', reveal: 0 });

  $('durMinus').onclick = () => { const v = Math.max(10, (state.dur || 15) - 5); prefDur = v; setState({ dur: v }); };
  $('durPlus').onclick = () => { const v = Math.min(120, (state.dur || 15) + 5); prefDur = v; setState({ dur: v }); };
  $('durDef').onclick = () => { prefDur = null; if (G[state.game]) setState({ dur: G[state.game].dur }); };
  $('capMinus').onclick = () => applyCap((state.cap || 0) - 1, true);
  $('capPlus').onclick = () => applyCap((state.cap || 0) + 1, true);
  $('capOff').onclick = () => applyCap(0, true);
  $('slotWrap').onclick = (e) => {
    const b = e.target.closest('[data-kick]');
    if (!b) return;
    const pid = b.dataset.kick;
    db.set(R + '/state/kick/r', state.round);
    db.set(R + '/state/kick/p/' + pid, true);
    assignCapPlayers();
  };
  $('btnBackMenu').onclick = () => setState({ phase: 'menu', round: Math.max(0, (state.round || 1) - 1) });
  $('btnStartNow').onclick = startPlaying;

  function setLiveView(mode) {
    liveView = mode === 'indiv' ? 'indiv' : 'team';
    localStorage.setItem('toktok-live-view', liveView);
    $('liveList').innerHTML = '';
    if (state.phase === 'playing') renderPlaying();
  }
  $('liveModeTeam').onclick = () => setLiveView('team');
  $('liveModeIndiv').onclick = () => setLiveView('indiv');

  $('btnStopNow').onclick = stopNow;
  $('btnCancelRound').onclick = cancelRound;

  $('btnUndoRound').onclick = () => {
    db.remove(R + '/results/' + state.round);
    setState({ phase: 'menu' });
  };
  $('btnResNext').onclick = () => setState({ phase: 'menu' });

  $('btnFinBack').onclick = () => setState({ phase: 'menu' });
  $('btnFinReplay').onclick = () => setState({ reveal: 0 });
  $('btnFinNext').onclick = revealNext;
  $('btnFinAll').onclick = revealAll;

  $('btnGoLobby').onclick = () => { setOv(null); if (state.phase !== 'playing') setState({ phase: 'lobby' }); };
  $('btnCopyRemote').onclick = () => {
    navigator.clipboard && navigator.clipboard.writeText(remoteURL);
    showToast('복사 완료', '진행자 리모컨 링크 복사됨', '');
  };
  $('btnResetRemote').onclick = async () => {
    rkey = genKey();
    await db.set(R + '/rk', rkey);
    setupUrls();
    showToast('키 재발급', '새 리모컨 QR이 생성되었어요', '');
  };

  $('ovBonus').onclick = (e) => {
    const br = e.target.closest('[data-br]');
    if (br) { selBnReason = br.dataset.br; $('bnCustomReason').value = ''; renderBonusOverlay(); return; }
    const bp = e.target.closest('[data-bp]');
    if (bp) { selBnPts = +bp.dataset.bp; $('bnCustomPts').value = ''; renderBonusOverlay(); return; }
    const bt = e.target.closest('[data-bt]');
    if (bt) { giveBonus(bt.dataset.bt); return; }
    const undo = e.target.closest('[data-undo-bn]');
    if (undo) { db.remove(R + '/results/' + undo.dataset.undoBn); }
  };

  $('fbForm').onsubmit = (e) => {
    e.preventDefault();
    const databaseURL = $('fbDbUrl').value.trim();
    const apiKey = $('fbApiKey').value.trim();
    if (!databaseURL || !apiKey) { alert('Database URL과 API Key를 모두 입력해 주세요.'); return; }
    A.saveFirebaseConfig({
      databaseURL,
      apiKey,
      projectId: $('fbProjId').value.trim(),
      authDomain: $('fbAuthDom').value.trim(),
      appId: $('fbAppId').value.trim()
    });
    location.reload();
  };
  $('btnFbClear').onclick = () => { A.clearFirebaseConfig(); location.reload(); };

  document.querySelectorAll('[data-close]').forEach((b) => { b.onclick = () => setOv(null); });

  document.addEventListener('keydown', (e) => {
    if (!unlocked) return;
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    if (e.key === 'Escape') {
      if (activeOv) setOv(null);
      else if (state.phase === 'ready') $('btnBackMenu').click();
      else if (state.phase === 'playing') cancelRound();
      return;
    }
    if (activeOv) return;
    if (e.code === 'Space') { e.preventDefault(); advance(); }
    else if (e.key === 'r' || e.key === 'R') spinRandom();
    else if (e.key === 'e' || e.key === 'E') stopNow();
    else if ((e.key === 't' || e.key === 'T') && state.phase === 'playing' && !isSolo()) setLiveView(liveView === 'team' ? 'indiv' : 'team');
    else if (e.key === 'q' || e.key === 'Q') setOv('qr');
    else if (e.key === 's' || e.key === 'S') setOv('rank');
    else if (e.key === 'p' || e.key === 'P') setOv('bonus');
    else if (e.key === 'm' || e.key === 'M') setOv('remote');
    else if (e.key === 'b' || e.key === 'B') toggleMusic();
    else if (e.key === 'f' || e.key === 'F') $('btnFull').click();
    else if (e.key === 'a' || e.key === 'A') revealAll();
  });

  initRoom(false);
})();
