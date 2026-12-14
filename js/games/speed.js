/* 限時快答：每題幾秒內判斷「對」或「錯」，超時算錯。
   stage: { items: [{ s: '敘述', ok: true/false, why }], seconds?: 每題秒數 } */
(function () {
  'use strict';
  const { h } = GW;

  GW.games.speed = function (root, st, ctx) {
    const items = GW.shuffle(st.items.map((it, i) => Object.assign({ i }, it)));
    const sec = st.seconds || 10;
    let k = 0, correct = 0, timer = null, left = sec, combo = 0;

    const bar = h('div.timebar', [h('div.timefill')]);
    const count = h('div.speed-count');
    const card = h('div.speed-card');
    const comboEl = h('div.combo');
    const btns = h('div.speed-btns', [
      h('button.tf.yes', { onclick: () => choose(true) }, '⭕ 對'),
      h('button.tf.no', { onclick: () => choose(false) }, '❌ 錯'),
    ]);
    root.append(count, bar, card, btns, comboEl);
    const fill = bar.firstChild;

    function show() {
      const it = items[k];
      count.textContent = (k + 1) + ' / ' + items.length;
      card.className = 'speed-card pop';
      card.textContent = it.s;
      left = sec;
      fill.style.width = '100%';
      btns.classList.remove('locked');
      clearInterval(timer);
      timer = setInterval(() => {
        left -= 0.1;
        fill.style.width = Math.max(0, (100 * left) / sec) + '%';
        if (left <= 0) { clearInterval(timer); choose(null); }
      }, 100);
    }
    function choose(v) {
      if (btns.classList.contains('locked')) return;
      btns.classList.add('locked');
      clearInterval(timer);
      const it = items[k];
      const ok = v === it.ok;
      ctx.answer(ok, it.i);
      if (ok) {
        correct++; combo++;
        GW.sfx(combo >= 3 ? 'combo' : 'ok');
        comboEl.textContent = combo >= 2 ? '🔥 連擊 ×' + combo : '';
        card.classList.add('flash-ok');
        setTimeout(advance, 450);
      } else {
        combo = 0; comboEl.textContent = '';
        GW.sfx('bad');
        GW.explain(root, false, (v === null ? '⏰ 時間到！' : '') + '這句話是「' + (it.ok ? '對' : '錯') + '」的。' + (it.why ? '\n' + it.why : ''), advance);
      }
    }
    function advance() {
      k++;
      if (k < items.length) show();
      else ctx.done(correct, items.length);
    }
    show();
    // 離開畫面時停止計時
    ctx.onLeave(() => clearInterval(timer));
  };
})();
