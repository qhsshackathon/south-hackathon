/* Our own 5x7 pixel font and pixel sprites: no web fonts, no image files,
   so everything looks the same offline. */
(function (root) {
  'use strict';
  var SB = root.SB = root.SB || {};

  var G = {
    A: [14,17,17,31,17,17,17], B: [30,17,17,30,17,17,30], C: [14,17,16,16,16,17,14],
    D: [30,17,17,17,17,17,30], E: [31,16,16,30,16,16,31], F: [31,16,16,30,16,16,16],
    G: [14,17,16,23,17,17,15], H: [17,17,17,31,17,17,17], I: [14,4,4,4,4,4,14],
    J: [7,2,2,2,2,18,12], K: [17,18,20,24,20,18,17], L: [16,16,16,16,16,16,31],
    M: [17,27,21,21,17,17,17], N: [17,25,21,19,17,17,17], O: [14,17,17,17,17,17,14],
    P: [30,17,17,30,16,16,16], Q: [14,17,17,17,21,18,13], R: [30,17,17,30,20,18,17],
    S: [15,16,16,14,1,1,30], T: [31,4,4,4,4,4,4], U: [17,17,17,17,17,17,14],
    V: [17,17,17,17,17,10,4], W: [17,17,17,21,21,21,10], X: [17,17,10,4,10,17,17],
    Y: [17,17,10,4,4,4,4], Z: [31,1,2,4,8,16,31],
    '0': [14,17,19,21,25,17,14], '1': [4,12,4,4,4,4,14], '2': [14,17,1,2,4,8,31],
    '3': [31,2,4,2,1,17,14], '4': [2,6,10,18,31,2,2], '5': [31,16,30,1,1,17,14],
    '6': [6,8,16,30,17,17,14], '7': [31,1,2,4,8,8,8], '8': [14,17,17,14,17,17,14],
    '9': [14,17,17,15,1,2,12],
    '.': [0,0,0,0,0,12,12], ',': [0,0,0,0,12,4,8], '!': [4,4,4,4,4,0,4],
    '?': [14,17,1,2,4,0,4], "'": [12,4,8,0,0,0,0], '"': [10,10,10,0,0,0,0],
    '-': [0,0,0,31,0,0,0], '+': [0,4,4,31,4,4,0], ':': [0,12,12,0,12,12,0],
    '/': [0,1,2,4,8,16,0], '(': [2,4,8,8,8,4,2], ')': [8,4,2,2,2,4,8],
    '>': [8,4,2,1,2,4,8], '<': [2,4,8,16,8,4,2], '=': [0,0,31,0,31,0,0],
    '%': [24,25,2,4,8,19,3], '&': [12,18,20,8,21,18,13], '#': [10,10,31,10,31,10,10],
    '_': [0,0,0,0,0,0,31], '*': [0,4,21,14,21,4,0], '♥': [0,10,31,31,14,4,0],
    ' ': [0,0,0,0,0,0,0]
  };

  function clean(s) { return String(s).toUpperCase().replace(/[’‘]/g, "'").replace(/[“”]/g, '"'); }
  function width(text, scale) { return Math.max(0, clean(text).length * 6 - 1) * (scale || 1); }

  function cells(text, fn) {
    text = clean(text);
    for (var i = 0; i < text.length; i++) {
      var g = G[text[i]] || G['?'];
      for (var y = 0; y < 7; y++)
        for (var x = 0; x < 5; x++)
          if (g[y] & (16 >> x)) fn(i * 6 + x, y);
    }
  }

  function draw(ctx, text, x, y, o) {
    o = o || {};
    var s = o.scale || 1, w = width(text, s);
    if (o.align === 'center') x -= w / 2;
    if (o.align === 'right') x -= w;
    x = Math.round(x); y = Math.round(y);
    if (o.shadow) {
      ctx.fillStyle = o.shadow;
      cells(text, function (cx, cy) { ctx.fillRect(x + cx * s + s, y + cy * s + s, s, s); });
    }
    ctx.fillStyle = o.color || '#fff';
    cells(text, function (cx, cy) { ctx.fillRect(x + cx * s, y + cy * s, s, s); });
  }

  // Headline as inline SVG, for HTML screens and slides.
  function svg(text, o) {
    o = o || {};
    var w = width(text), d = '';
    cells(text, function (x, y) { d += 'M' + x + ' ' + y + 'h1v1h-1z'; });
    var shadow = o.shadow ? '<path transform="translate(.7 .7)" fill="' + o.shadow + '" d="' + d + '"/>' : '';
    return '<svg class="px" viewBox="0 0 ' + (w + 1) + ' 8" aria-hidden="true" shape-rendering="crispEdges">' +
      shadow + '<path fill="' + (o.color || 'currentColor') + '" d="' + d + '"/></svg>';
  }

  // Turn every [data-px] element into pixel lettering (text stays for screen readers).
  function headings(scope) {
    (scope || document).querySelectorAll('[data-px]').forEach(function (el) {
      var lines = (el.getAttribute('data-px') || el.textContent).split('|');
      var size = el.getAttribute('data-size') || '2em';
      el.setAttribute('aria-label', lines.join(' '));
      var longest = Math.max.apply(null, lines.map(function (l) { return width(l) + 1; }));
      el.innerHTML = lines.map(function (l) {
        return '<span class="pxline" style="height:' + size + '">' +
          svg(l, { shadow: el.getAttribute('data-shadow') }) + '</span>';
      }).join('');
      el.style.setProperty('--longest', longest);
    });
  }

  // Sprites: each string is a row, each letter a colour.
  var PAL = {
    k: '#1d1433', w: '#ffffff', y: '#ffd83d', o: '#f08a24', r: '#e2495b', p: '#ff9fce',
    b: '#4a7dff', s: '#bfe4ff', g: '#59b96b', n: '#8a5a3c', t: '#e9c79b', e: '#9aa0ac',
    v: '#7a5cff', d: '#c9861a'
  };
  var SPRITES = {
    duck: ['.......kkk....','......kyyyk...','.....kyyyyyk..','.....kyyykyk..','.....kyyyyyooo','k....kyyyyyk..',
           'kk....kyyyk...','kyk..kyyyyyk..','kyykkyyyyyyyk.','kyyyyyddyyyyk.','kyyyyyyddyyyk.','.kyyyyyyyyyk..','..kkkkkkkkk...'],
    cat: ['..k......k....','..kk....kk....','..knkkkknk....','..knnnnnnk....','..knknnknk....','..knnppnnk....',
          '...knnnnk...k.','...knnnnk...kk','..knnnnnnk...k','..knnnnnnkk..k','..knnnnnnnnkkk','..kwk..kwk....','..kkk..kkk....'],
    shroom: ['.....kkkk.....','...kkrrrrkk...','..krrwwrrrrk..','.krrrwwrrwwrk.','.krwrrrrrwwrk.','krrrrrrwrrrrrk',
             'kkkkkkkkkkkkkk','....kwwwwk....','...kwwwwwwk...','..kwkwwwwkwk..','....kwwwwk....','....kwkkwk....','....kk..kk....'],
    ghost: ['.....kkkk.....','...kkwwwwkk...','..kwwwwwwwwk..','..kwwkwwkwwk..','.kwwwkwwkwwwk.','.kwwwwwwwwwwk.',
            '.kwwwwppwwwwk.','kwkwwwwwwwwkwk','kk.kwwwwwwk.kk','...kwwwwwwk...','...kwwwwwwwk..','....kswwwwwwk.','.....kkkkkkkk.'],
    star: ['......k......','.....kyk.....','.....kyk.....','....kyyyk....','kkkkyywyykkkk','.kyyywwyyyyk.',
           '..kyyyyyyyk..','...kyyyyyk...','...kyyyyyk...','..kyydkdyyk..','..kydk.kdyk..','.kdk.....kdk.','.kk.......kk.'],
    heart: ['.kk...kk.','krrk.krrk','krwrkrrrk','krrrrrrrk','.krrrrrk.','..krrrk..','...krk...','....k....'],
    spring: ['.kkkkkkkk.','kppppppppk','.kkkkkkkk.','...keek...','..keek....','...keek...','....keek..','...keek...','.kkkkkkkk.','keeeeeeeek','kkkkkkkkkk'],
    neighbor: ['...kkk...','..kttk...','..ktktk..','..kttk...','.kbbbbk..','kbbbbbbk.','ktkbbktk.','..kbbk...','..kk.kk..'],
    carrot: ['....g.g..','.....gg..','....kgk..','...koook.','..kooook.','..koodk..','.koook...','.kok.....','.kk......'],
    corn: ['...kk....','..kyyk...','..kydk...','.gkyyykg.','.gkydykg.','.gkyyykg.','..gkykg..','..ggkgg..','...ggg...'],
    bean: ['...kkk...','..kgggk..','.kgwggk..','.kgggk...','.kggk....','.kgggk...','.kggggk..','..kgggk..','...kkk...'],
    flower: ['...kpk...','..kpppk..','.kkpypkk.','kpppyyppk','.kkpypkk.','..kpppk..','...kgk...','..ggg....','....g....'],
    cloud: ['.........eee..........','.......eewwwee........','......ewwwwwwwe.eee...','...eeewwwwwwwwwewwwe..',
            '..ewwwwwwwwwwwwwwwwwe.','.ewwwwwwwwwwwwwwwwwwwe','ewwwwwwwwwwwwwwwwwwwwe','esswwwwwsswwwwwwsssswe','.eeeeeeeeeeeeeeeeeeee.'],
    folder: ['.kkkk.......','kyyyyk......','kyyyyykkkkk.','kyyyyyyyyyk.','kyddddddddk.','kydyyyyyyyk.','kydyyyyyyyk.','kydyyyyyyyk.','kkkkkkkkkkk.']
  };

  function sprite(ctx, name, x, y, scale, alpha) {
    var rows = SPRITES[name], s = scale || 1;
    if (!rows) return;
    if (alpha != null) ctx.globalAlpha = alpha;
    for (var j = 0; j < rows.length; j++)
      for (var i = 0; i < rows[j].length; i++) {
        var c = PAL[rows[j][i]];
        if (c) { ctx.fillStyle = c; ctx.fillRect(Math.round(x + i * s), Math.round(y + j * s), s, s); }
      }
    if (alpha != null) ctx.globalAlpha = 1;
  }

  function spriteSvg(name) {
    var rows = SPRITES[name], out = '', w = 0;
    if (!rows) return '';
    rows.forEach(function (r, j) {
      w = Math.max(w, r.length);
      for (var i = 0; i < r.length; i++)
        if (PAL[r[i]]) out += '<rect x="' + i + '" y="' + j + '" width="1.02" height="1.02" fill="' + PAL[r[i]] + '"/>';
    });
    return '<svg class="sprite" viewBox="0 0 ' + w + ' ' + rows.length + '" aria-hidden="true" shape-rendering="crispEdges">' + out + '</svg>';
  }

  function sprites(scope) {
    (scope || document).querySelectorAll('[data-sprite]').forEach(function (el) {
      el.innerHTML = spriteSvg(el.getAttribute('data-sprite'));
    });
  }

  SB.pixel = { draw: draw, width: width, svg: svg, headings: headings, sprite: sprite, spriteSvg: spriteSvg, sprites: sprites };
})(typeof window !== 'undefined' ? window : this);
