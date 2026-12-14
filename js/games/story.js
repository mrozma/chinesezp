/* 劇情選擇：扮演角色，在每個場景做出符合課文的選擇。
   stage: { role?: '你是張釋之', scenes: [{ icon?, text, choices?: [{ t, ok, why }] }] }
   沒有 choices 的場景為旁白／結局，按繼續即可。 */
(function () {
  'use strict';
  const { h } = GW;

  GW.games.story = function (root, st, ctx) {
    const scenes = st.scenes;
    let k = 0, correct = 0, total = scenes.filter((s) => s.choices).length;
    const stage = h('div.story');
    if (st.role) root.appendChild(h('div.story-role', '🎭 ' + st.role));
    root.appendChild(stage);

    function show() {
      const sc = scenes[k];
      stage.innerHTML = '';
      stage.appendChild(h('div.story-scene.pop', [
        h('div.story-icon', sc.icon || '📖'),
        h('div.story-text', { html: GW.esc(sc.text).replace(/\n/g, '<br>') }),
      ]));
      if (!sc.choices) {
        stage.appendChild(h('div.center', [h('button.btn.primary', { onclick: advance }, k === scenes.length - 1 ? '完成 ✔' : '繼續 ➜')]));
        return;
      }
      let missed = false;
      const box = h('div.story-choices');
      GW.shuffle(sc.choices).forEach((c) => {
        const b = h('button.opt', { onclick: () => {
          if (box.classList.contains('locked')) return;
          if (c.ok) {
            box.classList.add('locked');
            b.classList.add('right');
            GW.sfx('ok');
            if (!missed) { correct++; ctx.answer(true, k); }
            GW.explain(root, true, c.why, advance, { okText: '✅ 好選擇！' });
          } else {
            b.classList.add('wrong'); b.disabled = true;
            GW.sfx('bad');
            if (!missed) { missed = true; ctx.answer(false, k); }
            GW.explain(root, false, c.why, null, { btn: '再選一次', badText: '🤔 這樣不太對…' });
          }
        } }, c.t);
        box.appendChild(b);
      });
      stage.appendChild(box);
    }
    function advance() {
      k++;
      if (k < scenes.length) show();
      else ctx.done(correct, total);
    }
    show();
  };
})();
