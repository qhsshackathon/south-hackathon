/* All sound is synthesised live (WebAudio). The music is muffled right after a
   fall and opens up again as you recover: you can hear yourself bounce back. */
(function (root) {
  'use strict';
  var SB = root.SB = root.SB || {};

  var SCALE = [0, 2, 4, 7, 9];                       // major pentatonic
  function freq(step) { return 261.63 * Math.pow(2, (Math.floor(step / 5) * 12 + SCALE[((step % 5) + 5) % 5]) / 12); }

  var ctx = null, master, filter, timer = null, beat = 0, nextAt = 0, muted = false, playing = false;

  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    var AC = root.AudioContext || root.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
    filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 2600;
    filter.connect(master);
  }

  function tone(f, at, dur, type, vol, dest, glide) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, at);
    if (glide) o.frequency.exponentialRampToValueAtTime(glide, at + dur);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(vol, at + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    o.connect(g); g.connect(dest || master);
    o.start(at); o.stop(at + dur + 0.02);
  }

  function play(name, step) {
    if (!ctx || muted || !playing) return;
    var t = ctx.currentTime;
    if (name === 'bounce') tone(freq(step), t, 0.16, 'square', 0.09);
    else if (name === 'perfect') { tone(freq(step), t, 0.14, 'square', 0.1); tone(freq(step + 5), t + 0.06, 0.2, 'triangle', 0.14); }
    else if (name === 'spring') tone(180, t, 0.45, 'triangle', 0.28, null, 1100);
    else if (name === 'splat') { tone(160, t, 0.5, 'sawtooth', 0.18, null, 45); tone(90, t, 0.35, 'sine', 0.3, null, 40); }
    else if (name === 'setback') tone(700, t, 0.5, 'sawtooth', 0.1, null, 90);
    else if (name === 'collect') [0, 2, 4].forEach(function (s, i) { tone(freq(10 + s), t + i * 0.06, 0.18, 'triangle', 0.16); });
    else if (name === 'heal') [5, 7, 9, 12].forEach(function (s, i) { tone(freq(s), t + i * 0.05, 0.25, 'sine', 0.14); });
    else if (name === 'warn') { tone(440, t, 0.1, 'square', 0.07); tone(440, t + 0.18, 0.1, 'square', 0.07); }
    else if (name === 'win') [0, 2, 4, 5, 7, 9, 10, 12, 15].forEach(function (s, i) { tone(freq(s), t + i * 0.11, 0.45, 'square', 0.1); });
  }

  function schedule() {
    if (!ctx) return;
    var bass = [0, 0, -2, -1], arp = [0, 2, 4, 2, 5, 4, 2, 1];
    while (nextAt < ctx.currentTime + 0.25) {
      var bar = Math.floor(beat / 8) % 4;
      tone(freq(arp[beat % 8] + bass[bar] + 5), nextAt, 0.28, 'triangle', 0.07, filter);
      if (beat % 4 === 0) tone(freq(bass[bar]) / 2, nextAt, 0.9, 'sine', 0.14, filter);
      nextAt += 0.3; beat++;
    }
  }

  SB.audio = {
    init: init,
    play: play,
    start: function () {
      init();
      playing = true;
      if (!ctx || timer) return;
      nextAt = ctx.currentTime + 0.05;
      timer = setInterval(schedule, 80);
    },
    stop: function () { playing = false; if (timer) { clearInterval(timer); timer = null; } },
    mood: function (bright) {                           // 0 = muffled, 1 = wide open
      if (ctx) filter.frequency.setTargetAtTime(350 + bright * 4200, ctx.currentTime, 0.4);
    },
    mute: function (m) {
      muted = m == null ? !muted : m;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    isMuted: function () { return muted; }
  };
})(typeof window !== 'undefined' ? window : this);
