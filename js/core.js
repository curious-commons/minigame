// 톡톡 오락실 — 공통 코어 (DB 어댑터, 순위 계산, 효과음/BGM, 마이크/센서, 게임 유틸)
(function () {
  const A = (window.ARCADE = window.ARCADE || {});

  A.STORAGE_FB_KEY = 'toktok_arcade_firebase_config';
  A.DB_PREFIX = 'arcade_rooms';
  A.MAX_TEAMS = 60;
  A.BRAND_DEFAULT = '톡톡 오락실';

  A.TEAM_COLORS = [
    '#FF3E8A', '#FFD43B', '#22D3EE', '#4ADE80', '#A78BFA', '#FB923C', '#60A5FA', '#F43F5E',
    '#2DD4BF', '#F472B6', '#A3E635', '#38BDF8', '#FBBF24', '#818CF8', '#34D399', '#FB7185',
    '#E879F9', '#14B8A6', '#F97316', '#84CC16', '#0EA5E9', '#EAB308', '#EC4899', '#10B981',
    '#6366F1', '#F59E0B', '#06B6D4', '#C084FC', '#F87171', '#4ECDC4',
    '#FF6B6B', '#51CF66', '#339AF0', '#FCC419', '#CC5DE8', '#FF922B', '#20C997', '#FF8787',
    '#74C0FC', '#B197FC', '#63E6BE', '#FFD8A8', '#FFA8A8', '#A5D8FF', '#D0BFFF', '#96F2D7',
    '#FFE066', '#F783AC', '#748FFC', '#66D9E8', '#A9E34B', '#FFC078', '#E599F7', '#38D9A9',
    '#FF7F50', '#6495ED', '#DA70D6', '#40E0D0', '#F0E68C', '#FF69B4'
  ];

  A.esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));

  A.teamName = (config, idx) =>
    (config && config.names && config.names['t' + idx]) || (idx + 1) + '팀';

  A.isSolo = (config) => !!(config && config.mode === 'solo');

  A.pidColor = (pid) => {
    let h = 0;
    for (const ch of String(pid || '')) h = (h * 31 + ch.charCodeAt(0)) | 0;
    return A.TEAM_COLORS[Math.abs(h) % A.TEAM_COLORS.length];
  };

  A.brandHTML = (title, multiline) => {
    const t = String(title || '').trim();
    if (!t) return '<b>톡톡</b>' + (multiline ? '<br>' : ' ') + '<i>오락실</i>';
    const parts = t.split(/\s+/);
    if (parts.length === 1) return '<i>' + A.esc(parts[0]) + '</i>';
    const last = parts.pop();
    return '<b>' + A.esc(parts[0]) + '</b>' +
      (parts.length > 1 ? ' ' + A.esc(parts.slice(1).join(' ')) : '') +
      (multiline ? '<br>' : ' ') + '<i>' + A.esc(last) + '</i>';
  };
  A.brandText = (title) => String(title || '').trim() || A.BRAND_DEFAULT;

  A.formatVal = (gameId, v) => {
    if (v == null || !isFinite(v)) return '-';
    const g = A.GAMES && A.GAMES[gameId];
    if (!g) return String(v);
    if (gameId === 'blind_10sec') return '오차 ' + Number(v).toFixed(2) + '초';
    if (gameId === 'flash_react') return Math.round(v) + 'ms';
    if (g.unit === '%') return Math.round(v) + '%';
    const rounded = Math.round(v * 10) / 10;
    return (Number.isInteger(rounded) ? rounded : rounded.toFixed(1)) + g.unit;
  };

  // ---------- 한글 초성 & 시드 랜덤 ----------
  const CHO = ['ㄱ','ㄲ','ㄴ','ㄷ','ㄸ','ㄹ','ㅁ','ㅂ','ㅃ','ㅅ','ㅆ','ㅇ','ㅈ','ㅉ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ'];
  A.chosung = (str) => [...String(str || '')].map((ch) => {
    const code = ch.charCodeAt(0);
    return code >= 0xAC00 && code <= 0xD7A3 ? CHO[Math.floor((code - 0xAC00) / 588)] : ch;
  }).join('');

  A.norm = (s) => String(s || '').replace(/\s+/g, '').trim().toLowerCase();

  A.seededRng = (seed) => {
    let s = ((seed || 1) * 9301 + 49297) % 233280;
    return () => {
      s = (s * 9301 + 49297) % 233280;
      return s / 233280;
    };
  };

  A.seededShuffle = (arr, seed) => {
    const out = arr.slice();
    const rng = A.seededRng(seed);
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  };

  // ---------- 순위 및 점수 계산 ----------
  A.teamStats = (scores, gameId, teamCount) => {
    const g = A.GAMES[gameId];
    const buckets = Array.from({ length: teamCount }, (_, i) => ({ i, sum: 0, cnt: 0, done: 0 }));
    for (const pid in (scores || {})) {
      const s = scores[pid];
      if (!s || s.team == null || s.team < 0 || s.team >= teamCount) continue;
      let v = Number(s.v) || 0;
      if (g && g.better === 'low' && !s.done) v = g.penalty != null ? g.penalty : 999;
      buckets[s.team].sum += v;
      buckets[s.team].cnt += 1;
      if (s.done) buckets[s.team].done += 1;
    }
    return buckets.map((b) => ({
      i: b.i,
      cnt: b.cnt,
      done: b.done,
      val: b.cnt ? b.sum / b.cnt : null
    }));
  };

  A.rankTeams = (stats, gameId, teamCount) => {
    const low = A.GAMES[gameId] && A.GAMES[gameId].better === 'low';
    const active = stats.filter((s) => s.val != null).sort((a, b) => (low ? a.val - b.val : b.val - a.val));
    const out = {};
    let rank = 0;
    let prev = null;
    active.forEach((s, idx) => {
      if (prev === null || Math.abs(s.val - prev) > 1e-9) rank = idx + 1;
      prev = s.val;
      out['t' + s.i] = { val: s.val, cnt: s.cnt, rank, pts: (teamCount - rank + 1) * 10 };
    });
    stats.filter((s) => s.val == null).forEach((s) => {
      out['t' + s.i] = { val: null, cnt: 0, rank: teamCount, pts: 0 };
    });
    return out;
  };

  A.findMvp = (scores, gameId, teamCount) => {
    const g = A.GAMES[gameId];
    const low = g && g.better === 'low';
    let best = null;
    for (const pid in (scores || {})) {
      const s = scores[pid];
      if (!s || s.team == null || s.team < 0 || s.team >= teamCount) continue;
      if (low && !s.done) continue;
      const v = Number(s.v) || 0;
      if (!best || (low ? v < best.val : v > best.val)) {
        best = { pid, team: s.team, name: s.nm || '', val: v };
      }
    }
    return best;
  };

  A.rankSolo = (scores, gameId) => {
    const g = A.GAMES[gameId];
    const low = g && g.better === 'low';
    const rows = [];
    for (const pid in (scores || {})) {
      const s = scores[pid];
      if (!s || !s.name) continue;
      let v = Number(s.v) || 0;
      if (low && !s.done) v = g.penalty != null ? g.penalty : 999;
      rows.push({ pid, name: s.name, v });
    }
    rows.sort((a, b) => (low ? a.v - b.v : b.v - a.v));
    const total = rows.length;
    const out = {};
    let rank = 0;
    let prev = null;
    rows.forEach((r, idx) => {
      if (prev === null || Math.abs(r.v - prev) > 1e-9) rank = idx + 1;
      prev = r.v;
      out[r.pid] = {
        name: r.name,
        val: r.v,
        rank,
        pts: Math.max(1, Math.round((100 * (total - rank + 1)) / Math.max(1, total)))
      };
    });
    return { players: out, n: total };
  };

  A.totals = (results, teamCount) => {
    const sum = Array.from({ length: teamCount }, () => 0);
    for (const k in (results || {})) {
      const t = results[k] && results[k].teams;
      if (!t) continue;
      for (let i = 0; i < teamCount; i++) {
        if (t['t' + i]) sum[i] += Number(t['t' + i].pts) || 0;
      }
    }
    return sum;
  };

  A.soloTotals = (results) => {
    const sum = {};
    Object.keys(results || {})
      .sort((a, b) => ((results[a] && results[a].at) || 0) - ((results[b] && results[b].at) || 0))
      .forEach((k) => {
        const pl = results[k] && results[k].players;
        if (!pl) return;
        for (const pid in pl) {
          const entry = pl[pid];
          sum[pid] = sum[pid] || { pts: 0, name: '' };
          sum[pid].pts += Number(entry.pts) || 0;
          if (entry.name) sum[pid].name = entry.name;
        }
      });
    return sum;
  };

  // ---------- Firebase 설정 로드 (config.js → localStorage fallback) ----------
  function readSavedFirebaseConfig() {
    try {
      const raw = localStorage.getItem(A.STORAGE_FB_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.databaseURL) return parsed;
      }
    } catch (e) {}
    return null;
  }

  A.getFirebaseConfig = () => {
    const fromFile = window.ARCADE_FIREBASE_CONFIG || {};
    if (fromFile.databaseURL && (fromFile.apiKey || fromFile.projectId)) return fromFile;
    return readSavedFirebaseConfig();
  };

  A.saveFirebaseConfig = (cfg) => {
    try { localStorage.setItem(A.STORAGE_FB_KEY, JSON.stringify(cfg)); } catch (e) {}
  };

  A.clearFirebaseConfig = () => {
    try { localStorage.removeItem(A.STORAGE_FB_KEY); } catch (e) {}
  };

  const fbCfg = A.getFirebaseConfig();
  A.isPreview = /[?&](preview|test)=/.test(location.search);
  A.hasConfig = !!(fbCfg && fbCfg.databaseURL);
  A.isDemo = A.isPreview || !A.hasConfig || typeof firebase === 'undefined';

  function createFirebaseDB(cfg) {
    if (!firebase.apps || !firebase.apps.length) firebase.initializeApp(cfg);
    const database = firebase.database();
    let offset = 0;
    database.ref('.info/serverTimeOffset').on('value', (snap) => { offset = snap.val() || 0; });
    const onFail = (err) => {
      A.lastError = err;
      if (A.onError) A.onError(err);
      throw err;
    };
    return {
      set: (p, v) => database.ref(p).set(v).catch(onFail),
      update: (p, v) => database.ref(p).update(v).catch(onFail),
      remove: (p) => database.ref(p).remove().catch(onFail),
      get: (p) => database.ref(p).once('value').then((s) => s.val()).catch(onFail),
      on: (p, cb) => {
        const ref = database.ref(p);
        const handler = (s) => cb(s.val());
        ref.on('value', handler, (e) => { try { onFail(e); } catch (_) {} });
        return () => ref.off('value', handler);
      },
      now: () => Date.now() + offset,
      onConnected: (cb) => database.ref('.info/connected').on('value', (s) => { if (s.val()) cb(); }),
      onConnection: (cb) => database.ref('.info/connected').on('value', (s) => cb(!!s.val())),
      removeOnDisconnect: (p) => database.ref(p).onDisconnect().remove()
    };
  }

  function createDemoDB() {
    const KEY = 'toktok-arcade-demo-db-v1';
    let bc = null;
    try { bc = new BroadcastChannel('toktok-arcade-sync'); } catch (e) {}
    const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
    const split = (p) => String(p || '').split('/').filter(Boolean);
    const getAt = (tree, p) => split(p).reduce((o, k) => (o == null || o[k] === undefined ? null : o[k]), tree);
    const setAt = (tree, p, v) => {
      const ks = split(p);
      if (!ks.length) return;
      let o = tree;
      for (let i = 0; i < ks.length - 1; i++) {
        if (typeof o[ks[i]] !== 'object' || o[ks[i]] === null) o[ks[i]] = {};
        o = o[ks[i]];
      }
      const last = ks[ks.length - 1];
      if (v === null || v === undefined) delete o[last];
      else o[last] = JSON.parse(JSON.stringify(v));
    };
    const listeners = [];
    const emit = () => {
      const tree = load();
      listeners.slice().forEach((l) => {
        const val = getAt(tree, l.p);
        const raw = JSON.stringify(val);
        if (raw !== l.last) {
          l.last = raw;
          l.cb(val);
        }
      });
    };
    if (bc) bc.onmessage = emit;
    window.addEventListener('storage', emit);
    const mutate = (fn) => {
      const tree = load();
      fn(tree);
      try { localStorage.setItem(KEY, JSON.stringify(tree)); } catch (e) {}
      if (bc) bc.postMessage(1);
      emit();
      return Promise.resolve();
    };
    return {
      set: (p, v) => mutate((t) => setAt(t, p, v)),
      update: (p, obj) => mutate((t) => { for (const k in obj) setAt(t, p + '/' + k, obj[k]); }),
      remove: (p) => mutate((t) => setAt(t, p, null)),
      get: (p) => Promise.resolve(getAt(load(), p)),
      on: (p, cb) => {
        const item = { p, cb, last: '__init__' };
        listeners.push(item);
        setTimeout(emit, 0);
        return () => {
          const idx = listeners.indexOf(item);
          if (idx >= 0) listeners.splice(idx, 1);
        };
      },
      now: () => Date.now(),
      onConnected: (cb) => setTimeout(cb, 0),
      onConnection: (cb) => setTimeout(() => cb(true), 0),
      removeOnDisconnect: () => {}
    };
  }

  A.db = A.isDemo ? createDemoDB() : createFirebaseDB(fbCfg);

  A.errText = (e) => {
    const msg = String((e && (e.code || e.message)) || e || '');
    if (/permission/i.test(msg)) return 'Firebase 접근 권한이 거부되었습니다. Realtime Database 규칙(arcade_rooms)을 확인해 주세요.';
    return '서버 오류: ' + msg;
  };

  // ---------- 효과음 & 멀티트랙 아케이드 BGM (Web Audio API) ----------
  let actx = null;
  function getAudioCtx() {
    if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === 'suspended') { try { actx.resume(); } catch (e) {} }
    return actx;
  }
  A.unlockAudio = () => { try { getAudioCtx(); } catch (e) {} };

  A.beep = (freq = 660, ms = 110, vol = 0.12, type = 'triangle') => {
    if (A.muted) return;
    try {
      const ctx = getAudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.value = vol;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + ms / 1000);
      osc.stop(ctx.currentTime + ms / 1000 + 0.02);
    } catch (e) {}
  };

  A.fanfare = () => {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => setTimeout(() => A.beep(f, 240, 0.15, 'triangle'), i * 105));
  };

  A.BGM = (() => {
    let timer = null;
    let step = 0;
    // 경쾌한 16스텝 아케이드 루프 (멜로디 + 베이스 + 퍼커션)
    const melody = [
      523.25, 0, 659.25, 783.99, 659.25, 0, 587.33, 659.25,
      523.25, 0, 440.00, 523.25, 587.33, 659.25, 783.99, 0,
      880.00, 0, 783.99, 659.25, 783.99, 0, 659.25, 587.33,
      523.25, 587.33, 659.25, 783.99, 1046.5, 0, 783.99, 0
    ];
    const bass = [
      130.81, 0, 130.81, 0, 164.81, 0, 164.81, 0,
      174.61, 0, 174.61, 0, 196.00, 0, 196.00, 0,
      220.00, 0, 220.00, 0, 196.00, 0, 164.81, 0,
      146.83, 0, 196.00, 0, 130.81, 0, 196.00, 0
    ];

    function playKick(ctx, t) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(140, t);
      o.frequency.exponentialRampToValueAtTime(42, t + 0.09);
      g.gain.setValueAtTime(0.16, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
      o.connect(g); g.connect(ctx.destination);
      o.start(t); o.stop(t + 0.11);
    }

    function playHat(ctx, t) {
      const bufSize = Math.floor(ctx.sampleRate * 0.03);
      const buffer = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufSize; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / bufSize);
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass'; hp.frequency.value = 6500;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.045, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.03);
      src.connect(hp); hp.connect(g); g.connect(ctx.destination);
      src.start(t);
    }

    function playVoice(ctx, freq, t, dur, type, vol) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
      o.connect(g); g.connect(ctx.destination);
      o.start(t); o.stop(t + dur + 0.01);
    }

    return {
      enabled: true,
      playing: false,
      start() {
        if (!this.enabled || timer) return;
        this.playing = true;
        timer = setInterval(() => {
          if (!this.enabled || A.muted) return;
          try {
            const ctx = getAudioCtx();
            if (ctx.state === 'suspended') return;
            const t = ctx.currentTime + 0.01;
            const i = step % melody.length;
            if (melody[i]) playVoice(ctx, melody[i], t, 0.14, 'square', 0.042);
            if (bass[i]) playVoice(ctx, bass[i], t, 0.16, 'triangle', 0.09);
            if (i % 4 === 0) playKick(ctx, t);
            if (i % 2 === 1) playHat(ctx, t);
            step++;
          } catch (e) {}
        }, 145);
      },
      stop() {
        this.playing = false;
        if (timer) { clearInterval(timer); timer = null; }
      },
      toggle() {
        this.enabled = !this.enabled;
        A.unlockAudio();
        if (!this.enabled) this.stop();
        return this.enabled;
      }
    };
  })();

  // ---------- 마이크 헬퍼 (0~100 성량 + 음높이 Hz 분석) ----------
  A.Mic = (() => {
    let ctx = null, analyser = null, buf = null, pending = null;
    const isFake = () => A.isPreview;
    async function get() {
      if (isFake()) return true;
      if (analyser) {
        if (ctx.state === 'suspended') { try { await ctx.resume(); } catch (e) {} }
        return analyser;
      }
      if (pending) return pending;
      pending = (async () => {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false }
        });
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        const src = ctx.createMediaStreamSource(stream);
        analyser = ctx.createAnalyser();
        analyser.fftSize = 2048;
        src.connect(analyser);
        buf = new Float32Array(analyser.fftSize);
        if (ctx.state === 'suspended') { try { await ctx.resume(); } catch (e) {} }
        return analyser;
      })();
      try { return await pending; } catch (e) { pending = null; throw e; }
    }
    function level() {
      if (isFake()) {
        const t = Date.now() / 1000;
        return Math.max(0, Math.min(100, 52 + 34 * Math.sin(t * 2.1) + 14 * Math.cos(t * 6.2)));
      }
      if (!analyser) return 0;
      analyser.getFloatTimeDomainData(buf);
      let sum = 0;
      for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
      const rms = Math.sqrt(sum / buf.length);
      const db = 20 * Math.log10(rms + 1e-9);
      return Math.max(0, Math.min(100, ((db + 55) / 45) * 100));
    }
    let lastHz = 0, lastPitchT = 0;
    function pitch() {
      if (isFake()) return 261.63 + 120 * Math.sin(Date.now() / 900);
      if (!analyser || !ctx) return 0;
      const now = performance.now();
      if (now - lastPitchT < 50) return lastHz;
      lastPitchT = now;
      analyser.getFloatTimeDomainData(buf);
      const N = buf.length;
      let rms = 0;
      for (let i = 0; i < N; i++) rms += buf[i] * buf[i];
      if (Math.sqrt(rms / N) < 0.012) return (lastHz = 0);
      const sr = ctx.sampleRate;
      const minLag = Math.floor(sr / 900);
      const maxLag = Math.min(Math.floor(sr / 80), N >> 1);
      let bestLag = 0, bestCorr = 0;
      const win = N - maxLag;
      for (let lag = minLag; lag <= maxLag; lag++) {
        let num = 0, den = 0;
        for (let i = 0; i < win; i += 2) {
          const a = buf[i], b = buf[i + lag];
          num += a * b; den += a * a + b * b;
        }
        const corr = den ? (2 * num) / den : 0;
        if (corr > bestCorr) { bestCorr = corr; bestLag = lag; }
      }
      if (bestCorr < 0.72 || !bestLag) return (lastHz = 0);
      return (lastHz = sr / bestLag);
    }
    return {
      get,
      level,
      pitch,
      ready: () => isFake() || (!!analyser && ctx && ctx.state === 'running')
    };
  })();

  // ---------- 게임 공통 도우미 ----------
  A.H = {
    rnd: (n) => Math.floor(Math.random() * n),
    pick: (arr) => arr[Math.floor(Math.random() * arr.length)],
    shuffle: (arr) => {
      const a = arr.slice();
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    },
    vib: (ms) => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} },
    tap: (el, fn) => el && el.addEventListener('pointerdown', (e) => { e.preventDefault(); fn(e); }),
    flash: (ok) => {
      const cls = ok ? 'flash-ok' : 'flash-bad';
      document.body.classList.remove(cls);
      void document.body.offsetWidth;
      document.body.classList.add(cls);
      setTimeout(() => document.body.classList.remove(cls), 240);
    },
    note: (n) => {
      const scale = [523, 587, 659, 698, 784, 880, 988, 1047, 1175];
      A.beep(scale[Math.abs(n) % scale.length], 80, 0.06, 'sine');
    },
    topBar: (label, sub = '') =>
      `<div class="mg-top"><span>${A.esc(sub)}</span><span>${A.esc(label)} <b class="mg-sc">0</b></span></div>`,
    scoreBox: (el, api) => {
      const box = {
        v: 0,
        add(delta) {
          box.v = Math.max(0, Math.round((box.v + delta) * 10) / 10);
          box.draw();
        },
        set(val) {
          const next = Math.max(0, Math.round(val * 10) / 10);
          if (next === box.v) return;
          box.v = next;
          box.draw();
        },
        draw() {
          const node = el.querySelector('.mg-sc');
          if (node) node.textContent = box.v;
          api.set(box.v);
        }
      };
      return box;
    },
    keypadHTML: () =>
      '<div class="mg-keys">' +
      ['1','2','3','4','5','6','7','8','9','del','0','ok'].map((k) =>
        `<button data-k="${k}" class="${k === 'ok' ? 'ok' : ''}">${k === 'del' ? '⌫' : k === 'ok' ? '확인' : k}</button>`
      ).join('') + '</div>',
    bindKeypad: (el, fn) => {
      el.querySelectorAll('.mg-keys button').forEach((btn) => {
        A.H.tap(btn, () => fn(btn.dataset.k));
      });
    },
    micGate: (el, msgEl, onReady) => {
      const start = () => {
        A.Mic.get()
          .then(() => {
            if (A.Mic.ready()) {
              const old = el.querySelector('.mg-mic-btn');
              if (old) old.remove();
              onReady();
            } else showBtn('마이크를 활성화하려면 아래 버튼을 눌러주세요');
          })
          .catch(() => showBtn('마이크 권한이 차단되어 있어요. 브라우저 설정에서 허용 후 눌러주세요.'));
      };
      const showBtn = (text) => {
        if (msgEl && text) msgEl.textContent = text;
        if (el.querySelector('.mg-mic-btn')) return;
        const b = document.createElement('button');
        b.className = 'btn-primary mg-mic-btn';
        b.textContent = '🎤 마이크 켜기';
        el.appendChild(b);
        A.H.tap(b, start);
      };
      start();
    }
  };

  A.IMPL = A.IMPL || {};
})();
