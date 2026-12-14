/* 國文闖關島 — 核心：單元註冊、工具函式、進度存檔、題目轉換 */
(function () {
  'use strict';
  const GW = (window.GW = {
    units: {},        // id -> 單元資料
    unitList: [],     // 單元目錄（data/units.js 填入）
    games: {},        // 遊戲引擎
  });

  /* ---------- 單元註冊 ---------- */
  window.registerUnit = function (u) {
    if (!u || !u.id) return console.warn('registerUnit: 缺少 id', u);
    GW.units[u.id] = u;
  };

  /* ---------- 工具 ---------- */
  GW.shuffle = function (arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  GW.sample = (arr, n) => GW.shuffle(arr).slice(0, n);
  GW.esc = (s) =>
    String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /** 建立元素：h('div.card#x', {onclick}, [children|string]) */
  GW.h = function (sel, attrs, kids) {
    if (Array.isArray(attrs) || typeof attrs === 'string') { kids = attrs; attrs = null; }
    const m = sel.match(/^([a-z0-9]+)?((?:[.#][\w-]+)*)$/i);
    const node = document.createElement((m && m[1]) || 'div');
    if (m && m[2]) m[2].replace(/([.#])([\w-]+)/g, (_, t, v) => (t === '.' ? node.classList.add(v) : (node.id = v)));
    if (attrs) for (const k in attrs) {
      const v = attrs[k];
      if (v == null || v === false) continue;
      if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
      else if (k === 'html') node.innerHTML = v;
      else if (k === 'style' && typeof v === 'object') Object.assign(node.style, v);
      else node.setAttribute(k, v === true ? '' : v);
    }
    [].concat(kids == null ? [] : kids).forEach((c) => {
      if (c == null || c === false) return;
      node.appendChild(typeof c === 'object' ? c : document.createTextNode(String(c)));
    });
    return node;
  };

  GW.toast = function (msg, ms) {
    const t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(t._tm);
    t._tm = setTimeout(() => t.classList.remove('show'), ms || 1800);
  };

  /* ---------- 進度存檔 ---------- */
  const KEY = 'gw-progress-v1';
  const blank = () => ({ stars: {}, xp: 0, wrong: {}, badges: {}, sound: true });
  let P;
  try { P = Object.assign(blank(), JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { P = blank(); }
  GW.progress = P;
  GW.save = function () { try { localStorage.setItem(KEY, JSON.stringify(P)); } catch (e) { /* 無痕模式等 */ } };

  GW.LEVELS = [
    { xp: 0, name: '書僮', icon: '🧒' },
    { xp: 150, name: '秀才', icon: '📘' },
    { xp: 450, name: '舉人', icon: '🎓' },
    { xp: 900, name: '進士', icon: '🏮' },
    { xp: 1600, name: '狀元', icon: '👑' },
  ];
  GW.level = function () {
    let cur = GW.LEVELS[0], next = null;
    for (let i = 0; i < GW.LEVELS.length; i++) {
      if (P.xp >= GW.LEVELS[i].xp) { cur = GW.LEVELS[i]; next = GW.LEVELS[i + 1] || null; }
    }
    return { cur, next };
  };
  GW.addXP = function (n) { P.xp += Math.max(0, Math.round(n)); GW.save(); };

  GW.stageStars = (uid, i) => ((P.stars[uid] || [])[i] || 0);
  GW.setStageStars = function (uid, i, s) {
    const arr = P.stars[uid] || (P.stars[uid] = []);
    if ((arr[i] || 0) < s) arr[i] = s;
    GW.save();
  };
  GW.unitStars = function (uid) {
    const u = GW.units[uid];
    if (!u) return { got: 0, max: 0, done: false };
    const n = u.stages.length;
    let got = 0, cleared = 0;
    for (let i = 0; i < n; i++) { const s = GW.stageStars(uid, i); got += s; if (s > 0) cleared++; }
    return { got, max: n * 3, done: n > 0 && cleared === n, cleared, total: n };
  };

  /* ---------- 錯題本 ---------- */
  GW.markWrong = function (qid) { if (qid) { P.wrong[qid] = (P.wrong[qid] || 0) + 1; GW.save(); } };
  GW.clearWrong = function (qid) { if (qid && P.wrong[qid]) { delete P.wrong[qid]; GW.save(); } };

  /* ---------- 把各種關卡轉成統一的選擇題（複習／錯題本用） ----------
     題目格式：{ id, unit, q, options[], answer, why } */
  function pickOthers(pool, exclude, n) {
    const uniq = Array.from(new Set(pool.filter((x) => x !== exclude)));
    return GW.sample(uniq, n);
  }
  function mcq(id, unit, q, correct, wrongs, why) {
    const opts = GW.shuffle([correct].concat(wrongs));
    return { id, unit, q, options: opts, answer: opts.indexOf(correct), why: why || '' };
  }

  GW.stageToQuiz = function (unit, si) {
    const st = unit.stages[si];
    const base = unit.id + '|' + si + '|';
    const out = [];
    switch (st.game) {
      case 'match': {
        const ask = st.ask || '「{a}」的意思是？';
        const bs = st.pairs.map((p) => p[1]);
        st.pairs.forEach((p, i) => {
          out.push(mcq(base + i, unit.id, ask.replace('{a}', p[0]), p[1], pickOthers(bs, p[1], 3), p[2]));
        });
        break;
      }
      case 'sort': {
        st.items.forEach((it, i) => {
          const others = st.buckets.filter((b) => b !== it.bucket);
          const q = (st.ask || '「{t}」屬於哪一類？').replace('{t}', it.text);
          out.push(mcq(base + i, unit.id, q, it.bucket, GW.sample(others, 3), it.why));
        });
        break;
      }
      case 'order': {
        const items = st.items;
        for (let i = 0; i < items.length - 1; i++) {
          out.push(mcq(base + i, unit.id, (st.askNext || '「{t}」的下一個是？').replace('{t}', items[i]),
            items[i + 1], pickOthers(items.filter((_, k) => k !== i), items[i + 1], 3), st.why));
        }
        break;
      }
      case 'cloze':
      case 'builder': {
        const parts = GW.parseCloze(st.text);
        const answers = parts.filter((p) => p.blank).map((p) => p.answer);
        const pool = answers.concat(st.distractors || []);
        let bi = 0;
        parts.forEach((p, idx) => {
          if (!p.blank) return;
          // 取空格前後的上下文
          const ctx = GW.clozeContext(parts, idx);
          out.push(mcq(base + bi, unit.id, '填入空格：「' + ctx + '」', p.answer, pickOthers(pool, p.answer, 3), (st.whys || [])[bi] || st.why));
          bi++;
        });
        break;
      }
      case 'boss': {
        st.questions.forEach((qq, i) => {
          out.push({ id: base + i, unit: unit.id, q: qq.q, options: qq.options.slice(), answer: qq.answer, why: qq.why || '' });
        });
        break;
      }
      case 'story': {
        st.scenes.forEach((sc, i) => {
          if (!sc.choices) return;
          const ok = sc.choices.find((c) => c.ok);
          if (!ok) return;
          const opts = sc.choices.map((c) => c.t);
          out.push({ id: base + i, unit: unit.id, q: sc.text, options: opts, answer: opts.indexOf(ok.t), why: ok.why || '' });
        });
        break;
      }
      case 'speed': {
        st.items.forEach((it, i) => {
          out.push({ id: base + i, unit: unit.id, q: '判斷正誤：' + it.s, options: ['正確 ⭕', '錯誤 ❌'], answer: it.ok ? 0 : 1, why: it.why || '' });
        });
        break;
      }
    }
    return out;
  };

  GW.unitQuiz = function (unit) {
    let all = [];
    unit.stages.forEach((_, i) => { all = all.concat(GW.stageToQuiz(unit, i)); });
    return all;
  };

  GW.quizById = function (qid) {
    const [uid, si, qi] = qid.split('|');
    const u = GW.units[uid];
    if (!u || !u.stages[+si]) return null;
    return GW.stageToQuiz(u, +si).find((q) => q.id === qid) || null;
  };

  /* ---------- 填空字串解析：「予獨愛蓮之{出}淤泥而不染」 ---------- */
  GW.parseCloze = function (text) {
    const parts = [];
    const re = /\{([^}]+)\}/g;
    let last = 0, m;
    while ((m = re.exec(text))) {
      if (m.index > last) parts.push({ text: text.slice(last, m.index) });
      parts.push({ blank: true, answer: m[1] });
      last = re.lastIndex;
    }
    if (last < text.length) parts.push({ text: text.slice(last) });
    return parts;
  };
  GW.clozeContext = function (parts, idx) {
    let before = '', after = '';
    for (let i = idx - 1; i >= 0 && before.length < 14; i--) before = (parts[i].blank ? parts[i].answer : parts[i].text) + before;
    for (let i = idx + 1; i < parts.length && after.length < 14; i++) after += parts[i].blank ? parts[i].answer : parts[i].text;
    before = before.split(/[\n。！？]/).pop().slice(-14);
    after = after.split(/[\n。！？]/)[0].slice(0, 14);
    return before + '＿＿' + after;
  };

  /* ---------- 作答解析面板 ----------
     顯示對錯與解析，按「繼續」後呼叫 next。回傳面板元素。 */
  GW.explain = function (host, ok, why, next, opts) {
    opts = opts || {};
    const h = GW.h;
    const old = host.querySelector('.explain');
    if (old) old.remove();
    const btn = h('button.btn.primary', { onclick: () => { panel.remove(); next && next(); } }, opts.btn || '繼續 ➜');
    const panel = h('div.explain' + (ok ? '.ok' : '.bad'), [
      h('div.explain-title', ok ? (opts.okText || '✅ 答對了！') : (opts.badText || '❌ 再想想！')),
      why ? h('div.explain-why', { html: GW.esc(why).replace(/\n/g, '<br>') }) : null,
      btn,
    ]);
    host.appendChild(panel);
    setTimeout(() => btn.focus(), 30);
    return panel;
  };

  /* ---------- 星等 ---------- */
  GW.starsFor = function (correct, total) {
    if (!total) return 3;
    const r = correct / total;
    return r >= 0.9 ? 3 : r >= 0.7 ? 2 : 1;
  };
})();
