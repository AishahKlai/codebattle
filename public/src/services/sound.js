/** Короткие звуки интерфейса (Web Audio, без файлов). */
let ctx = null;
const PRESETS = {
  click:   ['sine', [[440, 0], [880, .08]], .08, .08],
  key:     ['square', [[1200, 0]], .015, .02],
  correct: ['triangle', [[523.25, 0], [659.25, .1], [783.99, .2]], .15, .4],
  wrong:   ['sawtooth', [[180, 0], [120, .15]], .15, .3],
  start:   ['square', [[300, 0], [600, .3]], .08, .3],
  step:    ['sine', [[660, 0]], .03, .04],
  boss:    ['square', [[220, 0], [330, .12], [440, .24], [660, .36]], .1, .55],
  beep:    ['square', [[880, 0]], .06, .12],
  go:      ['square', [[440, 0], [880, .1], [1320, .2]], .09, .4],
};

export default function sound(type) {
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.connect(g); g.connect(ctx.destination);
    const t = ctx.currentTime;
    const [wave, freqs, vol, dur] = PRESETS[type] || PRESETS.click;
    osc.type = wave;
    freqs.forEach(([f, at]) => osc.frequency.setValueAtTime(f, t + at));
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.start(t); osc.stop(t + dur);
  } catch { /* звук не обязателен */ }
}
