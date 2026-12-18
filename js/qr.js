/* A small QR encoder (byte mode, versions 1-6, error level L), written for
   this game so "Pass the Bounce" works with no library and no server. */
(function (root) {
  'use strict';
  var SB = root.SB = root.SB || {};

  var DATA = [19, 34, 55, 80, 108, 136], ECC = [7, 10, 15, 20, 26, 18], BLOCKS = [1, 1, 1, 1, 1, 2];
  var EXP = [], LOG = [];
  (function () {
    var x = 1;
    for (var i = 0; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11D; }
  })();
  function mul(a, b) { return a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0; }

  function reedSolomon(data, n) {
    var gen = [1], i, j;
    for (i = 0; i < n; i++) {
      var next = gen.concat(0);
      for (j = 0; j < gen.length; j++) next[j + 1] ^= mul(gen[j], EXP[i]);
      gen = next;
    }
    var rem = new Array(n).fill(0);
    data.forEach(function (b) {
      var f = b ^ rem.shift();
      rem.push(0);
      for (j = 0; j < n; j++) rem[j] ^= mul(gen[j + 1], f);
    });
    return rem;
  }

  function encode(text) {
    var bytes = [];
    unescape(encodeURIComponent(text)).split('').forEach(function (c) { bytes.push(c.charCodeAt(0)); });
    var v = 0;
    while (v < 6 && bytes.length > DATA[v] - 2) v++;
    if (v === 6) return null;

    var bits = [];
    function push(val, len) { for (var i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1); }
    push(4, 4); push(bytes.length, 8);
    bytes.forEach(function (b) { push(b, 8); });
    push(0, Math.min(4, DATA[v] * 8 - bits.length));
    while (bits.length % 8) bits.push(0);
    var cw = [], i, j;
    for (i = 0; i < bits.length; i += 8) cw.push(parseInt(bits.slice(i, i + 8).join(''), 2));
    for (i = 0; cw.length < DATA[v]; i++) cw.push(i % 2 ? 17 : 236);

    var per = DATA[v] / BLOCKS[v], blocks = [], eccs = [], all = [];
    for (i = 0; i < BLOCKS[v]; i++) {
      blocks.push(cw.slice(i * per, (i + 1) * per));
      eccs.push(reedSolomon(blocks[i], ECC[v]));
    }
    for (i = 0; i < per; i++) for (j = 0; j < blocks.length; j++) all.push(blocks[j][i]);
    for (i = 0; i < ECC[v]; i++) for (j = 0; j < blocks.length; j++) all.push(eccs[j][i]);

    var ver = v + 1, size = 17 + 4 * ver, m = [], fixed = [];
    for (i = 0; i < size; i++) { m.push(new Array(size).fill(false)); fixed.push(new Array(size).fill(false)); }
    function set(x, y, dark) { m[y][x] = !!dark; fixed[y][x] = true; }

    for (i = 0; i < size; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
    [[3, 3], [size - 4, 3], [3, size - 4]].forEach(function (c) {
      for (var dy = -4; dy <= 4; dy++) for (var dx = -4; dx <= 4; dx++) {
        var x = c[0] + dx, y = c[1] + dy, d = Math.max(Math.abs(dx), Math.abs(dy));
        if (x >= 0 && y >= 0 && x < size && y < size) set(x, y, d !== 2 && d !== 4);
      }
    });
    if (ver > 1) {
      for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++)
        set(size - 7 + dx, size - 7 + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    }
    // format information: level L (01), mask 0
    var fmt = 8, r = fmt;
    for (i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
    var f = ((fmt << 10) | r) ^ 0x5412;
    function bit(n) { return (f >>> n) & 1; }
    for (i = 0; i <= 5; i++) set(8, i, bit(i));
    set(8, 7, bit(6)); set(8, 8, bit(7)); set(7, 8, bit(8));
    for (i = 9; i < 15; i++) set(14 - i, 8, bit(i));
    for (i = 0; i < 8; i++) set(size - 1 - i, 8, bit(i));
    for (i = 8; i < 15; i++) set(8, size - 15 + i, bit(i));
    set(8, size - 8, true);

    var k = 0;
    for (var right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (var vert = 0; vert < size; vert++) {
        for (j = 0; j < 2; j++) {
          var x = right - j, y = ((right + 1) & 2) === 0 ? size - 1 - vert : vert;
          if (!fixed[y][x] && k < all.length * 8) { m[y][x] = !!((all[k >>> 3] >>> (7 - (k & 7))) & 1); k++; }
        }
      }
    }
    for (var yy = 0; yy < size; yy++) for (var xx = 0; xx < size; xx++)
      if (!fixed[yy][xx] && (xx + yy) % 2 === 0) m[yy][xx] = !m[yy][xx];
    return m;
  }

  function draw(canvas, text, scale) {
    var m = encode(text);
    if (!m) return false;
    var s = scale || 5, q = 4, n = m.length;
    canvas.width = canvas.height = (n + q * 2) * s;
    var c = canvas.getContext('2d');
    c.fillStyle = '#fff'; c.fillRect(0, 0, canvas.width, canvas.height);
    c.fillStyle = '#1d1433';
    for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) if (m[y][x]) c.fillRect((x + q) * s, (y + q) * s, s, s);
    return true;
  }

  SB.qr = { encode: encode, draw: draw };
})(typeof window !== 'undefined' ? window : this);
