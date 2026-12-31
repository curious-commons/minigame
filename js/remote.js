// 톡톡 오락실 — 진행자 스마트폰 리모컨
(function () {
  const A = window.ARCADE;
  const db = A.db;
  const G = A.GAMES;
  const $ = (id) => document.getElementById(id);

  const qs = new URLSearchParams(location.search);
  const code = qs.get('r');
  const key = qs.get('k');

  if (!code || !key) {
    $('rmState').textContent = '링크 오류';
    $('rmPhaseTitle').textContent = '진행 화면의 [🎮 리모컨] QR로 접속해 주세요';
    return;
  }

  const R = A.DB_PREFIX + '/' + code;
  let curState = { phase: 'lobby' };
  let curConfig = { mode: 'team' };

  const sendCmd = (a, d, feedback) => {
    const id = 'c' + Date.now() + Math.random().toString(36).slice(2, 6);
    db.set(`${R}/cmds/${id}`, { k: key, a, d: d === undefined ? null : d, at: db.now() });
    A.H.vib(40);
    if (feedback) {
      $('rmSetHint').textContent = '✓ ' + feedback;
      $('rmSetHint').style.color = 'var(--primary)';
    }
  };

  const phaseNames = {
    lobby: '로비 (참가자 입장 중)',
    menu: '게임 선택 화면',
    ready: '게임 준비 화면',
    playing: '게임 진행 중!',
    result: '라운드 결과 화면',
    final: '최종 시상식'
  };

  function syncSettingsUI() {
    const isPlaying = curState.phase === 'playing';
    const g = curState.game && G[curState.game];
    const dur = curState.dur || (g && g.dur) || 15;
    const cap = curState.cap || 0;
    const isSolo = A.isSolo(curConfig);

    $('rmSettingsCard').classList.toggle('rm-card-off', isPlaying);
    $('rmSetHint').style.color = '';
    $('rmSetHint').textContent = isPlaying ? '게임 종료 후 변경 가능' : '지금 바로 변경 가능';
    $('rmDurVal').textContent = dur + '초';
    $('rmCapWrap').style.display = isSolo ? 'none' : 'flex';
    $('rmCapVal').textContent = cap > 0 ? `팀당 ${cap}명` : '제한 없음';

    $('rmDurChips').querySelectorAll('button[data-dur]').forEach((b) => {
      b.classList.toggle('on', !isPlaying && +b.dataset.dur === dur);
    });
    $('rmCapChips').querySelectorAll('button[data-cap]').forEach((b) => {
      b.classList.toggle('on', !isPlaying && +b.dataset.cap === cap);
    });
  }

  db.on(R + '/config', (cfg) => {
    curConfig = cfg || { mode: 'team' };
    syncSettingsUI();
  });

  db.on(R + '/state', (st) => {
    curState = st || { phase: 'lobby' };
    $('rmState').textContent = '방 ' + code;
    const g = curState.game && G[curState.game];
    $('rmPhaseTitle').textContent = (phaseNames[curState.phase] || curState.phase) + (g ? ` · ${g.emoji} ${g.name}` : '');
    const advLabel = {
      lobby: '게임 선택 화면으로 ▶',
      menu: '랜덤 게임 뽑기 🎲',
      ready: '▶ 지금 게임 시작!',
      playing: '⏹ 지금 종료하기',
      result: '다음 게임 선택 ▶',
      final: '🏆 다음 순위 공개 ▶'
    };
    $('rmAdvance').textContent = advLabel[curState.phase] || '다음 단계 ▶';
    $('rmAdvance').onclick = () => {
      if (curState.phase === 'menu') sendCmd('random');
      else if (curState.phase === 'playing') sendCmd('stop');
      else sendCmd('advance');
    };
    syncSettingsUI();
  });

  $('rmBack').onclick = () => sendCmd('back');
  $('rmRandom').onclick = () => sendCmd('random');
  $('rmStop').onclick = () => sendCmd('stop');
  $('rmCancel').onclick = () => sendCmd('cancel');
  $('rmMusic').onclick = () => sendCmd('music');
  $('rmFinal').onclick = () => sendCmd('final');

  // 제한시간 제어
  $('rmDurMinus').onclick = () => sendCmd('dur', -5, '제한시간 −5초');
  $('rmDurPlus').onclick = () => sendCmd('dur', 5, '제한시간 +5초');
  $('rmDurDef').onclick = () => sendCmd('durDef', null, '기본 제한시간');
  $('rmDurChips').onclick = (e) => {
    const b = e.target.closest('button[data-dur]');
    if (b) sendCmd('durSet', +b.dataset.dur, `제한시간 ${b.dataset.dur}초`);
  };

  // 팀당 선수 제어
  $('rmCapMinus').onclick = () => sendCmd('cap', -1, '팀당 선수 −1');
  $('rmCapPlus').onclick = () => sendCmd('cap', 1, '팀당 선수 +1');
  $('rmCapOff').onclick = () => sendCmd('capSet', 0, '인원 제한 해제');
  $('rmCapChips').onclick = (e) => {
    const b = e.target.closest('button[data-cap]');
    if (b) sendCmd('capSet', +b.dataset.cap, +b.dataset.cap > 0 ? `팀당 ${b.dataset.cap}명` : '인원 제한 해제');
  };

  document.querySelectorAll('[data-ov]').forEach((b) => {
    b.onclick = () => sendCmd('ov', b.dataset.ov);
  });

  const renderGames = (q) => {
    const query = (q || '').trim().toLowerCase();
    const list = A.GAME_ORDER.filter((id) => !query || G[id].name.toLowerCase().includes(query));
    $('rmGames').innerHTML = list.map((id) => {
      const g = G[id];
      return `<button class="rm-game" data-g="${id}">${g.emoji} ${A.esc(g.name)}</button>`;
    }).join('');
  };
  renderGames('');
  $('rmSearch').oninput = (e) => renderGames(e.target.value);
  $('rmGames').onclick = (e) => {
    const b = e.target.closest('[data-g]');
    if (b) sendCmd('pick', b.dataset.g);
  };
})();
