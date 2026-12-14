/* 簡單音效（WebAudio 合成，不需音檔） */
(function () {
  'use strict';
  let ctx = null;
  function ac() {
    if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, start, dur, type, vol) {
    const a = ac(); if (!a) return;
    const o = a.createOscillator(), g = a.createGain();
    o.type = type || 'sine';
    o.frequency.value = freq;
    const t0 = a.currentTime + start;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.18, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(a.destination);
    o.start(t0); o.stop(t0 + dur + 0.05);
  }
  const S = {
    ok() { tone(660, 0, 0.12, 'triangle'); tone(990, 0.09, 0.18, 'triangle'); },
    bad() { tone(220, 0, 0.18, 'sawtooth', 0.08); tone(165, 0.12, 0.22, 'sawtooth', 0.08); },
    flip() { tone(520, 0, 0.06, 'square', 0.05); },
    hit() { tone(140, 0, 0.12, 'square', 0.12); tone(90, 0.06, 0.18, 'square', 0.1); },
    win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.12, 0.25, 'triangle')); },
    combo() { tone(880, 0, 0.08, 'sine'); tone(1320, 0.06, 0.12, 'sine'); },
  };
  window.GW.sfx = function (name) {
    if (!window.GW.progress.sound) return;
    try { S[name] && S[name](); } catch (e) { /* ignore */ }
  };
})();
