/* 挑字填空／格式組裝：文字中的 {答案} 會變成空格，從字卡中挑出正確的填入。
   stage: { text: '予獨愛蓮之{出}淤泥而不染', distractors: [...], whys?: [每格解析], prompt? }
   game 為 'builder' 時以「信紙」樣式呈現（書信、便條、柬帖格式）。 */
(function () {
  'use strict';
  const { h } = GW;

  function make(root, st, ctx, isBuilder) {
    const parts = GW.parseCloze(st.text);
    const blanks = [];
    const textBox = h('div.cloze-text' + (isBuilder || st.style === 'letter' ? '.letter' : ''));
    parts.forEach((p) => {
      if (p.blank) {
        const b = h('span.blank', '　　');
        b._ans = p.answer; b._idx = blanks.length;
        blanks.push(b);
        textBox.appendChild(b);
      } else {
        textBox.appendChild(document.createTextNode(p.text));
      }
    });
    const bank = h('div.cloze-bank');
    const note = h('div.match-note');
    root.append(h('div.sort-prompt', st.prompt || (isBuilder ? '把字卡放到正確的位置（依閃爍的空格順序）：' : '依序選出閃爍空格中應填入的字詞：')), textBox, bank, note);

    let cur = 0, correct = 0, tries = 0;
    const chips = GW.shuffle(blanks.map((b) => b._ans).concat(st.distractors || []));
    const chipEls = chips.map((t) => h('button.chip', { onclick: (e) => pick(t, e.currentTarget) }, t));
    chipEls.forEach((c) => bank.appendChild(c));

    function focus() {
      blanks.forEach((b, i) => b.classList.toggle('cur', i === cur));
      if (blanks[cur]) blanks[cur].scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
    function fill(el, ok) {
      const b = blanks[cur];
      b.textContent = b._ans;
      b.classList.remove('cur');
      b.classList.add(ok ? 'right' : 'revealed');
      if (el) el.remove();
      else { const same = chipEls.find((c) => c.isConnected && c.textContent === b._ans); if (same) same.remove(); }
      const why = (st.whys || [])[cur];
      note.textContent = why ? '💡 ' + why : '';
      cur++; tries = 0;
      if (cur >= blanks.length) setTimeout(() => ctx.done(correct, blanks.length), why ? 1200 : 500);
      else focus();
    }
    function pick(t, el) {
      if (cur >= blanks.length) return;
      const b = blanks[cur];
      if (t === b._ans) {
        GW.sfx('ok');
        if (tries === 0) { correct++; ctx.answer(true, cur); }
        fill(el, tries === 0);
      } else {
        GW.sfx('bad');
        if (el) { el.classList.add('shake'); setTimeout(() => el.classList.remove('shake'), 400); }
        if (tries === 0) ctx.answer(false, cur);
        tries++;
        if (tries >= 2) {
          const why = (st.whys || [])[cur];
          GW.explain(root, false, '正確答案是「' + b._ans + '」。' + (why ? '\n' + why : ''), () => fill(null, false));
        } else {
          GW.toast('不對喔，再試一次！');
        }
      }
    }
    focus();
  }

  GW.games.cloze = (root, st, ctx) => make(root, st, ctx, false);
  GW.games.builder = (root, st, ctx) => make(root, st, ctx, true);
})();
