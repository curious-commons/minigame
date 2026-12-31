// 카테고리 1: 액티브·터치 (10종)
(function () {
  const A = window.ARCADE;
  const H = A.H;

  Object.assign(A.IMPL, {
    // 1. 터보 연타
    turbo_tap(el, api) {
      el.innerHTML = `
        <div class="mg-score-huge disp" id="ttVal">0</div>
        <button class="mg-tap-circle disp" id="ttBtn">TAP!</button>
        <div class="mg-sub">두 손가락으로 빠르게 연타하세요!</div>
      `;
      let n = 0, on = false;
      const val = el.querySelector('#ttVal');
      const btn = el.querySelector('#ttBtn');
      H.tap(btn, () => {
        if (!on) return;
        n++;
        val.textContent = n;
        api.set(n);
        btn.classList.add('hit');
        setTimeout(() => btn.classList.remove('hit'), 55);
        if (n % 10 === 0) H.note(n / 10);
      });
      return { start() { on = true; }, finish() { on = false; }, record: () => n + '회' };
    },

    // 2. 교차 전력질주
    dual_sprint(el, api) {
      el.innerHTML = `
        ${H.topBar('거리', '왼발 · 오른발 번갈아 탭!')}
        <div style="position:relative;width:100%;max-width:420px;height:62px;background:repeating-linear-gradient(90deg,#fef3c7 0 36px,#fde68a 36px 72px);border:2px solid #f5cb69;border-radius:14px;overflow:hidden">
          <div id="dsRun" style="position:absolute;left:4%;top:8px;font-size:40px;transform:scaleX(-1);transition:left .1s">🏃</div>
          <div style="position:absolute;right:10px;top:12px;font-size:32px">🏁</div>
        </div>
        <div class="mg-judge" id="dsMsg">준비!</div>
        <div style="display:flex;gap:12px;width:100%;max-width:420px;flex:1;max-height:38vh">
          <button id="dsL" style="flex:1;border-radius:22px;background:var(--surface);border:3px solid var(--cyan);font-size:28px;font-weight:900">🦶<br>왼발</button>
          <button id="dsR" style="flex:1;border-radius:22px;background:var(--surface);border:3px solid var(--primary);font-size:28px;font-weight:900">🦶<br>오른발</button>
        </div>
      `;
      const sc = H.scoreBox(el, api);
      const runEl = el.querySelector('#dsRun');
      const msg = el.querySelector('#dsMsg');
      let on = false, last = '', lockUntil = 0;
      const step = (side) => {
        if (!on || performance.now() < lockUntil) return;
        if (side === last) {
          lockUntil = performance.now() + 360;
          msg.textContent = '💦 삐끗! 번갈아 눌러요';
          msg.style.color = '#fb7185';
          H.flash(false); H.vib(80);
          return;
        }
        last = side;
        sc.add(1.5);
        msg.textContent = side === 'L' ? '⬅️ 왼발!' : '➡️ 오른발!';
        msg.style.color = '#4ade80';
        runEl.style.left = Math.min(82, 4 + (sc.v % 100) * 0.78) + '%';
        H.note(Math.round(sc.v));
      };
      H.tap(el.querySelector('#dsL'), () => step('L'));
      H.tap(el.querySelector('#dsR'), () => step('R'));
      return { start() { on = true; }, finish() { on = false; }, record: () => sc.v + 'm' };
    },

    // 3. 유리창 닦기
    wipe_clean(el, api) {
      el.innerHTML = `
        ${H.topBar('닦은 횟수', '좌우로 크게 쓱싹쓱싹!')}
        <div class="mg-stage" id="wcStage" style="background:repeating-linear-gradient(45deg,#132048 0 22px,#1c2d61 22px 44px)">
          <div id="wcFog" style="position:absolute;inset:0;background:rgba(200,225,255,0.22);transition:opacity .12s;pointer-events:none"></div>
          <div id="wcCloth" style="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);font-size:84px;pointer-events:none">🧽</div>
        </div>
      `;
      const sc = H.scoreBox(el, api);
      const stage = el.querySelector('#wcStage');
      const cloth = el.querySelector('#wcCloth');
      const fog = el.querySelector('#wcFog');
      let on = false, down = false, dir = 0, anchorX = 0;
      const move = (x, y) => {
        const r = stage.getBoundingClientRect();
        const lx = Math.max(20, Math.min(r.width - 20, x - r.left));
        const ly = Math.max(20, Math.min(r.height - 20, y - r.top));
        cloth.style.left = lx + 'px';
        cloth.style.top = ly + 'px';
        const dx = lx - anchorX;
        const threshold = Math.max(46, r.width * 0.2);
        if (Math.abs(dx) >= threshold) {
          const nd = dx > 0 ? 1 : -1;
          if (nd !== dir) {
            dir = nd;
            sc.add(1);
            fog.style.opacity = String(Math.max(0.03, 0.24 - (sc.v % 20) * 0.01));
            H.note(sc.v);
          }
          anchorX = lx;
        }
      };
      stage.addEventListener('pointerdown', (e) => { e.preventDefault(); if (!on) return; down = true; anchorX = e.clientX - stage.getBoundingClientRect().left; move(e.clientX, e.clientY); });
      stage.addEventListener('pointermove', (e) => { if (!on || !down) return; move(e.clientX, e.clientY); });
      const up = () => { down = false; };
      stage.addEventListener('pointerup', up);
      stage.addEventListener('pointercancel', up);
      return { start() { on = true; }, finish() { on = false; }, record: () => sc.v + '회' };
    },

    // 4. 펌프 터뜨리기
    balloon_pump(el, api) {
      el.innerHTML = `
        ${H.topBar('터뜨린 풍선', '아래 영역을 위아래로 크게 펌프질!')}
        <div style="position:relative;height:min(30vh,220px);display:flex;align-items:flex-end;justify-content:center;width:100%">
          <div id="bpBall" style="width:160px;height:190px;border-radius:50% 50% 46% 46%;background:#ff3e8a;transform-origin:50% 100%;transform:scale(0.35);transition:transform .1s;box-shadow:inset -16px -18px 0 rgba(0,0,0,.18)"></div>
          <div id="bpBoom" class="disp" style="position:absolute;top:35%;font-size:48px;color:var(--accent);opacity:0;pointer-events:none">💥 펑!!</div>
        </div>
        <div class="mg-stage" id="bpPad" style="min-height:150px;background:repeating-linear-gradient(0deg,#16204b 0 18px,#1d2b63 18px 36px)">
          <div id="bpBar" style="position:absolute;left:50%;top:24px;transform:translateX(-50%);width:130px;height:44px;border-radius:14px;background:var(--primary);font-size:18px;font-weight:900;display:flex;align-items:center;justify-content:center;pointer-events:none">↕ 펌프질</div>
        </div>
      `;
      const sc = H.scoreBox(el, api);
      const ball = el.querySelector('#bpBall');
      const boom = el.querySelector('#bpBoom');
      const pad = el.querySelector('#bpPad');
      const bar = el.querySelector('#bpBar');
      const colors = ['#ff3e8a', '#22d3ee', '#ffd43b', '#4ade80', '#a78bfa', '#fb923c'];
      let on = false, down = false, dir = 0, anchorY = 0, air = 0, need = 8, cIdx = 0;
      const resetBall = () => {
        air = 0; need = 6 + H.rnd(6); cIdx = (cIdx + 1) % colors.length;
        ball.style.background = colors[cIdx];
        ball.style.transform = 'scale(0.35)';
      };
      resetBall();
      const handleY = (y) => {
        const r = pad.getBoundingClientRect();
        const ly = Math.max(22, Math.min(r.height - 22, y - r.top));
        bar.style.top = (ly - 22) + 'px';
        const dy = ly - anchorY;
        if (Math.abs(dy) >= Math.max(32, r.height * 0.22)) {
          const nd = dy > 0 ? 1 : -1;
          if (nd !== dir) {
            dir = nd; air++;
            const ratio = Math.min(1.15, 0.35 + (air / need) * 0.78);
            ball.style.transform = `scale(${ratio.toFixed(2)})`;
            A.beep(260 + air * 45, 55, 0.08);
            if (air >= need) {
              sc.add(1);
              boom.style.opacity = '1';
              H.vib(90); A.beep(880, 120, 0.14);
              setTimeout(() => { boom.style.opacity = '0'; resetBall(); }, 220);
            }
          }
          anchorY = ly;
        }
      };
      pad.addEventListener('pointerdown', (e) => { e.preventDefault(); if (!on) return; down = true; anchorY = e.clientY - pad.getBoundingClientRect().top; handleY(e.clientY); });
      pad.addEventListener('pointermove', (e) => { if (!on || !down) return; handleY(e.clientY); });
      const up = () => { down = false; };
      pad.addEventListener('pointerup', up); pad.addEventListener('pointercancel', up);
      return { start() { on = true; }, finish() { on = false; }, record: () => sc.v + '개' };
    },

    // 5. 줄다리기 당기기
    tug_pull(el, api) {
      el.innerHTML = `
        ${H.topBar('당긴 횟수', '밧줄을 위에서 아래로 힘껏 당겨요!')}
        <div class="mg-stage" id="tpStage" style="display:flex;align-items:center;justify-content:center">
          <div id="tpRope" style="position:absolute;top:-40px;bottom:-40px;width:46px;border-radius:23px;background:repeating-linear-gradient(135deg,#eab308 0 14px,#a16207 14px 28px);border:3px solid #fde047;transition:transform .08s;pointer-events:none"></div>
          <div id="tpKnot" style="position:relative;font-size:48px;pointer-events:none">🎀</div>
          <div style="position:absolute;bottom:14px;font-size:16px;font-weight:800;color:var(--accent);pointer-events:none">⬇ 아래로 세게 스와이프 ⬇</div>
        </div>
      `;
      const sc = H.scoreBox(el, api);
      const stage = el.querySelector('#tpStage');
      const rope = el.querySelector('#tpRope');
      const knot = el.querySelector('#tpKnot');
      let on = false, startY = null, pulled = false, offset = 0;
      stage.addEventListener('pointerdown', (e) => { e.preventDefault(); if (!on) return; startY = e.clientY; pulled = false; });
      stage.addEventListener('pointermove', (e) => {
        if (!on || startY === null || pulled) return;
        const dy = e.clientY - startY;
        if (dy > 55) {
          pulled = true;
          sc.add(1);
          offset = (offset + 28) % 56;
          rope.style.transform = `translateY(${offset}px)`;
          knot.style.transform = 'translateY(16px) scale(1.15)';
          setTimeout(() => { knot.style.transform = ''; }, 90);
          H.note(sc.v);
        }
      });
      const reset = () => { startY = null; pulled = false; };
      stage.addEventListener('pointerup', reset); stage.addEventListener('pointercancel', reset);
      return { start() { on = true; }, finish() { on = false; }, record: () => sc.v + '회' };
    },

    // 6. 멀티 핑거 홀드
    multi_hold(el, api) {
      el.innerHTML = `
        ${H.topBar('최대 동시 홀드', '동그라미를 누르고 떼지 마세요!')}
        <div class="mg-stage" id="mhStage">
          <div id="mhHint" style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:var(--muted);font-weight:800;pointer-events:none">나타나는 원을 모두 꾹 누르세요!</div>
        </div>
      `;
      const sc = H.scoreBox(el, api);
      const stage = el.querySelector('#mhStage');
      const hint = el.querySelector('#mhHint');
      const palette = ['#ff3e8a', '#22d3ee', '#ffd43b', '#4ade80', '#a78bfa', '#fb923c', '#38bdf8'];
      let on = false, best = 0, spots = [], spawnTimer = null;

      const updateBest = () => {
        const held = spots.filter((s) => s.held).length;
        if (held > best) { best = held; sc.set(best); }
      };

      const spawn = () => {
        if (!on || spots.length >= 9) return;
        hint.style.display = 'none';
        const r = stage.getBoundingClientRect();
        const size = 68;
        let x = 20, y = 20;
        for (let t = 0; t < 25; t++) {
          x = 16 + Math.random() * Math.max(20, r.width - size - 32);
          y = 16 + Math.random() * Math.max(20, r.height - size - 32);
          if (spots.every((s) => Math.hypot(s.x - x, s.y - y) > size * 1.15)) break;
        }
        const color = palette[spots.length % palette.length];
        const node = document.createElement('div');
        node.style.cssText = `position:absolute;left:${x}px;top:${y}px;width:${size}px;height:${size}px;border-radius:50%;border:4px solid ${color};background:rgba(255,255,255,0.08);display:flex;align-items:center;justify-content:center;font-weight:900;font-size:20px;touch-action:none;transition:transform .1s,background .1s`;
        node.textContent = String(spots.length + 1);
        const item = { x, y, node, held: false, pid: null };
        node.addEventListener('pointerdown', (e) => {
          e.preventDefault(); if (!on) return;
          item.held = true; item.pid = e.pointerId;
          node.style.background = color; node.style.color = '#0b1026'; node.style.transform = 'scale(1.1)';
          try { node.setPointerCapture(e.pointerId); } catch (_) {}
          H.note(spots.length);
          updateBest();
        });
        const release = (e) => {
          if (item.pid !== null && e.pointerId !== item.pid) return;
          item.held = false; item.pid = null;
          node.style.background = 'rgba(255,255,255,0.08)'; node.style.color = '#fff'; node.style.transform = '';
        };
        node.addEventListener('pointerup', release);
        node.addEventListener('pointercancel', release);
        stage.appendChild(node);
        spots.push(item);
      };

      return {
        start() {
          on = true;
          spawn(); spawn();
          spawnTimer = setInterval(spawn, 2600);
        },
        finish() { on = false; clearInterval(spawnTimer); },
        record: () => best + '개'
      };
    },

    // 7. 멈춰라 질주 (무궁화 꽃이 스타일 — 시드 동기화)
    red_green_dash(el, api, round) {
      el.innerHTML = `
        ${H.topBar('전진 거리', '초록불엔 연타 · 빨간불엔 정지!')}
        <div id="rgBox" style="width:100%;max-width:420px;border-radius:20px;padding:18px;background:#ecfdf5;border:3px solid #16a34a;color:#14532d;transition:background .15s">
          <div id="rgIcon" style="font-size:66px;line-height:1">🟢</div>
          <div id="rgTxt" class="disp" style="font-size:28px;margin-top:6px">달려라! 연타!</div>
        </div>
        <button class="mg-big-btn disp" id="rgBtn">달리기! 🏃</button>
      `;
      const sc = H.scoreBox(el, api);
      const box = el.querySelector('#rgBox');
      const icon = el.querySelector('#rgIcon');
      const txt = el.querySelector('#rgTxt');
      const btn = el.querySelector('#rgBtn');
      const rng = A.seededRng(round * 97 + 13);
      // 시드 기반 초록/빨강 타임라인 생성 (총 40초 분량)
      const timeline = [];
      let cursor = 0, isRed = false;
      while (cursor < 45000) {
        const dur = isRed ? (1300 + rng() * 1400) : (1800 + rng() * 2000);
        timeline.push({ from: cursor, to: cursor + dur, red: isRed });
        cursor += dur;
        isRed = !isRed;
      }
      let on = false, t0 = 0, curRed = false, freezeUntil = 0;

      H.tap(btn, () => {
        if (!on || performance.now() < freezeUntil) return;
        if (curRed) {
          sc.add(-10);
          freezeUntil = performance.now() + 700;
          txt.textContent = '🚨 걸렸다! −10m';
          H.flash(false); H.vib(180); A.beep(190, 220, 0.14);
        } else {
          sc.add(1);
          H.note(sc.v);
        }
      });

      return {
        start(now) { on = true; t0 = now; },
        tick(now) {
          if (!on) return;
          const elapsed = now - t0;
          const seg = timeline.find((s) => elapsed >= s.from && elapsed < s.to);
          const red = !!(seg && seg.red);
          const warn = seg && !seg.red && (seg.to - elapsed < 550);
          if (red !== curRed) {
            curRed = red;
            if (red) {
              box.style.background = '#fff1f2'; box.style.borderColor = '#e11d48'; box.style.color = '#9f1239';
              icon.textContent = '🔴'; txt.textContent = '멈춰!! 움직이지 마!';
              A.beep(320, 120, 0.1);
            } else {
              box.style.background = '#ecfdf5'; box.style.borderColor = '#16a34a'; box.style.color = '#14532d';
              icon.textContent = '🟢'; txt.textContent = '초록불! 달려요!';
            }
          } else if (warn) {
            box.style.background = '#fefce8'; box.style.borderColor = '#eab308'; box.style.color = '#854d0e';
            icon.textContent = '🟡'; txt.textContent = '곧 멈춰요...';
          }
        },
        finish() { on = false; },
        record: () => sc.v + 'm'
      };
    },

    // 8. 장작 패기 (팀버맨 스타일)
    wood_chop(el, api) {
      el.innerHTML = `
        ${H.topBar('벤 통나무', '가지 없는 쪽을 빠르게 탭!')}
        <div id="wcTree" style="width:100%;max-width:340px;display:flex;flex-direction:column;gap:4px;align-items:center"></div>
        <div class="mg-judge" id="wcMsg"></div>
        <div style="display:flex;gap:12px;width:100%;max-width:420px">
          <button id="wcL" class="mg-big-btn disp" style="flex:1;padding:20px 10px;font-size:26px">⬅️ 왼쪽 베기</button>
          <button id="wcR" class="mg-big-btn disp" style="flex:1;padding:20px 10px;font-size:26px;background:linear-gradient(135deg,#0ea5e9,#22d3ee);box-shadow:0 8px 0 #0369a1">오른쪽 베기 ➡️</button>
        </div>
      `;
      const sc = H.scoreBox(el, api);
      const tree = el.querySelector('#wcTree');
      const msg = el.querySelector('#wcMsg');
      let on = false, lockUntil = 0;
      // 0: 없음, -1: 왼쪽 가지, 1: 오른쪽 가지
      const segs = [0, 0, -1, 0, 1, 0];
      const nextBranch = () => {
        const prev = segs[segs.length - 1];
        if (prev !== 0) return 0;
        const r = H.rnd(3);
        return r === 0 ? -1 : r === 1 ? 1 : 0;
      };
      const render = () => {
        tree.innerHTML = segs.slice().reverse().map((b, idx) => {
          const bottom = idx === segs.length - 1;
          return `<div style="display:flex;align-items:center;justify-content:center;width:100%;height:34px;gap:6px">
            <div style="flex:1;text-align:right;font-size:20px">${b === -1 ? '🌿🌿' : ''}</div>
            <div style="width:74px;height:100%;border-radius:8px;background:${bottom ? '#d97706' : '#92400e'};border:2px solid ${bottom ? '#ffd43b' : '#78350f'};display:flex;align-items:center;justify-content:center;font-size:14px">${bottom ? '🪓' : ''}</div>
            <div style="flex:1;text-align:left;font-size:20px">${b === 1 ? '🌿🌿' : ''}</div>
          </div>`;
        }).join('');
      };
      render();
      const chop = (side) => {
        if (!on || performance.now() < lockUntil) return;
        if (segs[0] === side || segs[1] === side) {
          lockUntil = performance.now() + 450;
          msg.textContent = '💥 가지에 부딪혔어요!';
          msg.style.color = '#fb7185';
          H.flash(false); H.vib(100);
          return;
        }
        segs.shift();
        segs.push(nextBranch());
        sc.add(1);
        msg.textContent = '🪵 싹둑!'; msg.style.color = '#4ade80';
        H.note(sc.v);
        render();
      };
      H.tap(el.querySelector('#wcL'), () => chop(-1));
      H.tap(el.querySelector('#wcR'), () => chop(1));
      return { start() { on = true; }, finish() { on = false; }, record: () => sc.v + '개' };
    },

    // 9. 보물 굴착기
    dig_treasure(el, api) {
      el.innerHTML = `
        ${H.topBar('굴착 깊이', '연타해서 땅속 깊이 파세요!')}
        <div class="p-card" style="display:flex;flex-direction:column;align-items:center;gap:8px">
          <div id="dtLayer" style="font-size:66px;line-height:1">🟫</div>
          <div id="dtInfo" style="font-weight:800;font-size:19px">부드러운 흙층</div>
          <div style="width:100%;height:14px;background:#f1efe9;border-radius:99px;overflow:hidden;border:1px solid var(--border)">
            <div id="dtHp" style="height:100%;width:100%;background:var(--accent);transition:width .06s"></div>
          </div>
        </div>
        <button class="mg-tap-circle disp" id="dtBtn" style="width:min(60vw,230px);height:min(60vw,230px);font-size:40px">⛏️ 파기!</button>
      `;
      const sc = H.scoreBox(el, api);
      const layerEl = el.querySelector('#dtLayer');
      const infoEl = el.querySelector('#dtInfo');
      const hpEl = el.querySelector('#dtHp');
      const btn = el.querySelector('#dtBtn');
      const blocks = [
        { icon: '🟫', name: '부드러운 흙', hp: 2, depth: 2 },
        { icon: '🪨', name: '단단한 바위', hp: 5, depth: 5 },
        { icon: '💎', name: '보석 광맥! 보너스', hp: 4, depth: 8 },
        { icon: '🧱', name: '화강암 지층', hp: 6, depth: 6 }
      ];
      let on = false, cur = blocks[0], hp = cur.hp;
      const nextBlock = () => {
        cur = blocks[H.rnd(blocks.length)];
        hp = cur.hp;
        layerEl.textContent = cur.icon;
        infoEl.textContent = `${cur.name} (+${cur.depth}m)`;
        hpEl.style.width = '100%';
      };
      nextBlock();
      H.tap(btn, () => {
        if (!on) return;
        hp--;
        hpEl.style.width = Math.max(0, (hp / cur.hp) * 100) + '%';
        btn.classList.add('hit'); setTimeout(() => btn.classList.remove('hit'), 50);
        if (hp <= 0) {
          sc.add(cur.depth);
          H.note(sc.v);
          nextBlock();
        } else {
          A.beep(260, 40, 0.06);
        }
      });
      return { start() { on = true; }, finish() { on = false; }, record: () => sc.v + 'm' };
    },

    // 10. 뽁뽁이 터뜨리기
    bubble_pop_wrap(el, api) {
      el.innerHTML = `
        ${H.topBar('터뜨린 개수', '모두 터뜨리면 새 시트가 나와요!')}
        <div class="mg-grid g4" id="bwGrid"></div>
      `;
      const sc = H.scoreBox(el, api);
      const grid = el.querySelector('#bwGrid');
      let on = false, left = 0;
      const refill = () => {
        left = 16;
        grid.innerHTML = Array.from({ length: 16 }, () =>
          `<button class="mg-cell" style="border-radius:50%;background:radial-gradient(circle at 35% 30%,#67e8f9,#0284c7 65%,#0c4a6e);border-color:#bae6fd;font-size:20px">🫧</button>`
        ).join('');
        grid.querySelectorAll('button').forEach((b) => {
          H.tap(b, () => {
            if (!on || b.dataset.popped) return;
            b.dataset.popped = '1';
            b.style.background = '#131b3d';
            b.style.borderColor = '#2a3770';
            b.textContent = '✓';
            b.style.opacity = '0.35';
            sc.add(1);
            left--;
            A.beep(480 + (16 - left) * 28, 45, 0.08);
            if (left <= 0) {
              H.vib(50);
              setTimeout(refill, 120);
            }
          });
        });
      };
      refill();
      return { start() { on = true; }, finish() { on = false; }, record: () => sc.v + '개' };
    }
  });
})();
