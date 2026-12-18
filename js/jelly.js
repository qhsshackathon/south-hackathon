/* A soft body in ~60 lines: a ring of springs around a centre point.
   Each point is pulled back to its resting radius and also tugs its two
   neighbours, so a hit ripples around the body and then springs back. */
(function (root) {
  'use strict';
  var SB = root.SB = root.SB || {};

  function Jelly(n, radius) {
    this.n = n || 20;
    this.r = radius || 12;
    this.d = new Array(this.n).fill(0);   // displacement from rest
    this.u = new Array(this.n).fill(0);   // velocity
    this.squash = 1;                      // height scale
    this.squashV = 0;
  }

  // Hit the body from direction `angle` (radians, 0 = right, PI/2 = down).
  Jelly.prototype.hit = function (angle, strength) {
    for (var i = 0; i < this.n; i++) {
      var a = i / this.n * Math.PI * 2;
      this.u[i] -= strength * Math.cos(a - angle) * Math.abs(Math.cos(a - angle));
    }
    this.squashV -= Math.abs(Math.sin(angle)) * strength / 40;
  };

  Jelly.prototype.step = function (dt, squashTarget, stiffness) {
    var n = this.n, d = this.d, u = this.u, i, mean = 0;
    var k = stiffness || 260;
    dt = Math.min(dt, 1 / 30);
    for (i = 0; i < n; i++) {
      var left = d[(i + n - 1) % n], right = d[(i + 1) % n];
      u[i] += (-k * d[i] - 7 * u[i] + 420 * (left + right - 2 * d[i])) * dt;
    }
    for (i = 0; i < n; i++) { d[i] += u[i] * dt; mean += d[i]; }
    mean /= n;                            // keep the volume: squeeze here, bulge there
    for (i = 0; i < n; i++) d[i] = Math.max(-this.r * 0.45, Math.min(this.r * 0.45, d[i] - mean));
    this.squashV += ((squashTarget || 1) - this.squash) * 320 * dt - this.squashV * 11 * dt;
    this.squash = Math.max(0.35, Math.min(1.6, this.squash + this.squashV * dt));
  };

  // Outline points, with the bottom of the body sitting at (x, y) on screen.
  Jelly.prototype.points = function (x, y) {
    var out = [], sy = this.squash, sx = 1 / Math.sqrt(sy);
    for (var i = 0; i < this.n; i++) {
      var a = i / this.n * Math.PI * 2, r = this.r + this.d[i];
      out.push([x + Math.cos(a) * r * sx, y - this.r * sy + Math.sin(a) * r * sy]);
    }
    return out;
  };

  Jelly.prototype.path = function (ctx, x, y) {
    var p = this.points(x, y), n = p.length;
    ctx.beginPath();
    ctx.moveTo((p[n - 1][0] + p[0][0]) / 2, (p[n - 1][1] + p[0][1]) / 2);
    for (var i = 0; i < n; i++) {
      var q = p[(i + 1) % n];
      ctx.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + q[0]) / 2, (p[i][1] + q[1]) / 2);
    }
    ctx.closePath();
  };

  // Shared drawing: the game and the slideshow use the same Pip.
  Jelly.prototype.draw = function (ctx, x, y, o) {
    o = o || {};
    var r = this.r, s = r / 12, cy = y - r * this.squash;
    this.path(ctx, x, y);
    ctx.fillStyle = o.fill || '#ffd84a';
    ctx.fill();
    ctx.lineWidth = 2 * s;
    ctx.strokeStyle = o.line || '#2b1b4d';
    ctx.stroke();
    // shine
    ctx.fillStyle = 'rgba(255,255,255,.75)';
    ctx.fillRect(Math.round(x - 7 * s), Math.round(cy - 6 * s * this.squash), Math.ceil(3 * s), Math.ceil(3 * s));
    // face
    var lx = (o.look || 0) * 2 * s, ey = cy - 1 * s;
    ctx.fillStyle = '#2b1b4d';
    if (o.mood === 'dizzy') {
      [-4, 4].forEach(function (ex) {
        for (var i = -2; i <= 2; i++) {
          ctx.fillRect(x + ex * s + i * s, ey + i * s, Math.ceil(s), Math.ceil(s));
          ctx.fillRect(x + ex * s + i * s, ey - i * s, Math.ceil(s), Math.ceil(s));
        }
      });
    } else {
      var h = o.mood === 'squish' ? 2 * s : 4 * s;
      ctx.fillRect(Math.round(x - 5 * s + lx), Math.round(ey - h / 2), Math.ceil(2 * s), Math.ceil(h));
      ctx.fillRect(Math.round(x + 3 * s + lx), Math.round(ey - h / 2), Math.ceil(2 * s), Math.ceil(h));
    }
    var my = cy + 4 * s;
    if (o.mood === 'sad' || o.mood === 'dizzy') {
      ctx.fillRect(x - 2 * s + lx, my, 4 * s, s);
      ctx.fillRect(x - 3 * s + lx, my + s, s, s);
      ctx.fillRect(x + 2 * s + lx, my + s, s, s);
    } else {
      ctx.fillRect(x - 2 * s + lx, my + s, 4 * s, s);
      ctx.fillRect(x - 3 * s + lx, my, s, s);
      ctx.fillRect(x + 2 * s + lx, my, s, s);
    }
    // the sprout: it grows one leaf for every couple of falls survived
    var top = y - 2 * r * this.squash - 1;
    var leaves = 2 + Math.min(4, o.leaves || 0);
    var stem = (4 + leaves) * s;
    ctx.fillStyle = '#2f7d46';
    ctx.fillRect(Math.round(x), Math.round(top - stem), Math.ceil(2 * s), Math.ceil(stem + 2 * s));
    for (var i = 0; i < leaves; i++) {
      var side = i % 2 ? 1 : -1, ly = top - stem + Math.floor(i / 2) * 3 * s;
      ctx.fillStyle = i < 2 ? '#62c370' : '#9be27a';
      ctx.fillRect(Math.round(side > 0 ? x + 2 * s : x - 5 * s), Math.round(ly), Math.ceil(5 * s), Math.ceil(2 * s));
      ctx.fillRect(Math.round(side > 0 ? x + 4 * s : x - 3 * s), Math.round(ly - 1.5 * s), Math.ceil(2 * s), Math.ceil(2 * s));
    }
    if (o.bloom) {
      var bx = x + s, by = top - stem - 3 * s;
      ctx.fillStyle = '#ff6fb5';
      [[0, -4], [4, 0], [0, 4], [-4, 0]].forEach(function (k) {
        ctx.fillRect(bx + k[0] * s - 2 * s, by + k[1] * s - 2 * s, 4 * s, 4 * s);
      });
      ctx.fillStyle = '#fff3a0';
      ctx.fillRect(bx - 2 * s, by - 2 * s, 4 * s, 4 * s);
    }
  };

  SB.Jelly = Jelly;
})(typeof window !== 'undefined' ? window : this);
