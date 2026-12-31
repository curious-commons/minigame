// 카테고리 2: 순발력·타이밍 (10종)
(function () {
  const A = window.ARCADE;
  const H = A.H;

  Object.assign(A.IMPL, {
    // 11. 빛의 반응속도
    flash_react(el, api) {
      el.innerHTML = `
        <div class="mg-fullpad" id="frPad" style="background:#18224e">
          <div class="mg-dots" id="frDots"></div>
          <div class="disp" id="frTxt" style="font-size:48px">준비...</div>
          <div id="frSub" style="font-size:19px;font-weight:700">초록색으로 바뀌면 즉시 탭!</div>
        </div>
      `;
      const pad = el.querySelector('#frPad');
      const dots = el.querySelector('#frDots');
      const txt = el.querySelector('#frTxt');
      const sub = el.querySelector('#frSub');
      let trials = [], mode = 'idle', goAt = 0, timer = null, done = false;
      const drawDots = () => {
        dots.innerHTML = [0, 1, 2, 3, 4].map((i) => `<i class="${i < trials.length ? 'on' : ''}"></i>`).join('');
      };
      const avg = () => trials.reduce((a, b) => a + b, 0) / trials.length;
      const next = () => {
        drawDots();
        if (trials.length >= 5) {
          mode = 'end'; done = true;
          const a = avg();
          api.set(a, true);
          pad.style.background = '#18224e';
          txt.textContent = Math.round(a) + 'ms';
          sub.textContent = '5회 측정 완료! 수고했어요';
          return;
        }
        mode = 'wait';
        pad.style.background = '#be123c';
        txt.textContent = '기다리세요...';
        sub.textContent = '초록색이 되면 즉시 탭!';
        timer = setTimeout(() => {
          mode = 'go';
          pad.style.background = '#16a34a';
          txt.textContent = '지금 탭!!';
          sub.textContent = '';
          goAt = performance.now();
          A.beep(880, 60, 0.08);
        }, 900 + Math.random() * 2300);
      };
      H.tap(pad, () => {
        if (mode === 'wait') {
          clearTimeout(timer);
          trials.push(1000);
          mode = 'gap';
          pad.style.background = '#b45309';
          txt.textContent = '부정 출발!';
          sub.textContent = '벌점 +1000ms';
          H.vib(140);
          timer = setTimeout(next, 900);
        } else if (mode === 'go') {
          const ms = performance.now() - goAt;
          trials.push(ms);
          mode = 'gap';
          pad.style.background = '#1e293b';
          txt.textContent = Math.round(ms) + 'ms';
          sub.textContent = ms < 240 ? '⚡ 번개 같은 반응!' : '좋아요!';
          timer = setTimeout(next, 800);
        }
      });
      return {
        start() { next(); },
        finish() {
          clearTimeout(timer);
          if (!done) {
            while (trials.length < 5) trials.push(1000);
            api.set(avg(), false);
          }
        },
        record: () => (trials.length ? Math.round(avg()) + 'ms' : '미완료')
      };
    },

    // 12. 감각 10초 멈추기
    blind_10sec(el, api) {
      el.innerHTML = `
        <div class="mg-score-huge disp" id="b10Time">0.00</div>
        <div class="mg-inst" id="b10Msg">3초 뒤 숫자가 숨겨집니다!</div>
        <button class="mg-stop-circle disp" id="b10Btn">STOP</button>
      `;
      const tm = el.querySelector('#b10Time');
      const msg = el.querySelector('#b10Msg');
      const btn = el.querySelector('#b10Btn');
      let on = false, t0 = 0, rec = '미입력 (벌점 10초)';
      H.tap(btn, () => {
        if (!on) return;
        on = false;
        const sec = (A.db.now() - t0) / 1000;
        const err = Math.abs(sec - 10);
        api.set(err, true);
        tm.textContent = sec.toFixed(2);
        msg.textContent = err < 0.15 ? `🎯 소름! 오차 ${err.toFixed(2)}초` : `오차 ${err.toFixed(2)}초`;
        rec = `${sec.toFixed(2)}초 (오차 ${err.toFixed(2)}초)`;
        btn.style.opacity = '0.35';
        A.beep(780, 140, 0.12);
      });
      return {
        start(now) { on = true; t0 = now; },
        tick(now) {
          if (!on) return;
          const s = (now - t0) / 1000;
          if (s < 3) tm.textContent = s.toFixed(2);
          else { tm.textContent = '??.??'; msg.textContent = '마음속으로 세어 딱 10초에 STOP!'; }
        },
        finish() { if (on) { on = false; api.set(10, false); } },
        record: () => rec
      };
    },

    // 13. 두더지 팡팡
    mole_bonk(el, api) {
      el.innerHTML = `
        ${H.topBar('점수', '🐹 +1 · 👑 +3 · 💣 −2')}
        <div class="mg-grid g3" id="mbGrid"></div>
      `;
      const sc = H.scoreBox(el, api);
      const grid = el.querySelector('#mbGrid');
      const holes = Array.from({ length: 9 }, () => ({ type: '', timer: null }));
      grid.innerHTML = holes.map((_, i) =>
        `<button class="mg-cell" data-i="${i}" style="border-radius:50%;font-size:44px;background:radial-gradient(circle at 50% 70%,#070b1a 40%,#263675)"></button>`
      ).join('');
      const btns = [...grid.querySelectorAll('button')];
      let on = false, spawner = null;

      const clearHole = (i) => {
        holes[i].type = '';
        btns[i].textContent = '';
        btns[i].style.borderColor = 'var(--border)';
      };

      const spawn = () => {
        if (!on) return;
        const empty = holes.map((h, i) => (h.type ? -1 : i)).filter((i) => i >= 0);
        if (!empty.length) return;
        const idx = H.pick(empty);
        const r = Math.random();
        const type = r < 0.16 ? 'bomb' : r < 0.3 ? 'gold' : 'mole';
        holes[idx].type = type;
        btns[idx].textContent = type === 'bomb' ? '💣' : type === 'gold' ? '👑' : '🐹';
        btns[idx].style.borderColor = type === 'gold' ? '#ffd43b' : type === 'bomb' ? '#f43f5e' : '#4ade80';
        holes[idx].timer = setTimeout(() => clearHole(idx), 780 + H.rnd(480));
      };

      btns.forEach((b, i) => {
        H.tap(b, () => {
          if (!on || !holes[i].type) return;
          const t = holes[i].type;
          clearTimeout(holes[i].timer);
          clearHole(i);
          if (t === 'bomb') { sc.add(-2); H.flash(false); H.vib(120); A.beep(180, 140, 0.12); }
          else if (t === 'gold') { sc.add(3); H.flash(true); A.beep(1040, 100, 0.12); }
          else { sc.add(1); H.note(sc.v); }
        });
      });

      return {
        start() { on = true; spawn(); spawner = setInterval(spawn, 480); },
        finish() { on = false; clearInterval(spawner); holes.forEach((h) => clearTimeout(h.timer)); },
        record: () => sc.v + '점'
      };
    },

    // 14. 지정색 풍선잡기
    color_balloon(el, api) {
      const palette = [
        { name: '빨강', hex: '#ef4444' },
        { name: '파랑', hex: '#3b82f6' },
        { name: '노랑', hex: '#eab308' },
        { name: '초록', hex: '#22c55e' }
      ];
      el.innerHTML = `
        ${H.topBar('점수', '지시 색 풍선만 터뜨려요!')}
        <div id="cbTarget" class="p-card" style="padding:10px 16px;font-size:22px;font-weight:900"></div>
        <div class="mg-stage" id="cbStage"></div>
      `;
      const sc = H.scoreBox(el, api);
      const tgt = el.querySelector('#cbTarget');
      const stage = el.querySelector('#cbStage');
      let on = false, targetIdx = 0, balloons = [], spawnIv = null, switchIv = null, lastT = 0;

      const setTarget = () => {
        targetIdx = H.rnd(palette.length);
        const c = palette[targetIdx];
        tgt.innerHTML = `<span style="display:inline-block;width:18px;height:18px;border-radius:50%;background:${c.hex};vertical-align:middle;margin-right:8px"></span><span style="color:${c.hex}">${c.name}</span> 풍선만 터뜨리기!`;
      };
      setTarget();

      const spawn = () => {
        if (!on) return;
        const r = stage.getBoundingClientRect();
        const ci = Math.random() < 0.48 ? targetIdx : H.rnd(palette.length);
        const node = document.createElement('button');
        const x = 14 + Math.random() * Math.max(20, r.width - 74);
        node.style.cssText = `position:absolute;left:${x}px;top:${r.height + 10}px;width:58px;height:68px;border-radius:50% 50% 46% 46%;background:${palette[ci].hex};box-shadow:inset -8px -10px 0 rgba(0,0,0,.18);touch-action:none`;
        const b = { node, ci, y: r.height + 10, vy: 115 + Math.random() * 85, alive: true };
        H.tap(node, () => {
          if (!on || !b.alive) return;
          b.alive = false;
          node.remove();
          if (b.ci === targetIdx) { sc.add(2); H.note(sc.v); }
          else { sc.add(-1); H.flash(false); H.vib(80); }
        });
        stage.appendChild(node);
        balloons.push(b);
      };

      return {
        start(now) {
          on = true; lastT = now;
          spawnIv = setInterval(spawn, 420);
          switchIv = setInterval(setTarget, 5500);
        },
        tick(now) {
          if (!on) return;
          const dt = Math.min(0.05, (now - lastT) / 1000);
          lastT = now;
          balloons = balloons.filter((b) => {
            if (!b.alive) return false;
            b.y -= b.vy * dt;
            b.node.style.top = b.y + 'px';
            if (b.y < -80) { b.node.remove(); return false; }
            return true;
          });
        },
        finish() { on = false; clearInterval(spawnIv); clearInterval(switchIv); },
        record: () => sc.v + '점'
      };
    },

    // 15. 리듬 건반 질주 (피아노 타일)
    piano_dash(el, api) {
      el.innerHTML = `
        ${H.topBar('누른 건반', '맨 아래 검은 건반을 탭!')}
        <div id="pdBoard" style="display:grid;grid-template-columns:repeat(4,1fr);grid-template-rows:repeat(5,1fr);gap:5px;width:100%;max-width:400px;flex:1;max-height:60vh"></div>
      `;
      const sc = H.scoreBox(el, api);
      const board = el.querySelector('#pdBoard');
      let on = false, lockUntil = 0;
      const rows = Array.from({ length: 5 }, () => H.rnd(4));
      const draw = () => {
        board.innerHTML = '';
        for (let r = 0; r < 5; r++) {
          for (let c = 0; c < 4; c++) {
            const isBlack = rows[r] === c;
            const isBottom = r === 4;
            const cell = document.createElement('button');
            cell.style.cssText = `border-radius:10px;background:${isBlack ? (isBottom ? '#060918' : '#1b2554') : '#e2e8f0'};border:${isBlack && isBottom ? '3px solid var(--primary)' : '1px solid #334155'}`;
            if (isBlack && isBottom) cell.textContent = '🎵';
            H.tap(cell, () => {
              if (!on || performance.now() < lockUntil) return;
              if (r === 4 && isBlack) {
                rows.pop();
                rows.unshift(H.rnd(4));
                sc.add(1);
                H.note(sc.v);
                draw();
              } else {
                lockUntil = performance.now() + 360;
                cell.style.background = '#f43f5e';
                H.flash(false); H.vib(90);
              }
            });
            board.appendChild(cell);
          }
        }
      };
      draw();
      return { start() { on = true; }, finish() { on = false; }, record: () => sc.v + '개' };
    },

    // 16. 반전 화살표
    arrow_reverse(el, api) {
      const dirs = [
        { k: 'u', sym: '⬆️', opp: 'd' },
        { k: 'd', sym: '⬇️', opp: 'u' },
        { k: 'l', sym: '⬅️', opp: 'r' },
        { k: 'r', sym: '➡️', opp: 'l' }
      ];
      el.innerHTML = `
        ${H.topBar('점수', '파랑 = 그대로 · 빨강 = 반대!')}
        <div id="arCard" class="p-card" style="display:flex;flex-direction:column;align-items:center;gap:4px">
          <div id="arRule" style="font-size:17px;font-weight:900"></div>
          <div id="arSym" style="font-size:92px;line-height:1.1">⬆️</div>
        </div>
        <div class="mg-pad">
          <button style="grid-area:u" data-d="u">⬆️</button>
          <button style="grid-area:l" data-d="l">⬅️</button>
          <button style="grid-area:r" data-d="r">➡️</button>
          <button style="grid-area:d" data-d="d">⬇️</button>
        </div>
      `;
      const sc = H.scoreBox(el, api);
      const card = el.querySelector('#arCard');
      const rule = el.querySelector('#arRule');
      const sym = el.querySelector('#arSym');
      let on = false, want = 'u';
      const next = () => {
        const d = H.pick(dirs);
        const rev = Math.random() < 0.45;
        want = rev ? d.opp : d.k;
        card.style.borderColor = rev ? '#f43f5e' : '#38bdf8';
        card.style.background = rev ? 'rgba(136,19,55,0.45)' : 'rgba(12,74,110,0.45)';
        rule.textContent = rev ? '🔴 반대로 누르세요!' : '🔵 그대로 누르세요!';
        rule.style.color = rev ? '#fda4af' : '#7dd3fc';
        sym.textContent = d.sym;
      };
      next();
      el.querySelectorAll('.mg-pad button').forEach((b) => {
        H.tap(b, () => {
          if (!on) return;
          if (b.dataset.d === want) { sc.add(1); H.note(sc.v); next(); }
          else { sc.add(-1); H.flash(false); H.vib(70); next(); }
        });
      });
      return { start() { on = true; }, finish() { on = false; }, record: () => sc.v + '점' };
    },

    // 17. 골든 존 스톱
    needle_stop(el, api) {
      el.innerHTML = `
        ${H.topBar('점수', '노란 중앙 구역에 바늘이 올 때 탭!')}
        <div style="position:relative;width:100%;max-width:420px;height:66px;background:#0d1430;border:2px solid var(--border);border-radius:16px;overflow:hidden">
          <div style="position:absolute;left:32%;width:36%;top:0;bottom:0;background:rgba(34,211,238,0.22)"></div>
          <div style="position:absolute;left:41%;width:18%;top:0;bottom:0;background:rgba(74,222,128,0.38)"></div>
          <div style="position:absolute;left:46%;width:8%;top:0;bottom:0;background:var(--accent)"></div>
          <div id="nsNeedle" style="position:absolute;top:0;bottom:0;left:50%;width:6px;margin-left:-3px;background:#fff;box-shadow:0 0 12px #fff"></div>
        </div>
        <div class="mg-judge" id="nsJudge">타이밍을 노려요!</div>
        <button class="mg-big-btn disp" id="nsBtn">STOP! 🎯</button>
      `;
      const sc = H.scoreBox(el, api);
      const needle = el.querySelector('#nsNeedle');
      const judge = el.querySelector('#nsJudge');
      let on = false, pos = 0, dir = 1, speed = 1.25, lastT = 0;
      H.tap(el.querySelector('#nsBtn'), () => {
        if (!on) return;
        const dist = Math.abs(pos - 0.5);
        if (dist <= 0.045) { sc.add(3); judge.textContent = '✨ PERFECT +3'; judge.style.color = '#ffd43b'; A.beep(980, 90, 0.12); }
        else if (dist <= 0.095) { sc.add(2); judge.textContent = '👍 GREAT +2'; judge.style.color = '#4ade80'; A.beep(740, 80, 0.1); }
        else if (dist <= 0.185) { sc.add(1); judge.textContent = '👌 GOOD +1'; judge.style.color = '#22d3ee'; A.beep(540, 70, 0.08); }
        else { judge.textContent = '💨 MISS'; judge.style.color = '#fb7185'; H.flash(false); }
        speed = Math.min(2.3, speed + 0.04);
      });
      return {
        start(now) { on = true; lastT = now; },
        tick(now) {
          if (!on) return;
          const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
          pos += dir * speed * dt;
          if (pos >= 1) { pos = 1; dir = -1; }
          if (pos <= 0) { pos = 0; dir = 1; }
          needle.style.left = (pos * 100).toFixed(1) + '%';
        },
        finish() { on = false; },
        record: () => sc.v + '점'
      };
    },

    // 18. 서부 결투 (가짜 신호 회피)
    quick_draw(el, api) {
      el.innerHTML = `
        ${H.topBar('점수', '"발사!"에만 탭! 가짜 신호엔 참기!')}
        <div id="qdBox" class="p-card" style="padding:26px 18px;border-width:3px">
          <div id="qdIcon" style="font-size:74px;line-height:1">🤠</div>
          <div id="qdWord" class="disp" style="font-size:44px;margin-top:8px">기다리세요...</div>
        </div>
        <button class="mg-big-btn disp" id="qdBtn">🔫 발사!</button>
      `;
      const sc = H.scoreBox(el, api);
      const box = el.querySelector('#qdBox');
      const icon = el.querySelector('#qdIcon');
      const word = el.querySelector('#qdWord');
      const fakes = ['잠깐!', '아직!', '속았지?', '가짜!'];
      let on = false, state = 'wait', timer = null, fireAt = 0;

      const schedule = () => {
        if (!on) return;
        state = 'wait';
        box.style.borderColor = 'var(--border)';
        box.style.background = 'rgba(24,34,78,0.92)';
        icon.textContent = '🤠';
        word.textContent = '집중...';
        timer = setTimeout(() => {
          if (!on) return;
          const isReal = Math.random() < 0.62;
          if (isReal) {
            state = 'real'; fireAt = performance.now();
            box.style.borderColor = '#4ade80'; box.style.background = 'rgba(20,83,45,0.6)';
            icon.textContent = '💥'; word.textContent = '발사!!';
            A.beep(900, 80, 0.12);
            timer = setTimeout(schedule, 1100);
          } else {
            state = 'fake';
            box.style.borderColor = '#f43f5e'; box.style.background = 'rgba(136,19,55,0.55)';
            icon.textContent = '😈'; word.textContent = H.pick(fakes);
            timer = setTimeout(schedule, 950);
          }
        }, 700 + Math.random() * 1400);
      };

      H.tap(el.querySelector('#qdBtn'), () => {
        if (!on) return;
        clearTimeout(timer);
        if (state === 'real') {
          const ms = performance.now() - fireAt;
          const pts = ms < 320 ? 3 : ms < 550 ? 2 : 1;
          sc.add(pts);
          word.textContent = `🎯 명중 +${pts} (${Math.round(ms)}ms)`;
          H.flash(true); A.beep(1040, 90, 0.1);
          timer = setTimeout(schedule, 550);
        } else {
          sc.add(-2);
          word.textContent = '💥 성급했어요! −2점';
          H.flash(false); H.vib(120); A.beep(180, 150, 0.12);
          timer = setTimeout(schedule, 650);
        }
        state = 'gap';
      });

      return {
        start() { on = true; schedule(); },
        finish() { on = false; clearTimeout(timer); },
        record: () => sc.v + '점'
      };
    },

    // 19. 노트 히트 (3레인 리듬)
    rhythm_drop(el, api) {
      el.innerHTML = `
        ${H.topBar('점수', '노트가 판정선에 닿을 때 탭!')}
        <div class="mg-stage" id="rdStage">
          <canvas id="rdCv" class="mg-canvas"></canvas>
        </div>
        <div class="mg-opts three" id="rdBtns">
          <button class="mg-opt" data-l="0" style="border-color:#ff3e8a;font-size:26px">💗</button>
          <button class="mg-opt" data-l="1" style="border-color:#ffd43b;font-size:26px">💛</button>
          <button class="mg-opt" data-l="2" style="border-color:#22d3ee;font-size:26px">💙</button>
        </div>
      `;
      const sc = H.scoreBox(el, api);
      const cv = el.querySelector('#rdCv');
      const ctx = cv.getContext('2d');
      const colors = ['#ff3e8a', '#ffd43b', '#22d3ee'];
      let on = false, notes = [], spawnAcc = 0, lastT = 0, msg = '', msgT = 0;

      const resize = () => {
        const r = cv.parentElement.getBoundingClientRect();
        cv.width = Math.max(240, Math.floor(r.width));
        cv.height = Math.max(200, Math.floor(r.height));
      };
      resize();

      el.querySelectorAll('#rdBtns button').forEach((b) => {
        H.tap(b, () => {
          if (!on) return;
          const lane = +b.dataset.l;
          const hitY = cv.height * 0.84;
          let bestIdx = -1, bestDist = 999;
          notes.forEach((n, idx) => {
            if (n.lane === lane) {
              const d = Math.abs(n.y - hitY);
              if (d < bestDist) { bestDist = d; bestIdx = idx; }
            }
          });
          if (bestIdx >= 0 && bestDist < 42) {
            notes.splice(bestIdx, 1);
            const pts = bestDist < 16 ? 3 : bestDist < 30 ? 2 : 1;
            sc.add(pts);
            msg = pts === 3 ? 'PERFECT +3' : pts === 2 ? 'GREAT +2' : 'GOOD +1';
            msgT = performance.now() + 450;
            H.note(lane + pts);
          } else {
            sc.add(-1);
            msg = 'MISS -1'; msgT = performance.now() + 350;
            H.flash(false);
          }
        });
      });

      return {
        start(now) { on = true; lastT = now; resize(); },
        tick(now) {
          if (!on) return;
          const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
          spawnAcc += dt;
          if (spawnAcc > 0.44) {
            spawnAcc = 0;
            notes.push({ lane: H.rnd(3), y: -16 });
          }
          const w = cv.width, h = cv.height, lw = w / 3, hitY = h * 0.84;
          ctx.clearRect(0, 0, w, h);
          // 레인 구분선 & 판정선
          ctx.strokeStyle = 'rgba(158,176,224,0.22)';
          for (let i = 1; i < 3; i++) { ctx.beginPath(); ctx.moveTo(lw * i, 0); ctx.lineTo(lw * i, h); ctx.stroke(); }
          ctx.fillStyle = 'rgba(255,212,59,0.25)';
          ctx.fillRect(0, hitY - 12, w, 24);
          ctx.strokeStyle = '#ffd43b'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(0, hitY); ctx.lineTo(w, hitY); ctx.stroke();

          notes = notes.filter((n) => {
            n.y += h * 0.62 * dt;
            if (n.y > h + 20) return false;
            ctx.fillStyle = colors[n.lane];
            ctx.beginPath();
            ctx.roundRect(n.lane * lw + 12, n.y - 11, lw - 24, 22, 10);
            ctx.fill();
            return true;
          });
          if (performance.now() < msgT) {
            ctx.fillStyle = '#fff'; ctx.font = 'bold 22px Pretendard,sans-serif'; ctx.textAlign = 'center';
            ctx.fillText(msg, w / 2, h * 0.32);
          }
        },
        finish() { on = false; },
        record: () => sc.v + '점'
      };
    },

    // 20. 시한폭탄 해체
    bomb_defuse(el, api) {
      const wires = [
        { k: 'R', name: '빨강', hex: '#ef4444' },
        { k: 'B', name: '파랑', hex: '#3b82f6' },
        { k: 'Y', name: '노랑', hex: '#eab308' },
        { k: 'G', name: '초록', hex: '#22c55e' }
      ];
      el.innerHTML = `
        ${H.topBar('해체한 폭탄', '순서대로 전선을 자르세요!')}
        <div class="p-card" style="display:flex;flex-direction:column;align-items:center;gap:12px">
          <div style="font-size:48px">💣</div>
          <div id="bdSeq" style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap"></div>
        </div>
        <div class="mg-opts" id="bdBtns"></div>
      `;
      const sc = H.scoreBox(el, api);
      const seqEl = el.querySelector('#bdSeq');
      const btnsEl = el.querySelector('#bdBtns');
      let on = false, seq = [], step = 0, len = 3;

      const drawSeq = () => {
        seqEl.innerHTML = seq.map((w, i) =>
          `<span style="width:42px;height:42px;border-radius:50%;background:${w.hex};display:inline-flex;align-items:center;justify-content:center;font-weight:900;color:#0b1026;opacity:${i < step ? 0.25 : 1};border:${i === step ? '3px solid #fff' : '2px solid transparent'}">${i < step ? '✓' : i + 1}</span>`
        ).join('');
      };
      const nextBomb = () => {
        seq = Array.from({ length: len }, () => H.pick(wires));
        step = 0;
        drawSeq();
      };
      btnsEl.innerHTML = wires.map((w) =>
        `<button class="mg-opt" data-k="${w.k}" style="background:${w.hex};color:#0b1026;border-color:rgba(255,255,255,0.45);font-size:22px">✂️ ${w.name}</button>`
      ).join('');
      btnsEl.querySelectorAll('button').forEach((b) => {
        H.tap(b, () => {
          if (!on) return;
          if (b.dataset.k === seq[step].k) {
            step++; H.note(step);
            if (step >= seq.length) {
              sc.add(1);
              len = Math.min(6, 3 + Math.floor(sc.v / 3));
              H.flash(true); A.beep(960, 100, 0.12);
              nextBomb();
            } else drawSeq();
          } else {
            step = 0; H.flash(false); H.vib(90); drawSeq();
          }
        });
      });
      nextBomb();
      return { start() { on = true; }, finish() { on = false; }, record: () => sc.v + '개' };
    }
  });
})();
