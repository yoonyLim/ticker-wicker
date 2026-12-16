(() => {
  'use strict';

  // Eight bars of swung eighths. Each row has a bass root, keys and a lead pickup.
  const beat = 60 / 84;
  const score = [
    [38, [53, 57, 60, 64], { 3: 69, 5: 65, 7: 64 }], // Dm9
    [43, [53, 57, 59, 64], { 0: 62, 6: 59 }],        // G13
    [36, [52, 55, 59, 62], { 0: 60, 3: 64, 5: 67 }], // Cmaj9
    [33, [49, 55, 58, 64], { 5: 64, 7: 61 }],        // A7b9
    [38, [53, 57, 60, 64], { 0: 62, 3: 69, 5: 72 }],
    [37, [53, 56, 59, 63], { 1: 68, 3: 65, 6: 63 }], // Db9
    [36, [52, 55, 59, 62], { 0: 64, 5: 62, 7: 60 }],
    [33, [49, 55, 58, 64], { 0: 61 }]
  ];
  let ctx, master, reed, brush, timer, sleep;
  let enabled = false, step = 0, next = 0;

  function init() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    ctx = new Audio();
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    reed = ctx.createPeriodicWave(new Float32Array(6), new Float32Array([0, 1, .18, .14, 0, .06]));
    brush = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * .15), ctx.sampleRate);
    const samples = brush.getChannelData(0);
    for (let i = 1; i < samples.length; i++) {
      samples[i] = .72 * samples[i - 1] + .28 * (Math.random() * 2 - 1);
    }
  }

  function strike(source, time, length, volume) {
    const env = ctx.createGain();
    env.gain.setValueAtTime(0, time);
    env.gain.linearRampToValueAtTime(volume, time + .008);
    env.gain.exponentialRampToValueAtTime(.0001, time + length);
    source.connect(env).connect(master);
    source.start(time);
    source.stop(time + length);
  }

  function note(key, time, length, volume, wave = 'triangle', bend = 0) {
    const osc = ctx.createOscillator();
    if (wave === reed) osc.setPeriodicWave(reed);
    else osc.type = wave;
    osc.frequency.value = 440 * 2 ** ((key - 69) / 12);
    if (bend) {
      osc.detune.setValueAtTime(0, time);
      osc.detune.linearRampToValueAtTime(bend, time + .09);
    }
    strike(osc, time, length, volume);
  }

  function rustle(time, length, volume) {
    const src = ctx.createBufferSource();
    src.buffer = brush;
    strike(src, time, length, volume);
  }

  function schedule() {
    const now = ctx.currentTime;
    next = Math.max(next, now + .018);
    while (next < now + .16) {
      const bar = step >> 3, pulse = step % 8;
      const [root, keys, melody] = score[bar];
      if (pulse === 0 || pulse === 4) {
        note(root + (pulse ? 7 : 0), next, 1.38, .23);
        note(43, next, .32, .14, 'sine', -1100);
      }
      if (pulse === (bar % 2 ? 1 : 0) || pulse === 5) {
        keys.forEach((key, i) => note(key, next + i * .012, pulse === 5 ? .8 : 1.9, .067));
      }
      if (pulse === 2 || pulse === 6) rustle(next, .14, .145);
      if (pulse % 2) rustle(next, .055, .065);
      if (melody[pulse]) {
        note(melody[pulse], next, 1.05, .098, reed);
        note(melody[pulse], next + beat * .75, .75, .021, reed);
      }
      next += beat * (pulse % 2 ? .43 : .57);
      step = (step + 1) % (score.length * 8);
    }
  }

  async function sync() {
    if (!ctx) return false;
    clearTimeout(sleep);
    const audible = enabled && !document.hidden;
    master.gain.setTargetAtTime(audible ? .4 : 0, ctx.currentTime, .018);
    if (!audible) {
      clearInterval(timer);
      timer = null;
      sleep = setTimeout(() => ctx.suspend().catch(() => {}), 125);
    } else {
      try {
        await ctx.resume();
        if (enabled && !document.hidden && !timer) {
          schedule();
          timer = setInterval(schedule, 60);
        }
      } catch {
        enabled = false;
      }
    }
    return enabled;
  }

  document.addEventListener('visibilitychange', sync);
  window.soundFX = {
    async toggle() {
      if (!ctx || ctx.state === 'closed') {
        try { init(); } catch { return false; }
      }
      enabled = !enabled;
      return sync();
    },
    play(effect) {
      if (!enabled || document.hidden || ctx.state !== 'running') return;
      const t = ctx.currentTime + .005;
      if (effect === 'click') note(59, t, .095, .16, 'sine', -600);
      if (effect === 'deal') {
        for (let i = 0; i < 3; i++) rustle(t + i * .062, .105, .24);
      }
      if (effect === 'win' || effect === 'lose') {
        const keys = effect === 'win' ? [60, 64, 67, 71] : [57, 53, 50];
        keys.forEach((key, i) => note(key, t + i * .105, .55, .16, reed));
      }
    }
  };
})();
