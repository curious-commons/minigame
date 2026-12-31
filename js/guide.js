// 톡톡 오락실 — 66종 게임 설명서 렌더링
(function () {
  const A = window.ARCADE;
  const G = A.GAMES;
  const $ = (id) => document.getElementById(id);

  let activeFilter = 'all';
  let query = '';

  const filters = [
    { k: 'all', name: `전체 (${A.GAME_ORDER.length})`, color: '#ffffff' },
    ...Object.keys(A.CATS).map((k) => ({
      k,
      name: `${A.CATS[k].name} (${A.GAME_ORDER.filter((id) => G[id].cat === k).length})`,
      color: A.CATS[k].color
    })),
    { k: '_mic', name: `🎤 마이크 (${A.GAME_ORDER.filter((id) => G[id].mic).length})`, color: '#fb923c' },
    { k: '_motion', name: `📳 기울기·센서 (${A.GAME_ORDER.filter((id) => G[id].motion).length})`, color: '#38bdf8' }
  ];

  $('totalBadge').textContent = `총 ${A.GAME_ORDER.length}종`;

  function renderTabs() {
    $('gdTabs').innerHTML = filters.map((f) =>
      `<button class="gd-tab ${activeFilter === f.k ? 'on' : ''}" data-f="${f.k}"><i style="background:${f.color}"></i>${A.esc(f.name)}</button>`
    ).join('');
  }

  function renderCards() {
    const q = query.trim().toLowerCase();
    const items = A.GAME_ORDER.map((id, idx) => ({ id, num: idx + 1, g: G[id] })).filter(({ id, g }) => {
      if (activeFilter === '_mic' && !g.mic) return false;
      else if (activeFilter === '_motion' && !g.motion) return false;
      else if (activeFilter !== 'all' && activeFilter !== '_mic' && activeFilter !== '_motion' && g.cat !== activeFilter) return false;
      if (q && !g.name.toLowerCase().includes(q) && !g.desc.toLowerCase().includes(q) && !g.tip.toLowerCase().includes(q) && !id.includes(q)) return false;
      return true;
    });

    $('gdCount').textContent = `${items.length}개의 게임이 표시되고 있습니다. 각 카드의 [▶ 바로 체험] 버튼으로 즉시 테스트해 볼 수 있어요.`;

    $('gdGrid').innerHTML = items.map(({ id, num, g }) => {
      const cat = A.CATS[g.cat];
      const ruleText = g.better === 'low' ? `⚡ 낮을수록 우승 (단위: ${g.unit})` : `🔥 높을수록 우승 (단위: ${g.unit})`;
      return `
        <article class="gd-card" style="--cc:${cat.color}">
          <div class="gd-top">
            <div class="gd-em">${g.emoji}</div>
            <div>
              <div class="gd-num">#${String(num).padStart(2, '0')} · ${A.esc(id)}</div>
              <div class="gd-name disp">${A.esc(g.name)}</div>
            </div>
          </div>
          <div class="gd-badges">
            <span class="gd-badge cat">${A.esc(cat.name)}</span>
            <span class="gd-badge">⏱ 기본 ${g.dur}초</span>
            ${g.mic ? '<span class="gd-badge mic">🎤 마이크</span>' : ''}
            ${g.motion ? '<span class="gd-badge motion">📳 움직임/기울기</span>' : ''}
          </div>
          <div class="gd-desc">${A.esc(g.desc)}</div>
          <div class="gd-tip">💡 팁: ${A.esc(g.tip)}</div>
          <div class="gd-foot">
            <span class="gd-rule">${A.esc(ruleText)}</span>
            <a class="gd-try" href="play.html?test=${encodeURIComponent(id)}" target="_blank">▶ 바로 체험</a>
          </div>
        </article>
      `;
    }).join('') || '<div class="muted" style="padding:40px;text-align:center;grid-column:1/-1">검색 결과가 없습니다.</div>';
  }

  $('gdTabs').onclick = (e) => {
    const b = e.target.closest('.gd-tab');
    if (!b) return;
    activeFilter = b.dataset.f;
    renderTabs();
    renderCards();
  };
  $('gdSearch').oninput = (e) => { query = e.target.value; renderCards(); };

  renderTabs();
  renderCards();
})();
