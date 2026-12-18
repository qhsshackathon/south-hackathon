/* The slideshow: navigation, the embedded demo, the bounce lab,
   a 3 minute timer and a presenter-notes window. */
(function () {
  'use strict';
  var px = SB.pixel, T = window.SB_TEAM || {};
  var members = (T.members || []).filter(Boolean).slice(0, 6);
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function who(i) { return members.length ? members[i % members.length].split(' ')[0] : 'Speaker ' + (i + 1); }

  /* ---------- fill in the team ---------- */
  var pairs = [];                                   // two names to a line
  for (var m = 0; m < members.length; m += 2) pairs.push(members.slice(m, m + 2).join(' & '));
  var by = T.teamName || pairs.join('|') || 'OUR TEAM';
  $('presentedBy').setAttribute('data-px', by);
  if (by.length > 24) $('presentedBy').setAttribute('data-size', '28px');
  $('eventName').textContent = T.event || '';
  var avatars = ['duck', 'cat', 'shroom', 'ghost', 'star', 'heart'];
  $('team').innerHTML = (members.length ? members : ['Teammate']).map(function (m, i) {
    return '<div class="member"><i></i><span data-sprite="' + avatars[i] + '"></span><b>' + esc(m) + '</b></div>';
  }).join('');
  if (members.length > 4) document.querySelectorAll('.member').forEach(function (el) { el.style.width = (1180 / members.length - 22) + 'px'; });
  (T.ourSteps || []).forEach(function (s) {
    var li = document.createElement('li');
    li.innerHTML = '<b>ALSO</b><span>' + esc(s) + '</span>';
    $('steps').appendChild(li);
  });
  $('credit').textContent = T.aiCredit || '';

  var playUrl = T.url || (/^https?:/.test(location.protocol) && !/^(localhost|127\.)/.test(location.hostname)
    ? location.href.replace(/[#?].*$/, '').replace(/slides\.html$/, '') : '');
  if (playUrl && SB.qr.draw($('bigqr'), playUrl, 6)) $('qrcap').textContent = 'Scan to play: ' + playUrl;
  else { $('bigqr').style.display = 'none'; $('qrcap').textContent = 'Play it: open index.html (publish to GitHub Pages to show a QR code here)'; }

  /* ---------- window chrome ---------- */
  var slides = Array.prototype.slice.call(document.querySelectorAll('.slide'));
  slides.forEach(function (s) {
    var bar = document.createElement('header');
    bar.className = 'tbar';
    bar.style.background = s.getAttribute('data-bar');
    bar.innerHTML = '<span>' + s.getAttribute('data-file') + '</span><span class="winbtns" aria-hidden="true"><i>_</i><i>□</i><i>×</i></span>';
    s.insertBefore(bar, s.firstChild);
  });
  px.headings(document);
  px.sprites(document);

  /* ---------- presenter notes: the same words as SCRIPT.md ---------- */
  var NOTES = [
    { at: 0, t: 'Hello', who: 0, say: 'Hi judges! This is SPRINGBACK. In it you will get knocked down, and the whole game is how you get back up.' },
    { at: 9, t: 'Team', who: 0, all: true, say: 'Each of you says your own name, one line each. “I’m ___.”' },
    { at: 18, t: 'Problem', who: 1, say: 'Everybody gets knocked down: a team you don’t make, a flood, a fire. Many games answer a mistake with GAME OVER. Real life has no restart button, and 1 in 3 US high school students report persistent sadness or hopelessness. So we asked: can a game let you practise getting back up?' },
    { at: 36, t: 'Idea', who: 2, say: 'Resilience comes from the Latin for “leap back”. So we have no health bar. Your resilience IS your bounce. Alone you flatten out. With support you come back higher.' },
    { at: 50, t: 'LIVE DEMO', who: 0, talker: 3, do: 'Click the game and press B. When THE FIRE appears, press 4 to skip to the finale. N = next slide.',
      say: 'Pip is heading to tryouts. Then the list goes up: not on it. You can’t dodge that, and the colour leaves the world. Pip is flat. To get up you choose: text a friend, or say “I’m fine”. A bad choice, like scrolling till 3 a.m., doesn’t end the game. It just doesn’t lift you. Friend, rest, a plan, and Pip launches HIGHER than before. Next a flood, but now Sam catches Pip: support built earlier means a shorter fall. [4] Last, someone else is flat, and you help them up.' },
    { at: 114, t: 'Design', who: 1, say: 'We built around all five principles: three climbs and a finale; Pip, choice cards and supporters; steer and bounce; you can’t dodge the hit; and the goal, come back higher and help someone else. [Add one thing YOU did: sketched it, tested it, changed it.]' },
    { at: 128, t: 'Code', who: 2, say: 'It’s plain JavaScript with no libraries. Pip is a ring of twenty springs. Each support raises the bounce, each friend shortens the fall, and every launch is aimed above where you fell. A bot playtests it in two hundred worlds.' },
    { at: 147, t: 'Why resilience', who: 3, say: 'Harvard’s child development center describes resilience as protective experiences and skills counterbalancing adversity. That is our game: a hit you can’t avoid, relationships and skills you choose, and a higher bounce. You leave with your own Bounce Plan.' },
    { at: 164, t: 'Close', who: 0, say: 'Most games punish you for falling. Ours teaches you to come back higher, then help someone else up. Thank you!' }
  ];

  /* ---------- navigation ---------- */
  var index = 0, demo = $('demo'), DEMO = slides.findIndex(function (s) { return s.classList.contains('demo'); });
  function tell(msg) { if (demo.contentWindow) demo.contentWindow.postMessage({ sb: msg }, '*'); }

  function go(n) {
    n = Math.max(0, Math.min(slides.length - 1, n));
    var leaving = index === DEMO && n !== DEMO;
    index = n;
    slides.forEach(function (s, i) { s.classList.toggle('active', i === n); });
    $('count').textContent = (n + 1) + ' / ' + slides.length;
    $('hint').textContent = n === DEMO ? 'B watch · ← → Space play · F bring on the hit · 1–4 chapters · N or PgDn next slide' : '';
    if (leaving) { tell('leave'); demo.blur(); window.focus(); }
    if (n === DEMO) { tell('enter'); demo.focus(); }
    if (history.replaceState) history.replaceState(null, '', '#' + (n + 1));
    paintNotes();
  }

  function onKey(k, e) {
    if (k === 'ArrowRight' || k === 'PageDown' || k === 'Enter' || k === ' ' || k === 'n' || k === 'N') go(index + 1);
    else if (k === 'ArrowLeft' || k === 'PageUp' || k === 'Backspace') go(index - 1);
    else if (k === 'Home') go(0);
    else if (k === 'End') go(slides.length - 1);
    else if (k === 'f' || k === 'F') full();
    else if (k === 't' || k === 'T') timer();
    else if (k === 'p' || k === 'P') openNotes();
    else return;
    if (e) e.preventDefault();
  }
  addEventListener('keydown', function (e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.target.tagName === 'BUTTON' && (e.key === 'Enter' || e.key === ' ')) return;
    onKey(e.key, e);
  });
  addEventListener('message', function (e) {
    if (e.source !== demo.contentWindow || !e.data || e.data.sb !== 'key') return;
    if (e.data.key === 'PageDown' || e.data.key === 'n') go(index + 1);
    else if (e.data.key === 'PageUp') go(index - 1);
    else if (e.data.key === 'Escape') { demo.blur(); window.focus(); }
  });
  demo.addEventListener('load', function () { if (index === DEMO) { tell('enter'); demo.focus(); } });

  $('prevBtn').onclick = function () { go(index - 1); this.blur(); };
  $('nextBtn').onclick = function () { go(index + 1); this.blur(); };
  $('startBtn').onclick = function () { go(0); this.blur(); };
  $('fullBtn').onclick = function () { full(); this.blur(); };
  $('notesBtn').onclick = function () { openNotes(); this.blur(); };
  $('timerBtn').onclick = function () { timer(); this.blur(); };

  function full() {
    var d = document;
    if (d.fullscreenElement) d.exitFullscreen();
    else if (d.documentElement.requestFullscreen) d.documentElement.requestFullscreen();
  }

  function fit() {
    var s = Math.min(innerWidth / 1280, innerHeight / 720);
    $('stage').style.transform = 'scale(' + s + ') translate(-640px,-360px)';
  }
  addEventListener('resize', fit);

  /* ---------- 3 minute timer ---------- */
  var startedAt = 0;
  function mmss(s) { var a = Math.abs(Math.round(s)); return (s < 0 ? '-' : '') + Math.floor(a / 60) + ':' + ('0' + a % 60).slice(-2); }
  function timer() { startedAt = startedAt ? 0 : Date.now(); tick(); }
  function left() { return startedAt ? 180 - (Date.now() - startedAt) / 1000 : 180; }
  function tick() {
    $('timerBtn').textContent = '⏱ ' + mmss(left());
    $('timerBtn').classList.toggle('low', left() < 30);
    paintNotes();
  }
  setInterval(tick, 500);

  /* ---------- presenter window ---------- */
  var notes = null;
  function openNotes() {
    notes = window.open('', 'springback-notes', 'width=560,height=640');
    if (!notes) { alert('Allow pop-ups to open presenter notes, or read SCRIPT.md.'); return; }
    notes.document.title = 'SPRINGBACK: presenter notes';
    notes.document.body.innerHTML = '<div id="n" style="font:17px/1.5 ui-monospace,Menlo,monospace;padding:14px"></div>';
    notes.document.onkeydown = function (e) { if (e.key !== 'p' && e.key !== 'f') onKey(e.key, e); };
    paintNotes();
  }
  function paintNotes() {
    if (!notes || notes.closed) return;
    var box = notes.document.getElementById('n'), n = NOTES[index], next = NOTES[index + 1];
    if (!box) return;
    var behind = startedAt ? (180 - left()) - (next ? next.at : 170) : 0;
    box.innerHTML = '<div style="font-size:34px;font-weight:700">⏱ ' + mmss(left()) +
      (behind > 4 ? ' <span style="color:#c00;font-size:18px">behind: hurry</span>' : '') + '</div>' +
      '<h2 style="margin:8px 0">' + (index + 1) + '. ' + n.t + ' · <span style="color:#5d4ddb">' + (n.all ? 'Everyone' : esc(who(n.who))) + (n.talker != null ? ' plays, ' + esc(who(n.talker)) + ' talks' : '') + '</span></h2>' +
      (n.do ? '<p style="background:#ffde59;padding:8px">' + n.do + '</p>' : '') +
      '<p style="font-size:21px">' + n.say + '</p>' +
      '<p style="color:#777">' + (next ? 'Next at ' + mmss(next.at) + ': ' + next.t + ' (' + esc(who(next.who)) + ')' : 'End') + '</p>';
  }

  /* ---------- the title-slide Pip and the bounce lab ---------- */
  function Bouncer(x, floor, radius, fill) {
    this.x = x; this.floor = floor; this.fill = fill;
    this.body = new SB.Jelly(22, radius);
    this.y = floor - 190; this.v = 0; this.speed = 0; this.rest = 0;
  }
  Bouncer.prototype.step = function (dt, grow) {
    var g = 900;
    if (this.rest > 0) { this.rest -= dt; if (this.rest <= 0) this.v = -this.speed; }
    else {
      this.v += g * dt; this.y += this.v * dt;
      if (this.y >= this.floor && this.v > 0) {
        this.body.hit(Math.PI / 2, 90 + this.v * 0.5);
        this.y = this.floor;
        this.speed = Math.min(660, this.v * grow);
        if (this.speed < 90) { this.speed = 0; this.v = 0; }
        else this.v = -this.speed;
        return true;
      }
    }
    this.body.step(dt, 1);
    return false;
  };

  var hero = $('heroPip').getContext('2d'), heroPip = new Bouncer(100, 262, 40, '#ffd83d');
  heroPip.y = 110;
  var lab = $('lab').getContext('2d');
  var alone, held, icons = [], labTime = 0, setbackAt = -9;
  function resetLab() {
    alone = new Bouncer(150, 372, 34, '#b9b9c9');
    held = new Bouncer(450, 372, 34, '#ffd83d');
    alone.y = held.y = 220;
    icons = []; labTime = 0; setbackAt = -9;
  }
  resetLab();
  $('lab').addEventListener('click', function () {
    setbackAt = labTime;
    [alone, held].forEach(function (b) { b.body.hit(Math.PI / 2, 700); b.y = b.floor; b.v = 0; b.speed = 0; });
    alone.rest = 0;
    held.rest = 0.9; held.speed = 640;                       // support brings it back, higher
  });

  function labFrame(dt) {
    labTime += dt;
    if (labTime > 9) resetLab();
    if (alone.step(dt, 0.72)) { /* loses energy every time */ }
    else alone.body.step(0, 1);
    if (alone.speed === 0 && alone.y >= alone.floor) alone.body.step(dt, 0.72);
    if (held.step(dt, 1.1)) icons.push({ n: ['heart', 'star', 'spring', 'neighbor', 'flower'][icons.length % 5], x: held.x + (icons.length % 2 ? 62 : -90), y: held.floor - 40, t: 1.4 });

    var c = lab;
    c.fillStyle = '#eaf3ff'; c.fillRect(0, 0, 600, 430);
    c.fillStyle = '#d7d8ee'; c.fillRect(0, 0, 298, 430);
    c.fillStyle = '#1d1433'; c.fillRect(298, 0, 4, 430);
    c.fillStyle = '#62c370'; c.fillRect(0, 374, 600, 12);
    c.fillStyle = '#3b2b5c'; c.fillRect(0, 386, 600, 44);
    px.draw(c, 'ON YOUR OWN', 150, 16, { scale: 3, align: 'center', color: '#5a5a7a' });
    px.draw(c, 'WITH SUPPORT', 450, 16, { scale: 3, align: 'center', color: '#c9347c' });
    px.draw(c, 'FLATTENS OUT', 150, 402, { scale: 2, align: 'center', color: '#fff' });
    px.draw(c, 'COMES BACK HIGHER', 450, 402, { scale: 2, align: 'center', color: '#fff3a0' });
    if (held.rest > 0) px.sprite(c, 'spring', held.x - 30, held.floor - 14, 6);
    icons = icons.filter(function (i) { i.t -= dt; i.y -= 45 * dt; return i.t > 0; });
    icons.forEach(function (i) { px.sprite(c, i.n, i.x, i.y, 3, Math.min(1, i.t)); });
    alone.body.draw(c, alone.x, alone.y, { fill: alone.fill, mood: 'sad' });
    held.body.draw(c, held.x, held.y, { fill: held.fill, leaves: Math.min(4, icons.length) });
    if (labTime - setbackAt < 1.2 && labTime - setbackAt >= 0) px.draw(c, 'SETBACK!', 300, 190, { scale: 4, align: 'center', color: '#d8304a', shadow: '#fff' });
  }

  function heroFrame(dt) {
    heroPip.step(dt, 1);
    if (heroPip.speed < 420 && heroPip.v < 0) { heroPip.speed = 460; heroPip.v = -460; }
    hero.clearRect(0, 0, 200, 280);
    heroPip.body.draw(hero, 100, Math.round(heroPip.y), { fill: heroPip.fill, leaves: 1 });
  }

  var last = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    var dt = Math.min(1 / 30, (now - last) / 1000 || 0);
    last = now;
    if (index === 0) heroFrame(dt);
    if (index === 3) labFrame(dt);
  }

  fit();
  go(Math.max(0, (parseInt(location.hash.slice(1), 10) || 1) - 1));
  requestAnimationFrame(frame);
  window.SBDeck = { go: go, stepLab: function (s) { for (var i = 0; i < s * 60; i++) { heroFrame(1 / 60); labFrame(1 / 60); } } };
})();
