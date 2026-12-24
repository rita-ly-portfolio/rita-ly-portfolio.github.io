/* The little Rita who walks the Career Timeline.

   She is drawn on a small canvas from a real skeleton (pelvis, spine, hips, knees, ankles, shoulders, elbows), not
   from pictures, so she can turn, walk and greet without a single cut between two drawings.

     solve()   puts every joint in its place for one moment of her walk
     paint()   dresses the skeleton: hair, face, open beige blazer, white trousers, suede loafers, laptop, bracelet
     create()  brings her to life on a canvas: site.js tells her how far the reader scrolled, she does the rest

   Units: she is 200 tall, her feet stand on 0. x = her left (the reader's right when she faces us), y = up, z = forward. */
(function () {
  "use strict";

  var PI = Math.PI, D = PI / 180, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max,
      sqrt = Math.sqrt, exp = Math.exp, atan2 = Math.atan2;
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function mix(a, b, t) { return a + (b - a) * t; }
  function smooth(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function wrap(a) { a = (a + PI) % (2 * PI); return (a < 0 ? a + 2 * PI : a) - PI; }
  /* a curve from a to b that leaves with speed ma and arrives with speed mb */
  function herm(a, ma, b, mb, t) {
    var q = t * t, c = q * t;
    return (2 * c - 3 * q + 1) * a + (c - 2 * q + t) * ma + (3 * q - 2 * c) * b + (c - q) * mb;
  }
  function mix3(a, b, t) { return [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]; }
  function add(a, b, k) { return [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]; }
  function unit(v) { var l = sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
  /* a limb's own space: roll leans the top to her left, pitch leans it forward, yaw turns it to her left */
  function frame(o, yaw, pitch, roll) {
    var cy = cos(yaw), sy = sin(yaw), cp = cos(pitch), sp = sin(pitch), cr = cos(roll), sr = sin(roll);
    return function (x, y, z, dir) {
      var x1 = x * cr + y * sr, y1 = y * cr - x * sr, y2 = y1 * cp - z * sp, z2 = z * cp + y1 * sp;
      return dir ? [x1 * cy + z2 * sy, y2, z2 * cy - x1 * sy] : [o[0] + x1 * cy + z2 * sy, o[1] + y2, o[2] + z2 * cy - x1 * sy];
    };
  }

  /* ------------------------------------------------------------------ her measures */
  var HIP = 102.5, THIGH = 46.5, SHIN = 45, ARM = 24.5, FORE = 22;
  var ANKLE = 9.5, HEEL = -6.5, BALL = 8.5, TOE = 15;
  var OFF = 0.22;                                   /* the rear foot leaves the ground this far into a step */
  var TILT = 16 * D, CT = cos(TILT), ST = sin(TILT);   /* we look at her from a little above */

  /* ------------------------------------------------------------------ one step
     st: side  the foot she stands on (1 her left, -1 her right)
         c, d  where that foot is at the start and at the end of the step (in front of her +, behind -)
         a, b  the same for the foot that swings
         vc, vd  how fast the ground passes at the start and at the end
         qs, q1  the standing foot: how high its toes are when it lands, how high its heel is at the end
         qa, q2, ql  the swinging foot: heel at the start, heel when it leaves the ground, toes when it lands
         up    how high it swings
         m0, m1  how much of the walk is in the body at the start and at the end (0 = standing) */
  function onGround(z, q) {                         /* flat, on its heel (q > 0), or rolling over its ball to the toe (q < 0) */
    var p = q > 0 ? HEEL : mix(BALL, TOE - 1, smooth((-q - 14 * D) / (40 * D))), s = sin(q), c = cos(q);
    return [ANKLE * c - p * s, z + p - p * c - ANKLE * s, q];
  }
  function ground(st, u) { return herm(st.c, st.vc, st.d, st.vd, u); }
  function standing(st, u) {
    var q = u < 0.17 ? st.qs * (1 - smooth(u / 0.17)) : u > 0.68 ? -st.q1 * Math.pow((u - 0.68) / 0.32, 2) : 0;
    var r = onGround(ground(st, u), q);
    return { y: r[0], z: r[1], q: q, bend: q < 0 ? -q : 0 };
  }
  function leaving(st, u) {
    var t = u / OFF, q = -herm(st.qa, st.qa * 1.35, st.q2, (st.q2 - st.qa) * 0.35, t);
    return onGround(st.a + ground(st, u) - st.c, q);
  }
  function swinging(st, u) {
    if (u < OFF) { var r = leaving(st, u); return { y: r[0], z: r[1], q: r[2], bend: -r[2] }; }
    var t = (u - OFF) / (1 - OFF), w = 1 - OFF, e = 0.01;
    var p = leaving(st, OFF), b = leaving(st, OFF - e), n = onGround(st.b, st.ql);
    return {
      y: herm(p[0], (p[0] - b[0]) / e * w, n[0], -3, t) + st.up * 28.9 * t * t * Math.pow(1 - t, 3),
      z: herm(p[1], (p[1] - b[1]) / e * w, n[1], st.vd * w, t),
      q: herm(p[2], (p[2] - b[2]) / e * w, st.ql, 0, t),
      bend: -p[2] * (1 - smooth(t / 0.3))
    };
  }

  /* ------------------------------------------------------------------ the skeleton
     s: psi (which way she faces, 0 = us), st + u (the step) or null, and the poses of her arms, head and laptop.
     chauffeur.js stands on the same skeleton and gives his own build: wide and high (shoulders), reach (arms), stance (feet
     apart), sway (how much the hips swing). Without them it is hers. */
  function solve(s) {
    var st = s.st, u = st ? s.u : 0, J = { psi: s.psi }, side = st ? st.side : 1, m = st ? mix(st.m0, st.m1, smooth(u)) : 0;
    var arc = sin(PI * u), cosu = cos(PI * u), rest = 1 - m, hips = s.sway === undefined ? 1 : s.sway;
    var foot = {}, l, r;

    /* feet */
    if (st) {
      l = standing(st, u); r = swinging(st, u);
      foot[side] = l; foot[-side] = r;
    } else {
      foot[1] = { y: ANKLE, z: s.zl, q: 0, bend: 0 };
      foot[-1] = { y: ANKLE, z: s.zr, q: 0, bend: 0 };
    }
    /* pelvis: over the standing leg, a little up as she passes over it; the hip of the swinging leg drops and goes forward */
    var sway = st ? side * 3.1 * arc * m * hips : 0;
    var px = sway + s.lean * 2.4 * rest;
    var py = HIP - m * 1.4 * (0.5 + 0.5 * cos(2 * PI * (u - 0.07))) + s.breath * 0.12 - s.dip;
    var pyaw = st ? -side * 8.5 * D * cosu * m * hips : 0;
    var proll = (st ? -side * 5.6 * D * sin(PI * Math.pow(u, 0.86)) * m * hips : 0) - s.lean * 3.2 * D * rest;
    var pel = frame([px, py, 0], pyaw, 1.5 * D * m, proll);
    /* chest: answers the hips the other way round, upright */
    var lag = st ? cos(PI * (u - 0.05)) : 0;
    var cyaw = (st ? side * 8 * D * lag * m : 0) + s.twist;
    var croll = (st ? side * 2.6 * D * arc * m : 0) + s.lean * 2.6 * D * rest;
    var w = pel(0, 12.5 + (st ? 0.8 * m * (arc - 0.64) : 0), 0);      /* she grows a little taller over each standing leg */
    var chest = frame(w, cyaw, (2.2 * m - 1.2) * D + s.bow * 0.5, croll);
    J.trunk = function (x, y, z) {                  /* a point of the body by its height when she stands straight */
      var t = smooth((y - 103) / 19);
      return mix3(pel(x, y - HIP, z), chest(x, y - HIP - 12.5, z), t);
    };
    J.turn = function (y) { return s.psi + mix(pyaw, cyaw, smooth((y - 103) / 19)); };
    J.chest = chest;
    J.chestYaw = cyaw;

    /* legs */
    J.leg = {};
    [1, -1].forEach(function (k) {
      var f = foot[k], w0 = (3.1 * m + 4.6 * rest) * (s.stance || 1), out = (5 + 5 * rest) * D * k;
      var spread = st && k !== side ? 1.5 * arc * m : 0;
      var A = [k * (w0 + spread) + sway * 0.12, f.y, f.z], H = pel(k * 6.1, -2.5, 0);
      var v = [A[0] - H[0], A[1] - H[1], A[2] - H[2]], d = sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]);
      var far = THIGH + SHIN - 0.05, dd = d < far - 0.9 ? d : far - 0.9 * exp((far - 0.9 - d) / 0.9), n = [v[0] / d, v[1] / d, v[2] / d];      /* the knee never locks */
      var a = (THIGH * THIGH - SHIN * SHIN + dd * dd) / (2 * dd), h = sqrt(max(0, THIGH * THIGH - a * a));
      var pole = [k * 0.13, 0, 1], q = pole[0] * n[0] + pole[1] * n[1] + pole[2] * n[2];
      pole = unit([pole[0] - q * n[0], pole[1] - q * n[1], pole[2] - q * n[2]]);
      J.leg[k] = { H: H, K: add(add(H, n, a), pole, h), A: A, q: f.q, bend: f.bend, out: out, flex: PI - Math.acos(clamp((THIGH * THIGH + SHIN * SHIN - dd * dd) / (2 * THIGH * SHIN), -1, 1)) };
    });

    /* arms: three directions each (upper arm, forearm, hand), in the space of the chest */
    J.arm = {};
    [1, -1].forEach(function (k) {
      var p = s.arm[k], S = chest(k * (s.wide || 14.4), s.high || 24.2, -0.6), U = chest(p[0][0], p[0][1], p[0][2], true), F = chest(p[1][0], p[1][1], p[1][2], true);
      var E = add(S, U, ARM * (s.reach || 1)), W = add(E, F, FORE * (s.reach || 1));
      J.arm[k] = { S: S, E: E, W: W, F: F, N: chest(p[2][0], p[2][1], p[2][2], true) };
    });
    J.laptop = s.laptop;
    J.skull = chest(0, 37.6, 1.6);                /* where her head turns and nods */
    J.head = { yaw: s.headYaw, nod: s.headNod + s.bow, roll: s.headRoll + (st ? -side * 1.3 * D * arc * m : 0) };
    J.hair = s.hair;
    J.cloth = s.cloth;
    J.face = s.face;
    J.hands = s.hands;
    return J;
  }

  /* ------------------------------------------------------------------ her colours */
  var C = {
    skin: [254, 226, 206], skin2: [246, 198, 173], skin3: [224, 152, 124],
    hair: [82, 60, 46], hair2: [110, 83, 64], hair3: [156, 124, 98], sheen: [204, 174, 146],      /* chocolate, kept neutral: no red */
    suit: [222, 200, 163], suit1: [236, 220, 190], suit2: [198, 170, 127], suit3: [156, 127, 84],
    cream: [255, 251, 243], cream2: [232, 220, 200],
    white: [254, 252, 247], white1: [240, 233, 220], white2: [219, 207, 187], white3: [178, 161, 130],
    suede: [189, 139, 92], suede1: [209, 163, 117], suede2: [147, 101, 60],
    gold: [198, 160, 82], gold1: [240, 214, 146],
    steel: [216, 219, 224], steel1: [238, 240, 243], steel2: [160, 166, 174], steel3: [112, 118, 127],
    tea: [202, 84, 14], tea1: [236, 132, 46],      /* her lenses: orange, a little dark */
    wire: [244, 222, 168], wire1: [253, 240, 208], wire2: [170, 124, 48], wire3: [140, 98, 34],      /* the pale gold of their frame, from light to shade */
    lips: [241, 148, 138], lips2: [203, 92, 84], blush: [255, 142, 132], brow: [126, 96, 76], iris: [70, 43, 32]
  };
  function ink(c, alpha) { return "rgba(" + (c[0] | 0) + "," + (c[1] | 0) + "," + (c[2] | 0) + "," + (alpha === undefined ? 1 : alpha) + ")"; }
  function blend(a, b, t) { return ink(mix3(a, b, clamp(t, 0, 1))); }

  /* ------------------------------------------------------------------ drawing tools */
  function soft(g, p, from) {                       /* a soft line through points */
    for (var i = from || 0; i < p.length - 1; i++) {
      var a = p[max(0, i - 1)], b = p[i], c = p[i + 1], d = p[min(p.length - 1, i + 2)];
      g.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]);
    }
  }
  function trace(g, p) { g.beginPath(); g.moveTo(p[0][0], p[0][1]); soft(g, p); }
  function line(g, p, color, w) { trace(g, p); g.strokeStyle = color; g.lineWidth = w; g.stroke(); }
  function loop(g, p) {                             /* a closed soft shape through points */
    var n = p.length; g.beginPath(); g.moveTo(p[0][0], p[0][1]);
    for (var i = 0; i < n; i++) {
      var a = p[(i + n - 1) % n], b = p[i], c = p[(i + 1) % n], d = p[(i + 2) % n];
      g.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]);
    }
    g.closePath();
  }
  function poly(g, p) { g.beginPath(); p.forEach(function (q, i) { if (i) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); }); g.closePath(); }
  function rounded(g, c, rad) {                     /* straight sides, round corners */
    var n = c.length; g.beginPath();
    c.forEach(function (b, i) {
      var a = c[(i + n - 1) % n], e = c[(i + 1) % n], la = max(0.01, sqrt(Math.pow(a[0] - b[0], 2) + Math.pow(a[1] - b[1], 2))), le = max(0.01, sqrt(Math.pow(e[0] - b[0], 2) + Math.pow(e[1] - b[1], 2)));
      var ra = min(rad, la / 2) / la, re = min(rad, le / 2) / le, x = b[0] + (a[0] - b[0]) * ra, y = b[1] + (a[1] - b[1]) * ra;
      if (i) g.lineTo(x, y); else g.moveTo(x, y);
      g.quadraticCurveTo(b[0], b[1], b[0] + (e[0] - b[0]) * re, b[1] + (e[1] - b[1]) * re);
    });
    g.closePath();
  }
  function dot(g, p, r, color) { g.beginPath(); g.arc(p[0], p[1], r, 0, 2 * PI); g.fillStyle = color; g.fill(); }
  function edges(p) {                               /* the two sides of a limb: p = [x, y, radius] along its middle */
    var l = [], r = [];
    p.forEach(function (q, i) {
      var a = p[max(0, i - 1)], b = p[min(p.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], d = sqrt(dx * dx + dy * dy) || 1;
      l.push([q[0] + dy / d * q[2], q[1] - dx / d * q[2]]); r.push([q[0] - dy / d * q[2], q[1] + dx / d * q[2]]);
    });
    return [l, r];
  }
  function limb(g, p, sag) {                        /* a limb with a round top; sag = how far its open end curves */
    var e = edges(p), n = p.length - 1, a = p[n - 1], b = p[n], dx = b[0] - a[0], dy = b[1] - a[1], d = sqrt(dx * dx + dy * dy) || 1;
    var back = e[1].slice().reverse(), top = p[0], ang = atan2(e[1][0][1] - top[1], e[1][0][0] - top[0]);
    g.beginPath(); g.moveTo(e[0][0][0], e[0][0][1]); soft(g, e[0]);
    if (sag === "round") { var an = atan2(e[0][n][1] - b[1], e[0][n][0] - b[0]); g.arc(b[0], b[1], b[2], an, an + PI, false); }
    else g.quadraticCurveTo(b[0] + dx / d * sag * 2, b[1] + dy / d * sag * 2, e[1][n][0], e[1][n][1]);
    soft(g, back);
    g.arc(top[0], top[1], top[2], ang, ang + PI, false);
    g.closePath();
    return e;
  }
  function hull(p) {                                /* the tight outline around a cloud of points */
    p = p.slice().sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
    function half(q) {
      var h = [];
      q.forEach(function (c) {
        while (h.length > 1) {
          var a = h[h.length - 2], b = h[h.length - 1];
          if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) <= 0) h.pop(); else break;
        }
        h.push(c);
      });
      h.pop(); return h;
    }
    return half(p).concat(half(p.reverse()));
  }
  function dress(g, fill, stroke, w) {              /* the outline is drawn first and half covered, so joints stay clean */
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = w * 2; g.stroke(); }
    g.fillStyle = fill; g.fill();
  }

  /* light from the upper left: the shape in shade, then the same shape a little aside in light */
  function lit(g, path, shade, light, dx, dy, edge, w) {
    path(); dress(g, shade, edge, w);
    g.save(); g.clip(); g.translate(dx, dy); path(); g.fillStyle = light; g.fill(); g.restore();
  }

  /* ------------------------------------------------------------------ dressing the skeleton */
  /* the jacket by height: half its width, half its depth */
  var COAT = [[146, 5.6, 5.2], [142.8, 10.8, 6.2], [139.4, 14.4, 6.6], [131, 13, 8.2], [126.5, 12.7, 9.2], [114.5, 8.8, 6.9], [105, 11.9, 8.7], [94.5, 14.2, 10]];
  function girth(y) {
    for (var i = 1; i < COAT.length; i++) if (y >= COAT[i][0]) {
      var a = COAT[i - 1], b = COAT[i], t = smooth(clamp((a[0] - y) / (a[0] - b[0]), 0, 1)) * 0.5 + clamp((a[0] - y) / (a[0] - b[0]), 0, 1) * 0.5;
      return [mix(a[1], b[1], t), mix(a[2], b[2], t)];
    }
    return [COAT[7][1], COAT[7][2]];
  }

  function paint(g, J, dark) {
    var cp = cos(J.psi), sp = sin(J.psi);
    function V(p) { var z = p[2] * cp - p[0] * sp; return [p[0] * cp + p[2] * sp, -p[1] * CT + z * ST, z]; }
    g.lineJoin = g.lineCap = "round";

    /* ---- the jacket's surface: a point by height and angle (0 = front, + = her left); what turns away folds onto the edge */
    function rim(y) { var h = J.turn(y), q = girth(y); return atan2(q[0] * cos(h), q[1] * sin(h)); }
    function on(y, deg, off) {
      var q = girth(y), r = rim(y), a = r - PI / 2 + clamp(wrap(deg * D - r + PI / 2), -PI / 2, PI / 2), o = off || 0;
      return swung(V(J.trunk((q[0] + o) * sin(a), y, (q[1] + o) * cos(a))), y);
    }
    function swung(p, y) { var w = smooth((108 - y) / 14); return [p[0] + J.cloth.coat * w, p[1], p[2]]; }      /* the lower jacket hangs free */
    function side(y, s, off) {
      var q = girth(y), a = rim(y) + (s < 0 ? PI : 0), o = off || 0;
      return swung(V(J.trunk((q[0] + o) * sin(a), y, (q[1] + o) * cos(a))), y);
    }
    function seen(y, deg) { return cos(wrap(deg * D - rim(y) + PI / 2)); }        /* 1 = facing us, below 0 = hidden */
    var facing = cos(J.turn(128));

    /* ---- shadow on the ground */
    [1, -1].forEach(function (k) {
      var f = J.leg[k].A, q = V([f[0], 0, f[2] + 3]), h = clamp((f[1] - ANKLE) / 26, 0, 1);
      g.save(); g.translate(q[0], q[1]); g.scale(1, 0.34);
      var s = g.createRadialGradient(0, 0, 1, 0, 0, 13);
      s.addColorStop(0, dark ? "rgba(0,0,0,.55)" : "rgba(92,68,30," + (0.3 - 0.2 * h) + ")"); s.addColorStop(1, "rgba(92,68,30,0)");
      g.fillStyle = s; g.beginPath(); g.arc(0, 0, 13, 0, 2 * PI); g.fill(); g.restore();
    });

    /* ---- hair: the part that falls behind her neck */
    var H = head(g, J, V, dark);
    H.back();

    /* ---- arms: the one on the far side goes first */
    var mid = V(J.trunk(0, 128, 0));
    function far(k) { return clamp((mid[2] - 1.5 - V(J.arm[k].S)[2]) / 5, 0, 1); }
    function sleeve(k, part) {                      /* part: draw only what lies below the middle of the upper arm */
      var a = J.arm[k], f = far(k), S = V(a.S), E = V(a.E), W = V(a.W), p = [];
      function on2(A, B, t) { return [mix(A[0], B[0], t), mix(A[1], B[1], t)]; }
      function at(A, B, t, r) { var q = on2(A, B, t); p.push([q[0], q[1], r]); }
      at(S, E, 0, 4.5); at(S, E, 0.3, 4.35); at(S, E, 0.68, 3.95);
      var q1 = on2(S, E, 0.86), q2 = on2(E, W, 0.16);
      [0.3, 0.7].forEach(function (t) { var q = on2(on2(q1, E, t), on2(E, q2, t), t); p.push([q[0], q[1], 3.75]); });
      at(E, W, 0.42, 3.6); at(E, W, 0.84, 3.15);
      if (part) {
        var c = on2(S, E, 0.66), up = on2(S, E, -0.5), dx = E[0] - S[0], dy = E[1] - S[1], d = sqrt(dx * dx + dy * dy) || 1, nx = -dy / d * 6, ny = dx / d * 6;
        g.save(); g.beginPath(); g.rect(-200, -300, 400, 400);
        g.moveTo(c[0] + nx, c[1] + ny); g.lineTo(up[0] + nx, up[1] + ny); g.lineTo(up[0] - nx, up[1] - ny); g.lineTo(c[0] - nx, c[1] - ny); g.closePath(); g.clip("evenodd");
      }
      /* shirt cuff, then the sleeve over it */
      g.lineCap = "butt";
      line(g, [on2(E, W, 0.8), on2(E, W, 0.965)], ink(C.white3), 6); line(g, [on2(E, W, 0.8), on2(E, W, 0.94)], ink(C.cream), 5);
      g.lineCap = "round";
      lit(g, function () { limb(g, p, 0.8); }, blend(mix3(C.suit, C.suit2, 0.75), C.suit2, f), blend(mix3(C.suit, C.suit1, 0.3), mix3(C.suit, C.suit2, 0.5), f), -1.7, -0.5, ink(C.suit3), 0.75);
      line(g, [on2(q1, E, 0.2), on2(E, q2, 0.9)], ink(C.suit3, 0.28), 0.7);      /* a fold inside the elbow */
      if (part) g.restore();
    }
    function wrist(k) {                              /* her fine gold bracelet, left wrist */
      var a = J.arm[k], E = V(a.E), W = V(a.W), dx = W[0] - E[0], dy = W[1] - E[1], d = sqrt(dx * dx + dy * dy) || 1, x = W[0] + dx / d * 0.9, y = W[1] + dy / d * 0.9;
      var px = -dy / d * 2, py = dx / d * 2;
      line(g, [[x - px, y - py], [x + dx / d * 0.8, y + dy / d * 0.8], [x + px, y + py]], ink([186, 144, 62]), 1);
      dot(g, [x + dx / d * 0.8 - px * 0.25, y + dy / d * 0.8 - py * 0.25], 0.45, ink(C.gold1));
    }
    function hand(k, o) {
      var a = J.arm[k], W = V(a.W), n = V(add(a.W, a.N, 10)), dx = (n[0] - W[0]) / 10, dy = (n[1] - W[1]) / 10, f = far(k);
      var l = max(0.45, sqrt(dx * dx + dy * dy)), ux = dx / l, uy = dy / l, wide = o.wide, s = o.thumb;
      function p(along, across) { return [W[0] + ux * along * l - uy * across, W[1] + uy * along * l + ux * across]; }
      function finger(a0, c0, a1, c1, r) {
        g.beginPath(); var A = p(a0, c0), B = p(a1, c1); g.moveTo(A[0], A[1]); g.lineTo(B[0], B[1]); g.lineWidth = r; g.stroke();
      }
      var skin = blend(C.skin, C.skin2, f * 0.5), rimc = ink(C.skin3), i, pass;
      for (pass = 0; pass < 2; pass++) {
        g.strokeStyle = pass ? skin : rimc; var x = pass ? 0 : 0.9;
        finger(2.2, s * 1.2 * wide, 5.4, s * (2.1 + 2.5 * o.open) * wide, 1.7 + x);
        for (i = 0; i < 4; i++) {
          var c = (i - 1.5) * 1.22 * wide, e = c * (1 + 0.95 * o.open), len = [10.4, 11.6, 11.2, 9.6][s > 0 ? 3 - i : i] - o.curl * 3;
          finger(4.6, c, len, e, 1.55 + x);
        }
        g.beginPath(); var A = p(-0.6, 0), B = p(4.2, 0); g.moveTo(A[0], A[1]); g.lineTo(B[0], B[1]); g.lineWidth = 3.1 + 2.3 * wide + x; g.stroke();
      }
      if (k === 1) wrist(1);
    }

    /* ---- laptop */
    function laptop() {
      var l = J.laptop, o = J.chest(l.c[0], l.c[1] - 115, l.c[2]), q = frame(o, J.chestYaw + l.yaw, l.pitch, l.roll), w = 12, h = 8.3, d = 0.8;
      function face(z) { return [[-w, h], [w, h], [w, -h], [-w, -h]].map(function (c) { return V(q(c[0], c[1], z)); }); }
      var b = face(-d), f = face(d), out = V(q(0, 0, 5))[2] > V(q(0, 0, 0))[2];
      rounded(g, out ? b : f, 1.6); dress(g, ink(C.steel2), ink(C.steel3), 0.8);
      var top = out ? f : b;
      rounded(g, top, 1.6);
      var s = g.createLinearGradient(top[0][0], top[0][1], top[2][0], top[2][1]);
      s.addColorStop(0, ink(C.steel1)); s.addColorStop(0.5, ink(C.steel)); s.addColorStop(1, ink([196, 200, 207]));
      dress(g, s, ink(C.steel3), 0.5);
      if (out) {                                     /* the mark on its lid */
        var m = V(q(0, 0, d)), ax = V(q(1, 0, d)), ay = V(q(0, 1, d));
        g.save(); g.transform(ax[0] - m[0], ax[1] - m[1], -(ay[0] - m[0]), -(ay[1] - m[1]), m[0], m[1]); g.scale(1.12, 1.12);
        g.fillStyle = ink(C.steel3);
        g.beginPath(); g.moveTo(0, -1.3); g.bezierCurveTo(0.9, -1.9, 2.4, -1.6, 2.4, 0.1); g.bezierCurveTo(2.4, 1.6, 1.3, 2.8, 0.5, 2.5); g.bezierCurveTo(0.2, 2.4, -0.2, 2.4, -0.5, 2.5);
        g.bezierCurveTo(-1.3, 2.8, -2.4, 1.6, -2.4, 0.1); g.bezierCurveTo(-2.4, -1.6, -0.9, -1.9, 0, -1.3); g.fill();
        g.beginPath(); g.ellipse(0.75, -2.3, 0.5, 0.95, 0.6, 0, 2 * PI); g.fill();
        dot(g, [2.7, 0.2], 0.85, ink([216, 219, 224]));
        g.restore();
      }
      return q;
    }
    function grip(q) {                               /* her fingers round the lower edge */
      var i, pass;
      for (pass = 0; pass < 2; pass++) for (i = 0; i < 4; i++) {
        var a = V(q(-8.4 + i * 2, -8.8, 1.2)), b = V(q(-7.6 + i * 2, -5.4 + (i === 0 || i === 3 ? -0.7 : 0), 1.4));
        g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.strokeStyle = pass ? ink(C.skin) : ink(C.skin3); g.lineWidth = pass ? 1.75 : 2.6; g.stroke();
      }
    }

    /* ---- legs and shoes */
    function shoe(k) {
      var L = J.leg[k], a = frame([L.A[0], L.A[1], L.A[2]], L.out, -L.q, 0), b = a(0, BALL * 0 - ANKLE, BALL), toe = frame(b, L.out, -L.q - L.bend, 0);
      function pt(x, y, z) { return V(z > BALL ? toe(x, y, z - BALL) : a(x, y - ANKLE, z)); }
      function disc(x, y, z, r) { for (var i = 0, o = []; i < 12; i++) { var t = i / 12 * 2 * PI; o.push(pt(x + r * cos(t), y, z + r * sin(t))); } return o; }
      function ball(x, y, z, r) { var c = pt(x, y, z); for (var i = 0, o = []; i < 12; i++) { var t = i / 12 * 2 * PI; o.push([c[0] + r * cos(t), c[1] + r * sin(t)]); } return o; }
      var sole = hull([].concat(disc(0, 0, -2.6, 3.3), disc(0, 0, 8, 4.1), disc(0, 0, 11.4, 3.4), disc(0, 1.7, -2.6, 3.3), disc(0, 1.7, 8, 4.1), disc(0, 1.7, 11.4, 3.4)));
      poly(g, sole); dress(g, ink(C.white), ink(C.white3), 0.75);
      var up = hull([].concat(ball(0, 5, -2.6, 3.4), ball(0, 5.6, 2.5, 3.5), ball(0, 4.5, 8, 3.8), ball(0, 4, 11.2, 3.1)));
      poly(g, up);
      var c = pt(0, 6, 6), s = g.createLinearGradient(c[0] - 4, c[1] - 4, c[0] + 4, c[1] + 4);
      s.addColorStop(0, ink(C.suede1)); s.addColorStop(0.55, ink(C.suede)); s.addColorStop(1, ink(C.suede2));
      dress(g, s, ink([118, 78, 44]), 0.5);
      if (cp > -0.1) {
        line(g, [pt(-3, 6.6, 4.4), pt(-2.8, 6.4, 8.4), pt(-1.6, 5.9, 11), pt(0, 5.6, 11.9), pt(1.6, 5.9, 11), pt(2.8, 6.4, 8.4), pt(3, 6.6, 4.4)], ink([118, 78, 44], 0.8), 0.7);
        line(g, [pt(-3.5, 6, 4.8), pt(0, 8.9, 5.4), pt(3.5, 6, 4.8)], ink([126, 84, 48]), 1.5);
        dot(g, pt(0.8, 8.4, 6.6), 0.95, ink(C.gold)); dot(g, pt(-0.9, 8.5, 6.6), 0.7, ink(C.gold1));
      }
    }
    var legs = {};                                   /* each leg's edges and colours, for the waist that shows under the open jacket */
    function trouser(k) {
      var L = J.leg[k], T = V(J.trunk(k * 5.6, 99, 0)), Hp = V(L.H), K = V(L.K), A = V(L.A), p = [], o = J.leg[-k], i;
      var behind = clamp((V(o.K)[2] + V(o.A)[2] - K[2] - A[2]) / 26 + 0.12, 0, 1);
      var dx = K[0] - A[0], dy = K[1] - A[1], d = sqrt(dx * dx + dy * dy) || 1, hem = [A[0] + dx / d * 0.4 + J.cloth[k][0], A[1] + dy / d * 0.4 + J.cloth[k][1]];
      function on2(P, Q, t) { return [mix(P[0], Q[0], t), mix(P[1], Q[1], t)]; }
      function at(P, Q, t, r) { var q = on2(P, Q, t); p.push([q[0], q[1], r]); }
      p.push([T[0], T[1], 7.8]); at(Hp, K, 0.14, 8); at(Hp, K, 0.4, 7.2); at(Hp, K, 0.64, 6.6);
      var a = on2(Hp, K, 0.76), b = on2(K, hem, 0.28);
      [0.28, 0.72].forEach(function (t) { var q = on2(on2(a, K, t), on2(K, b, t), t); p.push([q[0], q[1], 6.15]); });
      at(K, hem, 0.5, 6.3); at(K, hem, 0.78, 6.85); at(K, hem, 1, 7.6);
      /* the open end of the leg: how much of it looks at us */
      var n = unit([L.A[0] - L.K[0], L.A[1] - L.K[1], L.A[2] - L.K[2]]), see = clamp(-(n[1] * ST + (n[2] * cp - n[0] * sp) * CT), -0.12, 0.5) * 7.6;
      var e = edges(p), li = e[0][4][0] < e[1][4][0] ? e[0] : e[1], ri = li === e[0] ? e[1] : e[0];
      var shade = blend(mix3(C.white1, C.white2, 0.3), C.white2, behind), light = blend(C.white, mix3(C.white1, C.white2, 0.12), behind), first = T[0] < V(J.trunk(-k * 5.6, 99, 0))[0];
      legs[k] = { inner: first ? ri : li, outer: first ? li : ri, shade: shade, light: light };
      lit(g, function () { limb(g, p, see); }, shade, light, -2.6, -0.4, ink(C.white3), 0.8);
      limb(g, p, see); g.save(); g.clip();
      /* the pressed crease, wherever the front of the leg has turned to */
      var f = J.psi + L.out, m = (cos(f) > -0.15 ? sin(f) : -sin(f)) * 0.8, cr = [];
      for (i = 1; i < p.length; i++) cr.push([p[i][0] + (ri[i][0] - p[i][0]) * m, p[i][1] + (ri[i][1] - p[i][1]) * m]);
      line(g, cr, ink(C.white3, 0.6), 0.7); legs[k].crease = cr;
      /* soft folds where the knee bends */
      var w = clamp((L.flex - 0.45) / 0.6, 0, 1);
      if (w > 0) {
        line(g, [[li[5][0], li[5][1]], [p[5][0], p[5][1] + 2.2], [mix(p[5][0], ri[5][0], 0.7), p[5][1] + 2.6]], ink(C.white3, 0.45 * w), 0.8);
        line(g, [[li[5][0], li[5][1] + 3.4], [p[5][0] - 0.6, p[5][1] + 5.4]], ink(C.white3, 0.35 * w), 0.7);
      }
      g.restore();
    }
    var lz = [1, -1].sort(function (a, b) { return V(J.leg[a].K)[2] + V(J.leg[a].A)[2] - V(J.leg[b].K)[2] - V(J.leg[b].A)[2]; });

    /* ---- the jacket, the blouse and her neck */
    /* she wears it unbuttoned: where each front ends, [height, angle], from her neck down to the round corner at the hem (k = 1 her left) */
    var FRONT = [[146, 41], [137, 30], [126, 26], [113.6, 35], [105, 28.5], [99, 27.5], [96.2, 29.5], [94.9, 33], [94.5, 38]];
    function front(k) { return FRONT.map(function (f) { return on(f[0], f[1] * k); }); }
    function gone(k) { var v = seen(126, 26 * k); return v < (v < seen(126, -26 * k) ? 0.4 : 0.1); }      /* this front has turned out of sight: first the far one, behind her, then the near one */
    var open = !gone(1) || !gone(-1);                /* from behind nothing shows that it is open */
    function hem(v) { var q = girth(94.5), a = rim(94.5) - PI / 2 + v * D; return swung(V(J.trunk(q[0] * sin(a), 94.5, q[1] * cos(a))), 94.5); }      /* its lower edge, from left (-90) to right (90) */
    var nape = V(J.trunk(0, 140, 1)), skin = g.createLinearGradient(nape[0] - 5, 0, nape[0] + 5, 0);
    skin.addColorStop(0, ink(C.skin)); skin.addColorStop(0.5, ink(mix3(C.skin, C.skin2, 0.3))); skin.addColorStop(1, ink(C.skin2));

    function coat() {
      var ys = [142.8, 139.4, 135, 131, 126.5, 120, 114.5, 109, 103, 98, 94.5], L = ys.map(function (y) { return side(y, -1); }), R = ys.map(function (y) { return side(y, 1); }).reverse();
      var a = side(146, -1), b = side(146, 1), lo = [-67, -45, -22, 0, 22, 45, 67], l = front(-1), r = front(1);
      function edge(k) { var v = clamp(wrap(FRONT[8][1] * k * D - rim(94.5) + PI / 2), -PI / 2, PI / 2) / D; return lo.filter(function (w) { return (w - v) * k > 5; }).map(hem); }      /* the hem as far as each front */
      function whole() { g.beginPath(); g.moveTo(a[0], a[1]); soft(g, [a].concat(L)); soft(g, [L[10]].concat(lo.map(hem), [R[0]])); soft(g, R.concat([b])); g.closePath(); }
      function fronts() {
        var from = gone(-1) ? r[0] : a;
        g.beginPath(); g.moveTo(from[0], from[1]);
        if (!gone(-1)) { soft(g, [a].concat(L)); soft(g, [L[10]].concat(edge(-1), [l[8]])); soft(g, l.slice().reverse()); }
        if (!gone(1)) { g.lineTo(r[0][0], r[0][1]); soft(g, r); soft(g, [r[8]].concat(edge(1), [R[0]])); soft(g, R.concat([b])); }
        g.closePath();
      }
      var shape = open ? fronts : whole;
      if (open) {                                    /* first what she wears under it */
        whole(); g.save(); g.clip(); under(); g.restore();
        [-1, 1].forEach(function (k) { if (gone(k)) line(g, ys.slice(0, 8).map(function (y) { return side(y, k); }), ink(C.white3), 0.8); });
      }
      lit(g, shape, ink(mix3(C.suit, C.suit2, 0.8)), ink(mix3(C.suit, C.suit1, 0.15)), -3, -0.5, ink(C.suit3), 0.8);
      g.save(); shape(); g.clip();
      var da = open ? [64, 60, 61, 66] : [58, 48.72, 46.4, 55.1];
      [-1, 1].forEach(function (k) { if (seen(118, 58 * k) > 0.15) line(g, [on(130, da[0] * k), on(120, da[1] * k), on(113, da[2] * k), on(100, da[3] * k)], ink(C.suit3, 0.4), 0.7); });      /* waist darts */
      if (facing > -0.25) [-1, 1].forEach(function (k) { if (seen(104, 55 * k) > 0.25) line(g, [on(105, 42 * k), on(103.8, 68 * k)], ink(C.suit3, 0.8), 0.95); });      /* pockets */
      else {
        line(g, [on(144, 180), on(126, 180), on(114, 180), on(95, 180)], ink(C.suit3, 0.65), 0.75);
        line(g, [on(115, 125), on(114.2, 180), on(115, -125)], ink(C.suit3, 0.4), 0.75);
      }
      g.restore();
    }
    /* under the open jacket: a soft ivory silk blouse, its first button open, tucked into the waist of the trousers */
    function under() {
      function own(y, deg) { var p = on(y, deg); return [p[0] - J.cloth.coat * smooth((108 - y) / 14), p[1]]; }      /* her body does not swing with the jacket */
      poly(g, [on(147, -60), on(147, 60), on(130, 40), on(130, -40)]); g.fillStyle = skin; g.fill();      /* her neck and collarbone, a fine gold necklace */
      var d = on(137.6, 0); line(g, [on(144.6, -30), on(140, -13), d, on(140, 13), on(144.6, 30)], ink(C.gold), 0.45); dot(g, [d[0], d[1] + 0.3], 0.75, ink(C.gold));
      var vee = on(133, 0), cl = on(136, -34), cr2 = on(136, 34), silk = g.createLinearGradient(cl[0], 0, cr2[0], 0);
      silk.addColorStop(0, ink(C.cream)); silk.addColorStop(0.6, ink(C.cream)); silk.addColorStop(1, ink(mix3(C.cream, C.cream2, 0.7)));
      var a1 = on(146, -34), a2 = on(146, 34), low = own(106, 0)[1];
      g.beginPath(); g.moveTo(a1[0], a1[1]); soft(g, [a1, on(139.4, -14), vee]); soft(g, [vee, on(139.4, 14), a2]); g.lineTo(a2[0] + 16, a2[1]); g.lineTo(a2[0] + 16, low); g.lineTo(a1[0] - 16, low); g.lineTo(a1[0] - 16, a1[1]); g.closePath();
      dress(g, silk, ink(C.white3), 0.4);
      line(g, [vee, on(124, 0.4), own(110, 0.3)], ink(C.white3, 0.7), 0.5);
      [129, 121.6, 114.6].forEach(function (y) { dot(g, on(y, 1.6), 0.6, ink(C.white3)); dot(g, on(y, 1.4), 0.4, ink(C.cream)); });
      [-1, 1].forEach(function (k) { line(g, [on(133, 15 * k), on(124, 14 * k), own(112, 15 * k)], ink(C.white3, 0.35), 0.55); });      /* soft folds */
      function belt(y) { return [-90, -45, 0, 45, 90].map(function (v) { return own(y, rim(y) / D - 90 + v); }); }
      function up(from, q, n) {                      /* a line of the trousers, q, goes on up to the waistband: from there down to its point n, then along it */
        var a = q[max(0, n - 1)], b = q[n + 1], h = q[n][1] - from[1], d = h * 0.4 / max(1, b[1] - a[1]);
        g.moveTo(from[0], from[1]); g.bezierCurveTo(from[0], from[1] + h * 0.35, q[n][0] - (b[0] - a[0]) * d, q[n][1] - h * 0.4, q[n][0], q[n][1]); soft(g, q.slice(0, n + 3), n);
      }
      var top = belt(110.6), low2 = belt(108), m = own(108, 0);
      lz.forEach(function (k) {
        var t = legs[k], o = t.outer, w = low2[o[0][0] < t.inner[0][0] ? 0 : 4];
        lit(g, function () { g.beginPath(); up(m, t.inner, 1); g.lineTo(o[3][0], o[3][1]); soft(g, o.slice(0, 4).reverse()); g.lineTo(w[0], w[1]); g.closePath(); }, t.shade, t.light, -2.6, -0.4, ink(C.white3), 0.8);
        g.beginPath(); up(own(108, 38 * k), t.crease, 0); g.strokeStyle = ink(C.white3, 0.6); g.lineWidth = 0.7; g.stroke();
      });
      g.beginPath(); g.moveTo(top[0][0], top[0][1]); soft(g, top); g.lineTo(low2[4][0], low2[4][1]); soft(g, low2.slice().reverse()); g.closePath(); dress(g, ink(C.white), ink(C.white3), 0.55);
    }
    function neckline() {
      if (cos(J.head.yaw) < -0.3) return;
      /* neck */
      var a = nape, b = H.throat, l = front(-1).slice(0, 4), r = front(1).slice(0, 4);
      limb(g, [[b[0], b[1] - 3, 4.2], [mix(a[0], b[0], 0.6), mix(a[1], b[1], 0.6), 4.1], [a[0], a[1], 5.4]], 1); dress(g, skin, ink(C.skin3), 0.5);
      g.save(); g.clip(); g.beginPath(); g.ellipse(b[0] + 0.5, b[1] + 1.6, 6.4, 3.4, 0, 0, 2 * PI); g.fillStyle = ink(C.skin3, 0.36); g.fill(); g.restore();
      if (facing <= 0.02) return;
      /* the opening between the lapels, over her neck */
      g.save(); g.beginPath(); g.moveTo(l[0][0], l[0][1]); soft(g, l); g.lineTo(r[3][0], r[3][1]); soft(g, r.slice().reverse()); g.closePath(); g.clip(); under(); g.restore();
      /* its collar: two small points lying open */
      [-1, 1].forEach(function (k) {
        var n1 = on(147.4, 50 * k), n2 = on(145.4, 24 * k), n3 = on(137.4, 8 * k, 0.5), tip = on(134.2, 25 * k, 0.8), n4 = on(141.6, 43 * k, 0.5);
        g.beginPath(); g.moveTo(n1[0], n1[1]); soft(g, [n1, n2, n3]); g.lineTo(tip[0], tip[1]); soft(g, [tip, n4, n1]); g.closePath();
        dress(g, ink(k > 0 ? mix3(C.cream, C.cream2, 0.4) : C.cream), ink(C.white3), 0.5);
      });
      /* lapels: collar, notch, a long roll that ends where each front falls open */
      [1, -1].forEach(function (k) {
        var fill = blend(C.suit1, C.suit, k > 0 ? 0.75 : 0.1), f = k > 0 ? r : l, m = f[0];
        g.beginPath(); g.moveTo(m[0], m[1]);
        soft(g, [m, on(143, 62 * k), on(136.4, 62 * k)]);
        var t = on(135.4, 44 * k), u = on(134.6, 66 * k, 0.4); g.lineTo(t[0], t[1]); g.lineTo(u[0], u[1]);
        soft(g, [u, on(127, 57 * k, 0.3), on(119, 47 * k), f[3]]);
        soft(g, f.slice().reverse()); g.closePath();
        dress(g, fill, ink(C.suit3), 0.7);
      });
      if (seen(111.6, 51) > 0.3) {                   /* its gold button, undone, on her left front */
        var n = on(111.6, 51); dot(g, n, 1.5, ink([150, 112, 44])); dot(g, [n[0] - 0.15, n[1] - 0.2], 1.1, ink(C.gold)); dot(g, [n[0] - 0.45, n[1] - 0.5], 0.42, ink(C.gold1));
      }
    }

    /* ---- and now in order, from the back to the front */
    var press = J.hands.press > 0.5, away = facing < 0;
    function near(k) { return smooth((V(J.arm[k].S)[2] - mid[2] - 1.2) / 3.6); }      /* 1 = this shoulder is on our side */
    function arm(k, part) { if (!press && !(k < 0 && !away)) hand(k, J.hands[k]); sleeve(k, part); if (k > 0 && !press) wrist(1); }
    function over(k) { var a = near(k); if (a > 0.02) { g.save(); g.globalAlpha = a; arm(k, 0); g.restore(); } }
    if (away) laptop();
    arm(far(1) > far(-1) ? 1 : -1, 0); arm(far(1) > far(-1) ? -1 : 1, 0);
    lz.forEach(function (k) { shoe(k); trouser(k); });
    coat();
    neckline();
    if (away) { over(1); over(-1); }
    else {
      var q = laptop();
      over(-1); if (!press && !J.hands.grip) hand(-1, J.hands[-1]); sleeve(-1, 1); if (J.hands.grip) grip(q);
      if (J.hands.wave > 0.3 || press) { sleeve(1, press ? 1 : 0); if (!press) { hand(1, J.hands[1]); sleeve(1, 1); wrist(1); } } else over(1);
    }
    H.face();
    if (press) palms();

    function palms() {                               /* the sampeah: two palms together, fingertips up */
      var a = V(J.arm[1].W), b = V(J.arm[-1].W), x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2, n = V(add(J.arm[1].W, J.arm[1].N, 10)), h = n[1] - a[1];
      [-1, 1].forEach(function (s) {
        g.beginPath(); g.moveTo(x + s * 2.9, y + 2.4); g.bezierCurveTo(x + s * 3.6, y - 3, x + s * 2.9, y + h * 0.75, x + s * 1.3, y + h * 1.18);
        g.bezierCurveTo(x + s * 0.7, y + h * 1.3, x, y + h * 1.26, x, y + h * 1.1); g.lineTo(x, y + 3.2); g.closePath();
        dress(g, s < 0 ? ink(C.skin) : ink(mix3(C.skin, C.skin2, 0.45)), ink(C.skin3), 0.6);
        g.beginPath(); g.moveTo(x + s * 2.2, y + 0.5); g.quadraticCurveTo(x + s * 2.6, y + h * 0.35, x + s * 0.9, y + h * 0.62); g.strokeStyle = ink(C.skin3, 0.7); g.lineWidth = 0.7; g.stroke();
      });
      wrist(1);
    }
  }

  /* ------------------------------------------------------------------ her head
     A young, stylised face: big eyes set low, tiny nose, small smile, an oval with a small chin. Every feature sits on a
     round surface by angle and height, so her face turns like a real one. */
  function head(g, J, V, dark) {
    var c = V(J.skull), K = 0.9, yaw = wrap(J.head.yaw), cn = cos(J.head.nod), sn = sin(J.head.nod), cr = cos(J.head.roll), sr = sin(J.head.roll);
    var cx = c[0] + 18.6 * K * sr, cy = c[1] - 18.6 * K * cr, hair = J.hair, F = J.face;
    function put(X, y, Z) {
      var Y = y * cn - Z * sn; return [cx + (X * cr + Y * sr) * K, cy - (Y * cr - X * sr) * K];
    }
    function P(lon, y, r) { var a = clamp(lon * D + yaw, -88 * D, 88 * D); return put(r * sin(a), y, r * cos(a)); }
    function B(lon, y, r) { var a = clamp(wrap((180 + lon) * D + yaw), -88 * D, 88 * D); return put(r * sin(a), y, r * cos(a)); }      /* the same for the back of her head */
    function turned(lon) { return cos(lon * D + yaw); }
    function hang(p, y) { var w = smooth((-4 - y) / 32); return [p[0] + hair[0] * w, p[1] + hair[1] * w]; }
    /* the outline of her hair, half width by height: full at the crown, a loose wave down to the shoulder */
    var OUT = [[28.6, 0], [27.7, 6.6], [24.6, 12.6], [18.8, 17.4], [11, 20.3], [3, 21.3], [-4, 21.2], [-11, 20], [-17, 19.4], [-22, 20], [-26.4, 21.8]], deep = 1 + 0.09 * sin(yaw) * sin(yaw);      /* from the side a head is deeper than it is wide */
    var fore = sin(yaw) * sin(yaw);
    function half(y) { for (var i = 1; i < OUT.length; i++) if (y >= OUT[i][0]) return mix(OUT[i - 1][1], OUT[i][1], clamp((OUT[i - 1][0] - y) / (OUT[i - 1][0] - OUT[i][0]), 0, 1)); return OUT[OUT.length - 1][1]; }
    function rim(s, y, w) {                          /* how far out her hair reaches on this side; in profile her face comes out in front of it */
      return s * (w === undefined ? half(y) : w) * deep * (1 - (s * sin(yaw) > 0 ? 0.36 * fore * smooth((17 - y) / 12) : 0)) - sin(yaw) * 2.4 * smooth((y + 22) / 22);
    }
    function outline(s) { return OUT.map(function (o) { return hang(put(rim(s, o[0], o[1]), o[0], 0), o[0]); }); }
    function inside(s, x, y, more) { var e = rim(s, y) + s * (more || 0); return s > 0 ? min(x, e) : max(x, e); }      /* what turns away folds onto that edge */
    /* the ends: three soft layers turning out at the shoulder, [tip, the dip after it] from the outside in */
    function ends(s) { return [[[25.8, -30], [21.8, -30.4]], [[23.2, -33.6], [17.8, -32.4]], [[18.4, -35.6], [13.4, -31.6]]].map(function (e) { return e.map(function (q) { return hang(put(s * q[0], q[1], 0), q[1]); }); }); }
    function hemOut(e, from) {                       /* from the outside to the neck */
      var p = from; e.forEach(function (q) {
        g.quadraticCurveTo(mix(p[0], q[0][0], 0.42), q[0][1] - (q[0][1] - p[1]) * 0.18, q[0][0], q[0][1]); g.quadraticCurveTo(mix(q[0][0], q[1][0], 0.5), q[0][1] + 1.3 * K, q[1][0], q[1][1]); p = q[1];
      });
    }
    function hemIn(e, to) {                          /* the same edge, from the neck to the outside */
      for (var i = e.length - 1; i >= 0; i--) {
        var q = e[i], p = i ? e[i - 1][1] : to;
        g.quadraticCurveTo(mix(q[0][0], q[1][0], 0.5), q[0][1] + 1.3 * K, q[0][0], q[0][1]); g.quadraticCurveTo(mix(p[0], q[0][0], 0.42), q[0][1] - (q[0][1] - p[1]) * 0.18, p[0], p[1]);
      }
    }
    var throat = put(0, -20, 2 * cos(yaw));
    var coats = [ink(C.hair), ink(C.hair2), ink(C.hair3)];

    function behind() {                              /* the hair that falls behind her neck */
      var l = outline(-1), q = outline(1).reverse(), a = ends(-1), b = ends(1), away = clamp(-cos(yaw), 0, 1);
      g.beginPath(); g.moveTo(l[0][0], l[0][1]); soft(g, l); hemOut(a, l[10]); soft(g, [a[2][1], hang(put(-9, -33.6, 0), -33), hang(put(-4, -32.4, 0), -32), hang(put(0, -33.6, 0), -33), hang(put(4, -32.4, 0), -32), hang(put(9, -33.6, 0), -33), b[2][1]]); hemIn(b, q[0]); soft(g, q); g.closePath();
      var top = put(0, 26, 0), low = put(0, -34, 0), gr = g.createLinearGradient(0, top[1], 0, low[1]), shade = ink(mix3(C.hair, [40, 28, 22], 0.45 * (1 - away)));
      gr.addColorStop(0, shade); gr.addColorStop(0.3, away ? ink(mix3(C.hair, C.hair2, 0.9 * away)) : shade); gr.addColorStop(0.6, shade); gr.addColorStop(0.88, away ? ink(mix3(C.hair, C.hair2, 0.8 * away)) : shade); gr.addColorStop(1, shade);
      dress(g, gr, dark ? coats[2] : null, 0.6);
    }
    function face() {
      var i, v = cos(yaw);
      if (v > -0.15) {
        /* the face itself: a soft oval with a small chin */
        var R = [[90, 11, 16.8], [90, 3, 17.6], [88, -4.5, 17.4], [76, -10.9, 16.6], [57, -16.8, 15], [36, -21.3, 13.5], [15.5, -23.7, 12.8]], pts = [P(0, 23, 9), P(50, 20.8, 12)];
        R.forEach(function (q) { pts.push(P(q[0], q[1], q[2])); });
        for (i = R.length - 1; i >= 0; i--) pts.push(P(-R[i][0], R[i][1], R[i][2]));
        pts.push(P(-50, 20.8, 12));
        lit(g, function () { loop(g, pts); }, ink(mix3(C.skin, C.skin2, 0.5)), ink(C.skin), -1.9, -0.6, ink(C.skin3, 0.75), 0.3);
        if (abs(yaw) > 48 * D) {                     /* the small tip of her nose in profile */
          g.beginPath(); var n1 = P(0, -5.4, 17.2), n2 = P(0, -10.2, 20.2), n3 = P(0, -12.4, 16.8); g.moveTo(n1[0], n1[1]); g.quadraticCurveTo(mix(n1[0], n2[0], 0.35), mix(n1[1], n2[1], 0.75), n2[0], n2[1]); g.quadraticCurveTo(n2[0], n3[1], n3[0], n3[1]); g.fillStyle = ink(C.skin); g.fill();
        }
        g.save(); loop(g, pts); g.clip();
        var a = P(0, 24, 12), s = g.createLinearGradient(0, a[1], 0, a[1] + 11); s.addColorStop(0, ink(C.skin3, 0.34)); s.addColorStop(1, ink(C.skin3, 0)); g.fillStyle = s; g.fillRect(a[0] - 30, a[1] - 3, 60, 16);      /* shade under the hair */
        [-1, 1].forEach(function (k) {               /* fresh cheeks */
          if (turned(34 * k) < 0.1) return;
          var q = P(37 * k, -11.4, 18); g.save(); g.translate(q[0], q[1]); g.scale(turned(37 * k) / cos(37 * D), 0.62);
          var b = g.createRadialGradient(0, 0, 0.4, 0, 0, 4.9); b.addColorStop(0, ink(C.blush, 0.38 + F.joy * 0.14)); b.addColorStop(0.55, ink(C.blush, 0.22)); b.addColorStop(1, ink(C.blush, 0)); g.fillStyle = b; g.beginPath(); g.arc(0, 0, 4.9, 0, 2 * PI); g.fill(); g.restore();
        });
        if (v > 0.1) { nose(); mouth(); eye(-1); eye(1); } else eye(near);
        g.restore();
        temples();
      }
      if (v > -0.42) {                               /* the far side of her hair disappears behind her face as she turns */
        var first = sin(yaw) > 0 ? 1 : -1;
        lock(first); if (v > 0.3) bang(first);
        lock(-first); if (v > -0.05) bang(-first);
      }
      if (v > -0.05) line(g, [P(0, 27.6, 5), P(0, 25.2, 9), P(0, 23.2, 12)], ink(C.hair3, 0.75), 0.55);      /* the parting */
      if (v > -0.15) glasses();
      if (v < -0.1) { g.save(); g.globalAlpha = smooth((-0.1 - v) / 0.3); behind(); g.restore(); }
      if (v < 0.1) crown();
    }
    function eye(k) {
      var t = turned(27 * k); if (t < 0.12) return;
      var c = P(27 * k, -4.4, 18.8), w = t / cos(27 * D), o = F.open, b = F.brow;
      g.save(); g.translate(c[0], c[1]); g.rotate(J.head.roll); g.scale(K * w * k, K);      /* + x = towards her ear */
      /* brow: soft, light, nearly straight */
      g.beginPath(); g.moveTo(-4, -8 - b); g.quadraticCurveTo(0.6, -9.4 - b * 1.2, 5, -7.9 - b); g.strokeStyle = ink(C.brow, 0.8); g.lineWidth = 1.15; g.stroke();
      if (F.joy > 0.5) {                             /* eyes smiling shut */
        g.beginPath(); g.moveTo(-3.9, 1.4); g.quadraticCurveTo(0.2, -4.6, 4.3, 1.1); g.strokeStyle = ink([74, 46, 36]); g.lineWidth = 1.45; g.stroke();
        g.beginPath(); g.moveTo(3.8, 0.4); g.lineTo(5.3, -0.4); g.lineWidth = 0.85; g.stroke();
      } else {
        var h = 5.6 * o, d = 4.2 * (0.3 + 0.7 * o), gx = F.look * 0.8 * k / max(w, 0.4);
        var round = function () { g.beginPath(); g.moveTo(-4.1, 0.9); g.bezierCurveTo(-2.9, -h * 0.82, 2.2, -h * 0.98, 4.5, -0.5); g.bezierCurveTo(3.7, d * 0.95, -2.5, d * 1.08, -4.1, 0.9); g.closePath(); };
        round(); g.fillStyle = ink([255, 253, 250]); g.fill();
        g.save(); round(); g.clip();
        var s = g.createLinearGradient(0, -4, 0, 3.4); s.addColorStop(0, ink(C.iris)); s.addColorStop(0.5, ink([112, 70, 48])); s.addColorStop(1, ink([190, 130, 88]));
        g.beginPath(); g.arc(0.15 + gx, -0.45, 3.3, 0, 2 * PI); g.fillStyle = s; g.fill();
        dot(g, [0.15 + gx, -0.45], 1.6, ink([38, 22, 17]));
        g.restore();
        /* the lash line: fine at the inner corner, a little fuller and lifted at the outer one */
        g.beginPath(); g.moveTo(-4.2, 0.7); g.bezierCurveTo(-2.9, -h * 0.88, 2.2, -h * 1.04, 4.6, -0.7); g.quadraticCurveTo(5.3, -1.1, 5.9, -1.9); g.quadraticCurveTo(5.5, -0.2, 4.4, 0.1); g.bezierCurveTo(2, -h * 0.8, -2.6, -h * 0.68, -4.2, 0.7); g.closePath(); g.fillStyle = ink([74, 46, 36]); g.fill();
      }
      g.restore();
    }
    function sparkle(k) {                            /* the light in her eyes shines through the lenses */
      var t = turned(27 * k); if (t < 0.2 || F.joy > 0.5 || F.open < 0.6) return;
      var c = P(27 * k, -4.4, 18.8), w = t / cos(27 * D), gx = F.look * 0.8;
      dot(g, [c[0] + (gx - 1.15) * K * w, c[1] - 2 * K], 1.1 * K, "rgba(255,255,255,.95)"); dot(g, [c[0] + (gx + 1.25) * K * w, c[1] + 0.9 * K], 0.55 * K, "rgba(255,255,255,.8)");
    }
    function nose() {                                /* only a hint */
      line(g, [P(-1.9, -11, 20.6), P(0.2, -11.35, 21), P(2.3, -11, 20.6)], ink(C.skin3, 0.75), 0.6);
    }
    function mouth() {
      var o = F.laugh, s = F.smile, w = 10.4 + 2.8 * o + 1.2 * s, up = -14.4 + 0.5 * s, L = P(-w, up, 18.6), R = P(w, up, 18.6);
      if (o > 0.12) {                                /* a happy open smile */
        var top = [L, P(-6, -14.9, 19), P(0, -15.2, 19.2), P(6, -14.9, 19), R], low = [R, P(9.4, -16.6 - 1.2 * o, 19), P(4.6, -18.2 - 1.9 * o, 19), P(0, -18.7 - 2 * o, 19), P(-4.6, -18.2 - 1.9 * o, 19), P(-9.4, -16.6 - 1.2 * o, 19), L];
        g.beginPath(); g.moveTo(L[0], L[1]); soft(g, top); soft(g, low); g.closePath();
        g.save(); dress(g, ink([178, 74, 70]), ink(C.lips2), 0.4); g.clip();
        var t = P(0, -20.4 - 1.4 * o, 19); g.beginPath(); g.ellipse(t[0], t[1], 3.2, 2, 0, 0, 2 * PI); g.fillStyle = ink([248, 152, 142]); g.fill();
        g.beginPath(); g.moveTo(L[0], L[1] - 2); g.lineTo(R[0], R[1] - 2); g.lineTo(R[0], R[1]); soft(g, [R, P(6.6, -16.3, 19), P(0, -16.9, 19.2), P(-6.6, -16.3, 19), L]); g.closePath(); g.fillStyle = ink([255, 254, 252]); g.fill();
        g.restore();
      } else {                                       /* a small soft smile */
        g.beginPath(); g.moveTo(L[0], L[1]); soft(g, [L, P(-5.4, -15, 19), P(-1.9, -14.7, 19.2), P(0, -15.1, 19.2), P(1.9, -14.7, 19.2), P(5.4, -15, 19), R]); soft(g, [R, P(7.6, -16.3, 19), P(3.8, -17.6, 19.2), P(0, -17.9, 19.2), P(-3.8, -17.6, 19.2), P(-7.6, -16.3, 19), L]); g.closePath(); g.fillStyle = ink(C.lips, 0.85); g.fill();
        line(g, [L, P(-6, -15.7, 19), P(0, -16.3, 19.2), P(6, -15.7, 19), R], ink(C.lips2, 0.9), 0.6);
      }
    }
    function Q(x, y, z) { return put(x * cos(yaw) + z * sin(yaw), y, z * cos(yaw) - x * sin(yaw)); }
    /* her glasses: a squared aviator in fine pale gold wire, traced from a photograph of the pair Rita chose. A flat bar runs
       across the top, an engraved bridge arches under it, engraved blocks carry the arms. LENS is one lens, clockwise from the
       middle of its top; its corners are a touch squarer than the real ones, so they still show when she is 84 pixels tall.
       Every point: [out from the middle of her face, height] */
    var LENS = [[6.6, 0.95], [3.5, 0.6], [2.5, -0.22], [2.1, -1.95], [2.15, -3.7], [2.65, -5.95], [3.7, -8.15], [5.7, -9.6], [9.6, -9.95], [13.4, -9.72], [15.1, -8.15], [15.55, -4.5], [15.58, -1.55], [15.32, -0.3], [14.45, 0.52], [10.9, 0.93]];
    var near = sin(yaw) < 0 ? 1 : -1;                /* the side of her face that has turned towards us */
    function on(k, x, y, z) { return Q(k * x, y, 20.4 - 0.0135 * x * x + (z || 0)); }      /* the front curves gently round her face; z = how far a part stands out from it */
    function across(p, z) { return p.map(function (q) { return on(-1, q[0], q[1], z); }).concat(p.slice().reverse().map(function (q) { return on(1, q[0], q[1], z); })); }      /* the same on both sides, joined in the middle */
    function metal(w, shade, light, part) {          /* polished wire: shade along its edges, light along its middle */
      g.strokeStyle = shade; g.lineWidth = w; g.stroke(); g.strokeStyle = light; g.lineWidth = w * part; g.stroke();
    }
    function engraved(from, to, n, at) {             /* tiny leaves cut into the gold */
      g.beginPath();
      for (var i = 0; i < n; i++) { var x = mix(from, to, i / (n - 1)), s = i % 2 ? 0.2 : -0.2, a = at(x - 0.14, s), b = at(x + 0.14, -s); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); }
      g.strokeStyle = ink(C.wire3, 0.7); g.lineWidth = 0.2; g.stroke();
    }
    function arm(k) { return [Q(k * 17.4, -2.2, 14.4), Q(k * 18.2, -2.1, 9), Q(k * 18.6, -2.1, 3), Q(k * 18.6, -2.6, -5)]; }
    function temples() {                             /* the thin arms along both sides of her face, under the hair to her ears */
      [-1, 1].forEach(function (k) { if (-k * sin(yaw) > -0.12) { trace(g, arm(k)); metal(0.75, ink(C.wire2), ink(C.wire), 0.34); } });
    }
    function glasses() {
      var top = on(1, 8.5, 1)[1], low = on(1, 8.5, -9.9)[1];
      function down(stops) { var s = g.createLinearGradient(0, top, 0, low); stops.forEach(function (c, i) { s.addColorStop(i / (stops.length - 1), c); }); return s; }      /* colours from the top of the lenses to the bottom */
      var glass = down([ink(C.tea, 0.76), ink(mix3(C.tea, C.tea1, 0.45), 0.6), ink(C.tea1, 0.56)]), shade = down([ink(C.wire3), ink(C.wire2), ink(C.wire2)]), light = down([ink(C.wire), ink(C.wire1)]);
      [-1, 1].forEach(function (k) {                 /* the small pads on her nose */
        var p = [on(k, 1.75, -4.7, -1), on(k, 2.8, -6.5, -1)]; line(g, p, ink(C.wire2, 0.6), 1.05); line(g, p, ink(mix3(C.skin, C.cream, 0.5)), 0.75);
      });
      [-near, near].forEach(function (k) {
        var p = LENS.map(function (q) { return on(k, q[0], q[1]); });
        loop(g, p); g.fillStyle = glass; g.fill();   /* deeper at the top, clear enough for her eyes */
        g.save(); g.clip(); line(g, [on(k, k > 0 ? 11.8 : 5.2, 1.5), on(k, k > 0 ? 9.2 : 7.8, -10.5)], "rgba(255,255,255,.26)", 1.5); g.restore();      /* light on the glass */
        sparkle(k);
        loop(g, p); metal(0.8, shade, light, 0.34);
      });
      trace(g, across([[1.95, -3.1], [1.72, -1.8], [1.1, -1.35]], 0.5)); metal(1.05, ink(C.wire3), ink(C.wire), 0.5);      /* the bridge */
      engraved(-1.2, 1.2, 5, function (x, y) { return on(1, x, y - 1.35, 0.5); });
      line(g, across([[8.8, 1.55], [4, 1.55]], 0.4), ink(C.wire3), 1.1); line(g, across([[8.8, 1.35], [4, 1.35]], 0.4), ink(C.wire), 0.34);      /* the bar, resting on both lenses */
      [-1, 1].forEach(function (k) {
        var out = -k * sin(yaw), t = smooth((out - 0.04) / 0.16), p = arm(k);
        if (out < -0.8) return;
        if (t > 0) {                                 /* on the side that shows, the arm lies over her hair for a moment, then slips under it */
          var fade = function (c) { var s = g.createLinearGradient(p[0][0], 0, p[3][0], 0); s.addColorStop(0, ink(c, t)); s.addColorStop(0.25, ink(c, t * 0.9)); s.addColorStop(0.75, ink(c, 0)); return s; };
          trace(g, p); metal(0.75, fade(C.wire2), fade(C.wire), 0.34);
        }
        function block(x, y) { return Q(k * x, y - 2.2, 17.2 - (x - 15.4) * 0.6); }      /* the engraved block at the corner */
        g.lineCap = "butt"; trace(g, [block(15.4, 0), block(16.8, 0), Q(k * 17.5, -2.2, 14.2)]); metal(1.35, ink(C.wire3), ink(C.wire), 0.56); g.lineCap = "round";
        engraved(15.9, 16.9, 3, block);
      });
    }
    function lock(s) {                               /* one side of her hair, from the centre parting to the curl at her shoulder */
      var o = outline(s), inner = [[0, 21.8, 12], [14, 21, 14.6], [31, 17.8, 17.6], [45, 12.2, 19.4], [55, 5, 20.2], [59.5, -3, 20.3], [57, -11, 20], [50, -17.6, 19.6], [47, -23.6, 19.6], [42, -29, 19.2]].map(function (q) { var a = clamp(s * q[0] * D + yaw, -88 * D, 88 * D); return hang(put(inside(s, q[2] * sin(a), q[1]), q[1], q[2] * cos(a)), q[1]); });
      var e = ends(s), top = put(0, 26, 0), bot = put(0, -34, 0), gr = g.createLinearGradient(0, top[1], 0, bot[1]);
      gr.addColorStop(0, coats[0]); gr.addColorStop(0.26, ink(mix3(C.hair, C.hair2, 0.95))); gr.addColorStop(0.52, coats[0]); gr.addColorStop(0.78, ink(mix3(C.hair, C.hair2, 0.95))); gr.addColorStop(1, coats[0]);
      g.beginPath(); g.moveTo(inner[0][0], inner[0][1]); soft(g, inner); g.lineTo(e[2][1][0], e[2][1][1]); hemIn(e, o[10]); soft(g, o.slice().reverse()); g.closePath();
      dress(g, gr, dark ? coats[2] : null, 0.6);
      g.save(); g.clip();                            /* strands that catch the light */
      [0.26, 0.6].forEach(function (t, n) {
        line(g, inner.slice(1).map(function (q, j) { var e = o[min(10, j + 2)]; return [mix(q[0], e[0], t), mix(q[1], e[1], t)]; }), ink(C.hair3, [0.5, 0.34][n]), 0.7);
      });
            g.restore();
    }
    function bang(s) {                               /* her curtain bangs, blown out like a star's: a silky sweep from the parting over the temple, its end flipping out at the cheekbone */
      function at(q) {                               /* [sideways, height, depth] */
        var a = clamp(s * Math.asin(clamp(q[0] / q[2], -1, 1)) + yaw, -88 * D, 88 * D), out = s * sin(yaw) > 0 ? fore : 0;
        var y = q[1] - (s < 0 ? 1.3 * smooth((4 - q[1]) / 10) : 0), w = smooth((8 - q[1]) / 26);      /* her right side falls a little lower: never two identical rolls */
        var p = put(inside(s, q[2] * sin(a), y, max(0, q[0] - half(q[1])) * (1 - 0.75 * smooth(out * 2.2))), y, q[2] * cos(a));
        return [p[0] + hair[0] * w * 0.7, p[1] + hair[1] * w * 0.7];
      }
      function layer(a, b, from, bend, to) {          /* a = the edge towards her face, b = the outer edge; both run from the parting to the tip */
        var m = a.map(at), n = b.map(at), tip = m[m.length - 1], x = m[0], gr = g.createLinearGradient(x[0], x[1], mix(x[0], tip[0], 0.55), tip[1]);
        gr.addColorStop(0, ink(from)); gr.addColorStop(0.3, ink(mix3(from, bend, 0.5))); gr.addColorStop(0.66, ink(bend)); gr.addColorStop(1, ink(to));
        function shape() { g.beginPath(); g.moveTo(m[0][0], m[0][1]); soft(g, m); soft(g, [tip].concat(n.slice(0, -1).reverse())); g.closePath(); }
        shape(); g.fillStyle = gr; g.fill();
        return function (marks) {                     /* strands that follow the sweep */
          g.save(); shape(); g.clip();
          marks.forEach(function (h) { line(g, m.slice(h[3], h[4]).map(function (q, i) { var o = n[i + h[3]]; return [mix(q[0], o[0], h[0]), mix(q[1], o[1], h[0])]; }), h[2], h[1]); });
          g.restore();
        };
      }
      var glow = s < 0 ? 0.6 : 0.4, up = mix3(C.hair2, C.hair3, 0.3);
      var face = [[0.2, 22.8, 12], [3.4, 18, 16.8], [7, 12.8, 19.2], [10.8, 7.8, 20.2], [13.9, 2.8, 20.8], [15.7, -1.8, 21.2], [17.6, -6.2, 21.8], [20.4, -9.3, 23.2], [23, -9.6, 25], [25.2, -7.4, 26.8]];
      /* soft shadow on her face, then the darker underside of the roll */
      g.save(); g.globalAlpha = 0.18; g.translate(-0.7 * s, 1);
      layer(face.slice(0, 7), [[1.4, 23, 12.4], [8, 18, 17.2], [12, 13, 19.4], [15, 8, 20.6], [17, 3, 21.2], [18, -2, 21.6], [17.6, -6.2, 21.8]], [96, 58, 38], [96, 58, 38], [96, 58, 38]); g.restore();
      var under = mix3(C.hair, [40, 27, 20], 0.6);
      layer([[14.8, 0, 20.8], [16.2, -4.4, 21.2], [18.6, -9, 22.4], [21.8, -10.8, 24.2], [24.4, -9.7, 26.2], [25.2, -7.4, 26.8]], [[18, 0, 21.4], [19, -4, 21.8], [20.6, -7, 23], [22.6, -8.5, 24.6], [24.2, -8.5, 25.9], [25.2, -7.4, 26.8]], under, under, under);
      /* the long sweep */
      layer(face, [[0.2, 28.5, 6], [8.6, 26.5, 12], [14.6, 22, 17.4], [18.6, 16, 20], [20.6, 9.6, 21.2], [21.5, 3.4, 21.8], [21.7, -1.4, 22.2], [22.2, -4.8, 23.4], [23.4, -6.6, 25.2], [25.2, -7.4, 26.8]], C.hair, mix3(C.hair2, C.hair3, 0.2), C.hair2)(
            [[0.15, 0.6, ink(C.hair3, 0.5), 1, 10], [0.33, 1, ink(C.sheen, glow), 2, 9], [0.52, 0.55, ink(C.hair, 0.45), 1, 10], [0.7, 0.75, ink(C.hair3, 0.55), 2, 9]]);
      /* the shorter layer in front, rolling out above the brow */
      layer([[0.3, 22.4, 12], [2.8, 17.2, 17], [5.6, 12.2, 19.2], [8.9, 8, 20.2], [12.6, 5.2, 20.8], [16, 4.6, 21.4], [18.8, 6.4, 21.8]], [[1.2, 22.8, 12.4], [5.4, 18.2, 17.2], [9, 13.6, 19.4], [12.2, 9.8, 20.4], [14.8, 7.6, 21], [17, 6.7, 21.6], [18.8, 6.4, 21.8]], mix3(C.hair, C.hair2, 0.25), up, C.hair2)(
            [[0.45, 0.7, ink(C.sheen, glow * 0.85), 1, 6]]);
    }
    function crown() {                               /* seen from behind: the parting and the fall of her hair */
      var b = clamp(-cos(yaw), 0, 1);
      line(g, [B(0, 27.6, 5), B(0, 24, 11), B(0, 17, 17)], ink(C.hair3, 0.7 * b), 0.6);
      [-60, -34, -13, 13, 34, 60].forEach(function (a, n) { line(g, [B(a * 0.4, 19, 15), B(a * 0.9, 6, 20), B(a, -8, 20.4), hang(B(a * 0.94, -18, 19.8), -18), hang(B(a * 0.99, -29, 20.8), -29)], ink(C.hair3, (n % 2 ? 0.34 : 0.5) * b), 0.65); });
      line(g, [B(-44, 12.6, 19.6), B(-20, 15.2, 19), B(0, 15.8, 18.6), B(20, 15.2, 19), B(44, 12.6, 19.6)], ink(C.sheen, 0.4 * b), 1.5);
    }
    return { back: behind, face: face, throat: throat };
  }

  /* ------------------------------------------------------------------ her life
     create(canvas) returns { tick(dt, now) }. tick draws one frame and answers true while she still has something to do.
       now.dist   how many pixels of the line she covered since the last frame
       now.left   how many pixels the reader is still ahead of her
       now.dir    1 down the page, -1 back up (then we see her from behind)
       now.slope  how far the line leans here (sideways / down)
       now.aside  which way she looks when the line is straight (phones: towards the words)
       now.pose   "wai" the sampeah at the start, "walk", "bye" at the end */
  var TALL = 185;                                   /* her height on the canvas, in her own units */
  var ROOM = 192, FLOOR = 20;                       /* on the canvas: units above her feet and below them */
  function create(canvas, size) {
    if (!canvas.getContext || !canvas.getContext("2d")) return null;
    var g = canvas.getContext("2d"), scale = size ? size.tall / TALL : 0, time = 0, still = 9, since = 0, pose = "", dark = false;
    var st = null, u = 0, foot = -1, owed = 0, speed = 0, pace = 1.7, stride = 56, walked = 0;
    var blink = 2.4, shut = 0;
    function spring(w, v) { return { v: v || 0, d: 0, w: w }; }
    function ease(s, to, dt, w) {                   /* a soft approach without overshoot */
      var k = w || s.w, x = s.v - to, e = exp(-k * dt), b = s.d + k * x;
      s.v = to + (x + b * dt) * e; s.d = (s.d - k * b * dt) * e; return s.v;
    }
    var face = spring(6.4), look = spring(7), nod = spring(7), tilt = spring(5), lean = spring(4), wai = spring(8.5), bye = spring(7.5), joy = spring(10), smile = spring(6);
    var bones = null, drape = 0, hair = [0, 0, 0, 0], cloth = { 1: [0, 0], "-1": [0, 0], coat: 0 }, old = null;

    /* three directions per arm: upper arm, forearm, hand */
    var HOLD = [unit([-0.25, -0.97, -0.03]), unit([0.3, -0.66, 0.69]), unit([0.8, 0, 0.6])];
    var BAG = { c: [-7.6, 109.6, 13], a: [-14 * D, 0, 6 * D] }, TUCK = { c: [-17.5, 111, -1], a: [-58 * D, 0, 12 * D] };
    function WAI(k) { return [unit([0.12 * k, -0.93, 0.27]), unit([-0.7 * k, 0.64, 0.34]), unit([-0.06 * k, 1, 0.1])]; }
    function arc3(a, b, c, t) { var q = 1 - t; return unit([q * q * a[0] + 2 * q * t * b[0] + t * t * c[0], q * q * a[1] + 2 * q * t * b[1] + t * t * c[1], q * q * a[2] + 2 * q * t * b[2] + t * t * c[2]]); }
    function between(a, b, mid, t) { return [arc3(a[0], mix3(a[0], b[0], 0.5), b[0], t), arc3(a[1], mid[0], b[1], t), arc3(a[2], mid[1], b[2], t)]; }
    function swinging2(f, e, h) {                    /* her free arm: shoulder first, elbow and hand follow */
      var a = (23 * f - 3 * f * f) * D, b = a + (20 + 11 * e) * D, c = b + (7 + 5 * h) * D, out = 11 * D;
      return [unit([sin(out), -cos(a), sin(a)]), unit([sin(out + 7 * D) * 0.8, -cos(b), sin(b)]), unit([0.06, -cos(c), sin(c)])];
    }

    /* the next step: go on, close her feet, or turn on the spot */
    function next(kind) {
      var p = st, side = p ? -p.side : -foot, S = stride, go = kind === "go", turn = kind === "turn";
      var rest = { 1: 0.9, "-1": -0.9 };
      var n = {
        side: side, c: p ? p.b : rest[side], a: p ? p.d : rest[-side], vc: p ? p.vd : 0, qs: p ? p.ql : 0, qa: p ? p.q1 : 0, m0: p ? p.m1 : 0,
        d: go ? -0.53 * S : rest[side], b: go ? 0.47 * S : rest[-side], vd: go ? -S : 0, q1: go ? 21 * D : 0, ql: go ? 17 * D : 0, m1: go ? 1 : 0
      };
      n.q2 = p && p.q1 ? 54 * D : go ? 36 * D : 20 * D;
      n.up = turn ? 4.5 : p && p.q1 ? (go ? 8.5 : 7) : 7.5;
      n.kind = kind; foot = -side; st = n;
    }

    function tick(dt, now) {
      dt = clamp(dt, 0.001, 0.07); time += dt; since += dt;
      if (now.pose !== pose) { pose = now.pose; since = 0; }
      var dist = abs(now.dist);
      speed += (dist / dt - speed) * (1 - exp(-dt / 0.14));
      owed = min(1.4, owed + dist / 60);
      if (dist > 0.05 || now.left > 2) { still = 0; } else still += dt;

      /* ---- which way she faces: along the curve, round when the reader goes back up, to us when she stands */
      var along = clamp(Math.atan(now.slope) * 1.9 + 9 * D * Math.tanh(now.slope * 14) + now.aside, -34 * D, 34 * D), want;
      if (pose !== "walk") want = 0;
      else if (still > 0.5 && !st || still > 0.9) want = along * 0.35;
      else want = along + (now.dir < 0 ? PI : 0);
      want = face.v + wrap(want - face.v);
      ease(face, want, dt);
      var off = abs(wrap(want - face.v));

      /* ---- her steps */
      var moving = now.left > 9 || speed > 26 || owed > 0.75, fast = clamp((speed - 140) / 900, 0, 1);
      pace += ((1.72 + 0.42 * fast) - pace) * (1 - exp(-dt / 0.25));
      stride += ((57 + 5 * fast) - stride) * (1 - exp(-dt / 0.3));
      if (!st) {
        if (now.left > 3 || owed > 0.12) { next("go"); u = 0; }
        else if (off > 24 * D) { next("turn"); u = 0; }
      }
      if (st) {
        u += dt * pace * (st.kind === "turn" ? 1.25 : 1); owed = max(0, owed - dt * pace);
        if (u >= 1) {
          u -= 1; walked++;
          if (st.kind === "go") next(moving ? "go" : "stop");
          else if (now.left > 3) { var q = st; st = null; foot = q.side; next("go"); }
          else if (off > 24 * D) next("turn");
          else { foot = st.side; st = null; u = 0; owed = 0; }
        }
      }
      var m = st ? mix(st.m0, st.m1, smooth(u)) : 0, sd = st ? st.side : 1;
      function swing(lag) { return st ? -sd * cos(PI * (u - lag)) * m : 0; }

      /* ---- arms: carrying, the sampeah, goodbye */
      var W = ease(wai, pose === "wai" ? 1 : 0, dt), B = ease(bye, pose === "bye" && since > 0.25 ? 1 : 0, dt);
      var free = swinging2(swing(0.07), swing(0.17), swing(0.26)), beat = 0, after = 0, wave = 0;
      if (pose === "bye") {                           /* three and a half waves, a breath, again */
        var c = since % 3.5; wave = smooth(c / 0.3) * (1 - smooth((c - 2.35) / 0.4)); beat = sin(2 * PI * 1.5 * c) * wave; after = sin(2 * PI * 1.5 * c - 0.9) * wave;
      }
      var tw = 17 * D * beat, th = tw + 11 * D * after;
      var UP = [unit([0.62, -0.62, 0.42]), unit([0.2 * cos(tw) + 0.96 * sin(tw), 0.96 * cos(tw) - 0.2 * sin(tw), 0.22]), unit([0.1 * cos(th) + sin(th), cos(th) - 0.1 * sin(th), 0.12])];
      var left = between(free, WAI(1), [[0.1, -0.1, 1], [0, 0.2, 1]], W); if (B > 0.001) left = between(left, UP, [[0.62, 0.1, 0.78], [0.4, 0.5, 0.7]], B);
      var hold = HOLD, sway = swing(0.12) * 2.2 * D;
      hold = [unit([HOLD[0][0], HOLD[0][1], HOLD[0][2] - sway]), HOLD[1], HOLD[2]];
      var right = between(hold, WAI(-1), [[0.1, 0, 1], [0.1, 0.3, 1]], W);
      var bag = { c: mix3(BAG.c, TUCK.c, smooth(W)), yaw: mix(BAG.a[0], TUCK.a[0], smooth(W)), pitch: 0, roll: mix(BAG.a[2], TUCK.a[2], smooth(W)) + swing(0.15) * 1.6 * D };

      /* ---- the bow, her eyes, her smile */
      var bow = 0, lids = 1;
      if (pose === "wai" && since > 0.75) {
        var b = (since - 0.75) % 5.2, deep = since < 5.9 ? 20 : 12; bow = smooth(b / 0.6) * (1 - smooth((b - 1) / 0.8)) * deep * D; lids = 1 - 0.62 * smooth(b / 0.5) * (1 - smooth((b - 1.1) / 0.6));
      }
      blink -= dt; if (blink < 0) { blink = 2.4 + (time * 7.3 % 1) * 2.8; shut = 0.17; }
      if (shut > 0) { shut -= dt; lids *= 1 - 0.94 * sin(PI * clamp(shut / 0.17, 0, 1)); }
      var glad = ease(joy, pose === "bye" && since > 0.35 && (since % 3.5) < 2.45 ? 1 : 0, dt), happy = ease(smile, pose === "bye" ? 1 : pose === "wai" ? 0.75 : 0.5, dt);
      var turnHead = now.dir < 0 && off < 2 && abs(wrap(face.v)) > 60 * D ? face.v : wrap(face.v) * 0.42;
      if (abs(wrap(face.v)) > 60 * D) turnHead = wrap(face.v) * mix(0.42, 1, smooth((abs(wrap(face.v)) / D - 60) / 60));
      var hy = look.v + wrap(turnHead - look.v); ease(look, hy, dt, 9);
      ease(nod, pose === "walk" && st ? 2.5 * D : 0, dt);
      ease(tilt, pose === "bye" ? (2 + 3.4 * sin(2 * PI * since / 3.5)) * D : pose === "walk" && !st && still > 0.6 ? 1.6 * D : 0, dt);
      ease(lean, st ? 0 : pose === "wai" ? 0 : pose === "bye" ? -0.5 + 0.35 * sin(2 * PI * since / 3.5) : still > 0.2 ? -0.75 : 0, dt);

      var J = solve({
        psi: face.v, st: st, u: u, zl: 0.9, zr: -0.9, lean: lean.v, breath: sin(2 * PI * time * 0.24), dip: pose === "bye" ? 0.7 * abs(beat) : 0, twist: 0, bow: bow,
        arm: { 1: left, "-1": right }, laptop: bag, headYaw: look.v, headNod: nod.v + (st ? 0.7 * D * cos(2 * PI * u) * m : 0), headRoll: tilt.v,
        hair: [hair[0], hair[2]], cloth: cloth,
        face: { open: lids, joy: glad, laugh: smooth((B - 0.5) * 2) * (0.62 + 0.38 * glad), smile: happy, look: clamp(-sin(look.v) * 1.9, -1.3, 1.3), brow: glad * 0.9 + bow * 1.2 },
        hands: { press: W > 0.86 ? 1 : 0, grip: W < 0.3, wave: B, 1: { wide: mix(0.62, 1, B), open: B, curl: 0.55 * (1 - B), thumb: -1 }, "-1": { wide: 0.7, open: 0, curl: 0.5, thumb: 1 } }
      });

      /* ---- what follows her: hair and cloth have weight */
      var cp = cos(face.v), sp = sin(face.v), now2 = { hx: J.skull[0] * cp + J.skull[2] * sp, hy: J.skull[1], px: (J.leg[1].H[0] + J.leg[-1].H[0]) / 2 * cp, yaw: look.v, f: {} };
      [1, -1].forEach(function (k) { var A = J.leg[k].A; now2.f[k] = [A[0] * cp + A[2] * sp, -A[1] * CT + (A[2] * cp - A[0] * sp) * ST]; });
      if (old) {
        var vx = (now2.hx - old.hx) / dt, vy = (now2.hy - old.hy) / dt, vw = wrap(now2.yaw - old.yaw) / dt;
        var ax = clamp((vx - old.vx) / dt, -900, 900), ay = clamp((vy - old.vy) / dt, -900, 900);
        for (var left2 = dt; left2 > 0.0001; left2 -= 0.012) {
          var h = min(left2, 0.012);
          hair[1] += (-120 * (hair[0] + vw * 1.05) - 7.5 * hair[1] - ax * 1.5) * h; hair[0] = clamp(hair[0] + hair[1] * h, -7, 7);
          hair[3] += (-170 * hair[2] - 9 * hair[3] + ay * 0.8) * h; hair[2] = clamp(hair[2] + hair[3] * h, -2.2, 2.2);
          drape += (-150 * (cloth.coat + (now2.px - old.px) / dt * 0.05 + vw * 0.35) - 10 * drape) * h; cloth.coat = clamp(cloth.coat + drape * h, -2, 2);
        }
        [1, -1].forEach(function (k) { [0, 1].forEach(function (i) {
          var v = clamp(-(now2.f[k][i] - old.f[k][i]) / dt * 0.016, -3, 3); cloth[k][i] += (v - cloth[k][i]) * (1 - exp(-dt / 0.06));
        }); });
        now2.vx = vx; now2.vy = vy;
      } else { now2.vx = now2.vy = 0; }
      old = now2;

      draw(bones = J);
      return !!st || pose !== "walk" || off > 1 * D || still < 1.6;
    }

    function fit() {                                 /* the size comes from site.css (.girl); sharp on every screen */
      var w = canvas.clientWidth, h = canvas.clientHeight, q = clamp(window.devicePixelRatio || 1, 2, 4);
      if (!w || !h) return;
      size = { tall: h * TALL / (ROOM + FLOOR), ratio: q, x: w / 2, y: h * ROOM / (ROOM + FLOOR) }; scale = size.tall / TALL;
      if (canvas.width !== Math.round(w * q) || canvas.height !== Math.round(h * q)) { canvas.width = Math.round(w * q); canvas.height = Math.round(h * q); }
      if (bones) draw(bones);
    }
    function draw(J) {
      if (!size) fit();
      if (!size) return;
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height);
      var k = scale * size.ratio; g.setTransform(k, 0, 0, k, size.x * size.ratio, size.y * size.ratio);
      paint(g, J, dark);
    }
    return { tick: tick, fit: fit, greeting: function () { return pose === "wai" && since < 2.75; }, night: function (d) { dark = d; }, peek: function () { return { st: st, u: u, face: face.v, look: look.v, walked: walked, bones: bones, hair: hair.slice() }; } };
  }

  window.LittleRita = {
    create: create, solve: solve, paint: paint, D: D,
    /* the drawing tools, for chauffeur.js */
    kit: {
      clamp: clamp, mix: mix, smooth: smooth, wrap: wrap, mix3: mix3, add: add, unit: unit, frame: frame, ink: ink, blend: blend, soft: soft, trace: trace, line: line, loop: loop,
      poly: poly, dot: dot, edges: edges, limb: limb, hull: hull, dress: dress, lit: lit, ground: ground, CT: CT, ST: ST, ARM: ARM, FORE: FORE, ANKLE: ANKLE, BALL: BALL
    }
  };
})();
