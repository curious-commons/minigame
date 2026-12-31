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
    },

    // 61. 목청 비행 (마이크 성량 비행)
    voice_fly(el, api) {
      el.innerHTML = `
        ${H.topBar('통과 기둥', '크게 = 위로 ↑ · 조용히 = 아래로 ↓')}
        <div class="mg-stage"><canvas id="vfCv" class="mg-canvas"></canvas></div>
        <div class="mg-sub" id="vfMsg">소리를 내어 새를 띄우세요!</div>
      `;
      const sc = H.scoreBox(el, api);
      const cv = el.querySelector('#vfCv');
      const ctx = cv.getContext('2d');
      const msg = el.querySelector('#vfMsg');
      let on = false, ready = false, y = 0.5, pipes = [], acc = 0, lastT = 0, invuln = 0;
      const resize = () => { const r = cv.parentElement.getBoundingClientRect(); cv.width = Math.max(240, r.width); cv.height = Math.max(200, r.height); };
      resize();

      return {
        start(now) {
          on = true; lastT = now; resize();
          H.micGate(el, msg, () => { ready = true; msg.textContent = '🦜 아~ 소리로 높이를 조절하세요!'; });
        },
        tick(now) {
          if (!on || !ready) return;
          const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
          if (invuln > 0) invuln -= dt;
          const lv = A.Mic.level();
          const targetY = Math.max(0.08, Math.min(0.92, 0.92 - (lv / 82) * 0.84));
          y += (targetY - y) * Math.min(1, dt * 7);
          acc += dt;
          if (acc > 1.5) {
            acc = 0;
            pipes.push({ x: 1.08, gapY: 0.25 + Math.random() * 0.5, gapH: 0.34, scored: false });
          }
          const w = cv.width, h = cv.height, bx = w * 0.24, by = y * h;
          ctx.clearRect(0, 0, w, h);
          pipes = pipes.filter((p) => {
            p.x -= 0.36 * dt;
            const px = p.x * w, pw = 40, topH = (p.gapY - p.gapH / 2) * h, botY = (p.gapY + p.gapH / 2) * h;
            ctx.fillStyle = '#06b6d4';
            ctx.fillRect(px, 0, pw, topH);
            ctx.fillRect(px, botY, pw, h - botY);
            if (!p.scored && px + pw < bx) { p.scored = true; sc.add(1); H.note(sc.v); }
            if (invuln <= 0 && bx + 12 > px && bx - 12 < px + pw && (by - 12 < topH || by + 12 > botY)) {
              invuln = 0.85; sc.add(-1); H.flash(false); H.vib(90);
            }
            return p.x > -0.2;
          });
          ctx.globalAlpha = invuln > 0 ? 0.45 : 1;
          ctx.font = '32px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText('🦜', bx, by);
          ctx.globalAlpha = 1;
        },
        finish() { on = false; },
        record: () => sc.v + '개'
      };
    },

    // 62. 음정 맞추기 (마이크 피치 분석)
    pitch_match(el, api) {
      const notes = [
        { name: '도 (C)', hz: 261.63, semi: 0 },
        { name: '레 (D)', hz: 293.66, semi: 2 },
        { name: '미 (E)', hz: 329.63, semi: 4 },
        { name: '파 (F)', hz: 349.23, semi: 5 },
        { name: '솔 (G)', hz: 392.00, semi: 7 },
        { name: '라 (A)', hz: 440.00, semi: 9 }
      ];
      el.innerHTML = `
        ${H.topBar('음정 점수', '제시된 음을 "아~" 하고 맞춰 부르세요!')}
        <div class="p-card" style="padding:18px">
          <div class="mg-sub">목표 음정</div>
          <div id="pmNote" class="disp" style="font-size:58px;color:var(--accent)">도 (C)</div>
          <button id="pmPlay" class="btn-ghost" style="margin-top:8px">🔊 기준음 다시 듣기</button>
          <div id="pmGauge" style="margin-top:12px;font-size:20px;font-weight:900;color:var(--cyan)">소리 대기 중...</div>
        </div>
        <div class="mg-sub" id="pmMsg">옥타브가 달라도 같은 계이름이면 인정됩니다!</div>
      `;
      const sc = H.scoreBox(el, api);
      const noteEl = el.querySelector('#pmNote');
      const gaugeEl = el.querySelector('#pmGauge');
      const msg = el.querySelector('#pmMsg');
      let on = false, ready = false, target = notes[0], holdSec = 0, pts = 0, lastT = 0;

      const pickNext = () => {
        target = H.pick(notes);
        holdSec = 0;
        noteEl.textContent = target.name;
        A.beep(target.hz, 420, 0.14, 'sine');
      };
      H.tap(el.querySelector('#pmPlay'), () => A.beep(target.hz, 420, 0.14, 'sine'));

      return {
        start(now) {
          on = true; lastT = now;
          H.micGate(el, msg, () => { ready = true; pickNext(); });
        },
        tick(now) {
          if (!on || !ready) return;
          const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
          const hz = A.Mic.pitch();
          if (!hz) { gaugeEl.textContent = '🎤 "아~" 하고 소리를 내보세요'; gaugeEl.style.color = 'var(--muted)'; return; }
          const midi = 69 + 12 * Math.log2(hz / 440);
          const pc = ((midi % 12) + 12) % 12;
          let diff = Math.abs(pc - target.semi);
          if (diff > 6) diff = 12 - diff;
          if (diff <= 0.85) {
            pts += dt * 16;
            holdSec += dt;
            sc.set(Math.round(pts));
            gaugeEl.textContent = '✨ 음정 딱 맞아요! (+UP)';
            gaugeEl.style.color = '#4ade80';
            if (holdSec >= 2.2) { sc.add(5); H.flash(true); pickNext(); }
          } else {
            gaugeEl.textContent = `감지 중 (${Math.round(hz)}Hz) · 조금만 조절해 보세요`;
            gaugeEl.style.color = '#ffd43b';
          }
        },
        finish() { on = false; },
        record: () => Math.round(pts) + '점'
      };
    },

    // 63. 369 박수 (탭 + 마이크 박수)
    clap_369(el, api) {
      el.innerHTML = `
        ${H.topBar('점수', '일반 숫자 = 탭 · 3·6·9 포함 = 박수 👏')}
        <div class="p-card" style="padding:18px">
          <div id="c369Num" class="disp" style="font-size:84px;color:var(--accent);line-height:1">1</div>
          <div id="c369State" style="font-size:18px;font-weight:800;margin-top:6px;color:var(--cyan)">숫자를 보세요!</div>
        </div>
        <button class="mg-big-btn disp" id="c369Tap">숫자 탭! 👆</button>
        <div class="mg-sub" id="c369Msg">3, 6, 9가 들어가면 버튼 대신 박수!</div>
      `;
      const sc = H.scoreBox(el, api);
      const numEl = el.querySelector('#c369Num');
      const stateEl = el.querySelector('#c369State');
      const msg = el.querySelector('#c369Msg');
      let on = false, ready = false, num = 1, needClap = false, solved = false, stepTimer = null, clapCool = 0;

      const has369 = (n) => /[369]/.test(String(n));
      const nextNum = () => {
        if (!on) return;
        num = (num % 40) + 1;
        needClap = has369(num);
        solved = false;
        numEl.textContent = String(num);
        numEl.style.color = needClap ? '#ff3e8a' : '#ffd43b';
        stateEl.textContent = needClap ? '👏 3·6·9! 박수 치세요!' : '👆 버튼 탭!';
        const interval = Math.max(950, 1750 - sc.v * 25);
        clearTimeout(stepTimer);
        stepTimer = setTimeout(() => {
          if (!solved && on) { stateEl.textContent = '⏱ 시간 초과!'; }
          nextNum();
        }, interval);
      };

      H.tap(el.querySelector('#c369Tap'), () => {
        if (!on || !ready || solved) return;
        solved = true;
        if (!needClap) {
          sc.add(1); stateEl.textContent = '⭕ 통과! +1'; stateEl.style.color = '#4ade80';
          H.note(num);
          clearTimeout(stepTimer); stepTimer = setTimeout(nextNum, 220);
        } else {
          sc.add(-2); stateEl.textContent = '💥 3·6·9인데 눌렀어요! −2'; stateEl.style.color = '#fb7185';
          H.flash(false); H.vib(120);
          clearTimeout(stepTimer); stepTimer = setTimeout(nextNum, 450);
        }
      });

      return {
        start() {
          on = true; num = 0;
          H.micGate(el, msg, () => { ready = true; nextNum(); });
        },
        tick(now) {
          if (!on || !ready || solved || !needClap) return;
          if (now < clapCool) return;
          const lv = A.Mic.level();
          if (lv > 52) {
            solved = true; clapCool = now + 450;
            sc.add(2); stateEl.textContent = '👏 나이스 박수! +2'; stateEl.style.color = '#4ade80';
            H.flash(true); A.beep(920, 80, 0.1);
            clearTimeout(stepTimer); stepTimer = setTimeout(nextNum, 280);
          }
        },
        finish() { on = false; clearTimeout(stepTimer); },
        record: () => sc.v + '점'
      };
    },

    // 64. 박자 박수 (리듬 박수)
    beat_clap(el, api) {
      el.innerHTML = `
        ${H.topBar('점수', '화면이 노랗게 번쩍일 때 딱 맞춰 박수!')}
        <div id="bcPad" class="p-card" style="padding:36px 20px;border-width:3px;transition:background .08s,transform .08s">
          <div style="font-size:80px;line-height:1">🙌</div>
          <div id="bcJudge" class="disp" style="font-size:34px;margin-top:8px;color:var(--accent)">박자에 맞춰 짝!</div>
        </div>
        <div class="mg-sub" id="bcMsg">박자가 점점 빨라집니다!</div>
      `;
      const sc = H.scoreBox(el, api);
      const pad = el.querySelector('#bcPad');
      const judge = el.querySelector('#bcJudge');
      const msg = el.querySelector('#bcMsg');
      let on = false, ready = false, beatAt = 0, beatGap = 1100, clappedThisBeat = false, lastClap = 0;

      return {
        start(now) {
          on = true; beatAt = now + 900;
          H.micGate(el, msg, () => { ready = true; });
        },
        tick(now) {
          if (!on || !ready) return;
          if (now >= beatAt + 280) {
            beatGap = Math.max(520, beatGap - 22);
            beatAt = now + beatGap;
            clappedThisBeat = false;
          }
          const diff = Math.abs(now - beatAt);
          const lit = diff < 160;
          pad.style.background = lit ? 'rgba(255,212,59,0.38)' : 'rgba(24,34,78,0.92)';
          pad.style.borderColor = lit ? '#ffd43b' : 'var(--border)';
          pad.style.transform = lit ? 'scale(1.04)' : '';
          if (lit && !pad.dataset.beeped) { pad.dataset.beeped = '1'; A.beep(660, 50, 0.06); }
          if (!lit) delete pad.dataset.beeped;

          const lv = A.Mic.level();
          if (lv > 50 && now - lastClap > 320 && !clappedThisBeat) {
            lastClap = now;
            clappedThisBeat = true;
            if (diff <= 130) { sc.add(3); judge.textContent = '✨ PERFECT +3'; judge.style.color = '#4ade80'; H.flash(true); }
            else if (diff <= 260) { sc.add(1); judge.textContent = '👏 GOOD +1'; judge.style.color = '#ffd43b'; }
            else { judge.textContent = '💨 엇박자!'; judge.style.color = '#fb7185'; }
          }
        },
        finish() { on = false; },
        record: () => sc.v + '점'
      };
    },

    // 65. 계란 지키기 (기울기 밸런스)
    egg_balance(el, api) {
      el.innerHTML = `
        ${H.topBar('버틴 시간', '폰을 기울여 계란이 안 떨어지게 지키세요!')}
        <div class="p-card" style="padding:16px">
          <div id="ebWind" style="font-size:17px;font-weight:800;color:var(--cyan)">💨 바람 약함</div>
          <div style="position:relative;height:120px;display:flex;align-items:center;justify-content:center;overflow:hidden">
            <div style="position:absolute;bottom:24px;left:12%;right:12%;height:12px;border-radius:99px;background:linear-gradient(90deg,#94a3b8,#e2e8f0,#94a3b8)"></div>
            <div id="ebEgg" style="position:absolute;bottom:34px;left:50%;transform:translateX(-50%);font-size:52px;transition:left .04s">🥚</div>
          </div>
          <div id="ebState" class="mg-sub">중심을 유지하세요!</div>
        </div>
        <div class="mg-opts">
          <button id="ebL" class="mg-opt" style="font-size:20px">⬅️ 왼쪽 기울기</button>
          <button id="ebR" class="mg-opt" style="font-size:20px">오른쪽 기울기 ➡️</button>
        </div>
      `;
      const sc = H.scoreBox(el, api);
      const windEl = el.querySelector('#ebWind');
      const eggEl = el.querySelector('#ebEgg');
      const stateEl = el.querySelector('#ebState');
      let on = false, pos = 0, vel = 0, tilt = 0, wind = 0, windT = 0, aliveSec = 0, bestSec = 0, lastT = 0, btnDir = 0;

      const onOrient = (e) => {
        if (e.gamma != null) tilt = Math.max(-1, Math.min(1, e.gamma / 28));
      };
      window.addEventListener('deviceorientation', onOrient);
      const bindHold = (btn, dir) => {
        btn.addEventListener('pointerdown', (e) => { e.preventDefault(); btnDir = dir; });
        const stop = () => { if (btnDir === dir) btnDir = 0; };
        btn.addEventListener('pointerup', stop); btn.addEventListener('pointercancel', stop); btn.addEventListener('pointerleave', stop);
      };
      bindHold(el.querySelector('#ebL'), -0.85);
      bindHold(el.querySelector('#ebR'), 0.85);

      return {
        start(now) { on = true; lastT = now; windT = now + 1500; },
        tick(now) {
          if (!on) return;
          const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
          if (now >= windT) {
            wind = (Math.random() - 0.5) * 1.3;
            windT = now + 1800 + Math.random() * 1400;
            windEl.textContent = wind > 0.2 ? '💨 오른쪽으로 바람 붐 →' : wind < -0.2 ? '← 왼쪽으로 바람 붐 💨' : '🍃 잔잔한 바람';
          }
          const control = btnDir !== 0 ? btnDir : tilt;
          vel += (control * 2.1 + wind * 1.2) * dt;
          vel *= 0.94;
          pos += vel * dt;
          if (Math.abs(pos) > 1) {
            pos = 0; vel = 0; aliveSec = 0;
            stateEl.textContent = '💥 쨍그랑! 새 계란으로 다시 도전!';
            H.flash(false); H.vib(120); A.beep(190, 150, 0.12);
          } else {
            aliveSec += dt;
            if (aliveSec > bestSec) { bestSec = aliveSec; sc.set(bestSec); }
            stateEl.textContent = `연속 유지 ${aliveSec.toFixed(1)}초`;
          }
          eggEl.style.left = (50 + pos * 36).toFixed(1) + '%';
        },
        finish() { on = false; window.removeEventListener('deviceorientation', onOrient); },
        record: () => bestSec.toFixed(1) + '초'
      };
    },

    // 66. 구슬 굴리기 (기울기 + 드래그)
    marble_tilt(el, api) {
      el.innerHTML = `
        ${H.topBar('모은 별', '폰을 기울이거나 드래그해 ⭐ 획득 · ⚫ −2')}
        <div class="mg-stage"><canvas id="mtCv" class="mg-canvas"></canvas></div>
      `;
      const sc = H.scoreBox(el, api);
      const cv = el.querySelector('#mtCv');
      const ctx = cv.getContext('2d');
      let on = false, x = 0.5, y = 0.5, vx = 0, vy = 0, gx = 0, gy = 0, dragTarget = null, lastT = 0;
      let star = { x: 0.25, y: 0.25 }, holes = [{ x: 0.72, y: 0.3 }, { x: 0.3, y: 0.72 }];
      const resize = () => { const r = cv.parentElement.getBoundingClientRect(); cv.width = Math.max(240, r.width); cv.height = Math.max(220, r.height); };
      resize();

      const placeStar = () => {
        for (let t = 0; t < 30; t++) {
          const sx = 0.12 + Math.random() * 0.76, sy = 0.12 + Math.random() * 0.76;
          if (holes.every((h) => Math.hypot(h.x - sx, h.y - sy) > 0.2)) { star = { x: sx, y: sy }; return; }
        }
      };
      placeStar();

      const onOrient = (e) => {
        if (e.gamma != null && e.beta != null) {
          gx = Math.max(-1, Math.min(1, e.gamma / 30));
          gy = Math.max(-1, Math.min(1, (e.beta - 35) / 30));
        }
      };
      window.addEventListener('deviceorientation', onOrient);
      const setDrag = (e) => { const r = cv.getBoundingClientRect(); dragTarget = { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height }; };
      cv.addEventListener('pointerdown', (e) => { e.preventDefault(); setDrag(e); });
      cv.addEventListener('pointermove', (e) => { if (dragTarget) setDrag(e); });
      const offDrag = () => { dragTarget = null; };
      cv.addEventListener('pointerup', offDrag); cv.addEventListener('pointercancel', offDrag);

      return {
        start(now) { on = true; lastT = now; resize(); },
        tick(now) {
          if (!on) return;
          const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
          if (dragTarget) {
            vx += (dragTarget.x - x) * 6 * dt;
            vy += (dragTarget.y - y) * 6 * dt;
          } else {
            vx += gx * 2.2 * dt;
            vy += gy * 2.2 * dt;
          }
          vx *= 0.92; vy *= 0.92;
          x = Math.max(0.06, Math.min(0.94, x + vx * dt));
          y = Math.max(0.06, Math.min(0.94, y + vy * dt));

          const w = cv.width, h = cv.height;
          if (Math.hypot((x - star.x) * w, (y - star.y) * h) < 28) {
            sc.add(1); H.note(sc.v); placeStar();
          }
          for (const hole of holes) {
            if (Math.hypot((x - hole.x) * w, (y - hole.y) * h) < 24) {
              sc.add(-2); x = 0.5; y = 0.5; vx = 0; vy = 0;
              H.flash(false); H.vib(110); A.beep(180, 140, 0.12);
            }
          }
          ctx.clearRect(0, 0, w, h);
          holes.forEach((hl) => {
            ctx.fillStyle = '#020617';
            ctx.beginPath(); ctx.arc(hl.x * w, hl.y * h, 20, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#f43f5e'; ctx.lineWidth = 3; ctx.stroke();
          });
          ctx.font = '30px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText('⭐', star.x * w, star.y * h);
          ctx.fillStyle = '#38bdf8';
          ctx.beginPath(); ctx.arc(x * w, y * h, 15, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.6)';
          ctx.beginPath(); ctx.arc(x * w - 4, y * h - 4, 4, 0, Math.PI * 2); ctx.fill();
        },
        finish() { on = false; window.removeEventListener('deviceorientation', onOrient); },
        record: () => sc.v + '개'
      };
    }
  });
})();
