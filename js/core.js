/* SPRINGBACK core: the story, the rules and the physics. No drawing.
   It never touches the page, so the same code runs in the browser and in the
   headless tests (tests/run.js), where a bot plays the whole game.

   Every chapter has the same shape, because resilience does:
     climb  ->  HIT (you cannot dodge it)  ->  the low (you are flat)
     ->  choose what builds you back up  ->  launch HIGHER than before. */
(function (root) {
  'use strict';
  var SB = root.SB = root.SB || {};

  var C = {
    W: 360, G: 900, V0: 430, SPEED: 210, ACCEL: 1500, PERFECT: 0.16,
    CHAPTER: 450,            // each chapter ends this much higher than it began
    PEAK: 350,               // where you are when life hits
    STEP: 70,
    CARD_W: 140, CARD_H: 48, CARD_X: [82, 278],
    LOW_V: [190, 260, 340],  // how high you can bounce with 0, 1, 2 supports
    HELP_V: 300,
    NEED: 3                  // supports needed to spring back
  };

  // yes / no are what the game says after the choice.
  var FRIEND = { tag: 'FRIEND', good: ['TEXT A', 'FRIEND'], bad: ['SAY', '"I\'M FINE"'],
    yes: 'SAYING IT OUT LOUD MAKES IT LIGHTER', no: 'HIDING IT KEEPS IT HEAVY' };

  var CHAPTERS = [
    { name: 'THE TRYOUT', theme: 'PERSONAL', goal: 'TRYOUT DAY', before: 'YOU PRACTICED ALL MONTH.',
      hit: ['THE LIST IS UP.', "YOU'RE NOT ON IT."], ally: 'SAM', allyIs: 'YOUR FRIEND',
      back: 'YOU CAME BACK WITH A PLAN', steps: [
        FRIEND,
        { tag: 'REST', good: ['GET SOME', 'SLEEP'], bad: ['SCROLL', 'TILL 3 AM'],
          yes: 'A RESTED BRAIN BOUNCES BETTER', no: 'NOW YOU FEEL EVEN FLATTER' },
        { tag: 'PLAN', good: ['ASK WHAT TO', 'WORK ON'], bad: ['QUIT FOR', 'GOOD'],
          yes: 'NOW THE NEXT TRY HAS A PLAN', no: 'QUITTING FEELS SAFE. YOU STAY DOWN.' }
      ] },
    { name: 'THE FLOOD', theme: 'COMMUNITY', goal: 'HOME', before: 'YOUR STREET FEELS SAFE.',
      hit: ['A STORM FLOODS', 'YOUR STREET.'], ally: 'ROSA', allyIs: 'YOUR NEIGHBOR',
      back: 'YOUR BLOCK IS STRONGER THAN BEFORE', steps: [
        FRIEND,
        { tag: 'CALM', good: ['TAKE ONE', 'SLOW BREATH'], bad: ['PANIC AND', 'RUSH IN'], breathe: true,
          yes: 'A CALM HEAD SEES THE NEXT STEP', no: 'RUSHING MADE IT WORSE' },
        { tag: 'NEIGHBOR', good: ['KNOCK NEXT', 'DOOR'], bad: ['DO IT ALL', 'ALONE'],
          yes: 'SHARED, THE JOB GETS SMALLER', no: "ONE PERSON CAN'T LIFT IT ALL" }
      ] },
    { name: 'THE FIRE', theme: 'NATURE + FOOD', goal: 'HARVEST', before: 'THE GARDEN FEEDS YOUR BLOCK.',
      hit: ['A FIRE TAKES', 'THE GARDEN.'], ally: 'MR. LEE', allyIs: 'A VOLUNTEER',
      back: 'THE GARDEN GREW BACK RICHER', steps: [
        FRIEND,
        { tag: 'VARIETY', good: ['PLANT MANY', 'KINDS'], bad: ['PLANT ONE', 'BIG CROP'],
          yes: 'VARIETY SURVIVES THE NEXT SHOCK', no: 'ONE PEST COULD TAKE IT ALL' },
        { tag: 'CARE', good: ['CARE FOR', 'THE SOIL'], bad: ['PAVE IT', 'OVER'],
          yes: 'NATURE BOUNCES BACK WHEN WE HELP', no: 'NOTHING GROWS THROUGH CONCRETE' }
      ] }
  ];

  // The last chapter turns it around: you boost someone else.
  var FINALE = { name: 'YOUR TURN', theme: 'HELPING SOMEONE', before: 'NOW JAY IS THE ONE WHO IS FLAT.', steps: [
    { tag: 'LISTEN', good: ['LISTEN', 'FIRST'], bad: ['SAY "GET', 'OVER IT"'],
      yes: 'FEELING HEARD IS A LIFT', no: 'THAT PUSHED JAY FLATTER' },
    { tag: 'STAY', good: ['SIT WITH', 'JAY'], bad: ['FIX IT ALL', 'FOR JAY'],
      yes: "YOU DON'T NEED PERFECT WORDS", no: 'JAY NEEDS A BOOST, NOT A TAKEOVER' },
    { tag: 'HELP', good: ['FIND HELP', 'TOGETHER'], bad: ['PROMISE TO', 'TELL NO ONE'],
      yes: 'A TRUSTED ADULT CAN HELP', no: 'SOME THINGS ARE TOO BIG TO HIDE' }
  ] };

  var PLAN = {
    talk: ['A FRIEND', 'SOMEONE AT HOME', 'A TEACHER OR COACH', 'A COUNSELOR'],
    calm: ['SLOW BREATHING', 'A WALK OUTSIDE', 'MUSIC', 'SLEEP'],
    step: ['ASK FOR HELP', 'TRY ONE MORE TIME', 'WRITE IT DOWN', 'HELP SOMEONE']
  };

  function rng(seed) {                       // mulberry32: same seed, same world
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function base(c) { return c * C.CHAPTER; }
  function peakY(c) { return base(c) + C.PEAK; }
  var HELP_Y = base(3) + 66;                 // the ledge above Jay
  var SUMMIT_Y = base(3) + C.CHAPTER;

  function createGame(opts) {
    opts = opts || {};
    var r = rng(opts.seed == null ? 2027 : opts.seed);
    var ledges = [], sides = [], c, i, x;
    for (c = 0; c < 3; c++) {
      ledges.push([]);
      x = 180;
      for (i = 1; i <= 4; i++) {
        var step = (55 + r() * 55) * (r() < 0.5 ? -1 : 1);
        if (x + step < 60 || x + step > 300) step = -step;
        x += step;
        ledges[c].push({ x: x, y: base(c) + i * C.STEP, w: 84 });
      }
      ledges[c].push({ x: x < 180 ? x + 70 : x - 70, y: peakY(c), w: 110, peak: true });
    }
    for (c = 0; c < 4; c++) sides.push([0, 1, 2].map(function () { return r() < 0.5 ? 0 : 1; }));

    var g = {
      phase: 'climb', chapter: 0, t: 0, events: [],
      pip: { x: 180, y: 0, vx: 0, vy: C.V0 },
      ledges: ledges, sides: sides,
      allies: [], springs: [], chosen: [], stumbles: 0,
      level: C.NEED, step: 0, jay: 0, removed: [false, false],
      cardsAt: 0, recenter: 0, needRelease: false, finale: false, rose: false,
      lastPress: -9, held: false
    };
    if (opts.friend) g.allies.push('A FRIEND');   // a shared Bounce Plan cushions your first fall
    return g;
  }

  function emit(g, type, data) {
    var e = data || {};
    e.type = type;
    g.events.push(e);
  }

  function chapterInfo(g) { return g.chapter < 3 ? CHAPTERS[g.chapter] : FINALE; }
  function cushion(g) { return Math.min(90, g.allies.length * 45); }
  function lowY(g) { return base(g.chapter) + cushion(g); }
  function floorY(g) { return g.phase === 'low' ? lowY(g) : g.phase === 'help' ? HELP_Y : base(g.chapter); }

  /* The two choices on screen right now (or none). */
  function cards(g) {
    if ((g.phase !== 'low' && g.phase !== 'help') || g.t < g.cardsAt) return [];
    var info = chapterInfo(g), s = info.steps[g.step];
    if (!s) return [];
    var goodSide = g.sides[g.chapter][g.step], out = [];
    for (var side = 0; side < 2; side++) {
      if (g.removed[side]) continue;
      var good = side === goodSide;
      out.push({ side: side, good: good, lines: good ? s.good : s.bad,
        x: C.CARD_X[side], y: floorY(g), w: C.CARD_W, h: C.CARD_H });
    }
    return out;
  }

  function pick(g, side) {
    var info = chapterInfo(g), s = info.steps[g.step];
    var good = side === g.sides[g.chapter][g.step];
    g.recenter = 0.45;
    g.needRelease = true;
    g.cardsAt = g.t + 0.9;
    if (!good) {
      g.stumbles++;
      g.removed[side] = true;                // gentle: it goes away, you try again
      emit(g, 'pick', { good: false, step: s, side: side });
      return;
    }
    g.chosen.push({ chapter: g.chapter, tag: s.tag });
    g.removed = [false, false];
    g.step++;
    if (g.phase === 'help') g.jay++; else g.level++;
    emit(g, 'pick', { good: true, step: s, side: side });
    if (g.phase === 'help' ? g.jay >= C.NEED : g.level >= C.NEED) launch(g);
  }

  /* Spring back: aim the take-off so you clear the next floor, which is always
     higher than the place you fell from. */
  function launch(g) {
    g.finale = g.phase === 'help';
    var target = g.finale ? SUMMIT_Y : g.chapter === 2 ? HELP_Y : base(g.chapter + 1);
    if (!g.finale) g.springs.push({ x: g.pip.x, y: lowY(g) });
    g.phase = 'launch';
    g.target = target;
    g.rose = false;
    g.pip.vy = Math.sqrt(2 * C.G * (target + 90 - g.pip.y));
    emit(g, g.finale ? 'together' : 'launch');
  }

  function hit(g) {
    g.phase = 'hit';
    g.pip.vx = 0; g.pip.vy = 0;
    emit(g, 'hit', { chapter: g.chapter });
  }

  /* Presenter shortcut: bring the hit on without climbing all the way. */
  function hitNow(g) {
    if (g.phase !== 'climb') return;
    g.pip.y = peakY(g.chapter);
    hit(g);
  }

  /* The player has read the bad news: down you go. */
  function knock(g) {
    if (g.phase !== 'hit') return;
    g.phase = 'fall';
    g.pip.vy = 60;
    emit(g, 'knock');
  }

  function arriveLow(g) {
    var friendHere = g.allies.length > 0;    // someone you already have counts
    g.phase = 'low';
    g.level = friendHere ? 1 : 0;
    g.step = friendHere ? 1 : 0;
    g.removed = [false, false];
    g.cardsAt = g.t + 1.1;
    g.recenter = 0.6;
    g.needRelease = true;
    emit(g, 'splat', { ally: friendHere ? g.allies[g.allies.length - 1] : null, cushion: cushion(g) });
  }

  function land(g) {
    var pip = g.pip;
    if (g.finale) { g.phase = 'win'; emit(g, 'win'); return; }
    var done = g.chapter, ally = CHAPTERS[done].ally;
    g.allies.push(ally);
    g.lastLedge = null;
    g.chapter++;
    g.level = C.NEED;
    g.recenter = 0;
    if (g.chapter === 3) {
      g.phase = 'help'; g.step = 0; g.jay = 0; g.removed = [false, false];
      g.cardsAt = g.t + 1.3; g.needRelease = true; g.recenter = 0.8;
      pip.vy = C.HELP_V;
    } else {
      g.phase = 'climb';
      pip.vy = C.V0;
    }
    emit(g, 'bounced', { done: done, ally: ally });
  }

  function steer(g, dt, dir) {
    var pip = g.pip;
    var dv = Math.max(-1, Math.min(1, dir)) * C.SPEED - pip.vx;
    pip.vx += Math.max(-C.ACCEL * dt, Math.min(C.ACCEL * dt, dv));
    pip.x += pip.vx * dt;
    if (pip.x < 14) { pip.x = 14; pip.vx = 0; }
    if (pip.x > C.W - 14) { pip.x = C.W - 14; pip.vx = 0; }
  }

  function step(g, dt, input) {
    if (g.phase === 'hit' || g.phase === 'win') return;
    input = input || {};
    var pip = g.pip, i;
    g.t += dt;

    var held = !!input.squish;
    if (held && !g.held) g.lastPress = g.t;
    g.held = held;
    var dir = input.dir || 0;

    if (g.phase === 'low' || g.phase === 'help') {
      // After a pick, drift back to the middle; a key still held down must not pick again.
      if (g.needRelease && !dir) g.needRelease = false;
      if (g.recenter > 0) { g.recenter -= dt; dir = (180 - pip.x) / 24; }
      else if (g.needRelease) dir = (180 - pip.x) / 24;
    }
    if (g.phase === 'fall' || g.phase === 'launch') dir = (180 - pip.x) / 40;
    steer(g, dt, dir);

    var prevY = pip.y;
    pip.vy = Math.max(-560, pip.vy - C.G * dt);
    pip.y += pip.vy * dt;

    if (g.phase === 'fall') {
      if (pip.y <= lowY(g)) { pip.y = lowY(g); arriveLow(g); pip.vy = C.LOW_V[g.level]; }
      return;
    }
    if (g.phase === 'launch') {
      var before = g.finale ? HELP_Y + 200 : peakY(g.chapter);
      if (!g.rose && pip.y > before) { g.rose = true; emit(g, 'higher'); }
      if (pip.vy < 0 && pip.y <= g.target) { pip.y = g.target; land(g); }
      return;
    }
    if (g.phase === 'low' || g.phase === 'help') {
      var f = floorY(g);
      if (pip.y <= f && pip.vy < 0) {
        pip.y = f;
        var impact = -pip.vy;
        pip.vy = g.phase === 'help' ? C.HELP_V : C.LOW_V[Math.min(2, g.level)];
        emit(g, 'land', { q: 'none', impact: impact });
      }
      var list = cards(g);
      for (i = 0; i < list.length; i++) {
        var card = list[i];
        if (Math.abs(pip.x - card.x) <= card.w / 2 + 4 && pip.y <= card.y + card.h) { pick(g, card.side); break; }
      }
      return;
    }

    // climbing
    var ledges = g.ledges[g.chapter];
    var on = null;
    if (pip.vy < 0) {
      for (i = 0; i < ledges.length; i++) {
        var l = ledges[i];
        if (prevY >= l.y && pip.y <= l.y && Math.abs(pip.x - l.x) <= l.w / 2 + 10) { on = l; break; }
      }
      if (!on && pip.y <= base(g.chapter)) on = { y: base(g.chapter) };
    }
    if (on && on.peak) { pip.y = on.y; hit(g); return; }
    // Flying over the goal counts too: the hit finds you at your highest.
    if (pip.y >= peakY(g.chapter) && pip.vy <= 0) { hit(g); return; }
    if (on) {
      var since = g.t - g.lastPress;
      var q = since <= C.PERFECT ? 'perfect' : (held && since <= 0.45 ? 'held' : 'none');
      var impactV = -pip.vy;
      pip.y = on.y;
      g.lastLedge = on.y;
      pip.vy = C.V0 * (q === 'perfect' ? 1.22 : q === 'held' ? 1.08 : 1);
      emit(g, 'land', { q: q, impact: impactV });
    }
  }

  /* Skip to a chapter (3 = the finale), with the friends you would have by then. */
  function jumpTo(g, c) {
    var friend = g.allies.indexOf('A FRIEND') >= 0;
    g.allies = friend ? ['A FRIEND'] : [];
    for (var i = 0; i < c; i++) g.allies.push(CHAPTERS[i].ally);
    g.chapter = c; g.level = C.NEED; g.step = 0; g.jay = 0; g.removed = [false, false];
    g.finale = false;
    g.lastLedge = null;
    var pip = g.pip;
    pip.x = 180; pip.vx = 0;
    if (c === 3) { g.phase = 'help'; pip.y = HELP_Y; pip.vy = C.HELP_V; g.cardsAt = g.t + 1.3; g.recenter = 0.8; g.needRelease = true; }
    else { g.phase = 'climb'; pip.y = base(c); pip.vy = C.V0; }
    emit(g, 'jump', { chapter: c });
  }

  /* Path-finder for the demo bot, one-button mode and the tests.
     In the low it heads for `choose` ('good' or 'bad'). */
  function pilot(g, choose) {
    var pip = g.pip, aim = 180, squish = false, i;
    if (g.phase === 'climb') {
      var ledges = g.ledges[g.chapter];
      // Aim above the last ledge actually landed on; if we dropped past it, start over.
      var from = g.lastLedge == null || pip.y < g.lastLedge - 4 ? base(g.chapter) : g.lastLedge;
      for (i = 0; i < ledges.length; i++) if (ledges[i].y > from + 1) { aim = ledges[i].x; break; }
      if (pip.vy < 0) {
        var under = base(g.chapter);
        for (i = 0; i < ledges.length; i++) {
          var l = ledges[i];
          if (l.y <= pip.y && l.y > under && Math.abs(pip.x - l.x) <= l.w / 2 + 10) under = l.y;
        }
        squish = (pip.y - under) / -pip.vy < 0.11;
      }
    } else if (g.phase === 'low' || g.phase === 'help') {
      if (g.needRelease) return { dir: 0, squish: false };   // let go before choosing again
      var list = cards(g);
      for (i = 0; i < list.length; i++) if (list[i].good === (choose !== 'bad')) aim = list[i].x;
    }
    var dir = (aim - pip.x - pip.vx * 0.07) / 24;
    return { dir: Math.max(-1, Math.min(1, dir)), squish: squish };
  }

  /* "Pass the Bounce": your plan, packed into a short link. No names, no server,
     and no free text, so nothing unkind can be sent. */
  function encodeShare(plan, msg) { return 'p=' + [plan.talk, plan.calm, plan.step].join('.') + '&m=' + (msg | 0); }

  function decodeShare(hash) {
    var m = /(?:^#?|&)p=([0-3])\.([0-3])\.([0-3])(?:&|$)/.exec(hash || '');
    if (!m) return null;
    var mm = /&m=([0-4])/.exec(hash);
    return { plan: { talk: +m[1], calm: +m[2], step: +m[3] }, msg: mm ? +mm[1] : 0 };
  }

  SB.core = {
    C: C, CHAPTERS: CHAPTERS, FINALE: FINALE, PLAN: PLAN, HELP_Y: HELP_Y, SUMMIT_Y: SUMMIT_Y,
    rng: rng, base: base, peakY: peakY, lowY: lowY, floorY: floorY, cushion: cushion, chapterInfo: chapterInfo,
    createGame: createGame, cards: cards, step: step, knock: knock, hitNow: hitNow, jumpTo: jumpTo, pilot: pilot,
    encodeShare: encodeShare, decodeShare: decodeShare
  };
})(typeof window !== 'undefined' ? window : this);
