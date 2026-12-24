/* The chauffeur of the Grab page (loaded only there, after little-rita.js and before site.js).

   He stands beside the black S-Class at the top of the line and opens its door for the reader. When the reader scrolls he
   closes it, walks to the wheel and drives; at the end of the line he gets out, thanks the reader with a sampeah and
   waves goodbye.

   He lives on the same skeleton and is drawn with the same tools as the little Rita (little-rita.js), with the build of a
   man, so he really walks, turns, bows and sits down, and both belong to one world.

     paint()   dresses the skeleton: face, hair, navy suit, white shirt, gold tie, black shoes
     create()  the little play: site.js says where the reader is, he says when the car may move

   Units: he is 194 tall, his feet stand on 0. x = his left (the reader's right when he faces us), y = up, z = forward. */
(function () {
  "use strict";
  var R = window.LittleRita, T = R && R.kit;
  if (!T) return;
  var PI = Math.PI, D = PI / 180, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, sqrt = Math.sqrt, exp = Math.exp, atan2 = Math.atan2;
  var clamp = T.clamp, mix = T.mix, smooth = T.smooth, wrap = T.wrap, mix3 = T.mix3, add = T.add, unit = T.unit, frame = T.frame, ink = T.ink, blend = T.blend, soft = T.soft,
      line = T.line, loop = T.loop, poly = T.poly, dot = T.dot, edges = T.edges, limb = T.limb, hull = T.hull, dress = T.dress, lit = T.lit, CT = T.CT, ST = T.ST, ANKLE = T.ANKLE, BALL = T.BALL;

  /* ------------------------------------------------------------------ his measures and colours */
  var WIDE = 16.9, HIGH = 22.6, REACH = 1.07, UPPER = T.ARM * REACH, LOWER = T.FORE * REACH;
  var DAY = {
    skin: [251, 222, 198], skin2: [240, 196, 165], skin3: [203, 142, 110],
    hair: [34, 29, 31], hair2: [70, 61, 62], hair3: [126, 113, 114], rim: null,
    suit: [48, 54, 68], suit1: [72, 80, 98], suit2: [32, 36, 47], suit3: [17, 19, 26],
    shirt: [255, 255, 255], shirt2: [222, 227, 235], shirt3: [170, 177, 190],
    tie: [190, 152, 78], tie1: [226, 194, 124], tie2: [142, 108, 46],
    shoe: [30, 30, 34], shoe1: [104, 106, 114], shoe2: [13, 13, 16],
    eye: [44, 27, 21], lash: [30, 20, 18], lips: [214, 128, 112], lips2: [170, 84, 74], blush: [240, 146, 120]
  };
  var NIGHT = {};
  Object.keys(DAY).forEach(function (k) { NIGHT[k] = DAY[k]; });
  NIGHT.suit = [74, 84, 105]; NIGHT.suit1 = [104, 115, 139]; NIGHT.suit2 = [52, 60, 77]; NIGHT.suit3 = [138, 148, 170];      /* on the dark page his outline is light */
  NIGHT.shoe = [44, 45, 52]; NIGHT.shoe2 = [120, 126, 142]; NIGHT.rim = [120, 112, 118]; NIGHT.hair = [42, 36, 39]; NIGHT.hair2 = [84, 74, 77];

  /* the jacket by height: half its width, half its depth */
  var COAT = [[148, 6.2, 5.8], [145.6, 12, 7], [143, 17.6, 7.8], [138.6, 19.9, 8.8], [131, 18.1, 10], [114, 14.2, 9], [105, 14.3, 9.2], [96, 15, 10], [86.5, 15.6, 10.6]], HEM = 86.5;
  function girth(y) {
    for (var i = 1; i < COAT.length; i++) if (y >= COAT[i][0]) {
      var a = COAT[i - 1], b = COAT[i], t = clamp((a[0] - y) / (a[0] - b[0]), 0, 1); t = (smooth(t) + t) / 2;
      return [mix(a[1], b[1], t), mix(a[2], b[2], t)];
    }
    return [COAT[8][1], COAT[8][2]];
  }

  /* ------------------------------------------------------------------ dressing the skeleton */
  function paint(g, J, dark) {
    var C = dark ? NIGHT : DAY, cp = cos(J.psi), sp = sin(J.psi);
    function V(p) { var z = p[2] * cp - p[0] * sp; return [p[0] * cp + p[2] * sp, -p[1] * CT + z * ST, z]; }
    g.lineJoin = g.lineCap = "round";

    /* ---- the jacket's surface: a point by height and angle (0 = front, + = his left); what turns away folds onto the edge */
    function rim(y) { var h = J.turn(y), q = girth(y); return atan2(q[0] * cos(h), q[1] * sin(h)); }
    function swung(p, y) { var w = smooth((104 - y) / 16); return [p[0] + J.cloth.coat * w, p[1], p[2]]; }
    function at(y, a, o) { var q = girth(y); return swung(V(J.trunk((q[0] + (o || 0)) * sin(a), y, (q[1] + (o || 0)) * cos(a))), y); }
    function on(y, deg, off) { var r = rim(y); return at(y, r - PI / 2 + clamp(wrap(deg * D - r + PI / 2), -PI / 2, PI / 2), off); }
    function side(y, s) { return at(y, rim(y) + (s < 0 ? PI : 0)); }
    function hem(v) { return at(HEM, rim(HEM) - PI / 2 + v * D); }
    function seen(y, deg) { return cos(wrap(deg * D - rim(y) + PI / 2)); }
    function ons(list, k) { return list.map(function (q) { return on(q[0], q[1] * (k || 1), q[2]); }); }
    var facing = cos(J.turn(128));

    /* ---- shadow on the ground */
    [1, -1].forEach(function (k) {
      var f = J.leg[k].A, q = V([f[0], 0, f[2] + 4]), h = clamp((f[1] - ANKLE) / 26, 0, 1);
      g.save(); g.translate(q[0], q[1]); g.scale(1, 0.34);
      var s = g.createRadialGradient(0, 0, 1, 0, 0, 16);
      s.addColorStop(0, dark ? "rgba(0,0,0,.6)" : "rgba(40,34,26," + (0.34 - 0.22 * h) + ")"); s.addColorStop(1, dark ? "rgba(0,0,0,0)" : "rgba(40,34,26,0)");
      g.fillStyle = s; g.beginPath(); g.arc(0, 0, 16, 0, 2 * PI); g.fill(); g.restore();
    });

    /* ---- arms */
    var mid = V(J.trunk(0, 128, 0));
    function between(A, B, t) { return [mix(A[0], B[0], t), mix(A[1], B[1], t)]; }
    function far(k) { return clamp((mid[2] - 1.5 - V(J.arm[k].S)[2]) / 6, 0, 1); }
    function near(k) { return smooth((V(J.arm[k].S)[2] - mid[2] - 1.4) / 4); }
    function sleeve(k, part) {                      /* part: the arm lies in front of the jacket */
      var a = J.arm[k], f = far(k), S = V(a.S), E = V(a.E), W = V(a.W), p = [], q1 = between(S, E, 0.86), q2 = between(E, W, 0.16);
      function put(A, B, t, r) { var q = between(A, B, t); p.push([q[0], q[1], r]); }
      put(S, E, 0, 5.5); put(S, E, 0.3, 5.3); put(S, E, 0.68, 4.8);
      [0.3, 0.7].forEach(function (t) { var q = between(between(q1, E, t), between(E, q2, t), t); p.push([q[0], q[1], 4.5]); });
      put(E, W, 0.42, 4.25); put(E, W, 0.86, 3.75);
      g.save();
      g.lineCap = "butt";                            /* a finger of white cuff, then the sleeve over it */
      line(g, [between(E, W, 0.8), between(E, W, 1)], ink(C.shirt3), 7); line(g, [between(E, W, 0.8), between(E, W, 0.975)], ink(C.shirt), 6);
      g.lineCap = "round";
      var shade = blend(mix3(C.suit, C.suit2, 0.8), C.suit2, f), light = blend(mix3(C.suit, C.suit1, 0.45), C.suit, f), e = edges(p);
      if (part) {                                    /* in front of the jacket the shoulder runs into it: no line round its top */
        [e[0], e[1]].forEach(function (q) { g.beginPath(); g.moveTo(q[1][0], q[1][1]); soft(g, q, 1); g.strokeStyle = ink(C.suit3); g.lineWidth = 1.4; g.stroke(); });
      }
      lit(g, function () { limb(g, p, 0.9); }, shade, light, -2, -0.5, part ? null : ink(C.suit3), 0.7);
      line(g, [between(q1, E, 0.2), between(E, q2, 0.9)], ink(C.suit2, 0.7), 0.7);
      g.restore();
    }
    function hand(k) {
      var o = J.hands[k], a = J.arm[k], W = V(a.W), n = V(add(a.W, a.N, 10)), dx = (n[0] - W[0]) / 10, dy = (n[1] - W[1]) / 10, f = far(k), m = 1.14;
      var l = max(0.45, sqrt(dx * dx + dy * dy)), ux = dx / l, uy = dy / l, wide = o.wide, s = o.thumb;
      function p(along, across) { along *= m; across *= m; return [W[0] + ux * along * l - uy * across, W[1] + uy * along * l + ux * across]; }
      function stroke(a0, c0, a1, c1, r) { var A = p(a0, c0), B = p(a1, c1); g.beginPath(); g.moveTo(A[0], A[1]); g.lineTo(B[0], B[1]); g.lineWidth = r; g.stroke(); }
      for (var pass = 0; pass < 2; pass++) {
        g.strokeStyle = pass ? blend(C.skin, C.skin2, 0.15 + f * 0.5) : ink(C.skin3); var x = pass ? 0 : 0.9;
        stroke(2.4, s * 1.3 * wide, 5.6, s * (2.2 + 2.6 * o.open) * wide, 2 + x);
        for (var i = 0; i < 4; i++) { var c = (i - 1.5) * 1.3 * wide; stroke(4.6, c, [10.2, 11.5, 11, 9.4][s > 0 ? 3 - i : i] - o.curl * 3.4, c * (1 + 0.95 * o.open), 1.85 + x); }
        stroke(-0.8, 0, 4.2, 0, 3.6 + 2.4 * wide + x);
      }
    }

    /* ---- legs and shoes */
    function shoe(k) {
      var L = J.leg[k], a = frame([L.A[0], L.A[1], L.A[2]], L.out, -L.q, 0), toe = frame(a(0, -ANKLE, BALL), L.out, -L.q - L.bend, 0);
      function pt(x, y, z) { return V(z > BALL ? toe(x, y, z - BALL) : a(x, y - ANKLE, z)); }
      function disc(x, y, z, r) { for (var i = 0, o = []; i < 12; i++) { var t = i / 12 * 2 * PI; o.push(pt(x + r * cos(t), y, z + r * sin(t))); } return o; }
      function ball(x, y, z, r) { var c = pt(x, y, z); for (var i = 0, o = []; i < 12; i++) { var t = i / 12 * 2 * PI; o.push([c[0] + r * cos(t), c[1] + r * sin(t)]); } return o; }
      poly(g, hull([].concat(disc(0, 0, -3, 3.6), disc(0, 0, 8.4, 4.4), disc(0, 0, 14, 3.3), disc(0, 1.4, -3, 3.6), disc(0, 1.4, 14, 3.3)))); dress(g, ink(C.shoe2), dark ? ink(C.shoe2) : null, 0.5);
      poly(g, hull([].concat(ball(0, 4.6, -2.8, 3.6), ball(0, 5.4, 3, 3.7), ball(0, 4.2, 8.4, 4), ball(0, 3.4, 13.8, 2.9)))); dress(g, ink(C.shoe), ink(C.shoe2), 0.55);
      if (cp > 0) { line(g, [pt(-2.3, 6.6, 12.4), pt(-1.4, 7.4, 9), pt(-1, 8, 6.4)], ink(C.shoe1, 0.9), 1.15); line(g, [pt(-3.4, 6, 10.4), pt(0, 7, 12), pt(3.4, 6, 10.4)], ink(C.shoe2), 0.6); }
    }
    function trouser(k) {
      var L = J.leg[k], P0 = V(J.trunk(k * 6.4, 99, 0)), Hp = V(L.H), Kn = V(L.K), A = V(L.A), p = [], o = J.leg[-k], i;
      var behind = clamp((V(o.K)[2] + V(o.A)[2] - Kn[2] - A[2]) / 26 + 0.1, 0, 1), dx = Kn[0] - A[0], dy = Kn[1] - A[1], d = sqrt(dx * dx + dy * dy) || 1;
      var end = [A[0] + dx / d * 1.2 + J.cloth[k][0] * 0.6, A[1] + dy / d * 1.2 + J.cloth[k][1] * 0.6], a = between(Hp, Kn, 0.76), b = between(Kn, end, 0.28);
      function put(A1, B1, t, r) { var q = between(A1, B1, t); p.push([q[0], q[1], r]); }
      p.push([P0[0], P0[1], 8.2]); put(Hp, Kn, 0.14, 8.3); put(Hp, Kn, 0.4, 7.5); put(Hp, Kn, 0.64, 6.7);
      [0.28, 0.72].forEach(function (t) { var q = between(between(a, Kn, t), between(Kn, b, t), t); p.push([q[0], q[1], 6]); });
      put(Kn, end, 0.5, 5.7); put(Kn, end, 0.78, 5.5); put(Kn, end, 1, 5.7);
      var n = unit([L.A[0] - L.K[0], L.A[1] - L.K[1], L.A[2] - L.K[2]]), see = clamp(-(n[1] * ST + (n[2] * cp - n[0] * sp) * CT), -0.12, 0.5) * 6;
      var e = edges(p), li = e[0][4][0] < e[1][4][0] ? e[0] : e[1], ri = li === e[0] ? e[1] : e[0];
      lit(g, function () { limb(g, p, see); }, blend(mix3(C.suit, C.suit2, 0.75), C.suit2, behind), blend(mix3(C.suit, C.suit1, 0.45), mix3(C.suit, C.suit2, 0.45), behind), -2.8, -0.4, ink(C.suit3), 0.7);
      limb(g, p, see); g.save(); g.clip();
      var f = J.psi + L.out, m = (cos(f) > -0.15 ? sin(f) : -sin(f)) * 0.8, cr = [];      /* the pressed crease */
      for (i = 1; i < p.length; i++) cr.push([p[i][0] + (ri[i][0] - p[i][0]) * m, p[i][1] + (ri[i][1] - p[i][1]) * m]);
      line(g, cr, ink(C.suit1, 0.75), 0.8);
      var w = clamp((L.flex - 0.45) / 0.6, 0, 1);
      if (w > 0) line(g, [li[5], [p[5][0], p[5][1] + 2.2], [mix(p[5][0], ri[5][0], 0.7), p[5][1] + 2.6]], ink(C.suit2, 0.9 * w), 0.9);
      g.restore();
    }
    var order = [1, -1].sort(function (a, b) { return V(J.leg[a].K)[2] + V(J.leg[a].A)[2] - V(J.leg[b].K)[2] - V(J.leg[b].A)[2]; });

    /* ---- the jacket, closed on its upper button */
    function coat() {
      var ys = [145.6, 143, 141, 138.6, 131, 122, 114, 109, 103, 97, 91, HEM], l = ys.map(function (y) { return side(y, -1); }), r = ys.map(function (y) { return side(y, 1); }).reverse(), a = side(148, -1), b = side(148, 1);
      function whole() { g.beginPath(); g.moveTo(a[0], a[1]); soft(g, [a].concat(l)); soft(g, [l[11]].concat([-67, -45, -22, 0, 22, 45, 67].map(hem), [r[0]])); soft(g, r.concat([b])); g.closePath(); }
      lit(g, whole, ink(mix3(C.suit, C.suit2, 0.85)), ink(mix3(C.suit, C.suit1, 0.35)), -3.4, -0.5, ink(C.suit3), 0.75);
      g.save(); whole(); g.clip();
      [-1, 1].forEach(function (k) { if (seen(116, 46 * k) > 0.15) line(g, ons([[128, 47], [118, 43], [110, 43], [98, 47]], k), ink(C.suit2, 0.8), 0.7); });      /* waist darts */
      if (facing > 0) {
        if (seen(92, 4) > 0.1) {                     /* below the buttons the two fronts part a little */
          g.beginPath(); var c = on(101, 3.5); g.moveTo(c[0], c[1]); soft(g, [c].concat(ons([[95, 0], [90, -6], [84, -15]]))); var e2 = on(84, 22); g.lineTo(e2[0], e2[1]); soft(g, [e2].concat(ons([[90, 12.5], [95, 7], [101, 3.5]]))); g.closePath(); g.fillStyle = ink(C.suit2); g.fill();
          line(g, ons([[113, 4], [106, 4.4], [101, 4], [95, 7], [90, 12.5], [86, 20]]), ink(C.suit3), 0.75); line(g, ons([[101, 3.5], [95, 0], [90, -6], [86.5, -12]]), ink(C.suit3, 0.75), 0.6);
        }
        [-1, 1].forEach(function (k) { if (seen(101, 50 * k) > 0.25) line(g, ons([[102.2, 33], [101.2, 48], [101.6, 63]], k), ink(C.suit3, 0.9), 1.05); });      /* pockets */
        if (seen(130, 42) > 0.3) {                   /* the folded white linen in his breast pocket */
          poly(g, ons([[129.2, 31], [132.6, 33.5], [131.4, 38], [134.2, 43], [131.8, 47], [130.2, 52], [129, 42]])); dress(g, ink(C.shirt), ink(C.shirt3), 0.35);
          line(g, ons([[128.8, 29.5], [128.6, 42], [129.6, 54]]), ink(C.suit3, 0.85), 0.8);
        }
      } else line(g, ons([[144, 180], [126, 180], [108, 180], [87, 180]]), ink(C.suit3, 0.6), 0.75);
      g.restore();
    }

    var ROLL = [[147.5, 40], [140, 29], [131, 18], [122.5, 8.5], [115.5, 3]];      /* where each front folds back */
    function neckline() {
      if (cos(J.head.yaw) < -0.35) return;
      var a = V(J.trunk(0, mix(147.5, 141, smooth(facing * 1.5)), 0.6)), b = H.throat, skin = g.createLinearGradient(a[0] - 6, 0, a[0] + 6, 0);
      skin.addColorStop(0, ink(C.skin)); skin.addColorStop(0.5, ink(mix3(C.skin, C.skin2, 0.4))); skin.addColorStop(1, ink(C.skin2));
      if (facing > 0.02) {                           /* shirt and tie between the lapels */
        var l = ons(ROLL, -1), r = ons(ROLL, 1);
        g.save(); g.beginPath(); g.moveTo(l[0][0], l[0][1]); soft(g, l); g.lineTo(r[4][0], r[4][1]); soft(g, r.slice().reverse()); g.closePath(); g.fillStyle = ink(C.shirt); g.fill(); g.clip();
        poly(g, ons([[148, 4], [148, 44], [128, 24], [116, 6]])); g.fillStyle = ink(C.shirt2, 0.75); g.fill();
        poly(g, ons([[141.4, -6], [141.4, 6], [124, 10], [112, 11], [112, -11], [124, -10]]));
        var t1 = on(128, -10), t2 = on(128, 10), silk = g.createLinearGradient(t1[0], 0, t2[0], 0); silk.addColorStop(0, ink(C.tie)); silk.addColorStop(0.38, ink(C.tie1)); silk.addColorStop(1, ink(C.tie2));
        dress(g, silk, ink(C.tie2), 0.45);
        g.restore();
      }
      limb(g, [[b[0], b[1] - 4, 5.2], [mix(a[0], b[0], 0.6), mix(a[1], b[1], 0.6), 5.3], [a[0], a[1], 6.2]], 1); g.save(); dress(g, skin, ink(C.skin3), 0.45); g.clip();
      g.beginPath(); g.ellipse(b[0] + 0.5, b[1] + 1.4, 8, 4, 0, 0, 2 * PI); g.fillStyle = ink(C.skin3, 0.42); g.fill(); g.restore();      /* the shade of his chin */
      [-1, 1].forEach(function (k) {                 /* shirt and jacket collar run round his neck, as far as we can see */
        function band(list) { return list.filter(function (q) { return seen(q[0], q[1] * k) > 0.03; }).map(function (q) { return on(q[0], q[1] * k); }); }
        var up = band([[150.2, 56], [150.5, 75], [150.7, 95], [150.8, 115], [150.8, 140], [150.8, 165]]), low = band([[146.6, 56], [147, 75], [147.4, 95], [147.6, 115], [147.8, 140], [147.8, 165]]);
        if (up.length > 1) { line(g, up, ink(C.shirt3), 2.8); line(g, up, ink(C.shirt), 2); }
        if (low.length > 1) { line(g, low, ink(C.suit3), 5); line(g, low, ink(C.suit), 3.8); }
      });
      if (facing <= 0.02) return;
      [-1, 1].forEach(function (k) {                 /* the collar */
        var n1 = on(150.4, 62 * k), n2 = on(148.4, 30 * k), n3 = on(143.2, 3 * k, 0.5), tip = on(138.6, 21 * k, 0.9), n4 = on(145, 48 * k, 0.6);
        g.beginPath(); g.moveTo(n1[0], n1[1]); soft(g, [n1, n2, n3]); g.lineTo(tip[0], tip[1]); soft(g, [tip, n4, n1]); g.closePath(); dress(g, ink(k > 0 ? mix3(C.shirt, C.shirt2, 0.6) : C.shirt), ink(C.shirt3), 0.45);
      });
      poly(g, ons([[143.8, -9, 0.6], [143.8, 9, 0.6], [139.2, 5.5, 0.8], [139.2, -5.5, 0.8]])); dress(g, ink(mix3(C.tie, C.tie1, 0.3)), ink(C.tie2), 0.45);      /* the knot */
      [-1, 1].forEach(function (k) {                 /* lapels: his left one lies on top */
        var f = ons(ROLL, k), m = f[0], t = on(137.4, 45 * k), u = on(136.8, 63 * k, 0.5);
        g.beginPath(); g.moveTo(m[0], m[1]); soft(g, [m].concat(ons([[145.2, 62], [139.4, 62]], k))); g.lineTo(t[0], t[1]); g.lineTo(u[0], u[1]);
        soft(g, [u, on(129.5, 51 * k, 0.4), on(121.5, 27 * k, 0.3), f[4]]); soft(g, f.slice().reverse()); g.closePath();
        dress(g, blend(C.suit1, C.suit, k > 0 ? 0.55 : 0.05), ink(C.suit3), 0.6);
      });
      [[112.4, 4.4], [103.6, 4.2]].forEach(function (q) { if (seen(q[0], q[1]) < 0.25) return; var n = on(q[0], q[1], 0.2); dot(g, n, 1.45, ink(C.tie2)); dot(g, [n[0] - 0.2, n[1] - 0.25], 0.95, ink(C.tie1)); });
    }

    /* ---- and now in order, from the back to the front */
    var press = J.hands.press > 0.5, H = head(g, J, V, C), first = far(1) > far(-1) ? 1 : -1;
    H.back();
    [first, -first].forEach(function (k) { if (!press || near(k) < 1) { if (!press) hand(k); sleeve(k, 0); } });
    order.forEach(function (k) { shoe(k); trouser(k); });
    coat();
    neckline();
    [first, -first].forEach(function (k) {
      var over = J.hands[k].over || press ? 1 : 0, a = max(near(k), over);
      if (a < 0.02) return;
      g.save(); g.globalAlpha *= a; if (!press) hand(k); sleeve(k, over && near(k) < 0.5 ? 1 : 0); g.restore();
    });
    H.face();
    if (press) {                                     /* the sampeah: two palms together, fingertips up */
      var pa = V(J.arm[1].W), pb = V(J.arm[-1].W), x = (pa[0] + pb[0]) / 2, y = (pa[1] + pb[1]) / 2, h = (V(add(J.arm[1].W, J.arm[1].N, 10))[1] - pa[1]) * 1.12;
      [-1, 1].forEach(function (s) {
        g.beginPath(); g.moveTo(x + s * 3.3, y + 2.6); g.bezierCurveTo(x + s * 4.1, y - 3, x + s * 3.3, y + h * 0.75, x + s * 1.5, y + h * 1.18); g.bezierCurveTo(x + s * 0.8, y + h * 1.3, x, y + h * 1.26, x, y + h * 1.1); g.lineTo(x, y + 3.4); g.closePath();
        dress(g, s < 0 ? ink(C.skin) : ink(mix3(C.skin, C.skin2, 0.5)), ink(C.skin3), 0.6);
        g.beginPath(); g.moveTo(x + s * 2.5, y + 0.5); g.quadraticCurveTo(x + s * 2.9, y + h * 0.35, x + s * 1.1, y + h * 0.62); g.strokeStyle = ink(C.skin3, 0.65); g.lineWidth = 0.7; g.stroke();
      });
    }
  }

  /* ------------------------------------------------------------------ his head
     A young East Asian face: a clean jaw, straight brows, calm almond eyes, black hair parted at the side and swept over.
     Every feature sits on a round surface by angle and height, as the little Rita's does, so his face turns like a real one. */
  function head(g, J, V, C) {
    var c = V(J.skull), K = 0.83, yaw = clamp(wrap(J.head.yaw), -100 * D, 100 * D), cn = cos(J.head.nod), sn = sin(J.head.nod), cr = cos(J.head.roll), sr = sin(J.head.roll);
    var cx = c[0] + 23 * K * sr, cy = c[1] - 23 * K * cr, F = J.face, fore = sin(yaw) * sin(yaw), deep = 1 + 0.1 * fore;
    function put(X, y, Z) { var Y = y * cn - Z * sn; return [cx + (X * cr + Y * sr) * K, cy - (Y * cr - X * sr) * K]; }
    function ang(lon) { return clamp(lon * D + yaw, -89 * D, 89 * D); }
    function P(lon, y, r) { var a = ang(lon); return put(r * sin(a), y, r * cos(a)); }
    function turned(lon) { return cos(lon * D + yaw); }
    /* the outline of his hair, half width by height: full and high on top, close at the sides */
    var OUT = [[29, 0], [28.3, 5.8], [26, 11.2], [22, 15.4], [16.6, 17.8], [10, 18.4], [4, 18.1], [-2, 17.6], [-8, mix(16.4, 14.8, fore)], [-13, mix(15.2, 10.2, fore)]];
    function half(y) { for (var i = 1; i < OUT.length; i++) if (y >= OUT[i][0]) return mix(OUT[i - 1][1], OUT[i][1], clamp((OUT[i - 1][0] - y) / (OUT[i - 1][0] - OUT[i][0]), 0, 1)); return 10; }
    function rim(s, y) { return put(s * half(y) * deep * (1 - (s * sin(yaw) > 0 ? 0.1 * fore : 0)) - sin(yaw) * 2.2 * smooth((y + 16) / 16), y, 0); }
    var throat = put(0, -22.4, 2 * cos(yaw)), HAIR = ink(C.hair);

    /* the close sides: from the parting side of the forehead to the sideburn, round the ear, down to the nape */
    var TEMPLE = [[34, 17.4, 15], [47, 14, 16.3], [58, 9.4, 17.1], [66, 4.4, 17.2], [71, 0, 17.1], [75, -4, 17], [80, -4.4, 17.2], [84, 0.6, 17.4], [92, 4.4, 17.6], [102, 2.4, 17.6], [112, -3.4, 17.2], [128, -8.4, 15.6], [152, -11.8, 12.8], [178, -13, 10.2]];
    function sides(s) {
      var last = 89 - s * yaw / D, q = [], i;         /* the hairline as far as the edge of what we can see of his head */
      for (i = 0; i < TEMPLE.length; i++) {
        if (TEMPLE[i][0] <= last) { q.push(TEMPLE[i]); continue; }
        var a = TEMPLE[max(0, i - 1)], b = TEMPLE[i], t = clamp((last - a[0]) / (b[0] - a[0]), 0, 1); q.push([last, mix(a[1], b[1], t), mix(a[2], b[2], t)]); break;
      }
      var p = q.map(function (e) { return P(s * e[0], e[1], e[2]); }), n = q.length, low = q[n - 1][1];
      var out = [low].concat([-13, -8, -2, 4, 10, 16.6, 22, 26, 28.3, 29].filter(function (y) { return y > low + 0.8; })).map(function (y) { return rim(s, y); });
      g.beginPath(); g.moveTo(p[0][0], p[0][1]); soft(g, p.slice(0, min(6, n))); if (n > 6) { g.lineTo(p[6][0], p[6][1]); soft(g, p.slice(6)); } g.lineTo(out[0][0], out[0][1]); soft(g, out); g.closePath();
      dress(g, HAIR, C.rim ? ink(C.rim) : null, 0.4);
    }
    function ear(k) {
      var a = k * 88 * D + yaw, z = cos(a); if (z < -0.3) return;
      var q = put(17.4 * sin(a), -2.6, 17.4 * z), w = 2.1 + 2.5 * clamp(z, 0, 1);
      g.save(); g.translate(q[0], q[1]); g.rotate(J.head.roll + k * 0.12); g.beginPath(); g.ellipse(0, 0, w * K, 5 * K, 0, 0, 2 * PI); dress(g, ink(mix3(C.skin, C.skin2, 0.55)), ink(C.skin3), 0.45);
      if (z > 0.15) { g.beginPath(); g.ellipse(0.2 * k, 0.2, w * 0.5 * K, 2.9 * K, 0, 0, 2 * PI); g.strokeStyle = ink(C.skin3, 0.6); g.lineWidth = 0.6; g.stroke(); }
      g.restore();
    }
    function face() {
      var v = cos(yaw), i, near = sin(yaw) > 0 ? -1 : 1;      /* the side of his head that is turned to us */
      ear(-near); sides(-near);
      var SHAPE = [[90, 12, 15.8], [90, 4, 16.6], [90, -4, 16.6], [83, -11, 16.1], [69, -17.8, 15.2], [48, -23.6, 13.6], [21, -27.2, 12.6]], pts = [P(0, 22, 9), P(50, 19, 12)];
      SHAPE.forEach(function (q) { pts.push(P(q[0], q[1], q[2])); });
      for (i = SHAPE.length - 1; i >= 0; i--) pts.push(P(-SHAPE[i][0], SHAPE[i][1], SHAPE[i][2]));
      pts.push(P(-50, 19, 12));
      lit(g, function () { loop(g, pts); }, ink(mix3(C.skin, C.skin2, 0.62)), ink(C.skin), -2.1, -0.7, ink(C.skin3, 0.85), 0.32);
      if (abs(yaw) > 46 * D) {                       /* his nose in profile */
        var n0 = P(0, -1, 17.4), n2 = P(0, -9.6, 21.2), n3 = P(0, -12.6, 17.4); g.beginPath(); g.moveTo(n0[0], n0[1]); g.quadraticCurveTo(mix(n0[0], n2[0], 0.5), mix(n0[1], n2[1], 0.7), n2[0], n2[1]); g.quadraticCurveTo(n2[0], n3[1], n3[0], n3[1]); g.fillStyle = ink(C.skin); g.fill();
      }
      g.save(); loop(g, pts); g.clip();
      var a = P(0, 17, 14), s = g.createLinearGradient(0, a[1], 0, a[1] + 12); s.addColorStop(0, ink(C.skin3, 0.45)); s.addColorStop(1, ink(C.skin3, 0)); g.fillStyle = s; g.fillRect(a[0] - 34, a[1] - 12, 68, 26);      /* the shade of his hair */
      [-1, 1].forEach(function (k) {                 /* cheekbones, and a little colour */
        if (turned(38 * k) < 0.1) return;
        var q = P(41 * k, -10.6, 17.6); g.save(); g.translate(q[0], q[1]); g.scale(turned(41 * k) / cos(41 * D), 0.6);
        var b = g.createRadialGradient(0, 0, 0.4, 0, 0, 4.8); b.addColorStop(0, ink(C.blush, 0.26 + F.joy * 0.1)); b.addColorStop(1, ink(C.blush, 0)); g.fillStyle = b; g.beginPath(); g.arc(0, 0, 4.8, 0, 2 * PI); g.fill(); g.restore();
      });
      if (v > 0.1) { nose(); mouth(); eye(-1); eye(1); } else { mouth(); eye(near); }
      g.restore();
      ear(near); sides(near);
      fringe();
    }
    function eye(k) {
      var t = turned(25.5 * k); if (t < 0.12) return;
      var q = P(25.5 * k, -3.2, 18.4), w = t / cos(25.5 * D), o = F.open;
      g.save(); g.translate(q[0], q[1]); g.rotate(J.head.roll); g.scale(K * w * k, K);      /* + x = towards his ear */
      /* a straight brow, full at the inner end and fine at the outer one */
      var b = 0.7 - F.brow;
      g.beginPath(); g.moveTo(-4.2, -6.3 + b * 0.6); g.bezierCurveTo(-4.4, -7.6 + b, -3.6, -8.4 + b, -2.6, -8.5 + b); g.bezierCurveTo(0.4, -9.2 + b, 3, -9.6 + b, 6.3, -7.6 + b); g.bezierCurveTo(3.2, -8.2 + b, 0.6, -7.2 + b, -4.2, -6.3 + b * 0.6); g.closePath(); g.fillStyle = ink(C.hair, 0.94); g.fill();
      if (F.joy > 0.6) {                             /* eyes smiling */
        g.beginPath(); g.moveTo(-3.9, 0.9); g.quadraticCurveTo(0.3, -3.5, 4.5, 0.3); g.strokeStyle = ink(C.lash); g.lineWidth = 1.45; g.stroke();
      } else if (F.open < 0.42) {                    /* eyes lowered in respect */
        g.beginPath(); g.moveTo(-4, -0.5); g.bezierCurveTo(-2, 1.5, 2, 1.7, 4.9, -0.7); g.strokeStyle = ink(C.lash); g.lineWidth = 1.25; g.stroke();
      } else {
        var h = 3.15 * o, d = 2.2 * (0.35 + 0.65 * o), gx = F.look * 0.8 * k / max(w, 0.4);
        var almond = function () { g.beginPath(); g.moveTo(-4, 0.9); g.bezierCurveTo(-2.6, -h * 0.95, 1.6, -h * 1.15, 4.7, -0.7); g.bezierCurveTo(3.4, d * 0.95, -1.6, d * 1.1, -4, 0.9); g.closePath(); };
        almond(); g.fillStyle = ink([255, 253, 250]); g.fill();
        g.save(); almond(); g.clip(); dot(g, [0.2 + gx, -0.6], 2.55, ink(C.eye)); dot(g, [0.2 + gx, -0.6], 1.3, ink([14, 8, 8])); g.restore();
        if (o > 0.6) dot(g, [0.2 + gx - 0.8 * k, -1.4], 0.75, "rgba(255,255,255,.95)");
        g.beginPath(); g.moveTo(-4.3, 0.9); g.bezierCurveTo(-2.7, -h * 1.02, 1.6, -h * 1.28, 5.5, -1.2); g.bezierCurveTo(2.6, -h * 0.82, -1.8, -h * 0.66, -4.3, 0.9); g.closePath(); g.fillStyle = ink(C.lash); g.fill();
        g.beginPath(); g.moveTo(-2.8, -h * 0.72 - 1.1); g.quadraticCurveTo(0.8, -h * 1.16 - 1.2, 4.7, -h * 0.5 - 1.1); g.strokeStyle = ink(C.skin3, 0.75); g.lineWidth = 0.55; g.stroke();      /* the fold of the lid */
      }
      g.restore();
    }
    function nose() {
      line(g, [P(4.2, -1.6, 18.4), P(4.8, -6, 19.6), P(6.4, -9.4, 20.2)], ink(C.skin3, 0.32), 0.8);      /* the shaded side of its bridge */
      line(g, [P(-5.6, -10.5, 19.6), P(-2.6, -11.5, 20.6), P(0, -11.9, 21), P(2.6, -11.5, 20.6), P(5.6, -10.5, 19.6)], ink(C.skin3, 0.9), 0.72);
    }
    function mouth() {
      var o = F.laugh, s = F.smile, w = 12 + 2.6 * o + 1.2 * s, up = -15.6 + 0.6 * s, l = P(-w, up, 18.2), r = P(w, up, 18.2);
      if (o > 0.12) {                                /* an open, friendly smile */
        g.beginPath(); g.moveTo(l[0], l[1]); soft(g, [l, P(-6, -16.2, 18.8), P(0, -16.5, 19), P(6, -16.2, 18.8), r]); soft(g, [r, P(9, -18 - o, 18.6), P(0, -19.8 - 1.6 * o, 18.8), P(-9, -18 - o, 18.6), l]); g.closePath();
        g.save(); dress(g, ink([150, 62, 58]), ink(C.lips2), 0.4); g.clip();
        g.beginPath(); g.moveTo(l[0] - 1, l[1] - 2); g.lineTo(r[0] + 1, r[1] - 2); g.lineTo(r[0], r[1] + 0.2); soft(g, [r, P(6, -17.9, 18.8), P(0, -18.4, 19), P(-6, -17.9, 18.8), l]); g.closePath(); g.fillStyle = ink([255, 254, 252]); g.fill(); g.restore();
      } else {
        g.beginPath(); g.moveTo(l[0], l[1]); soft(g, [l, P(-4.6, -15.6, 18.8), P(0, -16, 19), P(4.6, -15.6, 18.8), r]); soft(g, [r, P(6, -18, 18.8), P(0, -18.7, 19), P(-6, -18, 18.8), l]); g.closePath(); g.fillStyle = ink(C.lips, 0.62); g.fill();
        line(g, [l, P(-6, -16.5, 18.8), P(0, -17, 19), P(6, -16.5, 18.8), r], ink(C.lips2, 0.95), 0.68);
      }
      line(g, [P(-4, -21.6, 18), P(0, -22.1, 18), P(4, -21.6, 18)], ink(C.skin3, 0.28), 0.7);
    }
    /* the top: a neat parting on his right, the hair lifted off the forehead and swept over to his left */
    function fringe() {
      var hue = g.createLinearGradient(0, put(0, 29, 0)[1], 0, put(0, 8, 14)[1]); hue.addColorStop(0, HAIR); hue.addColorStop(0.4, ink(mix3(C.hair, C.hair2, 0.8))); hue.addColorStop(0.78, HAIR);
      function piece(low, high) { g.beginPath(); g.moveTo(low[0][0], low[0][1]); soft(g, low); g.lineTo(high[0][0], high[0][1]); soft(g, high); g.closePath(); dress(g, hue, C.rim ? ink(C.rim) : null, 0.4); }
      function pts(list) { return list.map(function (q) { return P(q[0], q[1], q[2]); }); }
      var root = P(-25, 23.4, 13), crest = put(-6 * cos(yaw), 28.4, 6);
      var small = pts([[-25, 18.4, 15.8], [-35, 15.4, 16.8], [-46, 12, 17.3], [-57, 8, 17.5], [-66, 3.6, 17.5]]);
      piece(small, [4, 10, 16.6, 22, 26, 28.3].map(function (y) { return rim(-1, y); }).concat([crest, root]));
      var big = pts([[-25, 18.4, 15.8], [-17, 15.8, 17.4], [-5, 13.4, 18.6], [9, 12.6, 19], [24, 12.2, 18.9], [38, 10.6, 18.5], [52, 7.6, 18], [66, 3.6, 17.6]]);
      piece(big, [4, 10, 16.6, 22, 26, 28.3, 29].map(function (y) { return rim(1, y); }).concat([crest, root]));
      var tops = [root, put(-3 * cos(yaw), 29, 5), rim(1, 28.8), rim(1, 27.6), rim(1, 25), rim(1, 20.4), rim(1, 14), rim(1, 7)];
      [[0.2, 0.62], [0.42, 0.55], [0.64, 0.42], [0.84, 0.26]].forEach(function (h) {      /* strands that follow the sweep */
        line(g, big.slice(0, 7).map(function (q, i) { return [mix(q[0], tops[i][0], h[0]), mix(q[1], tops[i][1], h[0])]; }), ink(C.hair3, h[1]), 0.6);
      });
      line(g, small.map(function (q, i) { var e = [root, rim(-1, 27.4), rim(-1, 24), rim(-1, 18.6), rim(-1, 11)][i]; return [mix(q[0], e[0], 0.45), mix(q[1], e[1], 0.45)]; }), ink(C.hair3, 0.4), 0.6);
      if (turned(-25) > 0.1) line(g, [P(-25, 18.8, 15.8), root, put(-9 * cos(yaw), 27.6, 4)], ink(C.skin3, 0.5), 0.5);      /* the parting */
    }
    function back() {                                /* his nape, behind the neck */
      g.beginPath(); var q = [-13, -8, -2, 4, 12].map(function (y) { return rim(-1, y); }), w = [12, 4, -2, -8, -13].map(function (y) { return rim(1, y); });
      if (fore < 0.12) return;
      g.moveTo(q[0][0], q[0][1]); soft(g, q); g.lineTo(w[0][0], w[0][1]); soft(g, w); g.closePath(); g.fillStyle = HAIR; g.fill();
    }
    return { throat: throat, back: back, face: face };
  }

  /* ------------------------------------------------------------------ the little play
     Places are in pixels from the middle of the car, which points down the page (the same numbers as the car in site.js
     and .driver in site.css). */
  var PX = 0.464;                                   /* one of his units in pixels: he is 90 pixels tall */
  var LEFT = -10, TOP = -70;                        /* where his canvas starts */
  var HOME = [47, 36], WHEEL = [30, 36], SEAT = [9, 30];      /* where he waits, where he stands to get in, where he sits */
  var SWING = 66 * D, DOOR = 13.8, HINGE = { rear: [16, -2.4], front: [16, 13.2] }, CAR = 0.6;

  function reach(k, X, Y, Z, pole) {                /* shoulder, elbow, wrist: the arm that brings his hand to a place */
    var S = [k * WIDE, HIGH, -0.6], t = [X - S[0], Y - 115 - S[1], Z - S[2]], d = sqrt(t[0] * t[0] + t[1] * t[1] + t[2] * t[2]) || 1, m = min(d, UPPER + LOWER - 0.3), n = [t[0] / d, t[1] / d, t[2] / d];
    var a = (UPPER * UPPER - LOWER * LOWER + m * m) / (2 * m), h = sqrt(max(0, UPPER * UPPER - a * a)), q = pole[0] * n[0] + pole[1] * n[1] + pole[2] * n[2];
    var p = unit([pole[0] - q * n[0], pole[1] - q * n[1], pole[2] - q * n[2]]), E = [n[0] * a + p[0] * h, n[1] * a + p[1] * h, n[2] * a + p[2] * h];
    return [unit(E), unit([n[0] * m - E[0], n[1] * m - E[1], n[2] * m - E[2]])];
  }
  function arm(a, hand) { return [a[0], a[1], unit(hand)]; }
  function down(k, f) {                             /* hanging, or swinging as he walks (f = -1..1) */
    var a = (2 + 19 * f) * D, b = a + (13 + 8 * max(0, f)) * D, o = 8 * D;
    return [unit([sin(o) * k, -cos(a), sin(a)]), unit([0.03 * k, -cos(b), sin(b)]), unit([0, -cos(b), sin(b) * 0.9])];
  }
  function pray(k) { return arm(reach(k, 2.4 * k, 141, 14.5, [k * 1.2, -0.6, 0.05]), [-0.04 * k, 1, 0.12]); }
  var WAIST = arm(reach(1, 3, 113, 13, [0.9, -0.4, -0.2]), [-0.95, 0.05, 0.2]), HEART = arm(reach(1, 2.5, 125.5, 14, [1, -0.7, -0.1]), [-0.8, 0.5, 0.2]);

  function create(canvas) {
    var g = canvas.getContext && canvas.getContext("2d");
    if (!g) return null;
    var W = 0, H = 0, dpr = 2, dark = false, time = 0;
    var mode = "in", scene = null, acted = 0, hold = 0, fade = 0;      /* in · rise · out (walking) · home · back (walking) · sink */
    var x = SEAT[0], y = SEAT[1], sit = 1, rear = 0, front = 0;
    var st = null, u = 0, foot = -1, gone = 0, whole = 1, from = HOME, to = HOME, blink = 2, shut = 0;
    function spring(v) { return { v: v || 0, d: 0 }; }
    function ease(s, to2, dt, w) { var q = s.v - to2, e = exp(-w * dt), b = s.d + w * q; s.v = to2 + (q + b * dt) * e; s.d = (s.d - w * b * dt) * e; return s.v; }
    var face = spring(), look = spring(), nod = spring(), tilt = spring(), bow = spring(), smile = spring(0.6), joy = spring(), laugh = spring(), wave = spring();
    var arms = { 1: down(1, 0), "-1": down(-1, 0) }, press = 0;
    function turn(k, want, dt, w) { var e = 1 - exp(-w * dt); arms[k] = arms[k].map(function (v, i) { return unit([mix(v[0], want[i][0], e), mix(v[1], want[i][1], e), mix(v[2], want[i][2], e)]); }); }

    /* one step, as the little Rita takes hers: go on, or bring the feet together; S = how long it is */
    function step(kind, S) {
      var p = st, side = p ? -p.side : -foot, go = kind === "go", rest = { 1: 0.9, "-1": -0.9 }, f = clamp(S / 57, 0, 1);
      st = {
        side: side, c: p ? p.b : rest[side], a: p ? p.d : rest[-side], vc: p ? p.vd : 0, qs: p ? p.ql : 0, qa: p ? p.q1 : 0, m0: p ? p.m1 : 0,
        d: go ? -0.53 * S : rest[side], b: go ? 0.47 * S : rest[-side], vd: go ? -S : 0, q1: go ? 21 * D * f : 0, ql: go ? 17 * D * f : 0, m1: go ? 0.85 : 0,
        q2: (p && p.q1 ? 54 : go ? 36 : 20) * D * max(0.45, f), up: kind === "shift" ? 4 : 7, kind: kind
      };
      foot = -side; u = 0;
    }
    function walk(a, b) {                            /* from one place to the other in two steps */
      from = [x, y]; to = b; gone = 0;
      var S = sqrt(Math.pow((b[0] - x) / PX, 2) + Math.pow((b[1] - y) / PX, 2)); st = null; step("go", max(8, S)); whole = max(6, S + st.c - (st.side > 0 ? -0.9 : 0.9));
    }
    /* his feet decide where he is: the foot on the ground never slides */
    function steps(dt, pace) {
      if (!st) return true;
      var was = T.ground(st, u); u += dt * pace;
      var end = u >= 1; gone += was - T.ground(st, min(1, u));
      if (end) {
        if (st.kind === "go") step("stop", 0); else { st = null; u = 0; }
      }
      if (mode === "out" || mode === "back") { var t = st ? clamp(gone / whole, 0, 1) : 1; x = mix(from[0], to[0], t); y = mix(from[1], to[1], t); }
      return !st;
    }

    /* at = the end of the line where he may get out, or null when the reader wants to drive on */
    function tick(dt, at, hurry) {
      dt = clamp(dt, 0.001, 0.06); time += dt;
      var fast = at ? 1 : clamp(hurry || 1, 1, 2.3) * 1.25, d = dt * fast, open = { rear: 0, front: 0 }, t, k;
      if (hold > 0) hold -= dt;
      if (at) scene = at;
      if (fade > 0) { fade = max(0, fade - dt / 0.2); if (!fade) { mode = "in"; sit = 1; st = null; } }
      else if (at && hold <= 0) {
        if (mode === "in") { mode = "rise"; x = SEAT[0]; y = SEAT[1]; sit = 1; st = null; face.v = look.v = 0; face.d = 0; }
        else if (mode === "sink") mode = "rise";
        else if (mode === "back") { mode = "out"; walk(0, HOME); }
      } else if (!at) {
        if (mode === "rise") mode = sit > 0.5 ? "sink" : "back";
        if (mode === "home" || mode === "out") { if (rear < 0.3) { mode = "back"; walk(0, WHEEL); } }
        if (mode === "back" && !st) { if (abs(x - WHEEL[0]) > 1 && sit <= 0) walk(0, WHEEL); else mode = "sink"; }
      }

      /* ---- where he is, and the two doors */
      var want = 0;
      if (mode === "rise") {
        open.front = 1; want = 62 * D * smooth((1 - sit) / 0.4);      /* he sits as the car looks, then swings his legs out */
        if (front > 0.5) sit = max(0, sit - d / 0.7);
        t = smooth(1 - sit); x = mix(SEAT[0], WHEEL[0], t); y = mix(SEAT[1], WHEEL[1], t);
        if (!sit) { mode = "out"; walk(0, HOME); }
      } else if (mode === "out") {
        open.front = gone / whole < 0.3 ? 1 : 0; want = st && st.kind === "go" ? 66 * D : 0;
        if (steps(d, 2.3)) { mode = "home"; acted = 0; x = HOME[0]; y = HOME[1]; }
      } else if (mode === "back") {
        open.front = gone / whole > 0.25 ? 1 : 0; want = -66 * D;
        steps(d, 2.3);
      } else if (mode === "sink") {
        open.front = sit < 0.8 ? 1 : 0; want = -62 * D * (1 - smooth((sit - 0.35) / 0.5));
        if (front > 0.45 || sit > 0) sit = min(1, sit + d / 0.5);
        t = smooth(sit); x = mix(WHEEL[0], SEAT[0], t); y = mix(WHEEL[1], SEAT[1], t);
        if (sit >= 1) mode = "in";
      } else if (mode === "home") {
        acted += dt; if (scene === "start" && at) { open.rear = acted > 0.7 ? 1 : 0; x = HOME[0] - 5 * (1 - smooth(rear)) * smooth(acted / 0.5); if (!st && acted < 1.4 && (acted < 0.3 || rear > 0.05 && rear < 0.5)) step("shift", 0); }
        steps(d, 2.6);
      }
      k = fade > 0 ? 16 : at ? 5.2 : 11; rear += (open.rear - rear) * (1 - exp(-k * d)); front += (open.front - front) * (1 - exp(-(fade > 0 ? 16 : 9) * d));
      if (abs(open.rear - rear) < 0.004) rear = open.rear; if (abs(open.front - front) < 0.004) front = open.front;

      /* ---- what he does */
      var m = st ? mix(st.m0, st.m1, smooth(u)) : 0, sd = st ? st.side : 1, swing = st ? -sd * cos(PI * (u - 0.08)) * m : 0;
      var L = down(1, swing), Rr = down(-1, -swing), hands = { l: 0, r: 0 }, bend = 0, lids = 1, gaze = 0, happy = 0.62, glee = 0, ha = 0, up = 0, head = 0, pr = 0, lean = 0;
      if (mode === "home" && at) {
        if (scene === "start") {
          var w = rear * SWING, tx = HINGE.rear[0] + DOOR * sin(w), ty = HINGE.rear[1] - DOOR * cos(w);
          if (acted > 0.25) { Rr = arm(reach(-1, (tx - x) / PX + 5, (y - ty) / PX + 3, 9, [-0.22, -0.35, -1]), [-0.75, -0.5, 0.25]); gaze = rear < 0.85 && acted < 1.6 ? -24 * D : 0; want = (rear < 0.85 ? -20 : -11) * D; lean = acted < 1.5 ? 0.5 * (1 - rear) : 0; }
          L = WAIST;
          if (acted > 1.25) {                        /* a small bow with his hand on his heart, then a smile: please, after you */
            t = (acted - 1.25) % 7.5; if (t < 2) { L = HEART; hands.l = 0.2; }
            bend = 17 * D * smooth((t - 0.2) / 0.5) * (1 - smooth((t - 1.25) / 0.6)); lids = 1 - 0.8 * smooth((t - 0.15) / 0.35) * (1 - smooth((t - 1.3) / 0.4));
            if (t > 1.9 && t < 4.6) { head = -2.6 * D; happy = 0.95; }
          }
        } else if (acted > 0.2 && acted < 3.15) {    /* the sampeah: thank you */
          L = pray(1); Rr = pray(-1); pr = 1; bend = 21 * D * smooth((acted - 0.95) / 0.55) * (1 - smooth((acted - 2.05) / 0.65)); lids = 1 - 0.8 * smooth((acted - 0.9) / 0.35) * (1 - smooth((acted - 2.15) / 0.4)); happy = 0.75;
        } else if (acted >= 3.15) {                  /* and goodbye: three and a half waves, a breath, again */
          t = (acted - 3.15) % 4.1; up = t < 2.75 ? 1 : 0; happy = 1; ha = up; glee = t > 0.35 && t < 2.6 ? 1 : 0; head = (2 + 3 * sin(2 * PI * (acted - 3.15) / 4.1)) * D;
        }
      } else if (mode === "sink" || mode === "rise") { bend = 46 * D * smooth(sit * 1.6); gaze = 0; }
      var B = ease(wave, up, dt, 9), beat = mode === "home" ? sin(2 * PI * 1.55 * ((acted - 3.15) % 4.1)) * B : 0, after = mode === "home" ? sin(2 * PI * 1.55 * ((acted - 3.15) % 4.1) - 0.9) * B : 0;
      if (up) { var a = 17 * D * beat, c = a + 11 * D * after; L = [unit([0.64, -0.5, 0.42]), unit([0.2 * cos(a) + 0.96 * sin(a), 0.96 * cos(a) - 0.2 * sin(a), 0.22]), unit([0.1 * cos(c) + sin(c), cos(c) - 0.1 * sin(c), 0.12])]; hands.l = 1; }
      turn(1, L, d, up && B > 0.85 ? 30 : 8.5); turn(-1, Rr, d, scene === "start" && mode === "home" && acted > 0.7 ? 16 : 8.5);
      press += (pr - press) * (1 - exp(-8.5 * d));
      ease(face, want, d, mode === "rise" || mode === "sink" ? 13 : 8.5); ease(look, face.v * (mode === "home" ? 0.5 : 0.9) + gaze, d, 9); ease(bow, bend, d, 13); ease(tilt, head, dt, 6); ease(smile, happy, dt, 6); ease(joy, glee, dt, 11); ease(laugh, ha, dt, 9);
      blink -= dt; if (blink < 0) { blink = 2.3 + Math.random() * 2.8; shut = 0.17; }
      if (shut > 0) { shut -= dt; lids *= 1 - 0.95 * sin(PI * clamp(shut / 0.17, 0, 1)); }
      var close = press > 0.9 && pr, low = smooth(sit);
      draw(R.solve({
        psi: face.v, st: st, u: u, zl: 0.9, zr: -0.9, lean: lean, breath: sin(2 * PI * time * 0.23), dip: 47 * low + (up ? 0.6 * abs(beat) : 0), twist: 0, bow: bow.v, arm: arms, headYaw: look.v, headNod: nod.v, headRoll: tilt.v, hair: [0, 0],
        cloth: { 1: [0, 0], "-1": [0, 0], coat: clamp(-face.d * 0.25, -2, 2) }, face: { open: lids, joy: joy.v, laugh: laugh.v * (0.55 + 0.45 * joy.v), smile: smile.v, look: clamp(-sin(look.v) * 1.6, -1.2, 1.2), brow: joy.v * 0.7 },
        hands: { press: close ? 1 : 0, 1: { wide: mix(0.78, 1, hands.l), open: hands.l, curl: 0.5 * (1 - hands.l), thumb: scene === "start" && mode === "home" ? 1 : -1, over: pr || (mode === "home" && scene === "start" && at) ? 1 : 0 }, "-1": { wide: 0.78, open: 0, curl: 0.5, thumb: 1, over: pr ? 1 : 0 } },
        wide: WIDE, high: HIGH, reach: REACH, stance: 1.45, sway: 0.45
      }));
      return { ready: mode === "in" || fade > 0, rear: rear, front: front };
    }

    var bones = null;
    function draw(J) {
      bones = J || bones;
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height);
      if (!bones || !W || (mode === "in" && !fade)) return;
      var q = dpr * PX; g.setTransform(q, 0, 0, q, dpr * (x - LEFT), dpr * (y - TOP));
      g.globalAlpha = fade > 0 ? fade : 1 - smooth((sit - 0.82) / 0.16); paint(g, bones, dark); g.globalAlpha = 1;
    }
    function fit() {                                 /* sharp on every screen */
      W = canvas.offsetWidth; H = canvas.offsetHeight; dpr = clamp(window.devicePixelRatio || 1, 2, 4);
      if (!W || !H) return;
      if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) { canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); }
      draw();
    }
    return {
      tick: tick, fit: fit,
      night: function (v) { dark = v; },
      wait: function (s) { hold = s; },              /* the car turns round first */
      place: function (at) {                         /* without the walk: in his place, or at the wheel */
        fade = 0; st = null; u = 0;
        if (at) { if (mode !== "home" || scene !== at) { acted = 0; rear = front = 0; } scene = at; mode = "home"; sit = 0; x = HOME[0]; y = HOME[1]; face.v = 0; face.d = 0; }
        else { mode = "in"; sit = 1; rear = front = 0; }
      },
      leave: function () { if (mode !== "in" && !fade) fade = 1; },      /* the reader is in a hurry: he bows out at once */
      door: function (name, v) { return "rotate(" + (v * SWING / D).toFixed(1) + " " + (HINGE[name][0] / CAR + 32).toFixed(2) + " " + (HINGE[name][1] / CAR + 70).toFixed(2) + ")"; },
      peek: function () { return { mode: mode, x: x, y: y, sit: sit, acted: acted, face: face.v, st: !!st }; }
    };
  }

  window.Chauffeur = { paint: paint, create: create, WIDE: WIDE, HIGH: HIGH, REACH: REACH, UPPER: UPPER, LOWER: LOWER };
})();
