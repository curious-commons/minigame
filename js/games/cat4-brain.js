// 카테고리 4: 두뇌·수리 (10종)
(function () {
  const A = window.ARCADE;
  const H = A.H;

  Object.assign(A.IMPL, {
    // 31. 스피드 암산
    speed_math(el, api) {
      el.innerHTML = `
        ${H.topBar('맞힌 문제', '빠르게 정답을 고르세요!')}
        <div class="p-card"><div id="smQ" class="disp" style="font-size:46px;color:var(--accent)"></div></div>
        <div class="mg-opts" id="smOpts"></div>
      `;
      const sc = H.scoreBox(el, api);
      const qEl = el.querySelector('#smQ');
      const optsEl = el.querySelector('#smOpts');
      let on = false, ans = 0, lockUntil = 0;

      const next = () => {
        const op = H.pick(['+', '-', '×']);
        let a, b;
        if (op === '+') { a = 5 + H.rnd(28); b = 5 + H.rnd(28); ans = a + b; }
        else if (op === '-') { a = 15 + H.rnd(35); b = 3 + H.rnd(a - 2); ans = a - b; }
        else { a = 2 + H.rnd(8); b = 2 + H.rnd(8); ans = a * b; }
        qEl.textContent = `${a} ${op} ${b} = ?`;
        const set = new Set([ans]);
        while (set.size < 4) {
          const cand = ans + H.pick([-10, -4, -3, -2, -1, 1, 2, 3, 4, 10]);
          if (cand >= 0) set.add(cand);
        }
        const arr = H.shuffle([...set]);
        optsEl.innerHTML = arr.map((v) => `<button class="mg-opt" data-v="${v}" style="font-size:28px">${v}</button>`).join('');
        optsEl.querySelectorAll('button').forEach((b) => {
          H.tap(b, () => {
            if (!on || performance.now() < lockUntil) return;
            if (+b.dataset.v === ans) { sc.add(1); H.note(sc.v); next(); }
            else { lockUntil = performance.now() + 400; b.classList.add('bad'); H.flash(false); H.vib(80); }
          });
        });
      };
      next();
      return { start() { on = true; }, finish() { on = false; }, record: () => sc.v + '문제' };
    },

    // 32. 1~20 숫자 사냥
    number_hunter(el, api) {
      el.innerHTML = `
        ${H.topBar('찾은 숫자', '다음 숫자: <b id="nhNext" style="color:var(--cyan)">1</b>')}
        <div class="mg-grid g4" id="nhGrid"></div>
      `;
      const sc = H.scoreBox(el, api);
      const grid = el.querySelector('#nhGrid');
      const nextEl = el.querySelector('#nhNext');
      let on = false, target = 1;
      const build = () => {
        target = 1; nextEl.textContent = '1';
        const nums = H.shuffle(Array.from({ length: 20 }, (_, i) => i + 1));
        grid.innerHTML = nums.map((n) => `<button class="mg-cell" data-n="${n}" style="aspect-ratio:1.15;font-size:22px">${n}</button>`).join('');
        grid.querySelectorAll('button').forEach((b) => {
          H.tap(b, () => {
            if (!on) return;
            if (+b.dataset.n === target) {
              b.classList.add('done');
              sc.add(1); H.note(target);
              target++;
              if (target > 20) build();
              else nextEl.textContent = String(target);
            } else {
              b.classList.add('bad'); setTimeout(() => b.classList.remove('bad'), 200);
              H.flash(false);
            }
          });
        });
      };
      build();
      return { start() { on = true; }, finish() { on = false; }, record: () => sc.v + '개' };
    },

    // 33. 합쳐서 10 만들기
    make_ten(el, api) {
      el.innerHTML = `
        ${H.topBar('완성한 쌍', '더해서 10이 되는 두 숫자 탭!')}
        <div class="mg-grid g4" id="mtGrid"></div>
      `;
      const sc = H.scoreBox(el, api);
      const grid = el.querySelector('#mtGrid');
      let on = false, first = null, remain = 0;

      const build = () => {
        first = null;
        const pairs = [];
        for (let i = 0; i < 8; i++) {
          const a = 1 + H.rnd(9);
          pairs.push(a, 10 - a);
        }
        const arr = H.shuffle(pairs);
        remain = 8;
        grid.innerHTML = arr.map((v, idx) => `<button class="mg-cell" data-i="${idx}" data-v="${v}">${v}</button>`).join('');
        grid.querySelectorAll('button').forEach((b) => {
          H.tap(b, () => {
            if (!on || b.classList.contains('done')) return;
            if (!first) { first = b; b.classList.add('sel'); return; }
            if (first === b) { b.classList.remove('sel'); first = null; return; }
            if (+first.dataset.v + +b.dataset.v === 10) {
              first.classList.remove('sel'); first.classList.add('done'); b.classList.add('done');
              first = null; remain--; sc.add(1); H.note(sc.v);
              if (remain <= 0) setTimeout(build, 140);
            } else {
              first.classList.remove('sel');
              b.classList.add('bad'); first.classList.add('bad');
              const prev = first; first = null;
              setTimeout(() => { prev.classList.remove('bad'); b.classList.remove('bad'); }, 220);
              H.flash(false);
            }
          });
        });
      };
      build();
      return { start() { on = true; }, finish() { on = false; }, record: () => sc.v + '쌍' };
    },

    // 34. 1~50 금고 해독 (UP·DOWN)
    vault_crack(el, api) {
      el.innerHTML = `
        ${H.topBar('연 금고', '1 ~ 50 비밀번호를 맞히세요!')}
        <div class="p-card" style="padding:12px 16px">
          <div id="vcHint" style="font-size:20px;font-weight:900;color:var(--cyan)">🔐 범위: 1 ~ 50</div>
          <div id="vcIn" class="disp" style="font-size:40px;color:var(--accent);min-height:46px;margin-top:4px">_</div>
        </div>
        ${H.keypadHTML()}
      `;
      const sc = H.scoreBox(el, api);
      const hintEl = el.querySelector('#vcHint');
      const inEl = el.querySelector('#vcIn');
      let on = false, secret = 25, lo = 1, hi = 50, buf = '';

      const newVault = () => {
        secret = 1 + H.rnd(50); lo = 1; hi = 50; buf = '';
        hintEl.textContent = '🔐 새 금고! 범위: 1 ~ 50';
        hintEl.style.color = '#22d3ee';
        inEl.textContent = '_';
      };
      newVault();

      H.bindKeypad(el, (k) => {
        if (!on) return;
        if (k === 'del') { buf = buf.slice(0, -1); inEl.textContent = buf || '_'; return; }
        if (k === 'ok') {
          const val = parseInt(buf, 10);
          buf = ''; inEl.textContent = '_';
          if (!val || val < 1 || val > 50) { hintEl.textContent = '1~50 사이 숫자를 입력하세요'; return; }
          if (val === secret) {
            sc.add(1); H.flash(true); A.beep(980, 110, 0.12);
            hintEl.textContent = `🎉 정답 ${secret}! 금고 해제!`;
            hintEl.style.color = '#4ade80';
            setTimeout(newVault, 450);
          } else if (val < secret) {
            lo = Math.max(lo, val + 1);
            hintEl.textContent = `⬆️ UP! (${val}보다 커요 · ${lo}~${hi})`;
            hintEl.style.color = '#ffd43b';
            A.beep(420, 60, 0.07);
          } else {
            hi = Math.min(hi, val - 1);
            hintEl.textContent = `⬇️ DOWN! (${val}보다 작아요 · ${lo}~${hi})`;
            hintEl.style.color = '#fb7185';
            A.beep(320, 60, 0.07);
          }
          return;
        }
        if (buf.length < 2) { buf += k; inEl.textContent = buf; }
      });

      return { start() { on = true; }, finish() { on = false; }, record: () => sc.v + '개' };
    },

    // 35. 스트룹 색깔 함정
    color_trap(el, api) {
      const colors = [
        { k: 'r', name: '빨강', hex: '#ef4444' },
        { k: 'b', name: '파랑', hex: '#3b82f6' },
        { k: 'y', name: '노랑', hex: '#facc15' },
        { k: 'g', name: '초록', hex: '#22c55e' }
      ];
      el.innerHTML = `
        ${H.topBar('점수', '글자 뜻 말고 글자의 "색깔"을 고르세요!')}
        <div class="p-card"><div id="ctWord" class="disp" style="font-size:74px;line-height:1.1">빨강</div></div>
        <div class="mg-opts" id="ctOpts"></div>
      `;
      const sc = H.scoreBox(el, api);
      const wordEl = el.querySelector('#ctWord');
      const optsEl = el.querySelector('#ctOpts');
      let on = false, want = 'r';

      optsEl.innerHTML = colors.map((c) => `<button class="mg-opt" data-k="${c.k}" style="font-size:24px">${c.name}</button>`).join('');
      const next = () => {
        const ink = H.pick(colors);
        let text = H.pick(colors);
        if (Math.random() < 0.78 && text.k === ink.k) text = colors[(colors.indexOf(ink) + 1 + H.rnd(3)) % 4];
        want = ink.k;
        wordEl.textContent = text.name;
        wordEl.style.color = ink.hex;
      };
      next();
      optsEl.querySelectorAll('button').forEach((b) => {
        H.tap(b, () => {
          if (!on) return;
          if (b.dataset.k === want) { sc.add(1); H.note(sc.v); }
          else { sc.add(-1); H.flash(false); H.vib(70); }
          next();
        });
      });
      return { start() { on = true; }, finish() { on = false; }, record: () => sc.v + '점' };
    },

    // 36. 청개구리 가위바위보
    order_rps(el, api) {
      const hands = ['✊', '✌️', '🖐️']; // 0:바위 1:가위 2:보 (0 beats 1, 1 beats 2, 2 beats 0)
      const rules = [
        { txt: '이겨라! 🔥', delta: 2, color: '#4ade80' }, // 상대가 h면 내가 (h+2)%3 내면 승리
        { txt: '비겨라! 🤝', delta: 0, color: '#ffd43b' },
        { txt: '져라! 😈',   delta: 1, color: '#fb7185' }
      ];
      el.innerHTML = `
        ${H.topBar('점수', '지시에 맞는 손을 내세요! (오답 −1)')}
        <div class="p-card">
          <div id="rpsRule" class="disp" style="font-size:32px">이겨라!</div>
          <div id="rpsHand" style="font-size:84px;line-height:1.1;margin-top:4px">✊</div>
        </div>
        <div class="mg-opts three">
          <button class="mg-opt" data-h="0" style="font-size:44px">✊</button>
          <button class="mg-opt" data-h="1" style="font-size:44px">✌️</button>
          <button class="mg-opt" data-h="2" style="font-size:44px">🖐️</button>
        </div>
      `;
      const sc = H.scoreBox(el, api);
      const ruleEl = el.querySelector('#rpsRule');
      const handEl = el.querySelector('#rpsHand');
      let on = false, want = 0;

      const next = () => {
        const opp = H.rnd(3);
        const r = H.pick(rules);
        want = (opp + r.delta) % 3;
        ruleEl.textContent = r.txt;
        ruleEl.style.color = r.color;
        handEl.textContent = hands[opp];
      };
      next();
      el.querySelectorAll('.mg-opt').forEach((b) => {
        H.tap(b, () => {
          if (!on) return;
          if (+b.dataset.h === want) { sc.add(1); H.note(sc.v); }
          else { sc.add(-1); H.flash(false); H.vib(70); }
          next();
        });
      });
      return { start() { on = true; }, finish() { on = false; }, record: () => sc.v + '점' };
    },

    // 37. 좌우 분류왕
    fast_sort(el, api) {
      el.innerHTML = `
        ${H.topBar('점수', '중간에 분류 주제가 바뀝니다!')}
        <div class="p-card"><div id="fsItem" style="font-size:84px;line-height:1.1">🍎</div></div>
        <div class="mg-opts">
          <button class="mg-opt" id="fsL" style="padding:26px 10px;font-size:22px"></button>
          <button class="mg-opt" id="fsR" style="padding:26px 10px;font-size:22px"></button>
        </div>
      `;
      const sc = H.scoreBox(el, api);
      const itemEl = el.querySelector('#fsItem');
      const btnL = el.querySelector('#fsL');
      const btnR = el.querySelector('#fsR');
      let on = false, setIdx = 0, want = 'L', count = 0;

      const applySet = () => {
        const s = A.SORT_SETS[setIdx];
        btnL.textContent = '⬅️ ' + s.left;
        btnR.textContent = s.right + ' ➡️';
      };
      const next = () => {
        count++;
        if (count % 8 === 0) { setIdx = (setIdx + 1) % A.SORT_SETS.length; applySet(); }
        const s = A.SORT_SETS[setIdx];
        want = Math.random() < 0.5 ? 'L' : 'R';
        itemEl.textContent = H.pick(want === 'L' ? s.L : s.R);
      };
      applySet(); next();
      const choose = (side) => {
        if (!on) return;
        if (side === want) { sc.add(1); H.note(sc.v); }
        else { sc.add(-1); H.flash(false); H.vib(70); }
        next();
      };
      H.tap(btnL, () => choose('L'));
      H.tap(btnR, () => choose('R'));
      return { start() { on = true; }, finish() { on = false; }, record: () => sc.v + '점' };
    },

    // 38. 어느 쪽이 클까?
    bigger_side(el, api) {
      el.innerHTML = `
        ${H.topBar('점수', '더 큰 값을 가진 쪽을 탭! (같으면 =)')}
        <div style="display:flex;gap:10px;width:100%;max-width:420px;align-items:stretch">
          <button id="bsL" class="p-card" style="flex:1;font-size:32px;font-weight:900;border-width:2px"></button>
          <button id="bsEq" class="p-card" style="width:70px;font-size:32px;font-weight:900;color:var(--accent)">=</button>
          <button id="bsR" class="p-card" style="flex:1;font-size:32px;font-weight:900;border-width:2px"></button>
        </div>
      `;
      const sc = H.scoreBox(el, api);
      const bL = el.querySelector('#bsL');
      const bEq = el.querySelector('#bsEq');
      const bR = el.querySelector('#bsR');
      let on = false, want = 'L';

      const makeExpr = () => {
        const mode = H.rnd(3);
        if (mode === 0) { const a = 6 + H.rnd(24), b = 4 + H.rnd(20); return { txt: `${a}+${b}`, v: a + b }; }
        if (mode === 1) { const a = 20 + H.rnd(30), b = 3 + H.rnd(18); return { txt: `${a}−${b}`, v: a - b }; }
        const a = 2 + H.rnd(8), b = 2 + H.rnd(7); return { txt: `${a}×${b}`, v: a * b };
      };
      const next = () => {
        const L = makeExpr();
        let R = makeExpr();
        if (Math.random() < 0.2) R = { txt: `${L.v}`, v: L.v };
        bL.textContent = L.txt; bR.textContent = R.txt;
        want = L.v > R.v ? 'L' : R.v > L.v ? 'R' : 'E';
      };
      next();
      const pick = (k) => {
        if (!on) return;
        if (k === want) { sc.add(1); H.note(sc.v); }
        else { sc.add(-1); H.flash(false); H.vib(70); }
        next();
      };
      H.tap(bL, () => pick('L')); H.tap(bEq, () => pick('E')); H.tap(bR, () => pick('R'));
      return { start() { on = true; }, finish() { on = false; }, record: () => sc.v + '점' };
    },

    // 39. 홀짝 판독기
    odd_even_blitz(el, api) {
      el.innerHTML = `
        ${H.topBar('점수', '홀수인지 짝수인지 즉시 판단!')}
        <div class="p-card"><div id="oeNum" class="disp" style="font-size:66px;color:var(--accent)">17</div></div>
        <div class="mg-opts">
          <button class="mg-opt" id="oeOdd" style="padding:28px 10px;font-size:28px;border-color:var(--primary)">홀수 (1,3,5)</button>
          <button class="mg-opt" id="oeEven" style="padding:28px 10px;font-size:28px;border-color:var(--cyan)">짝수 (0,2,4)</button>
        </div>
      `;
      const sc = H.scoreBox(el, api);
      const numEl = el.querySelector('#oeNum');
      let on = false, isOdd = true;

      const next = () => {
        if (Math.random() < 0.5) {
          const n = 10 + H.rnd(890);
          numEl.textContent = String(n);
          isOdd = n % 2 === 1;
        } else {
          const a = 3 + H.rnd(40), b = 3 + H.rnd(40);
          numEl.textContent = `${a} + ${b}`;
          isOdd = (a + b) % 2 === 1;
        }
      };
      next();
      const choose = (odd) => {
        if (!on) return;
        if (odd === isOdd) { sc.add(1); H.note(sc.v); }
        else { sc.add(-1); H.flash(false); H.vib(70); }
        next();
      };
      H.tap(el.querySelector('#oeOdd'), () => choose(true));
      H.tap(el.querySelector('#oeEven'), () => choose(false));
      return { start() { on = true; }, finish() { on = false; }, record: () => sc.v + '점' };
    },

    // 40. 거스름돈 계산
    change_master(el, api) {
      el.innerHTML = `
        ${H.topBar('정답 수', '거스름돈을 정확히 계산하세요!')}
        <div class="p-card" style="display:flex;flex-direction:column;gap:6px">
          <div style="font-size:17px;color:var(--muted)">손님이 낸 돈 <b id="cmPaid" style="color:var(--cyan);font-size:24px"></b></div>
          <div style="font-size:17px;color:var(--muted)">물건 가격 <b id="cmPrice" style="color:var(--accent);font-size:28px"></b></div>
        </div>
        <div class="mg-opts" id="cmOpts"></div>
      `;
      const sc = H.scoreBox(el, api);
      const paidEl = el.querySelector('#cmPaid');
      const priceEl = el.querySelector('#cmPrice');
      const optsEl = el.querySelector('#cmOpts');
      let on = false, ans = 0;

      const next = () => {
        const paid = H.pick([1000, 2000, 5000, 10000]);
        const step = paid >= 5000 ? 100 : 50;
        const maxSteps = Math.floor((paid - step) / step);
        const price = (1 + H.rnd(maxSteps)) * step;
        ans = paid - price;
        paidEl.textContent = paid.toLocaleString() + '원';
        priceEl.textContent = price.toLocaleString() + '원';
        const set = new Set([ans]);
        while (set.size < 4) {
          const cand = ans + H.pick([-500, -200, -100, 100, 200, 500, 1000]);
          if (cand > 0 && cand < paid) set.add(cand);
        }
        optsEl.innerHTML = H.shuffle([...set]).map((v) =>
          `<button class="mg-opt" data-v="${v}" style="font-size:22px">${v.toLocaleString()}원</button>`
        ).join('');
        optsEl.querySelectorAll('button').forEach((b) => {
          H.tap(b, () => {
            if (!on) return;
            if (+b.dataset.v === ans) { sc.add(1); H.note(sc.v); next(); }
            else { b.classList.add('bad'); H.flash(false); H.vib(70); }
          });
        });
      };
      next();
      return { start() { on = true; }, finish() { on = false; }, record: () => sc.v + '개' };
    }
  });
})();
