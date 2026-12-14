/* 配對連連看：左邊點一張、右邊點一張，配成一對就消除。
   stage: { pairs: [[左, 右, 解析?], ...], labels?: ['字詞','解釋'] } */
(function () {
  'use strict';
  const { h } = GW;
  const ROUND = 5;

  GW.games.match = function (root, st, ctx) {
    const indexed = st.pairs.map((p, i) => ({ a: p[0], b: p[1], why: p[2], i }));
    const rounds = [];
    const order = GW.shuffle(indexed);
    for (let k = 0; k < order.length; k += ROUND) rounds.push(order.slice(k, k + ROUND));
    const missed = new Set();
    let r = 0;

    const labels = st.labels || ['題目', '答案'];
    const info = h('div.match-info');
    const board = h('div.match-board');
    const note = h('div.match-note', '點左邊一張，再點右邊對應的一張。');
    root.append(info, board, note);

    function playRound() {
      const set = rounds[r];
      info.textContent = '第 ' + (r + 1) + ' / ' + rounds.length + ' 組';
      board.innerHTML = '';
      const colA = h('div.match-col', [h('div.match-label', labels[0])]);
      const colB = h('div.match-col', [h('div.match-label', labels[1])]);
      let selA = null, left = set.length;

      GW.shuffle(set).forEach((p) => {
        const c = h('button.mcard.a', { onclick: () => {
          if (c.classList.contains('done')) return;
          GW.sfx('flip');
          colA.querySelectorAll('.mcard').forEach((x) => x.classList.remove('sel'));
          c.classList.add('sel'); selA = { p, c };
        } }, p.a);
        colA.appendChild(c);
      });
      GW.shuffle(set).forEach((p) => {
        const c = h('button.mcard.b', { onclick: () => {
          if (c.classList.contains('done')) return;
          if (!selA) { GW.toast('先點左邊的卡片'); return; }
          if (selA.p === p) {
            GW.sfx('ok');
            selA.c.classList.remove('sel');
            selA.c.classList.add('done'); c.classList.add('done');
            if (!missed.has(p.i)) ctx.answer(true, p.i);
            note.textContent = p.why ? '💡 ' + p.a + '：' + p.why : '✔ ' + p.a + ' → ' + p.b;
            selA = null; left--;
            if (left === 0) setTimeout(next, 700);
          } else {
            GW.sfx('bad');
            c.classList.add('shake'); setTimeout(() => c.classList.remove('shake'), 400);
            if (!missed.has(selA.p.i)) { missed.add(selA.p.i); ctx.answer(false, selA.p.i); }
          }
        } }, p.b);
        colB.appendChild(c);
      });
      board.append(colA, colB);
    }
    function next() {
      r++;
      if (r < rounds.length) playRound();
      else ctx.done(indexed.length - missed.size, indexed.length);
    }
    playRound();
  };
})();
