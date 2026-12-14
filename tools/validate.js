/* 單元資料檢查工具：node tools/validate.js [單元id...]
   檢查每個 data 檔的格式是否正確，並試跑複習題轉換。 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');
const sandbox = { console, window: {}, document: { getElementById: () => null }, localStorage: { getItem: () => null, setItem() {} } };
sandbox.window = sandbox;
vm.createContext(sandbox);
const load = (f) => vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), sandbox, { filename: f });

load('js/core.js');
load('data/units.js');
const GW = sandbox.GW;

const only = process.argv.slice(2);
let errors = 0, warns = 0, unitsOk = 0;
const err = (id, m) => { errors++; console.log('  ✗ [' + id + '] ' + m); };
const warn = (id, m) => { warns++; console.log('  ! [' + id + '] ' + m); };

const GAMES = ['match', 'sort', 'order', 'cloze', 'builder', 'boss', 'story', 'speed'];

for (const meta of GW.unitList) {
  if (only.length && !only.includes(meta.id)) continue;
  const [book, no] = meta.id.split('-');
  const file = 'data/' + book + '/' + no + '.js';
  if (!fs.existsSync(path.join(root, file))) { warn(meta.id, '缺少檔案 ' + file); continue; }
  try { load(file); } catch (e) { err(meta.id, '語法錯誤：' + e.message); continue; }
  const u = GW.units[meta.id];
  if (!u) { err(meta.id, file + ' 沒有 registerUnit 或 id 不符'); continue; }
  const id = u.id;
  const before = errors;
  if (!u.title) err(id, '缺 title');
  if (!Array.isArray(u.concepts) || !u.concepts.length) err(id, '缺 concepts');
  if (!Array.isArray(u.stages) || u.stages.length < 3) err(id, 'stages 少於 3 關');
  (u.concepts || []).forEach((c, i) => { if (!c.title || !c.body) err(id, 'concepts[' + i + '] 缺 title/body'); });

  (u.stages || []).forEach((st, si) => {
    const tag = 'stage' + si + '(' + st.game + ')';
    if (!GAMES.includes(st.game)) return err(id, tag + ' 未知的遊戲類型');
    if (!st.title) err(id, tag + ' 缺 title');
    [].concat(st.concept == null ? [] : st.concept).forEach((ci) => {
      if (!u.concepts[ci]) err(id, tag + ' concept 索引 ' + ci + ' 不存在');
    });
    switch (st.game) {
      case 'match':
        if (!Array.isArray(st.pairs) || st.pairs.length < 4) err(id, tag + ' pairs 至少 4 組');
        (st.pairs || []).forEach((p, i) => { if (!Array.isArray(p) || p.length < 2 || !p[0] || !p[1]) err(id, tag + ' pairs[' + i + '] 格式錯誤'); });
        { const bs = (st.pairs || []).map((p) => p[1]); if (new Set(bs).size !== bs.length) err(id, tag + ' 右側答案有重複'); }
        { const as = (st.pairs || []).map((p) => p[0]); if (new Set(as).size !== as.length) err(id, tag + ' 左側題目有重複'); }
        break;
      case 'sort':
        if (!Array.isArray(st.buckets) || st.buckets.length < 2 || st.buckets.length > 6) err(id, tag + ' buckets 需 2~6 個');
        (st.items || []).forEach((it, i) => {
          if (!it.text) err(id, tag + ' items[' + i + '] 缺 text');
          if (!st.buckets.includes(it.bucket)) err(id, tag + ' items[' + i + '] bucket「' + it.bucket + '」不在 buckets 中');
        });
        if (!st.items || st.items.length < 5) err(id, tag + ' items 至少 5 個');
        st.buckets && st.buckets.forEach((b) => { if (!(st.items || []).some((it) => it.bucket === b)) warn(id, tag + ' 籃子「' + b + '」沒有任何題目'); });
        break;
      case 'order':
        if (!Array.isArray(st.items) || st.items.length < 3 || st.items.length > 8) err(id, tag + ' items 需 3~8 個');
        if (st.items && new Set(st.items).size !== st.items.length) err(id, tag + ' items 有重複');
        break;
      case 'cloze':
      case 'builder': {
        if (typeof st.text !== 'string') { err(id, tag + ' 缺 text'); break; }
        const n = GW.parseCloze(st.text).filter((p) => p.blank).length;
        if (n < 3) err(id, tag + ' 空格少於 3 個');
        if ((st.text.match(/\{/g) || []).length !== (st.text.match(/\}/g) || []).length) err(id, tag + ' 大括號不成對');
        if (st.whys && st.whys.length !== n) warn(id, tag + ' whys 數量(' + st.whys.length + ')與空格數(' + n + ')不同');
        const answers = GW.parseCloze(st.text).filter((p) => p.blank).map((p) => p.answer);
        (st.distractors || []).forEach((d) => { if (answers.includes(d)) err(id, tag + ' 干擾選項「' + d + '」與答案相同'); });
        break;
      }
      case 'boss':
        if (!Array.isArray(st.questions) || st.questions.length < 4) err(id, tag + ' questions 至少 4 題');
        (st.questions || []).forEach((q, i) => {
          if (!q.q || !Array.isArray(q.options) || q.options.length < 2) return err(id, tag + ' q[' + i + '] 格式錯誤');
          if (!(q.answer >= 0 && q.answer < q.options.length)) err(id, tag + ' q[' + i + '] answer 超出範圍');
          if (new Set(q.options).size !== q.options.length) err(id, tag + ' q[' + i + '] 選項重複');
          if (!q.why) warn(id, tag + ' q[' + i + '] 缺 why');
        });
        break;
      case 'story':
        if (!Array.isArray(st.scenes) || st.scenes.length < 3) err(id, tag + ' scenes 至少 3 個');
        (st.scenes || []).forEach((sc, i) => {
          if (!sc.text) err(id, tag + ' scene[' + i + '] 缺 text');
          if (sc.choices) {
            const okN = sc.choices.filter((c) => c.ok).length;
            if (okN !== 1) err(id, tag + ' scene[' + i + '] 正確選項需剛好 1 個（目前 ' + okN + '）');
            sc.choices.forEach((c, k) => { if (!c.t) err(id, tag + ' scene[' + i + '].choices[' + k + '] 缺 t'); if (!c.why) warn(id, tag + ' scene[' + i + '].choices[' + k + '] 缺 why'); });
          }
        });
        break;
      case 'speed':
        if (!Array.isArray(st.items) || st.items.length < 5) err(id, tag + ' items 至少 5 個');
        (st.items || []).forEach((it, i) => { if (!it.s || typeof it.ok !== 'boolean') err(id, tag + ' items[' + i + '] 需有 s 與 ok(true/false)'); });
        break;
    }
  });

  // 試跑複習題轉換
  try {
    const qs = GW.unitQuiz(u);
    qs.forEach((q) => {
      if (!(q.answer >= 0 && q.answer < q.options.length)) err(id, '複習題 ' + q.id + ' 答案索引錯誤');
      if (q.options.length < 2) err(id, '複習題 ' + q.id + ' 選項不足');
    });
    if (errors === before) { unitsOk++; console.log('✓ ' + id + ' ' + u.title + '（' + u.stages.length + ' 關，複習題 ' + qs.length + ' 題）'); }
  } catch (e) { err(id, '複習題轉換失敗：' + e.message); }
}
console.log('\n通過 ' + unitsOk + ' 個單元；錯誤 ' + errors + '；警告 ' + warns);
process.exit(errors ? 1 : 0);
