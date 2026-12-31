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
  const sendCmd = (a, d) => {
    const id = 'c' + Date.now() + Math.random().toString(36).slice(2, 6);
    db.set(`${R}/cmds/${id}`, { k: key, a, d: d === undefined ? null : d, at: db.now() });
    A.H.vib(40);
  };

  const phaseNames = {
    lobby: '로비 (참가자 입장 중)',
    menu: '게임 선택 화면',
    ready: '게임 준비 화면',
    playing: '게임 진행 중!',
    result: '라운드 결과 화면',
    final: '최종 시상식'
  };

  db.on(R + '/state', (st) => {
    st = st || { phase: 'lobby' };
    $('rmState').textContent = '방 ' + code;
    const g = st.game && G[st.game];
    $('rmPhaseTitle').textContent = (phaseNames[st.phase] || st.phase) + (g ? ` · ${g.emoji} ${g.name}` : '');
    const advLabel = {
      lobby: '게임 선택 화면으로 ▶',
      menu: '랜덤 게임 뽑기 🎲',
      ready: '▶ 지금 게임 시작!',
      playing: '⏹ 지금 종료하기',
      result: '다음 게임 선택 ▶',
      final: '🏆 다음 순위 공개 ▶'
    };
    $('rmAdvance').textContent = advLabel[st.phase] || '다음 단계 ▶';
    $('rmAdvance').onclick = () => {
      if (st.phase === 'menu') sendCmd('random');
      else if (st.phase === 'playing') sendCmd('stop');
      else sendCmd('advance');
    };
  });

  $('rmBack').onclick = () => sendCmd('back');
  $('rmRandom').onclick = () => sendCmd('random');
  $('rmStop').onclick = () => sendCmd('stop');
  $('rmCancel').onclick = () => sendCmd('cancel');
  $('rmMusic').onclick = () => sendCmd('music');
  $('rmFinal').onclick = () => sendCmd('final');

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
