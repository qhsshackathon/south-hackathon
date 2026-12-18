/* Headless playtests. No installs needed on a Mac:
     /System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc tests/run.js
   With Node:  node tests/run.js                                            */
var isNode = typeof require === 'function' && typeof process !== 'undefined';
var out = isNode ? console.log : print;
if (isNode) {
  globalThis.window = globalThis;
  require('../js/core.js');
} else {
  load('js/core.js');
}
var core = (isNode ? globalThis : this).SB.core;

var DT = 1 / 60, failures = 0;
function check(name, ok, detail) {
  if (!ok) failures++;
  out((ok ? 'PASS ' : 'FAIL ') + name + (detail ? '  (' + detail + ')' : ''));
}

/* Play until `until(g)` or the game ends. opts: noSquish, wrongFirst, friend. */
function play(seed, opts, until) {
  opts = opts || {};
  var g = core.createGame({ seed: seed, friend: opts.friend });
  var r = { g: g, time: 0, hits: [], lows: [], launches: 0, higher: 0 };
  var rand = core.rng(seed * 31 + 7), choose = 'good', step = -1;
  while (g.phase !== 'win' && r.time < 600 && !(until && until(g))) {
    if (g.phase === 'hit') core.knock(g);
    var key = g.chapter + ':' + g.step + ':' + g.removed.join();
    if (key !== step) {
      step = key;
      var fresh = !g.removed[0] && !g.removed[1];    // once a bad card is gone, only the good one is left
      choose = fresh && (opts.wrongFirst || (opts.random && rand() < 0.5)) ? 'bad' : 'good';
    }
    var input = core.pilot(g, choose);
    if (opts.noSquish) input.squish = false;
    core.step(g, DT, input);
    g.events.forEach(function (e) {
      if (e.type === 'hit') r.hits.push(e.chapter);
      if (e.type === 'splat') r.lows.push({ chapter: g.chapter, level: g.level, floor: core.lowY(g) - core.base(g.chapter) });
      if (e.type === 'launch') r.launches++;
      if (e.type === 'higher') r.higher++;
    });
    g.events.length = 0;
    r.time += DT;
  }
  return r;
}

var SEEDS = 200;
[['always choosing well', {}], ['never squishing (accessibility)', { noSquish: true }],
 ['trying the unhelpful choice first every time', { wrongFirst: true }], ['choosing at random', { random: true }]
].forEach(function (run) {
  var won = 0, hit = 0, total = 0, worst = 0;
  for (var s = 1; s <= SEEDS; s++) {
    var r = play(s, run[1]);
    if (r.g.phase === 'win') won++;
    if (r.hits.join() === '0,1,2') hit++;
    total += r.time; worst = Math.max(worst, r.time);
  }
  check('bot finishes, ' + run[0], won === SEEDS, won + '/' + SEEDS + ', avg ' + (total / SEEDS).toFixed(0) + 's, slowest ' + worst.toFixed(0) + 's');
  check('  and every player gets knocked down 3 times', hit === SEEDS, hit + '/' + SEEDS);
});

var all = play(2027);
check('every setback ends higher than before', all.launches === 3 && all.higher === 4, all.launches + ' launches, ' + all.higher + ' "higher than before"');
check('the first hit leaves you with nothing', all.lows[0].level === 0 && all.lows[0].floor === 0);
check('later hits are cushioned by friends you made', all.lows[1].level === 1 && all.lows[1].floor > 0 && all.lows[2].floor > all.lows[1].floor,
  'fall stops ' + all.lows.map(function (l) { return l.floor; }).join(', ') + ' above the bottom');
check('all seven supports and three for Jay are recorded', all.g.chosen.length === 10, all.g.chosen.map(function (c) { return c.tag; }).join(' '));
check('the summit is above everything', all.g.pip.y === core.SUMMIT_Y);

// Doing nothing in the low keeps you flat: bouncing back takes a choice.
var idle = play(2027, {}, function (g) { return g.phase === 'low'; });
var top = 0;
for (var i = 0; i < 1200; i++) { core.step(idle.g, DT, {}); top = Math.max(top, idle.g.pip.y - core.lowY(idle.g)); }
check('you cannot bounce out without choosing', idle.g.phase === 'low' && top < 30, 'best bounce ' + top.toFixed(0) + ' of ' + core.C.PEAK);

// Each good choice bounces you visibly higher.
var apex = core.C.LOW_V.map(function (v) { return Math.round(v * v / (2 * core.C.G)); });
check('each support raises your bounce', apex[0] < apex[1] && apex[1] < apex[2], apex.join(' -> '));

// A wrong choice never raises you and never ends the game.
var w = play(2027, {}, function (g) { return g.phase === 'low' && core.cards(g).length; }).g;
var bad = core.cards(w).filter(function (c) { return !c.good; })[0];
for (i = 0; i < 300 && w.stumbles === 0; i++) core.step(w, DT, core.pilot(w, 'bad'));
check('an unhelpful choice costs nothing but the choice', w.stumbles === 1 && w.level === 0 && w.phase === 'low' && w.removed[bad.side]);
for (i = 0; i < 30; i++) core.step(w, DT, { dir: bad.side ? -1 : 1 });
check('a key still held down cannot choose for you', w.level === 0 && w.step === 0);

// Pass the Bounce.
var code = core.encodeShare({ talk: 2, calm: 0, step: 3 }, 4), back = core.decodeShare('#' + code);
check('share link round trip', back.plan.talk === 2 && back.plan.step === 3 && back.msg === 4, code);
check('tampered share link is ignored', core.decodeShare('#p=9.9.9&m=1') === null && core.decodeShare('#p=<script>') === null);
var f = play(2027, { friend: true }, function (g) { return g.phase === 'low'; }).g;
check("a friend's plan cushions your very first fall", f.level === 1 && core.lowY(f) > 0);

var j = core.createGame({ seed: 2027 });
core.jumpTo(j, 3);
check('presenter can skip to the finale', j.phase === 'help' && j.allies.length === 3);

out('\n' + (failures ? failures + ' FAILED' : 'All tests passed'));
if (failures) { if (isNode) process.exit(1); else throw new Error('tests failed'); }
