/* SPRINGBACK: drawing, input and screens. The story and the rules live in core.js. */
(function () {
  'use strict';
  var core = SB.core, C = core.C, px = SB.pixel, audio = SB.audio;
  var params = new URLSearchParams(location.search);
  var EMBED = params.has('embed');
  var TEAM = window.SB_TEAM || {};
  var SEED = 2027, STORE = 'springback.v2';
  var BOT_READ = 1.2;                       // the demo bot waits, so people can read the choices
  var calmMotion = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  var canvas = document.getElementById('view'), ctx = canvas.getContext('2d');
  var ui = document.getElementById('ui');
  var view = { W: 533, H: 320, ox: 86 };

  var MESSAGES = ["YOU'VE GOT THIS", 'I FELL TOO. KEEP GOING.', 'BREATHE. THEN TRY AGAIN.',
                  'NOT YET IS NOT NEVER', "TALK TO ME IF IT'S HARD"];
  var FEEL = ['It stings. That is allowed.', 'Everything on your street is soaked.', 'Months of growing, gone in one night.'];
  var SKIES = [['#4f8fe8', '#d4ecff', '#5a9a6a'], ['#35689c', '#a9d8e6', '#2f5578'],
               ['#e98a57', '#ffe3b5', '#7d8f45'], ['#6f55e8', '#ffc4de', '#c96f9d']];
  var PLAN_LABELS = { talk: "When it's hard, I'll talk to", calm: 'To steady myself', step: 'My next small step' };

  var saved = load();
  var friend = core.decodeShare(location.hash);
  var game, pipBody, jayBody, camY = -40, mode = 'title', bot = false, paused = false;
  var oneButton = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);
  var keys = {}, pointer = null, target = null;
  var parts = [], pops = [], banner = null, shout = null, caption = null, shake = 0, flash = 0, grey = 0, clock = 0;
  var journey = [], checkBefore = 0, timers = [], botTriedBad = false, breath = null, plan = {};

  /* ---------- saving (on this device only) ---------- */
  function load() {
    var blank = { plan: null, checkins: [] };
    if (EMBED) return blank;
    try {
      var s = JSON.parse(localStorage.getItem(STORE)) || {};
      return { plan: s.plan || null, checkins: s.checkins || [] };
    } catch (e) { return blank; }
  }
  function save() {
    if (EMBED) return;
    try { localStorage.setItem(STORE, JSON.stringify(saved)); } catch (e) { /* private mode */ }
  }

  function later(ms, fn) { timers.push(setTimeout(fn, ms)); }
  function clearTimers() { timers.forEach(clearTimeout); timers = []; }

  /* ---------- game flow ---------- */
  function newGame() {
    clearTimers();
    game = core.createGame({ seed: SEED, friend: !!friend });
    camY = -40; parts = []; pops = []; shout = null; banner = null; caption = null; breath = null; target = null;
    shake = 0; flash = 0; grey = 0; botTriedBad = false; plan = {};
    journey = [{ y: 0, k: 'start' }];
    pipBody = new SB.Jelly(20, 12); jayBody = new SB.Jelly(20, 12);
  }

  function start(asBot) {
    newGame();
    audio.start(); audio.mood(0.9);
    mode = 'play'; paused = false; bot = !!asBot;
    hide(); slidesLink(false);
    chapterBanner();
    say(oneButton && !asBot ? 'TAP AS YOU LAND TO BOUNCE HIGHER' : 'PRESS SPACE AS YOU LAND TO BOUNCE HIGHER', 4);
    canvas.focus();
  }

  function chapterBanner() {
    var info = core.chapterInfo(game);
    banner = game.chapter < 3
      ? { title: 'CHAPTER ' + (game.chapter + 1) + ': ' + info.name, sub: info.before, t: 2.8 }
      : { title: 'LAST CHAPTER: ' + info.name, sub: info.before, t: 3.2 };
  }

  function say(text, secs) { caption = { text: text, t: secs || 3 }; }
  function pop(text, x, y, color, scale) {
    pops.forEach(function (o) { if (Math.abs(o.x - x) < 110 && Math.abs(o.y - y) < 14) y = o.y + 14; });
    pops.push({ text: text, x: x, y: y, t: 1.4, color: color || '#fff', scale: scale || 1 });
  }
  function burst(x, y, color, n, spread) {
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2, s = 30 + Math.random() * (spread || 110);
      parts.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s + 50, t: 0.5 + Math.random() * 0.6, color: color, s: 2 + (Math.random() * 2 | 0) });
    }
  }

  /* ---------- screens ---------- */
  function windowHtml(file, body, cls) {
    return '<div class="win ' + (cls || '') + '" role="dialog" aria-label="' + file + '"><div class="bar"><span>' + file +
      '</span><span class="winbtns" aria-hidden="true"><i>_</i><i>□</i><i>×</i></span></div><div class="body">' + body + '</div></div>';
  }
  var shownAt = 0;
  function slidesLink(on) { var l = document.getElementById('slidesLink'); if (l) l.hidden = !on; }
  function show(html) {
    shownAt = performance.now();
    ui.innerHTML = html;
    ui.hidden = false;
    px.headings(ui); px.sprites(ui);
    var first = ui.querySelector('[data-focus]');
    if (first) first.focus({ preventScroll: true });
  }
  function hide() { ui.hidden = true; ui.innerHTML = ''; }
  function resumePlay() { mode = 'play'; hide(); canvas.focus(); }

  function planWords(p) {
    return { talk: core.PLAN.talk[p.talk].toLowerCase(), calm: core.PLAN.calm[p.calm].toLowerCase(), step: core.PLAN.step[p.step].toLowerCase() };
  }
  function planLine(p) { var w = planWords(p); return 'talk to <b>' + w.talk + '</b> · <b>' + w.calm + '</b> · <b>' + w.step + '</b>'; }

  function titleScreen() {
    mode = 'title'; bot = false; paused = false;
    audio.stop(); slidesLink(true);
    var note = '';
    if (friend) note = '<p class="friend">♥ A friend sent you their Bounce Plan: ' + planLine(friend.plan) +
      '<br>“' + MESSAGES[friend.msg % MESSAGES.length] + '” It will cushion your first fall.</p>';
    else if (saved.plan) note = '<p class="friend">Your Bounce Plan: ' + planLine(saved.plan) + '</p>';
    var check = EMBED ? '' :
      '<fieldset class="check"><legend>Before you play (optional): “If something goes wrong, I can get back up.”</legend>' +
      [1, 2, 3, 4, 5].map(function (n) {
        return '<button class="small" data-act="before" data-arg="' + n + '" aria-pressed="' + (checkBefore === n) + '">' + n + '</button>';
      }).join('') + '<span>1 = not at all · 5 = for sure</span></fieldset>';
    show(windowHtml('springback.exe',
      '<h1 data-px="SPRINGBACK" data-size="clamp(26px,8vmin,60px)" data-shadow="#ff9fce"></h1>' +
      '<p class="tag">You will get knocked down. Find what gets you back up.</p>' +
      '<p class="goal"><b>Goal:</b> bounce back higher three times, then help someone else do it.</p>' + note +
      '<div class="row"><button class="primary" data-act="play" data-focus>▶ PLAY <kbd>Enter</kbd></button>' +
      '<button data-act="bot">WATCH IT PLAY <kbd>B</kbd></button>' +
      '<button data-act="how">HOW TO PLAY <kbd>H</kbd></button></div>' +
      '<div class="row small-row"><button class="small" data-act="one" aria-pressed="' + oneButton + '">One-button mode: ' + (oneButton ? 'ON' : 'OFF') + '</button>' +
      '<button class="small" data-act="mute">Sound: ' + (audio.isMuted() ? 'OFF' : 'ON') + '</button></div>' + check, 'title'));
  }

  function howScreen() {
    mode = 'how';
    var n = saved.checkins.length;
    var avg = n ? saved.checkins.reduce(function (a, c) { return a + c[1] - c[0]; }, 0) / n : 0;
    show(windowHtml('how_to_play.htm',
      '<h2 data-px="HOW TO PLAY" data-size="22px"></h2>' +
      '<ul class="how"><li><b>Climb.</b> Steer with ← → or A D. Press Space just as you land to bounce higher.</li>' +
      '<li><b>Get knocked down.</b> Every chapter has a hit you cannot dodge.</li>' +
      '<li><b>Choose your way up.</b> Bounce into what would really help. Each good choice lifts you higher.</li>' +
      '<li><b>Keep your people.</b> Friends you make catch you next time.</li>' +
      '<li><b>Win</b> by coming back three times, then helping Jay get up.</li></ul>' +
      '<p class="small">Keys: B watch it play · F bring on the hit · 1–4 jump to a chapter · P pause · M mute · R restart</p>' +
      (n ? '<p class="small">Check-ins on this device: ' + n + ' · average change ' + (avg >= 0 ? '+' : '') + avg.toFixed(1) + '</p>' : '') +
      '<p class="help">Having a hard time for real? Tell someone you trust. In the US you can call or text <b>988</b>.</p>' +
      '<div class="row"><button class="primary" data-act="title" data-focus>BACK</button></div>'));
  }

  function hitScreen() {
    if (mode !== 'hit') return;
    var ch = core.CHAPTERS[game.chapter];
    show(windowHtml('bad_news.txt',
      '<h2 data-px="' + ch.hit.join('|').replace(/"/g, '&quot;') + '" data-size="clamp(16px,5vmin,30px)"></h2>' +
      '<p>' + FEEL[game.chapter] + '</p><p class="small">You can’t dodge this one. Nobody can.</p>' +
      '<div class="row"><button class="primary" data-act="knock" data-focus>LET IT LAND <kbd>Enter</kbd></button></div>', 'hit'));
    if (bot) later(2200, knockNow);
  }
  function knockNow() {
    if (mode !== 'hit') return;
    resumePlay();
    core.knock(game);
  }

  function breatheScreen() {
    if (mode !== 'breathe') return;
    breath = { phase: 'ready', t: 0, size: 0.35 };
    show(windowHtml('breathe.exe',
      '<h2 data-px="ONE SLOW BREATH" data-size="clamp(13px,3.6vmin,22px)"></h2>' +
      '<div class="breath"><div id="orb"></div></div><p id="breathText" aria-live="polite">HOLD Space (or the button) to breathe in…</p>' +
      '<div class="row"><button id="breathBtn" class="primary" data-focus>HOLD TO BREATHE IN</button>' +
      '<button class="small" data-act="breathed">skip</button></div>'));
    var b = document.getElementById('breathBtn');
    b.addEventListener('pointerdown', function () { keys.breath = true; });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (e) { b.addEventListener(e, function () { keys.breath = false; }); });
  }
  function updateBreath(dt) {
    var holding = keys.breath || keys.squish || (bot && breath.t < 1.2 && breath.phase !== 'out');
    var text = document.getElementById('breathText'), orb = document.getElementById('orb');
    if (!orb) return;
    if (breath.phase === 'ready' && holding) { breath.phase = 'in'; breath.t = 0; }
    if (breath.phase === 'in') {
      breath.t += dt;
      breath.size = Math.min(1, breath.size + dt * (bot ? 0.55 : 0.28));
      text.textContent = 'Breathe in… ' + (breath.size >= 1 ? 'now let go.' : 'keep holding.');
      if (!holding) { breath.phase = 'out'; breath.t = 0; }
    } else if (breath.phase === 'out') {
      breath.t += dt;
      breath.size = Math.max(0.35, breath.size - dt * (bot ? 0.6 : 0.22));
      text.textContent = 'Breathe out… slowly.';
      if (breath.size <= 0.36) { finishBreath(); return; }
    }
    orb.style.transform = 'scale(' + breath.size + ')';
  }
  function finishBreath() {
    if (mode !== 'breathe') return;
    breath = null; keys.breath = false;
    resumePlay();
  }

  /* The shape of a comeback: up, knocked down, up higher. */
  function journeySvg() {
    var n = journey.length;
    function x(i) { return 10 + i * 280 / Math.max(1, n - 1); }
    function y(v) { return 74 - v / core.SUMMIT_Y * 64; }
    var line = journey.map(function (p, i) { return (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(p.y).toFixed(1); }).join('');
    var dots = journey.map(function (p, i) {
      var c = p.k === 'hit' ? '#e2495b' : p.k === 'low' ? '#8b8b9e' : p.k === 'top' ? '#ffd83d' : '';
      return c ? '<circle cx="' + x(i).toFixed(1) + '" cy="' + y(p.y).toFixed(1) + '" r="4" fill="' + c + '" stroke="#1d1433"/>' : '';
    }).join('');
    return '<svg class="journey" viewBox="0 0 300 80" role="img" aria-label="Your path: up, down, and back up higher each time">' +
      '<path d="' + line + '" fill="none" stroke="#5d4ddb" stroke-width="3" stroke-linejoin="round"/>' + dots + '</svg>' +
      '<p class="legend"><i style="background:#e2495b"></i>hit <i style="background:#8b8b9e"></i>flat <i style="background:#ffd83d"></i>summit' +
      (journey.filter(function (p) { return p.k === 'hit'; }).length > 1 ? ' · each fall stops higher because your people caught you' : '') + '</p>';
  }

  function planScreen() {
    mode = 'plan'; plan = {};
    var rows = ['talk', 'calm', 'step'].map(function (key) {
      return '<div class="planrow" role="group" aria-label="' + PLAN_LABELS[key] + '"><span>' + PLAN_LABELS[key] + '</span><div>' +
        core.PLAN[key].map(function (label, i) {
          return '<button class="small" data-act="plan" data-arg="' + key + '.' + i + '" aria-pressed="false">' + label.toLowerCase() + '</button>';
        }).join('') + '</div></div>';
    }).join('');
    var hits = journey.filter(function (p) { return p.k === 'hit'; }).length;
    var head = hits ? hits + ' HIT' + (hits > 1 ? 'S' : '') + '. ' + hits + ' COMEBACK' + (hits > 1 ? 'S' : '') + '.' : 'YOU HELPED JAY UP.';
    show(windowHtml('comeback.exe',
      '<h2 data-px="' + head + '" data-size="clamp(13px,3.6vmin,24px)" data-shadow="#ff9fce"></h2>' + journeySvg() +
      '<p><b>Now make one for real life.</b></p>' + rows +
      '<div class="row"><button class="primary" id="savePlan" data-act="saveplan" disabled>MAKE MY BOUNCE PLAN</button>' +
      '<button class="small" data-act="skipplan">skip</button></div>', 'wide'));
    if (bot) later(3800, function () {
      if (mode !== 'plan') return;
      ['talk.0', 'calm.0', 'step.0'].forEach(choosePlan);
      later(1200, doneScreen);
    });
  }
  function choosePlan(arg) {
    var bits = arg.split('.'), key = bits[0];
    plan[key] = +bits[1];
    ui.querySelectorAll('[data-act="plan"]').forEach(function (b) {
      var a = b.getAttribute('data-arg').split('.');
      if (a[0] === key) b.setAttribute('aria-pressed', String(a[1] === bits[1]));
    });
    var go = document.getElementById('savePlan');
    if (go) go.disabled = !(plan.talk != null && plan.calm != null && plan.step != null);
  }

  function shareBase() {
    if (TEAM.url) return TEAM.url;
    return /^https?:/.test(location.protocol) ? location.origin + location.pathname : '';
  }

  function doneScreen() {
    if (mode !== 'plan') return;
    mode = 'done';
    var full = plan.talk != null && plan.calm != null && plan.step != null;
    if (full && !bot) { saved.plan = { talk: plan.talk, calm: plan.calm, step: plan.step }; save(); }
    var w = full ? planWords(plan) : null;
    var card = full
      ? '<div class="plancard"><b>MY BOUNCE PLAN</b><p>When it’s hard, I’ll talk to <mark>' + w.talk + '</mark>.</p>' +
        '<p>To steady myself: <mark>' + w.calm + '</mark>.</p><p>My next small step: <mark>' + w.step + '</mark>.</p></div>' : '';
    var share = full
      ? '<div class="pass"><div><b>PASS THE BOUNCE</b><br><span class="small">Send a friend your plan. It cushions their first fall.</span>' +
        '<select id="msg" aria-label="Message for your friend">' + MESSAGES.map(function (m, i) { return '<option value="' + i + '">' + m + '</option>'; }).join('') + '</select>' +
        '<input id="link" readonly aria-label="Share link"><div class="row"><button class="small" data-act="copy">Copy link</button></div></div>' +
        '<canvas id="qr" width="10" height="10" aria-label="QR code for your share link"></canvas></div>' : '';
    var check = EMBED ? '' :
      '<fieldset class="check"><legend>Now: “If something goes wrong, I can get back up.”</legend>' +
      [1, 2, 3, 4, 5].map(function (n) { return '<button class="small" data-act="after" data-arg="' + n + '">' + n + '</button>'; }).join('') +
      '<span id="checkResult"></span></fieldset>';
    show(windowHtml('bounce_plan.htm',
      card + share + check +
      '<p class="help">Having a hard time for real? Tell someone you trust. In the US you can call or text <b>988</b>.</p>' +
      '<div class="row"><button class="primary" data-act="play" data-focus>PLAY AGAIN</button><button data-act="title">TITLE</button></div>', 'wide'));
    var sel = document.getElementById('msg');
    if (sel) { sel.addEventListener('change', updateShare); updateShare(); }
  }

  function updateShare() {
    var sel = document.getElementById('msg');
    if (!sel) return;
    var code = core.encodeShare(plan, +sel.value), base = shareBase();
    var link = document.getElementById('link'), qr = document.getElementById('qr');
    link.value = base ? base + '#' + code : '#' + code;
    if (!base || !SB.qr.draw(qr, link.value, 3)) qr.style.display = 'none';
  }

  function pause() {
    paused = !paused;
    if (paused) show(windowHtml('paused.exe', '<h2 data-px="PAUSED" data-size="24px"></h2><p>Resting is allowed.</p><div class="row"><button class="primary" data-act="resume" data-focus>KEEP GOING</button><button data-act="title">TITLE</button></div>'));
    else { hide(); canvas.focus(); }
  }

  function act(a, arg) {
    audio.init();
    if (a === 'play') start(false);
    else if (a === 'bot') start(true);
    else if (a === 'how') howScreen();
    else if (a === 'title') titleScreen();
    else if (a === 'one') { oneButton = !oneButton; titleScreen(); }
    else if (a === 'mute') { audio.mute(); titleScreen(); }
    else if (a === 'before') { checkBefore = +arg; titleScreen(); }
    else if (a === 'after') {
      var r = document.getElementById('checkResult');
      if (checkBefore && !r.textContent) {
        saved.checkins.push([checkBefore, +arg]); save();
        r.textContent = 'You went from ' + checkBefore + ' to ' + arg + '.';
        checkBefore = 0;
      } else if (!r.textContent) r.textContent = 'Thanks!';
    }
    else if (a === 'knock') knockNow();
    else if (a === 'breathed') finishBreath();
    else if (a === 'plan') choosePlan(arg);
    else if (a === 'saveplan') doneScreen();
    else if (a === 'skipplan') { plan = {}; doneScreen(); }
    else if (a === 'copy') {
      var l = document.getElementById('link'); l.select();
      if (navigator.clipboard) navigator.clipboard.writeText(l.value).catch(function () {});
      else document.execCommand('copy');
    }
    else if (a === 'resume') pause();
  }
  ui.addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]');
    // A Space or Enter still being mashed from gameplay must not pick for you.
    if (e.detail === 0 && mode !== 'title' && mode !== 'how' && performance.now() - shownAt < 500) return;
    if (b) act(b.getAttribute('data-act'), b.getAttribute('data-arg'));
  });

  /* ---------- input ---------- */
  function choosing() { return game.phase === 'low' || game.phase === 'help'; }
  function scanned() {                       // one-button mode: the highlight takes turns
    var list = core.cards(game);
    if (!list.length) return null;
    return list[Math.floor(Math.max(0, game.t - game.cardsAt) / 1.4) % list.length].side;
  }
  function handOver() { if (bot && mode === 'play') { bot = false; say('YOUR TURN!', 2); } }
  function jump(c) {
    core.jumpTo(game, c);
    target = null;
  }

  addEventListener('keydown', function (e) {
    var k = e.key, low = k.length === 1 ? k.toLowerCase() : k;
    if (EMBED && (k === 'PageDown' || k === 'PageUp' || k === 'Escape' || low === 'n')) {
      e.preventDefault(); parent.postMessage({ sb: 'key', key: k === 'N' ? 'n' : k }, '*'); return;
    }
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    var onButton = e.target && /BUTTON|SELECT|INPUT/.test(e.target.tagName);
    if (mode === 'title') {
      if (low === 'b') { e.preventDefault(); act('bot'); }
      else if (low === 'h') { e.preventDefault(); act('how'); }
      else if ((k === 'Enter' || k === ' ') && !onButton) { e.preventDefault(); act('play'); }
      return;
    }
    if (mode === 'how') { if (k === 'Escape') titleScreen(); return; }
    if (mode === 'hit') {
      if ((k === 'Enter' || k === ' ') && !onButton && !e.repeat && performance.now() - shownAt > 500) { e.preventDefault(); knockNow(); }
      return;
    }
    if (mode === 'breathe') { if (k === ' ') { e.preventDefault(); keys.squish = true; } return; }
    if (mode !== 'play') return;

    if (k === ' ' || k === 'ArrowUp' || k === 'ArrowDown' || k === 'ArrowLeft' || k === 'ArrowRight') e.preventDefault();
    if (low === 'a' || k === 'ArrowLeft') { keys.left = true; handOver(); }
    else if (low === 'd' || k === 'ArrowRight') { keys.right = true; handOver(); }
    else if (k === ' ' || k === 'ArrowUp' || low === 'w') {
      if (e.repeat) return;
      keys.squish = true; handOver();
      if (oneButton && choosing()) target = scanned();
    }
    else if (low === 'b') { bot = !bot; say(bot ? 'WATCHING IT PLAY' : 'YOUR TURN!', 2); }
    else if (low === 'f') core.hitNow(game);
    else if (low === 'm') audio.mute();
    else if (low === 'r') start(bot);
    else if (low === 'p' || k === 'Escape') pause();
    else if (k >= '1' && k <= '4') jump(+k - 1);
  });
  addEventListener('keyup', function (e) {
    var low = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (low === 'a' || e.key === 'ArrowLeft') keys.left = false;
    if (low === 'd' || e.key === 'ArrowRight') keys.right = false;
    if (e.key === ' ' || e.key === 'ArrowUp' || low === 'w') keys.squish = false;
  });
  addEventListener('blur', function () { keys = {}; pointer = null; });

  function toWorld(e) {
    var r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width * view.W - view.ox, y: camY + view.H - (e.clientY - r.top) / r.height * view.H };
  }
  canvas.addEventListener('pointerdown', function (e) {
    audio.init(); canvas.focus();
    if (mode !== 'play' || paused) return;
    e.preventDefault(); handOver();
    var at = toWorld(e);
    if (choosing()) {                        // tap a card and Pip goes there
      var hit = core.cards(game).filter(function (c) {
        return Math.abs(at.x - c.x) <= c.w / 2 + 8 && at.y >= c.y - 20 && at.y <= c.y + c.h + 20;
      })[0];
      if (hit) { target = hit.side; return; }
      if (oneButton) { target = scanned(); return; }
    }
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* not an active pointer */ }
    pointer = { x: at.x };
  });
  canvas.addEventListener('pointermove', function (e) { if (pointer) pointer.x = toWorld(e).x; });
  ['pointerup', 'pointercancel'].forEach(function (n) { canvas.addEventListener(n, function () { pointer = null; }); });

  addEventListener('message', function (e) {
    var d = e.data || {};
    if (d.sb === 'enter') { resize(); newGame(); titleScreen(); window.focus(); canvas.focus(); }
    if (d.sb === 'leave') { paused = true; clearTimers(); audio.stop(); }
  });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) audio.stop(); else if (mode === 'play' && !paused) audio.start();
  });

  /* ---------- update ---------- */
  function clampDir(v) { return Math.max(-1, Math.min(1, v)); }

  function playerInput() {
    var pip = game.pip;
    if (bot) {
      if (!choosing()) return core.pilot(game);
      if (!core.cards(game).length || game.t - game.cardsAt < BOT_READ) return { dir: 0 };
      // The demo tries one unhelpful choice, so the audience sees what it does.
      var wrong = !botTriedBad && game.chapter === 0 && game.step === 1;
      return core.pilot(game, wrong ? 'bad' : 'good');
    }
    var dir = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
    if (!dir && pointer) dir = clampDir((pointer.x - pip.x) / 30);
    if (choosing()) {
      if (dir) target = null;
      else if (target != null && !game.needRelease) dir = clampDir((C.CARD_X[target] - pip.x - pip.vx * 0.07) / 24);
    } else if (oneButton && !keys.left && !keys.right) dir = core.pilot(game).dir;
    return { dir: dir, squish: !!(keys.squish || pointer) };
  }

  function camTarget() {
    var H = view.H, p = game.pip;
    if (game.phase === 'low') return core.lowY(game) - 86;
    if (game.phase === 'help') return core.base(3) - 34;
    if (game.phase === 'win') return core.SUMMIT_Y - H * 0.3;
    if (game.phase === 'launch') return p.y - H * 0.42;
    if (game.phase === 'fall') return Math.max(core.lowY(game) - 86, p.y - H * 0.45);
    return Math.max(core.base(game.chapter) - 40, p.y - H * 0.6);
  }

  function update(dt) {
    clock += dt;
    if (mode === 'breathe' && breath) updateBreath(dt);
    if (paused) return;
    if (mode === 'play') core.step(game, dt, playerInput());
    handle(game.events.splice(0));

    var pip = game.pip;
    var flat = game.phase === 'low' || game.phase === 'hit';
    var squashTo = flat ? 0.5 + game.level * 0.17 : (game.held && pip.vy < 0 ? 0.7 : 1 + Math.min(0.18, Math.abs(pip.vy) / 2600));
    if (game.phase === 'hit') squashTo = 0.9;
    pipBody.step(dt, squashTo);
    jayBody.step(dt, game.phase === 'help' ? 0.45 + game.jay * 0.2 : 1);

    var speed = game.phase === 'fall' || game.phase === 'launch' ? 12 : 5;
    camY += (camTarget() - camY) * Math.min(1, speed * dt);

    var want = game.phase === 'hit' || game.phase === 'fall' ? 1
      : game.phase === 'low' ? 1 - game.level / 3
      : game.phase === 'help' ? 0.6 * (1 - game.jay / 3) : 0;
    grey += (want - grey) * Math.min(1, 3 * dt);

    parts = parts.filter(function (p) { p.t -= dt; p.vy -= 320 * dt; p.x += p.vx * dt; p.y += p.vy * dt; return p.t > 0; });
    pops = pops.filter(function (p) { p.t -= dt; p.y += 24 * dt; return p.t > 0; });
    if (banner && (banner.t -= dt) <= 0) banner = banner.then || null;
    if (shout && (shout.t -= dt) <= 0) shout = null;
    if (game.phase === 'launch' && !paused && !calmMotion && pip.vy > 80)       // a comet trail on the way back up
      parts.push({ x: pip.x + (Math.random() - 0.5) * 18, y: pip.y, vx: 0, vy: -40, t: 0.45, color: Math.random() < 0.5 ? '#ff9fce' : '#fff3a0', s: 3 });
    if (caption && (caption.t -= dt) <= 0) caption = null;
    shake = Math.max(0, shake - dt * 16);
    flash = Math.max(0, flash - dt * 2.5);
  }

  function handle(events) {
    events.forEach(function (e) {
      var p = game.pip;
      if (e.type === 'land') {
        pipBody.hit(Math.PI / 2, 60 + Math.min(220, e.impact * 0.35));
        if (game.phase === 'climb') {
          audio.play(e.q === 'perfect' ? 'perfect' : 'bounce', Math.floor(p.y / C.STEP) % 12);
          if (e.q === 'perfect') { pop('PERFECT!', p.x, p.y + 30, '#fff3a0'); burst(p.x, p.y, '#fff3a0', 7, 70); }
        } else audio.play('bounce', game.phase === 'help' ? game.jay * 2 : game.level * 2);
      }
      else if (e.type === 'hit') {
        mode = 'hit'; target = null; pointer = null; banner = null; caption = null;
        journey.push({ y: p.y, k: 'hit' });
        audio.play('setback'); audio.mood(0.04);
        shake = calmMotion ? 0 : 9; flash = calmMotion ? 0 : 1;
        burst(p.x, p.y, '#9a9aae', 30, 160);
        later(650, hitScreen);
      }
      else if (e.type === 'splat') {
        journey.push({ y: p.y, k: 'low' });
        audio.play('splat'); pipBody.hit(Math.PI / 2, 420); shake = calmMotion ? 0 : 5;
        if (e.ally) { say(e.ally + " CAUGHT YOU. YOU DIDN'T FALL AS FAR.", 3.6); pop('CAUGHT!', p.x, p.y + 50, '#bfe4ff', 2); }
        else say("FEELING FLAT IS OKAY. YOU DON'T HAVE TO STAY THERE.", 3.6);
      }
      else if (e.type === 'pick') {
        target = null;
        say(e.good ? e.step.yes : e.step.no, 3);
        if (!e.good) {
          botTriedBad = true;
          audio.play('warn'); shake = calmMotion ? 0 : 3; pipBody.hit(Math.PI / 2, 340);
          pop("THAT DIDN'T HELP", p.x, p.y + 56, '#ffb0b0', 2);
          return;
        }
        audio.play('heal');
        var done = game.phase === 'help' || game.chapter === 3 ? game.jay : game.level;
        audio.mood(0.1 + 0.3 * done);
        burst(p.x, p.y + 10, '#9be27a', 20);
        pop('+ ' + e.step.tag, p.x, p.y + 56, '#b6ff9e', 2);
        if (e.step.breathe) { mode = 'breathe'; pointer = null; later(500, breatheScreen); }
      }
      else if (e.type === 'launch' || e.type === 'together') {
        audio.play('spring'); audio.mood(0.9); shake = calmMotion ? 0 : 4; target = null;
        burst(p.x, p.y, '#ff9fce', 34, 180);
        say(e.type === 'together' ? 'TOGETHER!' : 'WHERE YOU FELL IS NOW YOUR SPRING', 2.6);
      }
      else if (e.type === 'higher') {
        audio.play('collect'); flash = calmMotion ? 0 : 0.6;
        shout = { text: game.finale ? 'YOU BOTH ROSE!' : 'HIGHER THAN BEFORE!', t: 2 };
        burst(p.x, p.y, '#fff3a0', 26, 160);
      }
      else if (e.type === 'bounced') {
        journey.push({ y: p.y, k: 'up' });
        caption = null;
        if (shout) shout.t = Math.min(shout.t, 0.7);
        var ch = core.CHAPTERS[e.done];
        chapterBanner();
        var next = banner;
        banner = { title: ch.back, sub: e.ally + ', ' + ch.allyIs + ', IS IN YOUR CORNER NOW', t: 2.6, then: next };
        burst(p.x, p.y, '#b6ff9e', 24);
      }
      else if (e.type === 'jump') {
        camY = camTarget(); pops = []; caption = null; chapterBanner();
      }
      else if (e.type === 'win') {
        journey.push({ y: p.y, k: 'top' });
        audio.play('win'); audio.mood(1);
        shout = null;                       // the summit banner says it; keep Pip and Jay in view
        for (var i = 0; i < 5; i++) burst(70 + i * 55, core.SUMMIT_Y + 40, ['#ff6fb5', '#fff3a0', '#7bdc7b', '#8fd3ff', '#c9a0ff'][i], 22, 160);
        banner = { title: 'YOU BOUNCED BACK', sub: 'AND YOU BROUGHT SOMEONE WITH YOU', t: 3 };
        later(2600, planScreen);
      }
    });
  }

  /* ---------- drawing ---------- */
  function mix(a, b, t) {
    var x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16);
    function ch(s) { return Math.round(((x >> s) & 255) * (1 - t) + ((y >> s) & 255) * t); }
    return '#' + ((1 << 24) | (ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).slice(1);
  }
  function sx(x) { return Math.round(view.ox + x); }
  function sy(y) { return Math.round(view.H - (y - camY)); }
  function rect(x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
  function hash(n) { var v = Math.sin(n * 91.7) * 43758.5453; return v - Math.floor(v); }

  function cloud(x, y, s, c) {
    rect(x + 4 * s, y, 10 * s, 3 * s, c); rect(x, y + 3 * s, 20 * s, 4 * s, c); rect(x + 2 * s, y + 7 * s, 16 * s, 2 * s, c);
    rect(x + 12 * s, y - 2 * s, 5 * s, 3 * s, c);
  }

  /* After the hit and before you are back up. */
  function struck() { return game.phase === 'hit' || game.phase === 'fall' || game.phase === 'low'; }
  function hope() { return game.phase === 'low' ? game.level : 0; }

  function drawBackground() {
    var W = view.W, H = view.H, i, n, zone = game.chapter;
    var a = SKIES[zone];
    if (zone > 0) {                                          // blend in from the chapter below
      var t = Math.min(1, Math.max(0, (camY - core.base(zone) + 120) / 140));
      a = a.map(function (c, k) { return mix(SKIES[zone - 1][k], c, t); });
    }
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, a[0]); g.addColorStop(1, a[1]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

    if (zone === 3) {                                        // sunrise
      var cx = W / 2, cy = sy(core.SUMMIT_Y) - 20;
      ctx.fillStyle = 'rgba(255,243,160,.26)';
      for (i = 0; i < 12; i++) {
        var r = i / 12 * Math.PI * 2 + clock * 0.15;
        ctx.beginPath(); ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(r) * W, cy + Math.sin(r) * W);
        ctx.lineTo(cx + Math.cos(r + 0.2) * W, cy + Math.sin(r + 0.2) * W);
        ctx.fill();
      }
    }
    var span = H + 80, dark = struck();
    for (i = 0; i < 9; i++) {
      var y = ((hash(i) * span + camY * 0.25) % span + span) % span - 40;
      var x = ((hash(i + 20) * (W + 80) + clock * (3 + i % 3 * 2)) % (W + 80)) - 40;
      cloud(x, y, 1 + (i % 3 === 0 ? 1 : 0), dark ? 'rgba(60,55,85,.6)' : 'rgba(255,255,255,.4)');
    }
    ctx.fillStyle = a[2]; ctx.globalAlpha = 0.55;
    var hill = H - 34 + Math.min(120, Math.max(0, (camY - core.base(zone) + 40) * 0.3));
    for (i = -1; i < W / 40 + 1; i++) {
      var h = 24 + hash(i + 7 + zone) * 46;
      for (n = 0; n < 5; n++) ctx.fillRect(i * 40 + n * 4, Math.round(hill - h + n * 8), 40 - n * 8, H);
    }
    ctx.globalAlpha = 0.9;
    var every = 120, first = Math.floor((camY * 0.6) / every) - 1;
    for (i = first; i < first + Math.ceil(H / every) + 3; i++) {
      var wy = H - (i * every - camY * 0.6) - 20;
      var left = view.ox - 46 - hash(i) * Math.max(0, view.ox - 60);
      var right = view.ox + C.W + 12 + hash(i + 3) * Math.max(0, view.ox - 60);
      if (view.ox > 40) { scenery(zone, left, wy, i); scenery(zone, right, wy + 58, i + 1); }
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.fillRect(view.ox, 0, C.W, H);
    for (i = -1; i < H / 12 + 1; i++) {
      var dy = i * 12 + ((camY % 12) + 12) % 12;
      rect(view.ox - 2, dy, 2, 6, 'rgba(255,255,255,.4)'); rect(view.ox + C.W, dy, 2, 6, 'rgba(255,255,255,.4)');
    }
  }

  function scenery(zone, x, y, i) {
    var lost = struck();
    if (zone === 0) {                                        // school windows and banners
      rect(x, y + 8, 36, 40, '#c96a4a'); rect(x - 2, y + 4, 40, 5, '#8a3f34');
      for (var w = 0; w < 4; w++) rect(x + 5 + (w % 2) * 16, y + 15 + (w / 2 | 0) * 14, 10, 9, hash(i + w) > 0.3 ? '#fff3a0' : '#bfe4ff');
    } else if (zone === 1) {                                 // neighbours' houses
      rect(x + 4, y + 14, 28, 22, '#3c3170'); for (var k = 0; k < 5; k++) rect(x + 4 + k * 3, y + 14 - k * 3, 28 - k * 6, 3, '#e2495b');
      var lit = !lost || hope() >= 1 + (((i % 2) + 2) % 2);
      rect(x + 9, y + 19, 7, 7, lit ? '#ffe066' : '#1d1433'); rect(x + 21, y + 19, 7, 7, lit ? '#ffe066' : '#1d1433'); rect(x + 15, y + 28, 6, 8, '#1d1433');
    } else if (zone === 2) {                                 // the garden's trees burn, then grow back
      var alive = !lost || hope() > ((i % 3) + 3) % 3;
      rect(x + 16, y + 16, 5, 30, '#4a2f25');
      if (alive) { rect(x + 6, y + 6, 26, 12, '#3f9d5a'); rect(x + 10, y - 2, 18, 10, '#62c370'); rect(x + 14, y - 8, 10, 7, '#9be27a'); if (i % 2) rect(x + 12, y + 8, 4, 4, '#ff6fb5'); }
      else { rect(x + 8, y + 18, 9, 3, '#4a2f25'); rect(x + 20, y + 10, 10, 3, '#4a2f25'); rect(x + 17, y + 2, 3, 16, '#4a2f25'); }
    } else px.sprite(ctx, 'star', x + 10, y + 10, 2, 0.85);
  }

  function ledge(x, y, w, top, face, edge) {
    rect(x + 2, y + 10, w - 4, 2, 'rgba(29,20,51,.35)');
    rect(x, y + 2, w, 7, edge); rect(x + 2, y, w - 4, 11, edge);
    rect(x + 2, y + 2, w - 4, 7, face); rect(x + 2, y + 1, w - 4, 3, top);
  }

  var LEDGE_COLORS = [['#e8f7c8', '#8fbf5a', '#33521f'], ['#c9ecf5', '#5c8fb0', '#1c2b52'], ['#f0c690', '#b4774c', '#4a2a18']];

  function drawWorld() {
    var W = C.W, i, c;
    for (c = Math.max(0, game.chapter - 1); c <= Math.min(2, game.chapter); c++) {
      var y0 = sy(core.base(c));
      if (c === 0) {
        rect(sx(0), y0, W, view.H, '#3b2b5c'); rect(sx(0), y0, W, 8, '#62c370'); rect(sx(0), y0 + 8, W, 3, '#2f7d46');
        for (i = 0; i < 24; i++) px.sprite(ctx, i % 5 ? 'heart' : 'flower', sx(8 + i * 15), y0 + 16 + hash(i) * 14, 1, 0.45);
      } else ledge(sx(20), y0, W - 40, '#fff6e0', '#e9c79b', '#5c3b2a');

      var broken = c < game.chapter || (c === game.chapter && game.phase !== 'climb');
      ctx.globalAlpha = broken ? 0.3 : 1;
      var col = LEDGE_COLORS[c];
      game.ledges[c].forEach(function (l, n) {
        var lx = sx(l.x - l.w / 2), ly = sy(l.y);
        if (ly < -40 || ly > view.H + 30) return;
        if (broken) {                                        // the way up is in pieces
          for (var b = 0; b < 3; b++) ledge(lx + b * (l.w / 3 + 2), ly + ((n + b) % 3) * 4, l.w / 3 - 4, col[0], col[1], col[2]);
        } else ledge(lx, ly, l.w, col[0], col[1], col[2]);
      });
      ctx.globalAlpha = 1;
      var peak = game.ledges[c][4];
      if (!broken) goalFlag(c, sx(peak.x), sy(peak.y));
    }
    if (game.chapter === 3 || (game.chapter === 2 && game.phase === 'launch')) {
      ledge(sx(10), sy(core.HELP_Y), W - 20, '#e9ddff', '#b9a2f0', '#4a358c');
      rect(sx(0), sy(core.base(3)), W, view.H, '#4a3b78'); rect(sx(0), sy(core.base(3)), W, 4, '#c9a0ff');
    }
    if (game.chapter === 3 && game.phase !== 'help') {
      var gy = sy(core.SUMMIT_Y);
      ledge(sx(80), gy, 200, '#fff3a0', '#ffd83d', '#8a5a00');
      px.draw(ctx, 'SUMMIT', sx(180), gy + 3, { align: 'center', color: '#6a3d00' });
      px.sprite(ctx, 'flower', sx(90), gy - 18, 2); px.sprite(ctx, 'flower', sx(252), gy - 18, 2);
    }
    game.springs.forEach(drawSpring);
  }

  function goalFlag(c, x, y) {
    var name = core.CHAPTERS[c].goal;
    rect(x + 34, y - 34, 2, 34, '#1d1433');
    var w = px.width(name) + 10;
    rect(x + 34 - w, y - 34, w, 13, '#ffd83d'); rect(x + 34 - w, y - 22, w, 1, '#8a5a00');
    px.draw(ctx, name, x + 39 - w, y - 31, { color: '#1d1433' });
    px.sprite(ctx, 'star', x - 6, y - 16 + Math.sin(clock * 3) * 2, 1);
  }

  function drawSpring(s) {
    var x = sx(s.x), y = sy(s.y);
    if (y < -20 || y > view.H + 40) return;
    for (var i = 0; i < 3; i++) rect(x - 10 + (i % 2) * 4, y + 2 + i * 3, 18, 2, '#e8e8f4');
    rect(x - 15, y - 2, 30, 4, '#ff6fb5'); rect(x - 13, y - 2, 26, 1, '#fff');
    rect(x - 12, y + 11, 24, 3, '#2b1b4d');
  }

  /* While you are flat: how far you fell, and what is catching you. */
  function drawFallMarks() {
    var c = game.chapter;
    if (c > 2 || !(game.phase === 'fall' || game.phase === 'low' || game.phase === 'launch')) return;
    var y = sy(core.peakY(c)), i;
    if (y > 0) {
      for (i = 0; i < C.W; i += 12) rect(sx(i), y, 6, 1, '#fff');
      px.draw(ctx, 'WHERE YOU WERE', sx(6), y - 10, { color: '#fff', shadow: '#1d1433' });
    } else if (game.phase === 'low') {
      px.draw(ctx, 'YOU WERE ALL THE WAY UP THERE', sx(180), view.H * 0.42, { align: 'center', color: '#fff', shadow: '#1d1433' });
      for (i = 0; i < 4; i++) rect(sx(180) - i * 2 - 1, view.H * 0.42 - 12 + i * 2, i * 4 + 2, 2, '#fff');
    }
    if (game.allies.length && game.phase !== 'launch') {     // the safety net you built
      var ny = sy(core.lowY(game)) + 3, floor = sy(core.base(c));
      for (i = 0; i <= C.W; i += 10) rect(sx(i), ny + Math.sin(i / 34) * 2, 6, 2, '#fff');
      for (i = 0; i < C.W; i += 26) rect(sx(i), ny + 2, 1, floor - ny - 4, 'rgba(255,255,255,.35)');
      px.draw(ctx, 'ROCK BOTTOM', sx(C.W - 6), floor + 14, { align: 'right', color: '#c9c9dd' });
      px.draw(ctx, 'YOUR SAFETY NET', sx(180), ny + 8, { align: 'center', color: '#fff', shadow: '#1d1433' });
      game.allies.forEach(function (name, k) {              // the people holding it
        var ax = k % 2 ? sx(C.W) + 2 : sx(0) - 20;
        if (view.ox < 24) ax = k % 2 ? sx(C.W) - 20 : sx(2);
        var ay = ny - 14 - (k > 1 ? 34 : 0);
        px.sprite(ctx, 'neighbor', ax, ay, 2);
        px.draw(ctx, name, ax + 9, ay + 21, { align: 'center', color: '#fff', shadow: '#1d1433' });
      });
    }
  }

  function drawWeather() {
    if (!struck()) return;
    var W = view.W, H = view.H, i;
    if (game.chapter === 1) {
      ctx.fillStyle = 'rgba(200,215,255,.6)';
      for (i = 0; i < 90 - hope() * 24; i++) ctx.fillRect(((hash(i + 99) * W + clock * 60) % W) | 0, ((hash(i) * H + clock * 260) % H) | 0, 1, 6);
      var water = sy(core.lowY(game)) - 10 + hope() * 14;
      ctx.fillStyle = 'rgba(60,140,220,.45)';
      for (i = 0; i < W; i += 8) ctx.fillRect(i, Math.round(water + Math.sin(i / 20 + clock * 3) * 2), 8, H);
    } else if (game.chapter === 2) {
      for (i = 0; i < 46 - hope() * 12; i++) {
        var ly = (H - (hash(i) * H + clock * 45) % H), lx = hash(i + 5) * W + Math.sin(clock + i) * 6;
        rect(lx, ly, 2, 2, i % 3 ? '#ff8a3d' : '#ffd83d');
      }
    }
  }

  function drawCards() {
    var list = core.cards(game);
    if (!list.length) return;
    var lit = oneButton && !bot ? (target != null ? target : scanned()) : target;
    list.forEach(function (card) {
      var x = sx(card.x) - card.w / 2, y = sy(card.y + card.h);
      var s = core.chapterInfo(game).steps[game.step];
      if (lit === card.side) rect(x - 3, y - 3, card.w + 6, card.h + 6, '#ffd83d');
      rect(x, y, card.w, card.h, '#1d1433');
      rect(x + 2, y + 2, card.w - 4, card.h - 4, '#fff8ea');
      rect(x + 2, y + 2, card.w - 4, 10, '#5d4ddb');
      px.draw(ctx, s.tag, x + card.w / 2, y + 3, { align: 'center', color: '#fff' });
      card.lines.forEach(function (line, i) {
        px.draw(ctx, line, x + card.w / 2, y + 15 + i * 16 + (card.lines.length === 1 ? 8 : 0), { scale: 2, align: 'center', color: '#1d1433' });
      });
    });
  }

  function drawJay() {
    if (game.chapter !== 3) return;
    var flying = game.phase !== 'help', done = game.phase === 'win';
    var jx = flying ? Math.min(C.W - 16, game.pip.x + (done ? 44 : 36)) : 180;
    var jy = flying ? game.pip.y : core.base(3) + 2 + Math.abs(Math.sin(clock * 4)) * game.jay * 7;
    jayBody.draw(ctx, sx(jx), sy(jy), {
      fill: mix('#a9a9ba', '#8fd3ff', done || flying ? 1 : game.jay / 3),
      mood: flying || game.jay >= 2 ? 'happy' : game.jay === 1 ? 'sad' : 'dizzy', leaves: 1, bloom: done
    });
    px.draw(ctx, 'JAY', sx(jx) + 16, sy(jy) - 10, { color: '#fff', shadow: '#1d1433' });
  }

  function drawPip() {
    var p = game.pip, flat = game.phase === 'low';
    var mood = game.phase === 'hit' || game.phase === 'fall' || (flat && game.level === 0) ? 'dizzy'
      : flat && game.level < 3 ? 'sad' : game.held && p.vy < 0 ? 'squish' : 'happy';
    var colour = game.phase === 'hit' || game.phase === 'fall' ? '#b9b9c9'
      : flat ? mix('#b9b9c9', '#ffd83d', game.level / 3) : '#ffd83d';
    pipBody.draw(ctx, sx(p.x), sy(p.y), { fill: colour, mood: mood, look: clampDir(p.vx / 150), leaves: game.springs.length, bloom: game.phase === 'win' });
  }

  function wrap(text, max) {
    var out = [''];
    text.split(' ').forEach(function (w) {
      var cur = out[out.length - 1];
      if ((cur + ' ' + w).trim().length > max && cur) out.push(w); else out[out.length - 1] = (cur + ' ' + w).trim();
    });
    return out;
  }

  function drawHud() {
    // Small screens show each game pixel at about one screen pixel, so use the big lettering there.
    var W = view.W, H = view.H, s = W >= 480 || canvas.clientWidth < W * 1.5 ? 2 : 1, i;
    var info = core.chapterInfo(game);
    px.draw(ctx, info.name, 8, 8, { scale: s, color: '#fff', shadow: '#1d1433' });
    px.draw(ctx, game.chapter < 3 ? info.theme + ' RESILIENCE' : info.theme, 8, 8 + 9 * s, { color: '#fff3a0', shadow: '#1d1433' });

    px.draw(ctx, game.allies.length ? 'IN YOUR CORNER' : 'NO BACKUP YET', W - 12, 8, { align: 'right', color: '#fff', shadow: '#1d1433' });
    game.allies.forEach(function (name, k) {
      px.sprite(ctx, 'heart', W - 22 - px.width(name), 18 + k * 10, 1);
      px.draw(ctx, name, W - 12, 19 + k * 10, { align: 'right', color: '#bfe4ff', shadow: '#1d1433' });
    });

    var top = H * 0.3, len = H * 0.5;                        // height, with a mark at each hit
    rect(W - 7, top, 3, len, 'rgba(29,20,51,.45)');
    var frac = Math.max(0, Math.min(1, game.pip.y / core.SUMMIT_Y));
    rect(W - 7, top + len * (1 - frac), 3, len * frac, '#9be27a');
    for (i = 0; i <= Math.min(2, game.chapter); i++)
      if (i < game.chapter || game.phase !== 'climb') rect(W - 10, top + len * (1 - core.peakY(i) / core.SUMMIT_Y), 9, 2, '#e2495b');
    px.sprite(ctx, 'flower', W - 13, top - 11, 1);

    if (mode === 'play' && choosing()) {
      var help = game.phase === 'help', got = help ? game.jay : game.level;
      var bw = 76, gap = 4, x0 = Math.round(W / 2 - (bw * 3 + gap * 2) / 2), y = Math.max(46, Math.round(H * 0.16));
      px.draw(ctx, help ? 'WHAT WOULD HELP JAY UP?' : 'WHAT GETS YOU BACK UP?', W / 2, y, { scale: s, align: 'center', color: '#fff', shadow: '#1d1433' });
      var tags = game.chosen.filter(function (c) { return c.chapter === game.chapter; }).map(function (c) { return c.tag; });
      if (!help && tags.length < got) tags.unshift('FRIEND');
      for (i = 0; i < 3; i++) {
        var bx = x0 + i * (bw + gap), by = y + 9 * s + 4;
        rect(bx, by, bw, 14, '#1d1433'); rect(bx + 1, by + 1, bw - 2, 12, i < got ? '#9be27a' : '#4a3f6b');
        if (tags[i]) px.draw(ctx, tags[i], bx + bw / 2, by + 4, { align: 'center', color: '#14401f' });
      }
      if (oneButton && !bot) px.draw(ctx, 'PRESS WHEN YOUR PICK IS LIT', W / 2, y + 9 * s + 24, { align: 'center', color: '#fff3a0', shadow: '#1d1433' });
    }

    if (banner && mode === 'play') {
      var a = Math.min(1, banner.t * 2.5), by2 = Math.round(H * (choosing() ? 0.36 : 0.27));
      var subs = wrap(banner.sub, Math.floor((W - 16) / (6 * s)));
      var ts = px.width(banner.title, 2) + 12 > W ? 1 : 2;
      ctx.globalAlpha = a;
      rect(0, by2, W, 24 + subs.length * (9 * s + 1), 'rgba(29,20,51,.78)');
      px.draw(ctx, banner.title, W / 2, by2 + 5, { scale: ts, align: 'center', color: '#fff3a0' });
      subs.forEach(function (l, k) { px.draw(ctx, l, W / 2, by2 + 23 + k * (9 * s + 1), { scale: s, align: 'center' }); });
      ctx.globalAlpha = 1;
    }
    if (shout && mode === 'play') {
      var ss = px.width(shout.text, 3) + 16 > W ? 2 : 3;
      px.draw(ctx, shout.text, W / 2, H * 0.62, { scale: ss, align: 'center', color: '#fff3a0', shadow: '#1d1433' });
    }
    if (caption && mode === 'play') {
      var cs = s;
      var lines = wrap(caption.text, Math.floor((W - 24) / (6 * cs)));
      var lh = 9 * cs + 2;
      var wide = Math.max.apply(null, lines.map(function (l) { return px.width(l, cs); })) + 14;
      var cy = H - 6 - lines.length * lh - 4;
      rect(W / 2 - wide / 2, cy, wide, lines.length * lh + 6, '#1d1433');
      rect(W / 2 - wide / 2 + 2, cy + 2, wide - 4, lines.length * lh + 2, '#fff6e0');
      lines.forEach(function (l, k) { px.draw(ctx, l, W / 2, cy + 5 + k * lh, { scale: cs, align: 'center', color: '#1d1433' }); });
    }
    if (bot && mode === 'play' && !choosing()) px.draw(ctx, 'WATCHING - PRESS AN ARROW TO PLAY', W / 2, H * 0.14, { align: 'center', color: '#fff', shadow: '#1d1433' });
  }

  function render() {
    var W = view.W, H = view.H;
    ctx.save();
    if (shake > 0) ctx.translate((Math.random() - 0.5) * shake | 0, (Math.random() - 0.5) * shake | 0);
    drawBackground();
    drawWorld();
    if (grey > 0.02) {                                       // the colour drains out, and comes back with support
      ctx.globalCompositeOperation = 'saturation';
      ctx.globalAlpha = grey; rect(0, 0, W, H, '#808080');
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = grey * 0.3; rect(0, 0, W, H, '#1d1433');
      ctx.globalAlpha = 1;
    }
    drawWeather();
    drawFallMarks();
    drawCards();
    parts.forEach(function (p) { rect(sx(p.x), sy(p.y), p.s, p.s, p.color); });
    drawJay();
    drawPip();
    pops.forEach(function (p) {
      var sc = px.width(p.text, p.scale) + 8 > W ? 1 : p.scale, half = px.width(p.text, sc) / 2 + 2;
      px.draw(ctx, p.text, Math.max(half, Math.min(W - half, sx(p.x))), sy(p.y), { scale: sc, align: 'center', color: p.color, shadow: '#1d1433' });
    });
    ctx.restore();
    if (flash > 0) { ctx.globalAlpha = Math.min(0.75, flash); rect(0, 0, W, H, '#fff'); ctx.globalAlpha = 1; }
    if (mode !== 'title' && mode !== 'how') drawHud();
  }

  function resize() {
    var w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
    var aspect = w > 20 && h > 20 ? w / h : 16 / 9;          // a hidden slide has no size yet
    var H = 320, W = Math.round(H * aspect);
    if (W < C.W + 8) { W = C.W + 8; H = Math.round(W / aspect); }
    view.W = canvas.width = W; view.H = canvas.height = H;
    view.ox = Math.round((W - C.W) / 2);
    ctx.imageSmoothingEnabled = false;
  }
  addEventListener('resize', resize);

  var last = 0, acc = 0;
  function frame(now) {
    requestAnimationFrame(frame);        // first, so one bad frame can never freeze a live demo
    acc += Math.min(0.1, (now - last) / 1000 || 0);
    last = now;
    while (acc >= 1 / 60) { update(1 / 60); acc -= 1 / 60; }
    render();
  }

  resize();
  newGame();
  titleScreen();
  if (params.has('demo')) start(true);
  requestAnimationFrame(frame);

  // Small handle for testing from the console.
  window.SBGame = {
    get game() { return game; }, get mode() { return mode; },
    start: start, step: function (seconds) { for (var i = 0; i < seconds * 60; i++) update(1 / 60); render(); }
  };
})();
