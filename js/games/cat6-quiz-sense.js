// 카테고리 6: 퀴즈·소리·센서 (10종)
(function () {
  const A = window.ARCADE;
  const H = A.H;

  Object.assign(A.IMPL, {
    // 51. 초성 퀴즈
    chosung_quiz(el, api, round) {
      const list = A.seededShuffle(A.CHOSUNG, round * 17 + 3);
      el.innerHTML = `
        ${H.topBar('맞힌 개수', '초성과 힌트를 보고 정답 입력!')}
        <div class="p-card">
          <div id="cqCho" class="disp" style="font-size:52px;letter-spacing:.1em;color:var(--accent)"></div>
          <div id="cqHint" style="font-size:18px;font-weight:700;color:var(--cyan);margin-top:6px"></div>
        </div>
        <div style="display:flex;gap:8px;width:100%;max-width:420px">
          <input id="cqIn" class="p-input" placeholder="정답 입력" autocomplete="off" style="font-size:20px;text-align:left;padding:12px 14px">
          <button id="cqPass" class="btn-ghost" style="white-space:nowrap;padding:0 16px">패스 ▶</button>
        </div>
        <div id="cqOk" style="min-height:28px;font-size:20px;font-weight:900;color:var(--green)"></div>
      `;
      const sc = H.scoreBox(el, api);
      const choEl = el.querySelector('#cqCho');
      const hintEl = el.querySelector('#cqHint');
      const inp = el.querySelector('#cqIn');
      const okEl = el.querySelector('#cqOk');
      let on = false, idx = 0;

      const showQ = () => {
        const [word, hint] = list[idx % list.length];
        choEl.textContent = A.chosung(word);
        hintEl.textContent = '💡 ' + hint;
        inp.value = '';
      };
      showQ();

      inp.addEventListener('input', () => {
        if (!on) return;
        const [word] = list[idx % list.length];
        if (A.norm(inp.value) === A.norm(word)) {
          sc.add(1);
          okEl.textContent = `⭕ 정답! ${word}`;
          H.flash(true); A.beep(920, 90, 0.1);
          idx++; showQ();
          setTimeout(() => { okEl.textContent = ''; }, 700);
        }
      });
      H.tap(el.querySelector('#cqPass'), () => {
        if (!on) return;
        const [word] = list[idx % list.length];
        okEl.textContent = `패스 (정답: ${word})`;
        idx++; showQ();
      });

      return {
        start() { on = true; setTimeout(() => inp.focus(), 60); },
        finish() { on = false; inp.blur(); },
        record: () => sc.v + '개'
      };
    },

    // 52. OX 상식 퀴즈
    ox_trivia(el, api, round) {
      const list = A.seededShuffle(A.OX_LIST, round * 23 + 5);
      el.innerHTML = `
        ${H.topBar('맞힌 개수', '틀려도 감점 없음! 빠르게 풀어요')}
        <div class="p-card" style="min-height:130px;display:flex;align-items:center;justify-content:center">
          <div id="oxQ" style="font-size:24px;font-weight:800;line-height:1.4"></div>
        </div>
        <div id="oxRes" style="min-height:28px;font-size:20px;font-weight:900"></div>
        <div class="mg-opts">
          <button id="oxO" class="mg-opt disp" style="background:#1d4ed8;border-color:#60a5fa;font-size:56px;padding:18px 0">O</button>
          <button id="oxX" class="mg-opt disp" style="background:#be123c;border-color:#fb7185;font-size:56px;padding:18px 0">X</button>
        </div>
      `;
      const sc = H.scoreBox(el, api);
      const qEl = el.querySelector('#oxQ');
      const resEl = el.querySelector('#oxRes');
      let on = false, idx = 0, lock = false;

      const showQ = () => { qEl.textContent = list[idx % list.length][0]; };
      showQ();

      const answer = (val) => {
        if (!on || lock) return;
        lock = true;
        const ok = list[idx % list.length][1] === val;
        if (ok) { sc.add(1); resEl.textContent = '⭕ 정답!'; resEl.style.color = '#4ade80'; H.note(sc.v); }
        else { resEl.textContent = '❌ 아쉬워요!'; resEl.style.color = '#fb7185'; H.flash(false); }
        idx++;
        setTimeout(() => { resEl.textContent = ''; showQ(); lock = false; }, 340);
      };
      H.tap(el.querySelector('#oxO'), () => answer(true));
      H.tap(el.querySelector('#oxX'), () => answer(false));
      return { start() { on = true; }, finish() { on = false; }, record: () => sc.v + '개' };
    },

    // 53. 이모지 해석 퀴즈
    emoji_decode(el, api, round) {
      const list = A.seededShuffle(A.EMOJI_QUIZ, round * 31 + 7);
      el.innerHTML = `
        ${H.topBar('맞힌 개수', '이모지가 뜻하는 단어를 고르세요!')}
        <div class="p-card"><div id="edIcon" style="font-size:74px;line-height:1.15"></div></div>
        <div class="mg-opts" id="edOpts"></div>
      `;
      const sc = H.scoreBox(el, api);
      const iconEl = el.querySelector('#edIcon');
      const optsEl = el.querySelector('#edOpts');
      let on = false, idx = 0, lock = false;

      const showQ = () => {
        const [em, ans, wrongs] = list[idx % list.length];
        iconEl.textContent = em;
        const arr = H.shuffle([ans, ...wrongs]);
        optsEl.innerHTML = arr.map((w) => `<button class="mg-opt" data-ok="${w === ans ? 1 : 0}">${A.esc(w)}</button>`).join('');
        optsEl.querySelectorAll('button').forEach((b) => {
          H.tap(b, () => {
            if (!on || lock) return;
            lock = true;
            if (b.dataset.ok === '1') { b.classList.add('ok'); sc.add(1); H.note(sc.v); }
            else { b.classList.add('bad'); H.flash(false); }
            idx++;
            setTimeout(() => { showQ(); lock = false; }, 320);
          });
        });
      };
      showQ();
      return { start() { on = true; }, finish() { on = false; }, record: () => sc.v + '개' };
    },

    // 54. 아재 넌센스 퀴즈
    pun_quiz(el, api, round) {
      const list = A.seededShuffle(A.PUN_QUIZ, round * 37 + 11);
      const allAns = A.PUN_QUIZ.map((x) => x[1]);
      el.innerHTML = `
        ${H.topBar('맞힌 개수', '진지하면 지는 넌센스 퀴즈!')}
        <div class="p-card" style="min-height:110px;display:flex;align-items:center;justify-content:center">
          <div id="pqQ" style="font-size:23px;font-weight:800;line-height:1.35"></div>
        </div>
        <div class="mg-opts" id="pqOpts"></div>
      `;
      const sc = H.scoreBox(el, api);
      const qEl = el.querySelector('#pqQ');
      const optsEl = el.querySelector('#pqOpts');
      let on = false, idx = 0, lock = false;

      const showQ = () => {
        const [q, ans] = list[idx % list.length];
        qEl.textContent = q;
        const wrongs = H.shuffle(allAns.filter((a) => a !== ans)).slice(0, 3);
        const arr = H.shuffle([ans, ...wrongs]);
        optsEl.innerHTML = arr.map((w) => `<button class="mg-opt" data-ok="${w === ans ? 1 : 0}" style="font-size:18px">${A.esc(w)}</button>`).join('');
        optsEl.querySelectorAll('button').forEach((b) => {
          H.tap(b, () => {
            if (!on || lock) return;
            lock = true;
            if (b.dataset.ok === '1') { b.classList.add('ok'); sc.add(1); H.note(sc.v); }
            else { b.classList.add('bad'); H.flash(false); }
            idx++;
            setTimeout(() => { showQ(); lock = false; }, 340);
          });
        });
      };
      showQ();
      return { start() { on = true; }, finish() { on = false; }, record: () => sc.v + '개' };
    },

    // 55. 속담 빈칸 퀴즈
    proverb_fill(el, api, round) {
      const list = A.seededShuffle(A.PROVERB_QUIZ, round * 41 + 19);
      const allAns = A.PROVERB_QUIZ.map((x) => x[1]);
      el.innerHTML = `
        ${H.topBar('맞힌 개수', '빈칸에 들어갈 속담을 고르세요!')}
        <div class="p-card" style="min-height:110px;display:flex;align-items:center;justify-content:center">
          <div id="pvQ" style="font-size:24px;font-weight:800;line-height:1.4"></div>
        </div>
        <div class="mg-opts one" id="pvOpts"></div>
      `;
      const sc = H.scoreBox(el, api);
      const qEl = el.querySelector('#pvQ');
      const optsEl = el.querySelector('#pvOpts');
      let on = false, idx = 0, lock = false;

      const showQ = () => {
        const [q, ans] = list[idx % list.length];
        qEl.textContent = q;
        const wrongs = H.shuffle(allAns.filter((a) => a !== ans)).slice(0, 3);
        const arr = H.shuffle([ans, ...wrongs]);
        optsEl.innerHTML = arr.map((w) => `<button class="mg-opt" data-ok="${w === ans ? 1 : 0}" style="font-size:18px;padding:13px">${A.esc(w)}</button>`).join('');
        optsEl.querySelectorAll('button').forEach((b) => {
          H.tap(b, () => {
            if (!on || lock) return;
            lock = true;
            if (b.dataset.ok === '1') { b.classList.add('ok'); sc.add(1); H.note(sc.v); }
            else { b.classList.add('bad'); H.flash(false); }
            idx++;
            setTimeout(() => { showQ(); lock = false; }, 320);
          });
        });
      };
      showQ();
      return { start() { on = true; }, finish() { on = false; }, record: () => sc.v + '개' };
    },

    // 56. 데시벨 함성왕 (마이크)
    shout_meter(el, api) {
      el.innerHTML = `
        ${H.topBar('누적 함성', '크게 소리 지를수록 점수가 올라가요!')}
        <div class="mg-meter-wrap">
          <div class="mg-meter"><i id="shBar"></i></div>
          <div style="text-align:center">
            <div id="shFace" style="font-size:84px;line-height:1">📣</div>
            <div id="shLv" class="disp" style="font-size:40px;color:var(--accent);margin-top:8px">0 dB</div>
          </div>
        </div>
        <div class="mg-sub" id="shMsg">마이크에 대고 힘껏 외쳐보세요!</div>
      `;
      const sc = H.scoreBox(el, api);
      const bar = el.querySelector('#shBar');
      const face = el.querySelector('#shFace');
      const lvEl = el.querySelector('#shLv');
      const msg = el.querySelector('#shMsg');
      let on = false, ready = false, pts = 0, lastT = 0;

      return {
        start(now) {
          on = true; lastT = now;
          H.micGate(el, msg, () => { ready = true; msg.textContent = '🔥 지금이에요! 크게 외치세요!!'; });
        },
        tick(now) {
          if (!on || !ready) return;
          const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
          const lv = A.Mic.level();
          bar.style.height = lv.toFixed(0) + '%';
          lvEl.textContent = Math.round(35 + lv * 0.75) + ' dB';
          face.style.transform = `scale(${(1 + lv / 220).toFixed(2)})`;
          if (lv > 25) {
            pts += (lv - 20) * dt * 1.6;
            sc.set(Math.round(pts));
          }
        },
        finish() { on = false; },
        record: () => Math.round(pts) + '점'
      };
    },

    // 57. 롱톤 버티기 (마이크)
    long_breath(el, api) {
      el.innerHTML = `
        ${H.topBar('최장 기록', '"아~~~" 끊기지 않고 길게 버티세요!')}
        <div class="mg-meter-wrap">
          <div class="mg-meter"><i id="lbBar"></i><b style="bottom:22%"></b></div>
          <div style="text-align:center">
            <div style="font-size:66px">🎤</div>
            <div id="lbCur" class="disp" style="font-size:48px;color:var(--cyan);margin-top:6px">0.0초</div>
          </div>
        </div>
        <div class="mg-sub" id="lbMsg">흰 기준선 위로 소리를 유지하세요!</div>
      `;
      const sc = H.scoreBox(el, api);
      const bar = el.querySelector('#lbBar');
      const curEl = el.querySelector('#lbCur');
      const msg = el.querySelector('#lbMsg');
      let on = false, ready = false, cur = 0, best = 0, silent = 0, lastT = 0;

      return {
        start(now) {
          on = true; lastT = now;
          H.micGate(el, msg, () => { ready = true; msg.textContent = '아~~~~ 끊기지 않게 유지!'; });
        },
        tick(now) {
          if (!on || !ready) return;
          const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
          const lv = A.Mic.level();
          bar.style.height = lv.toFixed(0) + '%';
          if (lv >= 22) {
            silent = 0; cur += dt;
            if (cur > best) { best = cur; sc.set(best); }
          } else {
            silent += dt;
            if (silent > 0.28) cur = 0;
          }
          curEl.textContent = cur.toFixed(1) + '초';
        },
        finish() { on = false; },
        record: () => best.toFixed(1) + '초'
      };
    },

    // 58. 생일 촛불 끄기 (마이크)
    candle_blow(el, api) {
      el.innerHTML = `
        ${H.topBar('끈 촛불', '마이크에 후~ 불어서 촛불을 끄세요!')}
        <div style="display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:210px">
          <div id="cbFlame" style="font-size:86px;line-height:1;transition:transform .08s,opacity .15s">🔥</div>
          <div style="width:54px;height:110px;border-radius:10px 10px 4px 4px;background:linear-gradient(90deg,#fff,#e2e8f0 65%,#cbd5e1)"></div>
        </div>
        <div class="mg-sub" id="cbMsg">폰 아래쪽 마이크에 세게 후~!</div>
      `;
      const sc = H.scoreBox(el, api);
      const flame = el.querySelector('#cbFlame');
      const msg = el.querySelector('#cbMsg');
      let on = false, ready = false, hp = 1, cool = 0, lastT = 0;

      return {
        start(now) {
          on = true; lastT = now;
          H.micGate(el, msg, () => { ready = true; msg.textContent = '💨 후~ 불어서 불꽃을 꺼주세요!'; });
        },
        tick(now) {
          if (!on || !ready) return;
          const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
          if (cool > 0) { cool -= dt; return; }
          const lv = A.Mic.level();
          if (lv > 44) {
            hp -= dt * (lv / 32);
            flame.style.transform = `scale(${Math.max(0.25, hp).toFixed(2)}) skewX(${(Math.random() - 0.5) * 32}deg)`;
            if (hp <= 0) {
              sc.add(1);
              flame.style.opacity = '0';
              msg.textContent = '💨 훅! 촛불을 껐어요! (+1)';
              H.vib(70); A.beep(780, 90, 0.1);
              cool = 0.45;
              setTimeout(() => { hp = 1; flame.style.opacity = '1'; flame.style.transform = ''; }, 420);
            }
          } else {
            hp = Math.min(1, hp + dt * 0.4);
            flame.style.transform = `scale(${hp.toFixed(2)})`;
          }
        },
        finish() { on = false; },
        record: () => sc.v + '개'
      };
    },

    // 59. 절대 침묵왕 (마이크)
    silence_master(el, api) {
      el.innerHTML = `
        ${H.topBar('침묵 시간', '소리 내면 시간이 멈춥니다!')}
        <div class="mg-meter-wrap">
          <div class="mg-meter"><i id="smBar"></i><b style="bottom:32%"></b></div>
          <div style="text-align:center">
            <div id="smIcon" style="font-size:78px">🤫</div>
            <div id="smSec" class="disp" style="font-size:48px;color:var(--green);margin-top:6px">0.0초</div>
          </div>
        </div>
        <div class="mg-sub" id="smMsg">숨소리도 조심! 흰 선 아래를 유지하세요</div>
      `;
      const sc = H.scoreBox(el, api);
      const bar = el.querySelector('#smBar');
      const icon = el.querySelector('#smIcon');
      const secEl = el.querySelector('#smSec');
      const msg = el.querySelector('#smMsg');
      let on = false, ready = false, quietSec = 0, lastT = 0;

      return {
        start(now) {
          on = true; lastT = now;
          H.micGate(el, msg, () => { ready = true; msg.textContent = '🤫 쉿! 조용히 버티는 중...'; });
        },
        tick(now) {
          if (!on || !ready) return;
          const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
          const lv = A.isPreview ? 12 : A.Mic.level();
          bar.style.height = lv.toFixed(0) + '%';
          if (lv < 32) {
            quietSec += dt;
            sc.set(quietSec);
            icon.textContent = '🤫';
            secEl.style.color = '#4ade80';
          } else {
            icon.textContent = '🔊';
            secEl.style.color = '#fb7185';
          }
          secEl.textContent = quietSec.toFixed(1) + '초';
        },
        finish() { on = false; },
        record: () => quietSec.toFixed(1) + '초'
      };
    },

    // 60. 흔들어! 얼음 땡 (움직임 센서)
    shake_freeze(el, api, round) {
      el.innerHTML = `
        ${H.topBar('점수', '"흔들어!"엔 마구 흔들고, "얼음!"엔 정지!')}
        <div id="sfCard" class="p-card" style="padding:26px 16px;border-width:3px;border-color:#4ade80;background:rgba(20,83,45,0.5)">
          <div id="sfIcon" style="font-size:78px;line-height:1">📳</div>
          <div id="sfTxt" class="disp" style="font-size:44px;margin-top:6px">흔들어!!</div>
        </div>
        <button id="sfTap" class="btn-ghost" style="margin-top:4px">📱 데모·PC용: 여기를 탭해서 흔들기</button>
      `;
      const sc = H.scoreBox(el, api);
      const card = el.querySelector('#sfCard');
      const icon = el.querySelector('#sfIcon');
      const txt = el.querySelector('#sfTxt');
      const rng = A.seededRng(round * 53 + 29);
      const segs = [];
      let cursor = 0, freeze = false;
      while (cursor < 45000) {
        const dur = freeze ? (1600 + rng() * 1400) : (2200 + rng() * 1800);
        segs.push({ from: cursor, to: cursor + dur, freeze });
        cursor += dur;
        freeze = !freeze;
      }
      let on = false, t0 = 0, isFreeze = false, lastAcc = null, lastHit = 0, penCool = 0;

      const onShakeImpulse = () => {
        if (!on) return;
        const pnow = performance.now();
        if (isFreeze) {
          if (pnow < penCool) return;
          penCool = pnow + 650;
          sc.add(-3);
          H.flash(false); H.vib(140); A.beep(170, 160, 0.12);
          txt.textContent = '💥 움직였다! −3점';
        } else {
          sc.add(1);
          icon.style.transform = `rotate(${sc.v % 2 ? 16 : -16}deg)`;
          H.note(sc.v);
        }
      };

      const onMotion = (e) => {
        const a = e.accelerationIncludingGravity || e.acceleration;
        if (!a || a.x == null) return;
        if (lastAcc) {
          const d = Math.abs(a.x - lastAcc.x) + Math.abs(a.y - lastAcc.y) + Math.abs(a.z - lastAcc.z);
          const pnow = performance.now();
          if (d > (isFreeze ? 16 : 20) && pnow - lastHit > 120) {
            lastHit = pnow;
            onShakeImpulse();
          }
        }
        lastAcc = { x: a.x, y: a.y, z: a.z };
      };
      window.addEventListener('devicemotion', onMotion);
      H.tap(el.querySelector('#sfTap'), onShakeImpulse);

      return {
        start(now) { on = true; t0 = now; },
        tick(now) {
          if (!on) return;
          const elapsed = now - t0;
          const seg = segs.find((s) => elapsed >= s.from && elapsed < s.to);
          const fr = !!(seg && seg.freeze);
          if (fr !== isFreeze) {
            isFreeze = fr;
            if (fr) {
              card.style.borderColor = '#38bdf8'; card.style.background = 'rgba(12,74,110,0.65)';
              icon.textContent = '🧊'; icon.style.transform = '';
              txt.textContent = '얼음!! 멈춰!';
              A.beep(300, 140, 0.1);
            } else {
              card.style.borderColor = '#4ade80'; card.style.background = 'rgba(20,83,45,0.5)';
              icon.textContent = '📳'; txt.textContent = '흔들어!!';
              A.beep(760, 100, 0.1);
            }
          }
        },
        finish() { on = false; window.removeEventListener('devicemotion', onMotion); },
        record: () => sc.v + '점'
      };
    }
  });
})();
