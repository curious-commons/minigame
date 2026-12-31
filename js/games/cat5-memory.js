// 카테고리 5: 기억·눈썰미·정밀 (10종)
(function () {
  const A = window.ARCADE;
  const H = A.H;

  Object.assign(A.IMPL, {
    // 41. 불빛 순서 기억 (사이먼)
    pattern_echo(el, api) {
      const colors = ['#ef4444','#f97316','#eab308','#22c55e','#14b8a6','#3b82f6','#6366f1','#a855f7','#ec4899'];
      el.innerHTML = `
        ${H.topBar('성공 횟수', '반짝인 순서대로 누르세요!')}
        <div class="mg-inst" id="peMsg">순서를 잘 보세요!</div>
        <div class="mg-grid g3" id="peGrid"></div>
      `;
      const sc = H.scoreBox(el, api);
      const msg = el.querySelector('#peMsg');
      const grid = el.querySelector('#peGrid');
      grid.innerHTML = colors.map((c, i) =>
        `<button class="mg-cell" data-i="${i}" style="background:${c};opacity:0.28;border:0"></button>`
      ).join('');
      const pads = [...grid.querySelectorAll('button')];
      let on = false, seq = [], inputIdx = 0, showing = false, timers = [];

      const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };
      const flashPad = (idx, ms = 320) => {
        pads[idx].style.opacity = '1';
        pads[idx].style.transform = 'scale(1.06)';
        H.note(idx);
        timers.push(setTimeout(() => { pads[idx].style.opacity = '0.28'; pads[idx].style.transform = ''; }, ms));
      };
      const playSeq = () => {
        showing = true; inputIdx = 0; msg.textContent = `👀 집중! (${seq.length}칸)`;
        seq.forEach((p, idx) => {
          timers.push(setTimeout(() => flashPad(p, 290), 380 + idx * 420));
        });
        timers.push(setTimeout(() => { showing = false; msg.textContent = '👆 순서대로 눌러요!'; }, 380 + seq.length * 420));
      };
      const nextRound = (reset) => {
        if (reset) seq = [H.rnd(9), H.rnd(9)];
        else seq.push(H.rnd(9));
        playSeq();
      };

      pads.forEach((p, i) => {
        H.tap(p, () => {
          if (!on || showing) return;
          flashPad(i, 160);
          if (i === seq[inputIdx]) {
            inputIdx++;
            if (inputIdx >= seq.length) {
              sc.add(1); msg.textContent = '🎉 성공!';
              H.flash(true);
              timers.push(setTimeout(() => nextRound(false), 500));
            }
          } else {
            msg.textContent = '💥 틀렸어요! 처음부터 다시';
            H.flash(false); H.vib(120);
            timers.push(setTimeout(() => nextRound(true), 650));
          }
        });
      });

      return {
        start() { on = true; nextRound(true); },
        finish() { on = false; clearTimers(); },
        record: () => sc.v + '회'
      };
    },

    // 42. 순간 숫자 암기
    digit_flash(el, api) {
      el.innerHTML = `
        ${H.topBar('성공 횟수', '잠깐 뜨는 숫자를 외워 입력하세요!')}
        <div class="p-card" style="padding:14px">
          <div id="dfMsg" class="mg-sub">숫자를 기억하세요</div>
          <div id="dfDisp" class="disp" style="font-size:44px;letter-spacing:.14em;color:var(--accent);min-height:54px"></div>
        </div>
        ${H.keypadHTML()}
      `;
      const sc = H.scoreBox(el, api);
      const msg = el.querySelector('#dfMsg');
      const disp = el.querySelector('#dfDisp');
      let on = false, len = 3, target = '', buf = '', canInput = false, timer = null;

      const showNew = () => {
        canInput = false; buf = '';
        target = Array.from({ length: len }, () => H.rnd(10)).join('');
        msg.textContent = `👀 ${len}자리 숫자를 외우세요!`;
        disp.textContent = target;
        disp.style.color = '#22d3ee';
        timer = setTimeout(() => {
          canInput = true;
          msg.textContent = '⌨️ 기억한 숫자를 입력하고 확인!';
          disp.textContent = '_'.repeat(len);
          disp.style.color = '#ffd43b';
        }, 900 + len * 260);
      };

      H.bindKeypad(el, (k) => {
        if (!on || !canInput) return;
        if (k === 'del') { buf = buf.slice(0, -1); disp.textContent = buf || '_'.repeat(len); return; }
        if (k === 'ok') {
          if (buf === target) {
            sc.add(1); len = Math.min(8, len + 1);
            H.flash(true); A.beep(980, 100, 0.12);
            showNew();
          } else {
            len = Math.max(3, len - 1);
            msg.textContent = `❌ 정답은 ${target}!`;
            H.flash(false); H.vib(100);
            canInput = false;
            timer = setTimeout(showNew, 900);
          }
          return;
        }
        if (buf.length < len) { buf += k; disp.textContent = buf; }
      });

      return {
        start() { on = true; showNew(); },
        finish() { on = false; clearTimeout(timer); },
        record: () => sc.v + '회'
      };
    },

    // 43. 그림 짝 맞추기
    card_match(el, api) {
      const pool = ['🐶','🐱','🦊','🐼','🦁','🐸','🐙','🦄','🍉','🍩','🚀','⚽'];
      el.innerHTML = `
        ${H.topBar('맞춘 쌍', '같은 그림 카드 두 장을 찾으세요!')}
        <div class="mg-grid g4" id="cmGrid"></div>
      `;
      const sc = H.scoreBox(el, api);
      const grid = el.querySelector('#cmGrid');
      let on = false, open = [], lock = false, left = 0, timer = null;

      const build = () => {
        open = []; lock = false; left = 8;
        const icons = H.shuffle(pool).slice(0, 8);
        const deck = H.shuffle([...icons, ...icons]);
        grid.innerHTML = deck.map((ic, i) =>
          `<button class="mg-cell" data-i="${i}" data-ic="${ic}" style="background:linear-gradient(135deg,#ff8524,#f59e0b);color:#ffffff;font-size:30px">?</button>`
        ).join('');
        grid.querySelectorAll('button').forEach((b) => {
          H.tap(b, () => {
            if (!on || lock || b.dataset.matched || open.includes(b)) return;
            b.textContent = b.dataset.ic;
            b.style.background = '#f8faff'; b.style.color = '#0b1026';
            open.push(b);
            if (open.length === 2) {
              const [a, c] = open;
              if (a.dataset.ic === c.dataset.ic) {
                a.dataset.matched = '1'; c.dataset.matched = '1';
                a.style.background = '#dcfce7'; c.style.background = '#dcfce7';
                open = []; left--; sc.add(1); H.note(sc.v);
                if (left <= 0) timer = setTimeout(build, 350);
              } else {
                lock = true;
                timer = setTimeout(() => {
                  [a, c].forEach((x) => { x.textContent = '?'; x.style.background = 'linear-gradient(135deg,#ff8524,#f59e0b)'; x.style.color = '#fff'; });
                  open = []; lock = false;
                }, 460);
              }
            }
          });
        });
      };
      build();
      return { start() { on = true; }, finish() { on = false; clearTimeout(timer); }, record: () => sc.v + '쌍' };
    },

    // 44. 미세 색감 찾기
    tint_finder(el, api) {
      el.innerHTML = `
        ${H.topBar('단계', '살짝 다른 색 칸 하나를 찾으세요!')}
        <div class="mg-grid" id="tfGrid" style="max-width:min(400px,54vh)"></div>
      `;
      const sc = H.scoreBox(el, api);
      const grid = el.querySelector('#tfGrid');
      let on = false, lv = 1;

      const next = () => {
        const size = Math.min(5, 2 + Math.floor((lv + 1) / 3));
        const total = size * size;
        const ans = H.rnd(total);
        const hue = H.rnd(360);
        const sat = 65 + H.rnd(20);
        const lig = 44 + H.rnd(14);
        const diff = Math.max(4, 24 - lv * 1.4);
        const oddLig = lig + (Math.random() < 0.5 ? diff : -diff);
        grid.style.gridTemplateColumns = `repeat(${size}, 1fr)`;
        grid.innerHTML = Array.from({ length: total }, (_, i) =>
          `<button class="mg-cell" data-i="${i}" style="border:0;background:hsl(${hue},${sat}%,${i === ans ? oddLig : lig}%)"></button>`
        ).join('');
        grid.querySelectorAll('button').forEach((b) => {
          H.tap(b, () => {
            if (!on) return;
            if (+b.dataset.i === ans) { sc.add(1); lv++; H.note(lv); next(); }
            else { H.flash(false); H.vib(60); }
          });
        });
      };
      next();
      return { start() { on = true; }, finish() { on = false; }, record: () => sc.v + '단계' };
    },

    // 45. 숨은 한글 찾기
    hidden_glyph(el, api) {
      el.innerHTML = `
        ${H.topBar('찾은 개수', '다른 글자 하나를 빠르게 찾으세요!')}
        <div class="mg-grid g4" id="hgGrid" style="max-width:min(400px,54vh)"></div>
      `;
      const sc = H.scoreBox(el, api);
      const grid = el.querySelector('#hgGrid');
      let on = false, lv = 0;

      const next = () => {
        const [main, odd] = H.pick(A.GLYPH_PAIRS);
        const size = lv < 3 ? 3 : lv < 8 ? 4 : 5;
        const total = size * size;
        const ans = H.rnd(total);
        grid.style.gridTemplateColumns = `repeat(${size}, 1fr)`;
        grid.innerHTML = Array.from({ length: total }, (_, i) =>
          `<button class="mg-cell" data-i="${i}" style="font-size:${size === 5 ? 20 : 26}px">${i === ans ? odd : main}</button>`
        ).join('');
        grid.querySelectorAll('button').forEach((b) => {
          H.tap(b, () => {
            if (!on) return;
            if (+b.dataset.i === ans) { sc.add(1); lv++; H.note(lv); next(); }
            else { b.classList.add('bad'); setTimeout(() => b.classList.remove('bad'), 200); H.flash(false); }
          });
        });
      };
      next();
      return { start() { on = true; }, finish() { on = false; }, record: () => sc.v + '개' };
    },

    // 46. 완벽한 원 그리기
    perfect_circle(el, api) {
      el.innerHTML = `
        ${H.topBar('최고 진원도', '한 번에 둥근 원을 그려보세요!')}
        <div class="mg-inst" id="pcMsg">화면에 손가락으로 원을 그리세요</div>
        <div class="mg-stage"><canvas id="pcCv" class="mg-canvas"></canvas></div>
      `;
      const sc = H.scoreBox(el, api);
      const msg = el.querySelector('#pcMsg');
      const cv = el.querySelector('#pcCv');
      const ctx = cv.getContext('2d');
      let on = false, drawing = false, pts = [], best = 0;

      const resize = () => { const r = cv.parentElement.getBoundingClientRect(); cv.width = Math.max(240, r.width); cv.height = Math.max(220, r.height); };
      resize();
      const getPt = (e) => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };

      const drawPts = () => {
        ctx.clearRect(0, 0, cv.width, cv.height);
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        ctx.beginPath(); ctx.arc(cv.width / 2, cv.height / 2, 5, 0, Math.PI * 2); ctx.fill();
        if (pts.length < 2) return;
        ctx.strokeStyle = '#22d3ee'; ctx.lineWidth = 5; ctx.lineCap = 'round';
        ctx.beginPath();
        pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
        ctx.stroke();
      };

      const scoreCircle = () => {
        if (pts.length < 18) { msg.textContent = '조금 더 크게 한 바퀴 그려주세요!'; return; }
        let cx = 0, cy = 0;
        pts.forEach((p) => { cx += p.x; cy += p.y; });
        cx /= pts.length; cy /= pts.length;
        const radii = pts.map((p) => Math.hypot(p.x - cx, p.y - cy));
        const meanR = radii.reduce((a, b) => a + b, 0) / radii.length;
        if (meanR < 28) { msg.textContent = '원이 너무 작아요! 크게 그려주세요'; return; }
        const avgDev = radii.reduce((a, r) => a + Math.abs(r - meanR), 0) / radii.length;
        const closeErr = Math.hypot(pts[0].x - pts[pts.length - 1].x, pts[0].y - pts[pts.length - 1].y) / meanR;
        // 각도 커버리지 확인 (최소 한 바퀴)
        const angs = pts.map((p) => Math.atan2(p.y - cy, p.x - cx));
        let sweep = 0;
        for (let i = 1; i < angs.length; i++) {
          let da = angs[i] - angs[i - 1];
          if (da > Math.PI) da -= Math.PI * 2;
          if (da < -Math.PI) da += Math.PI * 2;
          sweep += da;
        }
        const covPen = Math.max(0, 1 - Math.abs(sweep) / (Math.PI * 1.85)) * 45;
        const pct = Math.max(0, Math.min(99, Math.round(100 - (avgDev / meanR) * 190 - Math.min(25, closeErr * 22) - covPen)));
        msg.textContent = pct >= 90 ? `✨ 경이로운 원! ${pct}%` : `이번 기록: ${pct}% (다시 도전 가능!)`;
        if (pct > best) { best = pct; sc.set(best); H.flash(true); A.beep(880, 110, 0.12); }
      };

      cv.addEventListener('pointerdown', (e) => { e.preventDefault(); if (!on) return; drawing = true; pts = [getPt(e)]; drawPts(); });
      cv.addEventListener('pointermove', (e) => { if (!on || !drawing) return; pts.push(getPt(e)); drawPts(); });
      const end = () => { if (!drawing) return; drawing = false; scoreCircle(); };
      cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);

      return { start() { on = true; resize(); drawPts(); }, finish() { on = false; }, record: () => best + '%' };
    },

    // 47. 몇 개일까? (이모지 카운트)
    emoji_count(el, api) {
      const icons = ['🍎', '⭐', '💎', '🐸', '🎈', '🍩', '🌸'];
      el.innerHTML = `
        ${H.topBar('정답 수', '목표 이모지가 몇 개인지 세어보세요!')}
        <div class="mg-inst" id="ecTarget"></div>
        <div class="p-card" id="ecBox" style="display:grid;grid-template-columns:repeat(6,1fr);gap:6px;font-size:26px;padding:12px"></div>
        <div class="mg-opts" id="ecOpts"></div>
      `;
      const sc = H.scoreBox(el, api);
      const tgt = el.querySelector('#ecTarget');
      const box = el.querySelector('#ecBox');
      const opts = el.querySelector('#ecOpts');
      let on = false, ans = 0;

      const next = () => {
        const picked = H.shuffle(icons).slice(0, 4);
        const goal = picked[0];
        ans = 3 + H.rnd(8);
        const cells = Array.from({ length: ans }, () => goal);
        while (cells.length < 24) cells.push(H.pick(picked.slice(1)));
        tgt.innerHTML = `화면 속 <span style="font-size:30px">${goal}</span> 는 모두 몇 개?`;
        box.innerHTML = H.shuffle(cells).map((ic) => `<span>${ic}</span>`).join('');
        const set = new Set([ans]);
        while (set.size < 4) {
          const c = ans + H.pick([-3, -2, -1, 1, 2, 3]);
          if (c >= 1 && c <= 18) set.add(c);
        }
        opts.innerHTML = H.shuffle([...set]).map((v) => `<button class="mg-opt" data-v="${v}" style="font-size:26px">${v}개</button>`).join('');
        opts.querySelectorAll('button').forEach((b) => {
          H.tap(b, () => {
            if (!on) return;
            if (+b.dataset.v === ans) { sc.add(1); H.note(sc.v); next(); }
            else { b.classList.add('bad'); H.flash(false); H.vib(70); }
          });
        });
      };
      next();
      return { start() { on = true; }, finish() { on = false; }, record: () => sc.v + '개' };
    },

    // 48. 타일 위치 기억
    grid_memory(el, api) {
      el.innerHTML = `
        ${H.topBar('클리어 단계', '빛난 타일 위치를 모두 기억해 탭!')}
        <div class="mg-inst" id="gmMsg">타일 위치를 외우세요!</div>
        <div class="mg-grid g4" id="gmGrid" style="max-width:min(380px,50vh)"></div>
      `;
      const sc = H.scoreBox(el, api);
      const msg = el.querySelector('#gmMsg');
      const grid = el.querySelector('#gmGrid');
      let on = false, lv = 1, targets = new Set(), found = new Set(), phase = 'idle', timer = null;

      const buildRound = () => {
        const count = Math.min(9, 2 + lv);
        const all = H.shuffle(Array.from({ length: 16 }, (_, i) => i));
        targets = new Set(all.slice(0, count));
        found = new Set();
        phase = 'show';
        msg.textContent = `👀 빛나는 ${count}칸을 외우세요!`;
        grid.innerHTML = Array.from({ length: 16 }, (_, i) =>
          `<button class="mg-cell" data-i="${i}" style="background:${targets.has(i) ? '#22d3ee' : 'var(--surface)'}"></button>`
        ).join('');
        const btns = [...grid.querySelectorAll('button')];
        timer = setTimeout(() => {
          phase = 'play';
          msg.textContent = '👆 기억한 위치를 모두 탭하세요!';
          btns.forEach((b) => { b.style.background = 'var(--surface)'; });
        }, 1250);
        btns.forEach((b) => {
          H.tap(b, () => {
            if (!on || phase !== 'play') return;
            const i = +b.dataset.i;
            if (found.has(i)) return;
            if (targets.has(i)) {
              found.add(i); b.classList.add('ok'); H.note(found.size);
              if (found.size === targets.size) {
                sc.add(1); lv++; phase = 'gap';
                msg.textContent = '🎉 완벽해요!';
                timer = setTimeout(buildRound, 450);
              }
            } else {
              b.classList.add('bad'); H.flash(false); H.vib(90);
              phase = 'gap'; lv = Math.max(1, lv - 1);
              msg.textContent = '💥 아쉬워요! 다시 도전';
              timer = setTimeout(buildRound, 650);
            }
          });
        });
      };

      return {
        start() { on = true; buildRound(); },
        finish() { on = false; clearTimeout(timer); },
        record: () => sc.v + '단계'
      };
    },

    // 49. 똑같은 그림 찾기
    mirror_match(el, api) {
      const icons = ['🦊','🐼','🐸','🐙','🍎','🍉','⭐','🔥','🚀','🎸','💎','🎈'];
      el.innerHTML = `
        ${H.topBar('정답 수', '위 샘플과 완전히 같은 카드를 고르세요!')}
        <div class="p-card" style="padding:14px">
          <div class="mg-sub">샘플 패턴</div>
          <div id="mmSample" style="font-size:38px;letter-spacing:6px;margin-top:4px"></div>
        </div>
        <div class="mg-opts" id="mmOpts"></div>
      `;
      const sc = H.scoreBox(el, api);
      const sampleEl = el.querySelector('#mmSample');
      const optsEl = el.querySelector('#mmOpts');
      let on = false;

      const next = () => {
        const base = H.shuffle(icons).slice(0, 4);
        const answer = base.join('');
        sampleEl.textContent = answer;
        const fakes = new Set();
        // 뒤집기, 인접 교환, 하나 교체로 교묘한 오답 생성
        fakes.add(base.slice().reverse().join(''));
        const swap = base.slice(); [swap[1], swap[2]] = [swap[2], swap[1]]; fakes.add(swap.join(''));
        const swap2 = base.slice(); [swap2[0], swap2[3]] = [swap2[3], swap2[0]]; fakes.add(swap2.join(''));
        const repl = base.slice(); repl[H.rnd(4)] = H.pick(icons.filter((x) => !base.includes(x))); fakes.add(repl.join(''));
        fakes.delete(answer);
        const list = H.shuffle([answer, ...[...fakes].slice(0, 3)]);
        optsEl.innerHTML = list.map((s) =>
          `<button class="mg-opt" data-ok="${s === answer ? 1 : 0}" style="font-size:26px;letter-spacing:2px;padding:18px 6px">${s}</button>`
        ).join('');
        optsEl.querySelectorAll('button').forEach((b) => {
          H.tap(b, () => {
            if (!on) return;
            if (b.dataset.ok === '1') { sc.add(1); H.note(sc.v); next(); }
            else { b.classList.add('bad'); H.flash(false); H.vib(70); }
          });
        });
      };
      next();
      return { start() { on = true; }, finish() { on = false; }, record: () => sc.v + '개' };
    },

    // 50. 눈대중 길이 맞추기
    line_measure(el, api) {
      el.innerHTML = `
        ${H.topBar('점수', '목표 %에 맞춰 막대를 멈추세요!')}
        <div class="p-card">
          <div style="font-size:16px;color:var(--muted)">목표 길이</div>
          <div id="lmGoal" class="disp" style="font-size:58px;color:var(--accent)">50%</div>
          <div style="width:100%;height:34px;background:#f1efe9;border:2px solid var(--border);border-radius:12px;overflow:hidden;margin-top:10px">
            <div id="lmFill" style="height:100%;width:0%;background:linear-gradient(90deg,#22d3ee,#ff3e8a)"></div>
          </div>
          <div id="lmRes" class="mg-judge" style="margin-top:8px;font-size:22px"></div>
        </div>
        <button class="mg-big-btn disp" id="lmBtn">STOP! 📏</button>
      `;
      const sc = H.scoreBox(el, api);
      const goalEl = el.querySelector('#lmGoal');
      const fillEl = el.querySelector('#lmFill');
      const resEl = el.querySelector('#lmRes');
      let on = false, goal = 50, cur = 0, dir = 1, paused = false, lastT = 0, timer = null;

      const nextGoal = () => {
        goal = 15 + H.rnd(71);
        cur = 0; dir = 1; paused = false;
        goalEl.textContent = goal + '%';
        fillEl.style.width = '0%';
      };
      nextGoal();

      H.tap(el.querySelector('#lmBtn'), () => {
        if (!on || paused) return;
        paused = true;
        const pct = Math.round(cur);
        const err = Math.abs(pct - goal);
        const pts = err <= 2 ? 5 : err <= 5 ? 3 : err <= 10 ? 1 : 0;
        sc.add(pts);
        resEl.textContent = `${pct}% 정지! (오차 ${err}% · +${pts}점)`;
        resEl.style.color = pts >= 3 ? '#4ade80' : pts > 0 ? '#ffd43b' : '#fb7185';
        if (pts >= 3) A.beep(920, 90, 0.1);
        else if (pts === 0) H.flash(false);
        timer = setTimeout(nextGoal, 550);
      });

      return {
        start(now) { on = true; lastT = now; },
        tick(now) {
          if (!on || paused) return;
          const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
          cur += dir * 68 * dt;
          if (cur >= 100) { cur = 100; dir = -1; }
          if (cur <= 0) { cur = 0; dir = 1; }
          fillEl.style.width = cur.toFixed(1) + '%';
        },
        finish() { on = false; clearTimeout(timer); },
        record: () => sc.v + '점'
      };
    }
  });
})();
