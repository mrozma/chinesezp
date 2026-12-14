/* 分類投籃：一次出現一張卡，點選它屬於的籃子。
   stage: { buckets: [...], items: [{ text, bucket, why }], prompt? } */
(function () {
  'use strict';
  const { h } = GW;

  GW.games.sort = function (root, st, ctx) {
    const items = GW.shuffle(st.items.map((it, i) => Object.assign({ i }, it)));
    let k = 0, correct = 0, locked = false;

    const progress = h('div.sort-progress');
    const card = h('div.sort-card');
    const note = h('div.sort-note');
    const bins = h('div.sort-bins');
    const counts = {};
    st.buckets.forEach((b) => {
      const cnt = h('span.bin-count', '0');
      counts[b] = cnt;
      bins.appendChild(h('button.bin', { onclick: () => pick(b) }, [h('span.bin-name', b), cnt]));
    });
    root.append(h('div.sort-prompt', st.prompt || '這張卡片應該放進哪個籃子？'), progress, card, bins, note);

    function show() {
      const it = items[k];
      progress.textContent = (k + 1) + ' / ' + items.length;
      card.className = 'sort-card pop';
      card.textContent = it.text;
      locked = false;
    }
    function pick(b) {
      if (locked) return;
      locked = true;
      const it = items[k];
      const ok = b === it.bucket;
      ctx.answer(ok, it.i);
      if (ok) {
        GW.sfx('ok');
        correct++;
        counts[b].textContent = +counts[b].textContent + 1;
        card.classList.add('fly');
        note.textContent = it.why ? '💡 ' + it.why : '';
        setTimeout(advance, it.why ? 1100 : 500);
      } else {
        card.classList.add('shake');
        GW.sfx('bad');
        GW.explain(root, false, '正確答案是「' + it.bucket + '」。' + (it.why ? '\n' + it.why : ''), advance);
      }
    }
    function advance() {
      note.textContent = '';
      k++;
      if (k < items.length) show();
      else ctx.done(correct, items.length);
    }
    show();
  };
})();
