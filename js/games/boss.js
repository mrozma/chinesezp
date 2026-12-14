/* 魔王問答：答對攻擊魔王，答錯失去一顆心；連續答對有連擊加成。
   stage: { questions: [{ q, options, answer, why }], boss?: { name, icon }, hearts? } */
(function () {
  'use strict';
  const { h } = GW;

  GW.games.boss = function (root, st, ctx) {
    const boss = st.boss || { name: '文意魔王', icon: '👹' };
    const qs = st.noShuffle ? st.questions.map((q, i) => ({ q, i })) : GW.shuffle(st.questions.map((q, i) => ({ q, i })));
    const maxHearts = st.hearts === 0 ? Infinity : st.hearts || 3;
    let hearts = maxHearts, k = 0, correct = 0, combo = 0;

    const bossIcon = h('div.boss-icon', boss.icon);
    const hpFill = h('div.hp-fill');
    const heartsEl = h('div.hearts');
    const comboEl = h('div.combo');
    const qEl = h('div.boss-q');
    const opts = h('div.boss-opts');
    root.append(
      h('div.boss-arena', [
        h('div.boss-side', [bossIcon, h('div.boss-name', boss.name), h('div.hp', [hpFill])]),
        h('div.player-side', [heartsEl, comboEl]),
      ]),
      qEl, opts
    );

    function drawHUD() {
      hpFill.style.width = (100 * (1 - correct / qs.length)) + '%';
      heartsEl.textContent = maxHearts === Infinity ? '' : '❤️'.repeat(hearts) + '🤍'.repeat(Math.max(0, maxHearts - hearts));
      comboEl.textContent = combo >= 2 ? '🔥 連擊 ×' + combo : '';
    }
    function show() {
      const { q } = qs[k];
      drawHUD();
      qEl.innerHTML = '';
      qEl.append(h('span.qnum', 'Q' + (k + 1) + '/' + qs.length), document.createTextNode(' ' + q.q));
      opts.innerHTML = '';
      const order = GW.shuffle(q.options.map((t, i) => ({ t, i })));
      order.forEach((o, n) => {
        const b = h('button.opt', { onclick: (e) => choose(o.i, e.currentTarget) }, [h('span.optkey', 'ABCD'[n] || ''), o.t]);
        b._i = o.i;
        opts.appendChild(b);
      });
    }
    function choose(i, el) {
      if (opts.classList.contains('locked')) return;
      opts.classList.add('locked');
      const { q, i: qi } = qs[k];
      const ok = i === q.answer;
      ctx.answer(ok, qi);
      [...opts.children].forEach((b) => { if (b._i === q.answer) b.classList.add('right'); });
      if (ok) {
        correct++; combo++;
        if (combo >= 3) GW.sfx('combo');
        bossIcon.classList.remove('hurt'); void bossIcon.offsetWidth; bossIcon.classList.add('hurt');
        GW.sfx('hit');
      } else {
        el.classList.add('wrong');
        combo = 0; hearts--;
        GW.sfx('bad');
        root.classList.remove('dmg'); void root.offsetWidth; root.classList.add('dmg');
      }
      drawHUD();
      GW.explain(root, ok, q.why, () => {
        opts.classList.remove('locked');
        k++;
        if (hearts <= 0 && k < qs.length) return ctx.done(correct, qs.length, { failed: true, msg: '你的心用完了，魔王逃走了…再挑戰一次吧！' });
        if (k < qs.length) show();
        else ctx.done(correct, qs.length);
      }, { okText: combo >= 3 ? '✅ 答對了！連擊 ×' + combo + '！' : '✅ 答對了！' });
    }
    show();
  };
})();
