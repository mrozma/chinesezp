/* 排序拼圖：依序點選卡片排出正確順序，再按「檢查」。
   stage: { items: [正確順序...], prompt?, why? } */
(function () {
  'use strict';
  const { h } = GW;

  GW.games.order = function (root, st, ctx) {
    const n = st.items.length;
    let pool = GW.shuffle(st.items.map((t, i) => ({ t, i })));
    // 避免一開始就剛好是正確順序
    if (n > 1 && pool.every((x, k) => x.i === k)) pool.reverse();
    let placed = [];
    let fixed = new Set(); // 已確認位置正確的
    let firstCheck = null;

    const slots = h('div.order-slots');
    const bank = h('div.order-bank');
    const checkBtn = h('button.btn.primary', { onclick: check }, '檢查順序');
    root.append(h('div.sort-prompt', st.prompt || '依正確順序點選卡片：'), slots, h('div.order-hint', '↑ 已排好的（點一下可放回）'), bank, h('div.center', [checkBtn]));

    function render() {
      slots.innerHTML = '';
      for (let k = 0; k < n; k++) {
        const it = placed[k];
        const s = h('button.oslot' + (it ? '.filled' : '') + (it && fixed.has(k) ? '.right' : ''), {
          onclick: () => { if (it && !fixed.has(k)) { placed.splice(k, 1); pool.push(it); GW.sfx('flip'); render(); } },
        }, [h('span.onum', String(k + 1)), it ? it.t : '']);
        slots.appendChild(s);
      }
      bank.innerHTML = '';
      pool.forEach((it) => {
        bank.appendChild(h('button.ocard', { onclick: () => {
          pool = pool.filter((x) => x !== it); placed.push(it); GW.sfx('flip'); render();
        } }, it.t));
      });
      checkBtn.disabled = placed.length < n;
    }
    function check() {
      let right = 0;
      const keep = [];
      placed.forEach((it, k) => { if (it.i === k) { right++; fixed.add(k); keep[k] = it; } });
      if (firstCheck === null) { firstCheck = right; ctx.answer(right === n, 0); }
      if (right === n) {
        GW.sfx('ok');
        render();
        GW.explain(root, true, st.why || '', () => ctx.done(firstCheck, n), { okText: '✅ 順序完全正確！' });
        return;
      }
      GW.sfx('bad');
      // 位置錯的放回卡池；正確的固定不動
      const wrong = placed.filter((it, k) => it.i !== k);
      const newPlaced = [];
      for (let k = 0; k < n; k++) if (keep[k]) newPlaced[k] = keep[k];
      // placed 必須是連續陣列：以「固定位置」為準，保留前段連續正確的
      let prefix = 0;
      while (prefix < n && keep[prefix]) prefix++;
      placed = newPlaced.slice(0, prefix);
      // 前段之後雖然正確但不連續的，也放回卡池，避免位置錯亂
      for (let k = prefix; k < n; k++) if (keep[k]) { wrong.push(keep[k]); fixed.delete(k); }
      pool = GW.shuffle(pool.concat(wrong));
      GW.toast('綠色的已正確，其餘再試一次！');
      render();
    }
    render();
  };
})();
