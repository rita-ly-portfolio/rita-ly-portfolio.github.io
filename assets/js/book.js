/* ==========================================================================
   THE LITTLE BOOK — loaded only by index.html (Rita 2026-12-23: "an animation of a book flipping one page to another slowly but not too
   slow"). It stands in front of "My Bookshelf" on the next-chapter card: an open book whose pages turn one after the other, for ever.

   A page is a sheet of paper that bends: it leaves the right side at the spine first, its outer edge follows a little later. Drawn on a
   canvas, only while it is on the screen. Without a canvas the plain book symbol stays; for visitors who ask for less movement it lies still.
   ========================================================================== */
(function () {
  "use strict";
  var box = document.querySelector(".ce-book");
  if (!box) return;
  var canvas = document.createElement("canvas"), g = canvas.getContext && canvas.getContext("2d");
  if (!g) return;
  var calm = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  canvas.setAttribute("aria-hidden", "true");
  box.appendChild(canvas);
  box.classList.add("on");

  var TURN = 2.3, REST = 0.9;                    /* seconds: a page turning, and the moment of reading before the next one */
  var WIDE = 0.41, DEEP = 0.56;                  /* a page, as a share of the box */
  var LOOK = 50 * Math.PI / 180, SL = Math.sin(LOOK), CL = Math.cos(LOOK);      /* how steeply we look down on the book */
  var N = 26, LAG = 0.5;                         /* strips across a page; how far its outer edge stays behind */
  var LINES = [[0.16, 0.9], [0.27, 0.84], [0.38, 0.9], [0.49, 0.62], [0.63, 0.88], [0.74, 0.9], [0.85, 0.7]];      /* the printed lines: down the page, how long */

  var ink = {};
  function colours() {
    var cs = getComputedStyle(box);
    ["book-page", "book-shade", "book-line", "book-cover", "book-cover-edge", "book-edge", "plane-shadow"].forEach(function (k) { ink[k] = cs.getPropertyValue("--" + k).trim(); });
  }
  function mix(a, b, k) {                        /* two colours written as #rrggbb */
    var p = parseInt(ink[a].slice(1), 16), q = parseInt(ink[b].slice(1), 16);
    return "rgb(" + [16, 8, 0].map(function (s) { var x = p >> s & 255, y = q >> s & 255; return Math.round(x + (y - x) * k); }).join(",") + ")";
  }
  function smooth(x) { x = Math.max(0, Math.min(1, x)); return x * x * x * (x * (6 * x - 15) + 10); }

  /* the bend of a page from the spine to its outer edge; e = 0 lies on the right, 1 on the left */
  function sheet(e) {
    var x = 0, h = 0, out = [[0, 0, 0]];
    for (var i = 0; i < N; i++) {
      var s = (i + 0.5) / N, lie = 0.75 * Math.pow(1 - s, 2.2) - 0.1;
      var a = lie + (Math.PI - 2 * lie) * smooth(e * (1 + LAG) - LAG * s);
      x += Math.cos(a) / N; h += Math.sin(a) / N;
      out.push([x, h, a]);
    }
    return out;
  }
  var W = 0;
  function at(p, v, lift) { return [p[0] * WIDE * W, ((v - 0.5) * DEEP * SL - p[1] * WIDE * CL + (lift || 0)) * W]; }

  function paper(pts, moving) {
    var order = [], i;
    for (i = 0; i < N; i++) order.push(i);
    if (moving) order.sort(function (a, b) { return pts[a][1] + pts[a + 1][1] - pts[b][1] - pts[b + 1][1]; });      /* what is higher covers what is lower */
    g.lineJoin = "round";
    order.forEach(function (i) {
      var p = pts[i], q = pts[i + 1], a = q[2], A = at(p, 0), B = at(q, 0), C = at(q, 1), D = at(p, 1);
      function quad() { g.beginPath(); g.moveTo(A[0], A[1]); g.lineTo(B[0], B[1]); g.lineTo(C[0], C[1]); g.lineTo(D[0], D[1]); g.closePath(); }
      /* light from above, a little from the left; one full colour for each strip, so no seams show between them */
      var dark = 1 - Math.abs(Math.cos(a - 0.22));
      g.fillStyle = g.strokeStyle = mix("book-page", "book-shade", Math.min(0.8, 0.85 * dark + 0.22 * Math.pow(1 - (i + 0.5) / N, 5)));
      g.lineWidth = Math.max(1, W * 0.004);
      quad(); g.fill(); g.stroke();
      /* the edges of the sheet: without them it would melt into the white page */
      g.strokeStyle = ink["book-edge"]; g.lineWidth = Math.max(1, W * 0.005); g.lineCap = "round";
      g.beginPath(); g.moveTo(A[0], A[1]); g.lineTo(B[0], B[1]); g.moveTo(D[0], D[1]); g.lineTo(C[0], C[1]);
      if (i === N - 1) { g.moveTo(B[0], B[1]); g.lineTo(C[0], C[1]); }
      g.stroke();
      /* the printed lines, on both sides of the sheet */
      var s = (i + 0.5) / N, left = Math.cos(a) < 0;
      if (s > 0.15 && Math.abs(Math.cos(a)) > 0.12) {
        g.strokeStyle = ink["book-line"]; g.lineWidth = W * 0.011; g.lineCap = "round";
        g.beginPath();
        LINES.forEach(function (l) {
          /* every line begins at the left: at the spine on a right page, at the outer edge on a left one */
          if (left ? s > 0.9 || s < 1.05 - l[1] : s > l[1]) return;
          var m = at(p, l[0]), n = at(q, l[0]);
          g.moveTo(m[0], m[1]); g.lineTo(n[0], n[1]);
        });
        g.stroke();
      }
    });
  }

  function side(dir) {                           /* the cover and the edges of the pages below */
    var lie = sheet(dir > 0 ? 0 : 1), edge = 0.022;
    g.beginPath();
    [[0, -0.03], [1.06, -0.03], [1.06, 1.05], [0, 1.05]].forEach(function (c, i) {
      var p = at([c[0] * dir, -0.02], c[1], 0.02); if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]);
    });
    g.closePath();
    g.fillStyle = ink["book-cover"]; g.fill();
    g.strokeStyle = ink["book-cover-edge"]; g.lineWidth = Math.max(1, W * 0.012); g.lineJoin = "round"; g.stroke();
    for (var k = 3; k >= 1; k--) {
      g.beginPath();
      lie.forEach(function (p, i) { var q = at(p, 1, edge * k / 3); if (i) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); });
      lie.slice().reverse().forEach(function (p) { var q = at(p, 1, 0); g.lineTo(q[0], q[1]); });
      g.closePath();
      g.fillStyle = k % 2 ? ink["book-shade"] : ink["book-page"]; g.fill();
    }
    paper(lie, false);
  }

  function draw(t) {
    var u = t % (TURN + REST), e = Math.min(1, u / TURN);
    e = e + (0.5 - 0.5 * Math.cos(Math.PI * e) - e) * 0.5;      /* taken up gently, laid down gently */
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, W, W);
    g.translate(W / 2, W * 0.55);
    side(-1); side(1);
    if (e > 0 && e < 1) {
      var leaf = sheet(e), tip = leaf[N][0];
      /* the soft shadow of the turning page on the page below */
      var over = Math.sin(Math.PI * e);
      g.beginPath();
      [[0, 0], [tip, 0], [tip, 1], [0, 1]].forEach(function (c, i) { var p = at([c[0], 0.07], c[1]); if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); });
      g.closePath(); g.globalAlpha = 0.2 * over; g.fillStyle = ink["plane-shadow"]; g.fill(); g.globalAlpha = 1;
      paper(leaf, true);
    }
  }

  var time = 0, last = 0, raf = 0, seen = false;
  function size() {
    var w = Math.round(canvas.clientWidth * Math.min(3, Math.max(2, window.devicePixelRatio || 1)));
    if (w && w !== W) canvas.width = canvas.height = W = w;
  }
  function frame(now) {
    raf = 0;
    if (!seen || document.hidden) return;
    time += Math.min(60, last ? now - last : 0) / 1000;      /* after a pause it goes on from where it was */
    last = now;
    draw(time);
    raf = requestAnimationFrame(frame);
  }
  function run() { last = 0; if (calm) { if (W) draw(0); } else if (seen && !raf) raf = requestAnimationFrame(frame); }
  colours(); size(); if (W) draw(0);
  window.addEventListener("resize", function () { size(); if (W) draw(time); });
  document.addEventListener("visibilitychange", run);
  new MutationObserver(function () { colours(); if (W) draw(time); }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { seen = es[es.length - 1].isIntersecting; run(); }).observe(canvas);
  else { seen = true; run(); }
  window.littleBook = { draw: function (t) { time = t; draw(t); } };      /* for tests: one moment of the turning */
})();
