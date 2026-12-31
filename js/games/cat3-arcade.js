// 카테고리 3: 아케이드·조작 (10종)
(function () {
  const A = window.ARCADE;
  const H = A.H;

  Object.assign(A.IMPL, {
    // 21. 운석 회피 비행
    meteor_dodge(el, api) {
      el.innerHTML = `
        ${H.topBar('점수', '드래그해서 운석 피하기 · ⭐ +2 · ☄️ −5')}
        <div class="mg-stage"><canvas id="mdCv" class="mg-canvas"></canvas></div>
      `;
      const sc = H.scoreBox(el, api);
      const cv = el.querySelector('#mdCv');
      const ctx = cv.getContext('2d');
      let on = false, px = 0.5, objs = [], spawnAcc = 0, secAcc = 0, lastT = 0;
      const resize = () => { const r = cv.parentElement.getBoundingClientRect(); cv.width = Math.max(240, r.width); cv.height = Math.max(220, r.height); };
      resize();
      const setX = (clientX) => { const r = cv.getBoundingClientRect(); px = Math.max(0.08, Math.min(0.92, (clientX - r.left) / r.width)); };
      cv.addEventListener('pointerdown', (e) => { e.preventDefault(); setX(e.clientX); });
      cv.addEventListener('pointermove', (e) => { if (e.buttons || e.pointerType === 'touch') setX(e.clientX); });

      return {
        start(now) { on = true; lastT = now; resize(); },
        tick(now) {
          if (!on) return;
          const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
          spawnAcc += dt; secAcc += dt;
          if (secAcc >= 1) { secAcc -= 1; sc.add(1); }
          if (spawnAcc > 0.36) {
            spawnAcc = 0;
            const star = Math.random() < 0.28;
            objs.push({ x: Math.random() * 0.88 + 0.06, y: -20, vy: 150 + Math.random() * 130, star });
          }
          const w = cv.width, h = cv.height, sx = px * w, sy = h * 0.84;
          ctx.clearRect(0, 0, w, h);
          ctx.font = '32px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText('🚀', sx, sy);
          objs = objs.filter((o) => {
            o.y += o.vy * dt;
            const ox = o.x * w;
            ctx.font = o.star ? '26px sans-serif' : '28px sans-serif';
            ctx.fillText(o.star ? '⭐' : '☄️', ox, o.y);
            if (Math.hypot(ox - sx, o.y - sy) < 28) {
              if (o.star) { sc.add(2); H.note(sc.v); }
              else { sc.add(-5); H.flash(false); H.vib(120); A.beep(180, 140, 0.12); }
              return false;
            }
            return o.y < h + 30;
          });
        },
        finish() { on = false; },
        record: () => sc.v + '점'
      };
    },

    // 22. 원 안을 지켜라 (꾹 따라가기)
    target_track(el, api) {
      el.innerHTML = `
        ${H.topBar('유지 시간', '움직이는 원 안에 손가락을 계속 대세요!')}
        <div class="mg-stage"><canvas id="ttCv" class="mg-canvas"></canvas></div>
      `;
      const sc = H.scoreBox(el, api);
      const cv = el.querySelector('#ttCv');
      const ctx = cv.getContext('2d');
      let on = false, tx = 0.5, ty = 0.5, vx = 0.34, vy = 0.27, rad = 46;
      let finger = null, heldSec = 0, lastT = 0;
      const resize = () => { const r = cv.parentElement.getBoundingClientRect(); cv.width = Math.max(240, r.width); cv.height = Math.max(220, r.height); };
      resize();
      const updFinger = (e) => { const r = cv.getBoundingClientRect(); finger = { x: e.clientX - r.left, y: e.clientY - r.top }; };
      cv.addEventListener('pointerdown', (e) => { e.preventDefault(); updFinger(e); });
      cv.addEventListener('pointermove', (e) => { if (finger) updFinger(e); });
      const off = () => { finger = null; };
      cv.addEventListener('pointerup', off); cv.addEventListener('pointercancel', off);

      return {
        start(now) { on = true; lastT = now; resize(); },
        tick(now) {
          if (!on) return;
          const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
          rad = Math.max(26, rad - dt * 0.85);
          tx += vx * dt; ty += vy * dt;
          if (tx < 0.14 || tx > 0.86) { vx = -vx; tx = Math.max(0.14, Math.min(0.86, tx)); }
          if (ty < 0.14 || ty > 0.86) { vy = -vy; ty = Math.max(0.14, Math.min(0.86, ty)); }
          const w = cv.width, h = cv.height, cx = tx * w, cy = ty * h;
          const inside = !!(finger && Math.hypot(finger.x - cx, finger.y - cy) <= rad + 8);
          if (inside) { heldSec += dt; sc.set(heldSec); }
          ctx.clearRect(0, 0, w, h);
          ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2);
          ctx.fillStyle = inside ? 'rgba(74,222,128,0.38)' : 'rgba(255,62,138,0.28)';
          ctx.fill();
          ctx.lineWidth = 4; ctx.strokeStyle = inside ? '#4ade80' : '#ff3e8a'; ctx.stroke();
          ctx.fillStyle = '#fff'; ctx.font = 'bold 16px Pretendard,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(inside ? 'LOCK!' : 'HERE', cx, cy);
        },
        finish() { on = false; },
        record: () => heldSec.toFixed(1) + '초'
      };
    },

    // 23. 스카이 타워 (탑 쌓기)
    tower_stack(el, api) {
      el.innerHTML = `
        ${H.topBar('높이', '타이밍 맞춰 블록을 쌓으세요!')}
        <div class="mg-stage"><canvas id="tsCv" class="mg-canvas"></canvas></div>
        <button class="mg-big-btn disp" id="tsBtn" style="padding:16px">쌓기! 🏗️</button>
      `;
      const sc = H.scoreBox(el, api);
      const cv = el.querySelector('#tsCv');
      const ctx = cv.getContext('2d');
      let on = false, stack = [], cur = null, lastT = 0;
      const resize = () => { const r = cv.parentElement.getBoundingClientRect(); cv.width = Math.max(240, r.width); cv.height = Math.max(200, r.height); };
      resize();

      const resetBase = () => {
        const w = cv.width * 0.56;
        stack = [{ x: (cv.width - w) / 2, w, c: '#38bdf8' }];
        spawnMoving();
      };
      const spawnMoving = () => {
        const top = stack[stack.length - 1];
        const palette = ['#ff3e8a', '#ffd43b', '#22d3ee', '#4ade80', '#a78bfa', '#fb923c'];
        cur = { x: 0, w: top.w, dir: 1, speed: Math.min(340, 140 + stack.length * 14), c: palette[stack.length % palette.length] };
      };
      resetBase();

      H.tap(el.querySelector('#tsBtn'), () => {
        if (!on || !cur) return;
        const top = stack[stack.length - 1];
        const left = Math.max(cur.x, top.x);
        const right = Math.min(cur.x + cur.w, top.x + top.w);
        const overlap = right - left;
        if (overlap <= 8) {
          H.flash(false); H.vib(120); A.beep(180, 160, 0.12);
          resetBase();
          return;
        }
        const snapped = Math.abs(cur.x - top.x) < 7;
        stack.push({ x: snapped ? top.x : left, w: snapped ? top.w : overlap, c: cur.c });
        if (stack.length - 1 > sc.v) sc.set(stack.length - 1);
        H.note(stack.length);
        spawnMoving();
      });

      return {
        start(now) { on = true; lastT = now; resize(); resetBase(); },
        tick(now) {
          if (!on || !cur) return;
          const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
          cur.x += cur.dir * cur.speed * dt;
          if (cur.x <= 0) { cur.x = 0; cur.dir = 1; }
          if (cur.x + cur.w >= cv.width) { cur.x = cv.width - cur.w; cur.dir = -1; }
          const w = cv.width, h = cv.height, bh = 22;
          ctx.clearRect(0, 0, w, h);
          const visible = stack.slice(-10);
          const baseY = h - 24;
          visible.forEach((b, i) => {
            ctx.fillStyle = b.c;
            ctx.fillRect(b.x, baseY - i * (bh + 2), b.w, bh);
          });
          ctx.fillStyle = cur.c;
          ctx.fillRect(cur.x, baseY - visible.length * (bh + 2), cur.w, bh);
        },
        finish() { on = false; },
        record: () => sc.v + '층'
      };
    },

    // 24. 뱀 사과 먹기
    snake_feast(el, api) {
      el.innerHTML = `
        ${H.topBar('먹은 사과', '방향 버튼 또는 화면 스와이프!')}
        <div class="mg-stage" style="max-height:46vh"><canvas id="sfCv" class="mg-canvas"></canvas></div>
        <div class="mg-pad" style="grid-template-columns:repeat(3,68px);grid-template-rows:repeat(3,54px)">
          <button style="grid-area:u;font-size:26px" data-d="0,-1">⬆️</button>
          <button style="grid-area:l;font-size:26px" data-d="-1,0">⬅️</button>
          <button style="grid-area:r;font-size:26px" data-d="1,0">➡️</button>
          <button style="grid-area:d;font-size:26px" data-d="0,1">⬇️</button>
        </div>
      `;
      const sc = H.scoreBox(el, api);
      const cv = el.querySelector('#sfCv');
      const ctx = cv.getContext('2d');
      const N = 14;
      let on = false, snake = [], dir = [1, 0], nextDir = [1, 0], food = [9, 7], acc = 0, lastT = 0;

      const resize = () => { const r = cv.parentElement.getBoundingClientRect(); const s = Math.min(r.width, r.height); cv.width = s; cv.height = s; };
      const placeFood = () => {
        for (let t = 0; t < 50; t++) {
          const fx = H.rnd(N), fy = H.rnd(N);
          if (!snake.some((s) => s[0] === fx && s[1] === fy)) { food = [fx, fy]; return; }
        }
      };
      const resetSnake = () => { snake = [[5, 7], [4, 7], [3, 7]]; dir = [1, 0]; nextDir = [1, 0]; placeFood(); };
      resetSnake();

      const setDir = (dx, dy) => { if (dx === -dir[0] && dy === -dir[1]) return; nextDir = [dx, dy]; };
      el.querySelectorAll('.mg-pad button').forEach((b) => {
        const [dx, dy] = b.dataset.d.split(',').map(Number);
        H.tap(b, () => setDir(dx, dy));
      });
      let swX = 0, swY = 0;
      cv.addEventListener('pointerdown', (e) => { e.preventDefault(); swX = e.clientX; swY = e.clientY; });
      cv.addEventListener('pointerup', (e) => {
        const dx = e.clientX - swX, dy = e.clientY - swY;
        if (Math.hypot(dx, dy) < 20) return;
        if (Math.abs(dx) > Math.abs(dy)) setDir(dx > 0 ? 1 : -1, 0);
        else setDir(0, dy > 0 ? 1 : -1);
      });

      return {
        start(now) { on = true; lastT = now; resize(); resetSnake(); },
        tick(now) {
          if (!on) return;
          const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
          acc += dt;
          if (acc >= 0.14) {
            acc = 0; dir = nextDir;
            const head = [snake[0][0] + dir[0], snake[0][1] + dir[1]];
            const hitWall = head[0] < 0 || head[0] >= N || head[1] < 0 || head[1] >= N;
            const hitBody = snake.some((s) => s[0] === head[0] && s[1] === head[1]);
            if (hitWall || hitBody) {
              sc.add(-2); H.flash(false); H.vib(100); resetSnake();
            } else {
              snake.unshift(head);
              if (head[0] === food[0] && head[1] === food[1]) {
                sc.add(1); H.note(sc.v); placeFood();
              } else snake.pop();
            }
          }
          const cell = cv.width / N;
          ctx.clearRect(0, 0, cv.width, cv.height);
          ctx.fillStyle = '#f43f5e';
          ctx.beginPath(); ctx.arc((food[0] + 0.5) * cell, (food[1] + 0.5) * cell, cell * 0.4, 0, Math.PI * 2); ctx.fill();
          snake.forEach((s, i) => {
            ctx.fillStyle = i === 0 ? '#ffd43b' : '#4ade80';
            ctx.fillRect(s[0] * cell + 1, s[1] * cell + 1, cell - 2, cell - 2);
          });
        },
        finish() { on = false; },
        record: () => sc.v + '개'
      };
    },

    // 25. 파닥파닥 비행 (플래피 버드)
    flap_bird(el, api) {
      el.innerHTML = `
        ${H.topBar('통과 기둥', '화면을 톡톡 탭해서 날아오르세요!')}
        <div class="mg-stage"><canvas id="fbCv" class="mg-canvas"></canvas></div>
      `;
      const sc = H.scoreBox(el, api);
      const cv = el.querySelector('#fbCv');
      const ctx = cv.getContext('2d');
      let on = false, y = 0.45, vy = 0, pipes = [], spawnAcc = 0, lastT = 0;
      const resize = () => { const r = cv.parentElement.getBoundingClientRect(); cv.width = Math.max(240, r.width); cv.height = Math.max(220, r.height); };
      resize();
      const resetBird = () => { y = 0.45; vy = -0.35; pipes = []; spawnAcc = 0; };
      H.tap(cv, () => { if (!on) return; vy = -0.58; A.beep(520, 45, 0.06); });

      return {
        start(now) { on = true; lastT = now; resize(); resetBird(); },
        tick(now) {
          if (!on) return;
          const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
          vy += 1.45 * dt; y += vy * dt;
          if (y < 0.04) { y = 0.04; vy = 0; }
          if (y > 0.96) { H.flash(false); resetBird(); }
          spawnAcc += dt;
          if (spawnAcc > 1.35) {
            spawnAcc = 0;
            pipes.push({ x: 1.08, gapY: 0.25 + Math.random() * 0.5, gapH: 0.28, scored: false });
          }
          const w = cv.width, h = cv.height, bx = w * 0.25, by = y * h;
          ctx.clearRect(0, 0, w, h);
          let crashed = false;
          pipes = pipes.filter((p) => {
            p.x -= 0.42 * dt;
            const px = p.x * w, pw = 42, topH = (p.gapY - p.gapH / 2) * h, botY = (p.gapY + p.gapH / 2) * h;
            ctx.fillStyle = '#22c55e';
            ctx.fillRect(px, 0, pw, topH);
            ctx.fillRect(px, botY, pw, h - botY);
            if (!p.scored && px + pw < bx) { p.scored = true; sc.add(1); H.note(sc.v); }
            if (bx + 12 > px && bx - 12 < px + pw && (by - 12 < topH || by + 12 > botY)) crashed = true;
            return p.x > -0.2;
          });
          if (crashed) { H.flash(false); H.vib(90); resetBird(); }
          ctx.font = '30px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText('🐤', bx, by);
        },
        finish() { on = false; },
        record: () => sc.v + '개'
      };
    },

    // 26. 네온 벽돌깨기
    brick_smash(el, api) {
      el.innerHTML = `
        ${H.topBar('깬 벽돌', '하단 패들을 좌우로 움직여 공을 튕겨요!')}
        <div class="mg-stage"><canvas id="bsCv" class="mg-canvas"></canvas></div>
      `;
      const sc = H.scoreBox(el, api);
      const cv = el.querySelector('#bsCv');
      const ctx = cv.getContext('2d');
      let on = false, padX = 0.5, ball = null, bricks = [], lastT = 0;
      const resize = () => { const r = cv.parentElement.getBoundingClientRect(); cv.width = Math.max(240, r.width); cv.height = Math.max(220, r.height); };
      resize();
      const buildBricks = () => {
        bricks = [];
        const colors = ['#ff3e8a', '#fb923c', '#ffd43b', '#4ade80', '#22d3ee'];
        for (let r = 0; r < 5; r++) for (let c = 0; c < 6; c++) bricks.push({ r, c, alive: true, color: colors[r] });
      };
      const launch = () => { ball = { x: cv.width / 2, y: cv.height * 0.72, vx: (Math.random() < 0.5 ? -1 : 1) * 155, vy: -220 }; };
      buildBricks(); launch();

      const movePad = (clientX) => { const r = cv.getBoundingClientRect(); padX = Math.max(0.12, Math.min(0.88, (clientX - r.left) / r.width)); };
      cv.addEventListener('pointerdown', (e) => { e.preventDefault(); movePad(e.clientX); });
      cv.addEventListener('pointermove', (e) => { if (e.buttons || e.pointerType === 'touch') movePad(e.clientX); });

      return {
        start(now) { on = true; lastT = now; resize(); buildBricks(); launch(); },
        tick(now) {
          if (!on) return;
          const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
          const w = cv.width, h = cv.height, pw = w * 0.28, px = padX * w - pw / 2, py = h - 26;
          ball.x += ball.vx * dt; ball.y += ball.vy * dt;
          if (ball.x < 8) { ball.x = 8; ball.vx = Math.abs(ball.vx); }
          if (ball.x > w - 8) { ball.x = w - 8; ball.vx = -Math.abs(ball.vx); }
          if (ball.y < 8) { ball.y = 8; ball.vy = Math.abs(ball.vy); }
          if (ball.vy > 0 && ball.y >= py - 8 && ball.y <= py + 10 && ball.x >= px && ball.x <= px + pw) {
            ball.vy = -Math.abs(ball.vy);
            ball.vx = ((ball.x - (px + pw / 2)) / (pw / 2)) * 240;
            A.beep(520, 45, 0.06);
          }
          if (ball.y > h + 12) { sc.add(-3); H.flash(false); H.vib(100); launch(); }
          const bw = (w - 28) / 6, bh = 18;
          let aliveCount = 0;
          ctx.clearRect(0, 0, w, h);
          bricks.forEach((b) => {
            if (!b.alive) return;
            aliveCount++;
            const bx = 14 + b.c * bw + 2, by = 18 + b.r * (bh + 5);
            if (ball.x > bx && ball.x < bx + bw - 4 && ball.y > by && ball.y < by + bh) {
              b.alive = false; ball.vy = -ball.vy; sc.add(1); H.note(sc.v);
            } else {
              ctx.fillStyle = b.color; ctx.fillRect(bx, by, bw - 4, bh);
            }
          });
          if (aliveCount === 0) buildBricks();
          ctx.fillStyle = '#fff'; ctx.fillRect(px, py, pw, 12);
          ctx.fillStyle = '#ffd43b'; ctx.beginPath(); ctx.arc(ball.x, ball.y, 8, 0, Math.PI * 2); ctx.fill();
        },
        finish() { on = false; },
        record: () => sc.v + '개'
      };
    },

    // 27. 과일 슬라이스
    fruit_slice(el, api) {
      el.innerHTML = `
        ${H.topBar('점수', '과일을 쓱쓱 베세요! 💣 −3')}
        <div class="mg-stage"><canvas id="fsCv" class="mg-canvas"></canvas></div>
      `;
      const sc = H.scoreBox(el, api);
      const cv = el.querySelector('#fsCv');
      const ctx = cv.getContext('2d');
      const fruits = ['🍉', '🍎', '🍊', '🍓', '🥝', '🍑', '🍍'];
      let on = false, items = [], trail = [], down = false, spawnAcc = 0, lastT = 0;
      const resize = () => { const r = cv.parentElement.getBoundingClientRect(); cv.width = Math.max(240, r.width); cv.height = Math.max(220, r.height); };
      resize();

      const sliceAt = (x, y) => {
        trail.push({ x, y, t: performance.now() });
        items.forEach((it) => {
          if (it.hit) return;
          if (Math.hypot(it.x - x, it.y - y) < 32) {
            it.hit = true;
            if (it.bomb) { sc.add(-3); H.flash(false); H.vib(120); A.beep(160, 140, 0.12); }
            else { sc.add(1); H.note(sc.v); }
          }
        });
      };
      const pos = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
      cv.addEventListener('pointerdown', (e) => { e.preventDefault(); if (!on) return; down = true; const [x, y] = pos(e); sliceAt(x, y); });
      cv.addEventListener('pointermove', (e) => { if (!on || !down) return; const [x, y] = pos(e); sliceAt(x, y); });
      const up = () => { down = false; };
      cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);

      return {
        start(now) { on = true; lastT = now; resize(); },
        tick(now) {
          if (!on) return;
          const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
          spawnAcc += dt;
          if (spawnAcc > 0.55) {
            spawnAcc = 0;
            const bomb = Math.random() < 0.18;
            items.push({
              x: 36 + Math.random() * Math.max(40, cv.width - 72),
              y: cv.height + 24,
              vx: (Math.random() - 0.5) * 120,
              vy: -(390 + Math.random() * 140),
              icon: bomb ? '💣' : H.pick(fruits),
              bomb, hit: false
            });
          }
          ctx.clearRect(0, 0, cv.width, cv.height);
          const pnow = performance.now();
          trail = trail.filter((p) => pnow - p.t < 140);
          if (trail.length > 1) {
            ctx.strokeStyle = '#ffd43b'; ctx.lineWidth = 4; ctx.beginPath();
            trail.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
            ctx.stroke();
          }
          ctx.font = '38px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          items = items.filter((it) => {
            if (it.hit) return false;
            it.x += it.vx * dt; it.y += it.vy * dt; it.vy += 520 * dt;
            ctx.fillText(it.icon, it.x, it.y);
            return it.y < cv.height + 60;
          });
        },
        finish() { on = false; },
        record: () => sc.v + '점'
      };
    },

    // 28. 무빙 농구 슛
    hoop_shoot(el, api) {
      el.innerHTML = `
        ${H.topBar('성공 슛', '공을 위로 휙 스와이프해 골대에 넣으세요!')}
        <div class="mg-stage"><canvas id="hsCv" class="mg-canvas"></canvas></div>
      `;
      const sc = H.scoreBox(el, api);
      const cv = el.querySelector('#hsCv');
      const ctx = cv.getContext('2d');
      let on = false, hoopX = 0.5, hoopDir = 1, ball = null, drag = null, lastT = 0, msg = '', msgT = 0;
      const resize = () => { const r = cv.parentElement.getBoundingClientRect(); cv.width = Math.max(240, r.width); cv.height = Math.max(220, r.height); };
      resize();
      const resetBall = () => { ball = { x: cv.width / 2, y: cv.height * 0.84, vx: 0, vy: 0, flying: false, scored: false }; };
      resetBall();

      cv.addEventListener('pointerdown', (e) => { e.preventDefault(); if (!on || ball.flying) return; drag = { x: e.clientX, y: e.clientY }; });
      cv.addEventListener('pointerup', (e) => {
        if (!on || !drag || ball.flying) { drag = null; return; }
        const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        drag = null;
        if (dy > -25) return;
        ball.flying = true;
        ball.vx = Math.max(-280, Math.min(280, dx * 2.4));
        ball.vy = Math.max(-680, Math.min(-420, dy * 3.8));
        A.beep(420, 60, 0.08);
      });

      return {
        start(now) { on = true; lastT = now; resize(); resetBall(); },
        tick(now) {
          if (!on) return;
          const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
          const w = cv.width, h = cv.height;
          hoopX += hoopDir * 0.34 * dt;
          if (hoopX < 0.2) { hoopX = 0.2; hoopDir = 1; }
          if (hoopX > 0.8) { hoopX = 0.8; hoopDir = -1; }
          const hx = hoopX * w, hy = h * 0.24, hw = 74;
          if (ball.flying) {
            ball.x += ball.vx * dt; ball.y += ball.vy * dt; ball.vy += 680 * dt;
            if (!ball.scored && ball.vy > 0 && Math.abs(ball.x - hx) < hw * 0.45 && Math.abs(ball.y - hy) < 18) {
              ball.scored = true; sc.add(1); msg = '🏀 나이스 슛! +1'; msgT = performance.now() + 650;
              H.flash(true); A.beep(920, 110, 0.12);
            }
            if (ball.y > h + 30 || ball.x < -30 || ball.x > w + 30) resetBall();
          }
          ctx.clearRect(0, 0, w, h);
          // 백보드 & 림
          ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fillRect(hx - 48, hy - 34, 96, 32);
          ctx.strokeStyle = '#fb923c'; ctx.lineWidth = 5;
          ctx.beginPath(); ctx.moveTo(hx - hw / 2, hy); ctx.lineTo(hx + hw / 2, hy); ctx.stroke();
          ctx.font = '38px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText('🏀', ball.x, ball.y);
          if (performance.now() < msgT) {
            ctx.fillStyle = '#ffd43b'; ctx.font = 'bold 22px Pretendard,sans-serif';
            ctx.fillText(msg, w / 2, h * 0.5);
          }
        },
        finish() { on = false; },
        record: () => sc.v + '골'
      };
    },

    // 29. 보석 바구니
    catcher_rain(el, api) {
      el.innerHTML = `
        ${H.topBar('점수', '💎 +3 · ⭐ +1 · 💣 −3')}
        <div class="mg-stage"><canvas id="crCv" class="mg-canvas"></canvas></div>
      `;
      const sc = H.scoreBox(el, api);
      const cv = el.querySelector('#crCv');
      const ctx = cv.getContext('2d');
      let on = false, bx = 0.5, drops = [], acc = 0, lastT = 0;
      const resize = () => { const r = cv.parentElement.getBoundingClientRect(); cv.width = Math.max(240, r.width); cv.height = Math.max(220, r.height); };
      resize();
      const setX = (cx) => { const r = cv.getBoundingClientRect(); bx = Math.max(0.1, Math.min(0.9, (cx - r.left) / r.width)); };
      cv.addEventListener('pointerdown', (e) => { e.preventDefault(); setX(e.clientX); });
      cv.addEventListener('pointermove', (e) => { if (e.buttons || e.pointerType === 'touch') setX(e.clientX); });

      return {
        start(now) { on = true; lastT = now; resize(); },
        tick(now) {
          if (!on) return;
          const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
          acc += dt;
          if (acc > 0.34) {
            acc = 0;
            const r = Math.random();
            const type = r < 0.2 ? 'bomb' : r < 0.38 ? 'gem' : 'star';
            drops.push({ x: 0.08 + Math.random() * 0.84, y: -20, vy: 155 + Math.random() * 115, type });
          }
          const w = cv.width, h = cv.height, px = bx * w, py = h * 0.86;
          ctx.clearRect(0, 0, w, h);
          ctx.font = '38px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText('🧺', px, py);
          drops = drops.filter((d) => {
            d.y += d.vy * dt;
            const dx = d.x * w;
            ctx.font = '28px sans-serif';
            ctx.fillText(d.type === 'bomb' ? '💣' : d.type === 'gem' ? '💎' : '⭐', dx, d.y);
            if (Math.hypot(dx - px, d.y - py) < 32) {
              if (d.type === 'bomb') { sc.add(-3); H.flash(false); H.vib(100); }
              else if (d.type === 'gem') { sc.add(3); A.beep(980, 90, 0.1); }
              else { sc.add(1); H.note(sc.v); }
              return false;
            }
            return d.y < h + 30;
          });
        },
        finish() { on = false; },
        record: () => sc.v + '점'
      };
    },

    // 30. 승부차기 슛
    soccer_pk(el, api) {
      el.innerHTML = `
        ${H.topBar('성공 골', '움직이는 골키퍼를 피해 빈 구석으로 슛!')}
        <div class="p-card" style="position:relative;height:180px;background:linear-gradient(180deg,#14532d,#166534);border:3px solid #fff;overflow:hidden">
          <div style="position:absolute;inset:12px 12px 0;border:4px solid #fff;border-bottom:0;border-radius:6px 6px 0 0"></div>
          <div id="pkKeep" style="position:absolute;top:52px;left:50%;transform:translateX(-50%);font-size:52px;transition:left .18s">🧤</div>
          <div id="pkMsg" class="disp" style="position:absolute;bottom:10px;left:0;right:0;font-size:26px;color:var(--accent)">슛 방향을 고르세요!</div>
        </div>
        <div class="mg-opts three">
          <button class="mg-opt" data-s="0" style="font-size:22px">⬅️ 왼쪽</button>
          <button class="mg-opt" data-s="1" style="font-size:22px">⬆️ 중앙</button>
          <button class="mg-opt" data-s="2" style="font-size:22px">➡️ 오른쪽</button>
        </div>
      `;
      const sc = H.scoreBox(el, api);
      const keep = el.querySelector('#pkKeep');
      const msg = el.querySelector('#pkMsg');
      const posPct = ['20%', '50%', '80%'];
      let on = false, keeperPos = 1, moveIv = null, coolUntil = 0;

      const moveKeeper = () => {
        keeperPos = H.rnd(3);
        keep.style.left = posPct[keeperPos];
      };
      el.querySelectorAll('.mg-opt').forEach((b) => {
        H.tap(b, () => {
          if (!on || performance.now() < coolUntil) return;
          coolUntil = performance.now() + 340;
          const shot = +b.dataset.s;
          if (shot === keeperPos) {
            msg.textContent = '🧤 선방! 막혔어요!'; msg.style.color = '#fb7185';
            H.flash(false); H.vib(80);
          } else {
            sc.add(1);
            msg.textContent = '⚽ GOAL!! +1'; msg.style.color = '#4ade80';
            H.flash(true); A.beep(920, 100, 0.12);
          }
          moveKeeper();
        });
      });

      return {
        start() { on = true; moveKeeper(); moveIv = setInterval(moveKeeper, 620); },
        finish() { on = false; clearInterval(moveIv); },
        record: () => sc.v + '골'
      };
    }
  });
})();
