/* 國文闖關島 — 主程式：路由與各畫面 */
(function () {
  'use strict';
  const { h } = GW;
  const app = document.getElementById('app');
  const P = GW.progress;
  let leaveFns = [];

  const GAME_NAMES = {
    match: '🔗 配對連連看', sort: '🧺 分類投籃', order: '🧩 排序拼圖', cloze: '✏️ 挑字填空',
    builder: '📮 格式組裝', boss: '👹 魔王問答', story: '🎭 劇情選擇', speed: '⚡ 限時快答',
  };

  /* ---------- 共用 ---------- */
  function renderPlayer() {
    const { cur, next } = GW.level();
    const el = document.getElementById('player');
    const pct = next ? (100 * (P.xp - cur.xp)) / (next.xp - cur.xp) : 100;
    el.innerHTML = '';
    el.append(
      h('span.lv', cur.icon + ' ' + cur.name),
      h('span.xpbar', { title: next ? '再 ' + (next.xp - P.xp) + ' XP 升為「' + next.name + '」' : '已達最高等級！' }, [h('span.xpfill', { style: { width: pct + '%' } })]),
      h('span.xp', P.xp + ' XP')
    );
    document.getElementById('soundBtn').textContent = P.sound ? '🔊' : '🔇';
  }
  document.getElementById('soundBtn').addEventListener('click', () => {
    P.sound = !P.sound; GW.save(); renderPlayer();
  });

  function starStr(n, max) { return '★'.repeat(n) + '☆'.repeat(Math.max(0, (max || 3) - n)); }
  function metaOf(id) { return GW.unitList.find((m) => m.id === id) || {}; }
  function back(href, label) { return h('a.back', { href }, '← ' + (label || '返回')); }
  function wrongCount() { return Object.keys(P.wrong).filter((q) => GW.quizById(q)).length; }

  /* ---------- 首頁 ---------- */
  function home() {
    const book = P.book || '8a';
    const { cur, next } = GW.level();
    const tabs = h('div.tabs', GW.books.map((b) =>
      h('button.tab' + (b.id === book ? '.on' : ''), { onclick: () => { P.book = b.id; GW.save(); render(); } }, b.name)));

    const list = GW.unitList.filter((m) => m.book === book);
    let got = 0, max = 0;
    const grid = h('div.unit-grid', list.map((m) => {
      const u = GW.units[m.id];
      if (!u) return h('div.ucard.soon', [h('div.uicon', m.icon), h('div.uno', m.no), h('div.utitle', m.title), h('div.ustars', '內容製作中')]);
      const s = GW.unitStars(m.id);
      got += s.got; max += s.max;
      const perfect = s.got === s.max && s.max > 0;
      return h('a.ucard' + (s.done ? '.done' : '') + '.k-' + kindClass(m.kind), { href: '#/unit/' + m.id }, [
        perfect ? h('div.badge', '🏆') : null,
        h('div.uicon', m.icon),
        h('div.uno', m.no + '・' + m.kind),
        h('div.utitle', m.title),
        h('div.ubar', [h('div.ubarfill', { style: { width: (s.max ? (100 * s.got) / s.max : 0) + '%' } })]),
        h('div.ustars', '★ ' + s.got + ' / ' + s.max),
      ]);
    }));

    const wc = wrongCount();
    app.append(
      h('section.hero', [
        h('div.hero-text', [
          h('h1', '國二國文・闖關學習'),
          h('p', '翰林版八上、八下全單元。選一個單元闖關學習，或混合多個單元來複習！'),
        ]),
        h('div.hero-card', [
          h('div.big', cur.icon),
          h('div', [h('b', cur.name), h('div.small', next ? '距離「' + next.name + '」還差 ' + (next.xp - P.xp) + ' XP' : '恭喜成為狀元！')]),
        ]),
      ]),
      h('div.actions', [
        h('a.action.review', { href: '#/review' }, [h('span.aicon', '🎲'), h('span', [h('b', '綜合複習'), h('small', '自選單元混合出題')])]),
        h('a.action.wrong', { href: '#/wrong' }, [h('span.aicon', '📕'), h('span', [h('b', '錯題本'), h('small', wc ? '有 ' + wc + ' 題待訂正' : '目前沒有錯題')])]),
        h('a.action.help', { href: '#/help' }, [h('span.aicon', '❓'), h('span', [h('b', '怎麼玩'), h('small', '遊戲說明')])]),
      ]),
      tabs,
      h('div.book-progress', '本冊星星：★ ' + got + ' / ' + max),
      grid
    );
  }
  function kindClass(k) { return { 白話文: 'bh', 古文: 'gw', 韻文: 'yw', 語文常識: 'yc', 自學: 'zx' }[k] || 'bh'; }

  /* ---------- 單元地圖 ---------- */
  function unitPage(id) {
    const u = GW.units[id], m = metaOf(id);
    if (!u) return notFound();
    const path = h('div.path');
    u.stages.forEach((st, i) => {
      const unlocked = i === 0 || GW.stageStars(id, i - 1) > 0 || GW.stageStars(id, i) > 0;
      const s = GW.stageStars(id, i);
      path.appendChild(h(unlocked ? 'a.node' : 'div.node.locked', unlocked ? { href: '#/play/' + id + '/' + i } : { title: '先通過前一關' }, [
        h('div.ncircle' + (s ? '.cleared' : ''), unlocked ? String(i + 1) : '🔒'),
        h('div.ninfo', [h('div.ntitle', st.title), h('div.ngame', GAME_NAMES[st.game] || st.game), h('div.nstars', starStr(s))]),
      ]));
    });
    const s = GW.unitStars(id);
    app.append(
      back('#/', '單元列表'),
      h('section.unit-head', [
        h('div.uicon.big', m.icon || '📖'),
        h('div', [
          h('div.uno', (m.no || '') + '・' + (m.kind || '')),
          h('h2', u.title),
          u.author ? h('div.author', '作者／出處：' + u.author) : null,
          u.summary ? h('div.summary', '🎯 ' + u.summary) : null,
          h('div.ustars', '★ ' + s.got + ' / ' + s.max + '　通過 ' + s.cleared + ' / ' + s.total + ' 關'),
        ]),
      ]),
      h('div.unit-actions', [
        h('a.btn.primary', { href: '#/play/' + id + '/' + firstUnfinished(id) }, s.cleared ? '▶ 繼續學習' : '▶ 開始學習'),
        h('a.btn', { href: '#/notes/' + id }, '📖 觀念筆記'),
        h('a.btn', { href: '#/review/' + id }, '🎲 本單元複習挑戰'),
      ]),
      h('h3.sec', '🗺️ 闖關地圖'),
      path
    );
  }
  function firstUnfinished(id) {
    const u = GW.units[id];
    for (let i = 0; i < u.stages.length; i++) if (!GW.stageStars(id, i)) return i;
    return 0;
  }

  /* ---------- 觀念筆記 ---------- */
  function notesPage(id) {
    const u = GW.units[id];
    if (!u) return notFound();
    app.append(back('#/unit/' + id, u.title), h('h2', '📖 ' + u.title + '・觀念筆記'),
      h('div.notes', (u.concepts || []).map((c) => conceptCard(c))));
  }
  function conceptCard(c) {
    return h('div.concept', [h('div.ctitle', c.title), h('div.cbody', { html: fmt(c.body) })]);
  }
  // 觀念卡文字：換行、**粗體**
  function fmt(s) { return GW.esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>'); }

  /* ---------- 遊玩：執行一個關卡 ---------- */
  function runGame(host, stage, opts) {
    // opts: { qidFor(idx), onDone(correct,total,extra) }
    const ctx = {
      answer(ok, idx) {
        const qid = opts.qidFor(idx);
        if (ok) { if (opts.clearOnRight !== false) GW.clearWrong(qid); }
        else GW.markWrong(qid);
        if (opts.onAnswer) opts.onAnswer(ok, qid);
      },
      done(correct, total, extra) { opts.onDone(correct, total, extra || {}); },
      onLeave(fn) { leaveFns.push(fn); },
    };
    const game = GW.games[stage.game];
    if (!game) { host.append(h('p', '找不到遊戲類型：' + stage.game)); return; }
    game(host, stage, ctx);
  }

  function playPage(id, si) {
    const u = GW.units[id];
    si = +si;
    if (!u || !u.stages[si]) return notFound();
    const st = u.stages[si];
    const header = h('div.play-head', [
      back('#/unit/' + id, u.title),
      h('div.play-title', [h('span.pill', '第 ' + (si + 1) + ' / ' + u.stages.length + ' 關'), ' ' + st.title]),
      h('span.ngame', GAME_NAMES[st.game] || ''),
    ]);
    const host = h('div.game');
    app.append(header, host);

    const cidx = st.concept == null ? [] : [].concat(st.concept);
    const concepts = cidx.map((i) => (u.concepts || [])[i]).filter(Boolean);
    if (concepts.length) {
      host.append(h('div.concept-intro', [
        h('div.ci-head', '📖 先看觀念卡'),
        ...concepts.map(conceptCard),
        h('div.center', [h('button.btn.primary.big', { onclick: start }, '我懂了，開始挑戰！')]),
      ]));
    } else start();

    function start() {
      host.innerHTML = '';
      if (st.intro) host.append(h('div.stage-intro', st.intro));
      runGame(host, st, {
        qidFor: (idx) => id + '|' + si + '|' + idx,
        onDone(correct, total, extra) {
          if (extra.failed) return resultScreen({ failed: true, msg: extra.msg, retry: '#/play/' + id + '/' + si, mapHref: '#/unit/' + id });
          const stars = GW.starsFor(correct, total);
          const prev = GW.stageStars(id, si);
          const xp = correct * 5 + (stars > prev ? (stars - prev) * 15 : 0);
          GW.setStageStars(id, si, stars);
          GW.addXP(xp);
          renderPlayer();
          const hasNext = si + 1 < u.stages.length;
          resultScreen({
            stars, correct, total, xp,
            nextHref: hasNext ? '#/play/' + id + '/' + (si + 1) : null,
            retry: '#/play/' + id + '/' + si,
            mapHref: '#/unit/' + id,
            unitDone: !hasNext,
          });
        },
      });
    }
  }

  function resultScreen(r) {
    app.innerHTML = '';
    if (r.failed) {
      GW.sfx('bad');
      app.append(h('div.result', [
        h('div.big', '💫'), h('h2', '挑戰失敗'), h('p', r.msg || '再試一次吧！'),
        h('div.result-btns', [h('button.btn.primary', { onclick: () => forceRoute(r.retry) }, '↻ 再挑戰'), h('a.btn', { href: r.mapHref }, '回地圖')]),
      ]));
      return;
    }
    GW.sfx('win');
    const msgs = ['', '過關了！再練練會更熟喔！', '很不錯！觀念掌握得很好！', '太厲害了！完美通關！'];
    app.append(h('div.result', [
      h('div.result-stars', [1, 2, 3].map((n) => h('span.rstar' + (n <= r.stars ? '.on' : ''), { style: { animationDelay: n * 0.2 + 's' } }, '★'))),
      h('h2', msgs[r.stars] || '完成！'),
      h('p', '答對 ' + r.correct + ' / ' + r.total + (r.xp ? '　＋' + r.xp + ' XP' : '')),
      r.unitDone ? h('p.done-msg', '🎉 這個單元的關卡全部完成了！可以去「本單元複習挑戰」測試看看。') : null,
      h('div.result-btns', [
        r.nextHref ? h('a.btn.primary', { href: r.nextHref }, '下一關 ➜') : null,
        h('button.btn', { onclick: () => forceRoute(r.retry) }, '↻ 再玩一次'),
        h('a.btn', { href: r.mapHref }, r.mapLabel || '回地圖'),
      ]),
    ]));
  }
  function forceRoute(hash) {
    if (location.hash === hash) render(); else location.hash = hash;
  }

  /* ---------- 複習 ---------- */
  function reviewSelect() {
    const sel = new Set(P.reviewSel || []);
    let count = P.reviewCount || 15;
    const box = h('div');
    function draw() {
      box.innerHTML = '';
      GW.books.forEach((b) => {
        const units = GW.unitList.filter((m) => m.book === b.id && GW.units[m.id]);
        const allOn = units.length && units.every((m) => sel.has(m.id));
        box.append(
          h('div.rv-book', [
            h('h3', b.name),
            h('button.btn.small', { onclick: () => { units.forEach((m) => (allOn ? sel.delete(m.id) : sel.add(m.id))); draw(); } }, allOn ? '全部取消' : '整冊全選'),
          ]),
          h('div.rv-grid', units.map((m) => h('button.rv-unit' + (sel.has(m.id) ? '.on' : ''), {
            onclick: () => { sel.has(m.id) ? sel.delete(m.id) : sel.add(m.id); draw(); },
          }, [h('span', m.icon), ' ' + m.no + ' ' + m.title])))
        );
      });
      box.append(
        h('div.rv-count', ['題數：', ...[10, 15, 20, 30].map((n) => h('button.chip' + (count === n ? '.on' : ''), { onclick: () => { count = n; draw(); } }, String(n)))]),
        h('div.center', [h('button.btn.primary.big', { disabled: sel.size === 0, onclick: go }, '開始複習（已選 ' + sel.size + ' 個單元）')])
      );
    }
    function go() {
      P.reviewSel = [...sel]; P.reviewCount = count; GW.save();
      location.hash = '#/review-play';
    }
    app.append(back('#/', '首頁'), h('h2', '🎲 綜合複習'), h('p.muted', '勾選想複習的單元，系統會從各單元的題庫隨機抽題，變成一場魔王大戰！'), box);
    draw();
  }

  function quizRun(title, questions, opts) {
    const host = h('div.game');
    app.append(h('div.play-head', [back(opts.backHref, opts.backLabel), h('div.play-title', title)]), host);
    if (!questions.length) { host.append(h('p.center', opts.emptyMsg || '沒有題目')); return; }
    runGame(host, { game: 'boss', questions, hearts: 0, noShuffle: true, boss: opts.boss }, {
      qidFor: (idx) => questions[idx].id,
      onDone(correct, total) {
        const xp = correct * 5;
        GW.addXP(xp); renderPlayer();
        resultScreen({ stars: GW.starsFor(correct, total), correct, total, xp, retry: opts.retry, mapHref: opts.backHref, mapLabel: opts.backLabel ? '回' + opts.backLabel : '返回' });
      },
    });
  }

  function reviewPlay(unitId) {
    let ids = unitId ? [unitId] : (P.reviewSel || []);
    ids = ids.filter((i) => GW.units[i]);
    let pool = [];
    ids.forEach((i) => { pool = pool.concat(GW.unitQuiz(GW.units[i])); });
    // 盡量各單元平均抽題
    const count = unitId ? Math.min(15, pool.length) : P.reviewCount || 15;
    const qs = GW.sample(pool, count);
    const t = unitId ? '🎲 ' + GW.units[unitId].title + '・複習挑戰' : '🎲 綜合複習（' + ids.length + ' 個單元）';
    quizRun(t, qs, {
      backHref: unitId ? '#/unit/' + unitId : '#/review', backLabel: unitId ? '單元' : '複習選單',
      retry: location.hash, boss: { name: '複習大魔王', icon: '🐲' },
      emptyMsg: '請先選擇單元。',
    });
  }

  function wrongPage() {
    const ids = Object.keys(P.wrong).filter((q) => GW.quizById(q));
    const byUnit = {};
    ids.forEach((q) => { const u = q.split('|')[0]; byUnit[u] = (byUnit[u] || 0) + 1; });
    app.append(back('#/', '首頁'), h('h2', '📕 錯題本'));
    if (!ids.length) { app.append(h('p.muted', '目前沒有錯題，太棒了！答錯的題目會自動收進這裡。')); return; }
    app.append(
      h('p.muted', '共 ' + ids.length + ' 題。重新答對的題目會從錯題本移除。'),
      h('div.rv-grid', Object.keys(byUnit).map((u) => {
        const m = metaOf(u);
        return h('a.rv-unit', { href: '#/wrong-play/' + u }, [h('span', m.icon), ' ' + m.no + ' ' + m.title + '（' + byUnit[u] + '）']);
      })),
      h('div.center', [h('a.btn.primary.big', { href: '#/wrong-play' }, '全部錯題一起訂正')]),
      h('div.center', [h('button.btn.small.danger', { onclick: () => { if (confirm('確定要清空錯題本嗎？')) { P.wrong = {}; GW.save(); render(); } } }, '清空錯題本')])
    );
  }
  function wrongPlay(unitId) {
    let ids = Object.keys(P.wrong).filter((q) => GW.quizById(q) && (!unitId || q.split('|')[0] === unitId));
    const qs = GW.shuffle(ids).slice(0, 20).map(GW.quizById);
    quizRun('📕 錯題訂正', qs, { backHref: '#/wrong', backLabel: '錯題本', retry: location.hash, boss: { name: '錯題怪', icon: '👾' }, emptyMsg: '沒有錯題了！' });
  }

  /* ---------- 說明 ---------- */
  function helpPage() {
    app.append(back('#/', '首頁'), h('h2', '❓ 怎麼玩'),
      h('div.notes', [
        conceptCard({ title: '🗺️ 學習模式', body: '在首頁選擇單元，進入**闖關地圖**。每一關開始前會先出現**觀念卡**，看懂後再挑戰。過關才能解鎖下一關，答對率越高星星越多（最多 3 顆）。' }),
        conceptCard({ title: '🎲 複習模式', body: '「綜合複習」可以勾選多個單元甚至整冊，系統隨機抽題混合出題。每個單元頁也有「本單元複習挑戰」。' }),
        conceptCard({ title: '📕 錯題本', body: '任何遊戲中答錯的題目，都會自動收進錯題本。重新答對就會移除，考前來這裡掃除弱點！' }),
        conceptCard({ title: '🎮 遊戲種類', body: Object.values(GAME_NAMES).join('　') }),
        conceptCard({ title: '🏅 等級', body: GW.LEVELS.map((l) => l.icon + ' ' + l.name + '（' + l.xp + ' XP）').join('　→　') + '\n答對題目、拿到新星星都能獲得經驗值。' }),
        conceptCard({ title: '💾 存檔', body: '進度會自動存在這台裝置的瀏覽器裡。換瀏覽器或清除瀏覽資料，進度就會不見喔。' }),
      ]),
      h('div.center', [h('button.btn.small.danger', { onclick: () => { if (confirm('確定要清除所有進度（星星、經驗值、錯題本）嗎？')) { localStorage.removeItem('gw-progress-v1'); location.hash = '#/'; location.reload(); } } }, '清除所有進度')])
    );
  }

  function notFound() { app.append(h('p', '找不到這個頁面。'), back('#/', '回首頁')); }

  /* ---------- 路由 ---------- */
  function render() {
    leaveFns.forEach((f) => { try { f(); } catch (e) { /* ignore */ } });
    leaveFns = [];
    app.innerHTML = '';
    window.scrollTo(0, 0);
    renderPlayer();
    const parts = (location.hash.replace(/^#\/?/, '') || '').split('/');
    switch (parts[0]) {
      case '': return home();
      case 'unit': return unitPage(parts[1]);
      case 'notes': return notesPage(parts[1]);
      case 'play': return playPage(parts[1], parts[2]);
      case 'review': return parts[1] ? reviewPlay(parts[1]) : reviewSelect();
      case 'review-play': return reviewPlay(null);
      case 'wrong': return wrongPage();
      case 'wrong-play': return wrongPlay(parts[1]);
      case 'help': return helpPage();
      default: return notFound();
    }
  }
  window.addEventListener('hashchange', render);
  render();
})();
