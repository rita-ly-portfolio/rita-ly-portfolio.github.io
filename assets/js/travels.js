/* ==========================================================================
   RITA LY — My Travels & Arts: the world map and the photographs (travels.html only; loaded after site.js)

    1  The map and its places (read from the list on the page)
    2  The camera: the part of the screen the map shows a place in, and the flight from one view to another
    3  The fine drawings (media/map/<place>.js), the national flag on the land (media/map/flags.js), the lines of latitude and longitude, the
       towns, the labels, the plane
    4  The light from home, as the opening begins
    5  The place on show: its photographs on the right, its name in the list, the map flying in (and back to the world);
       the plane's tour of every place
    6  The menu folds into one round button, which drops the menu down under the mouse and holds it there (computer)
    7  Pointing, pressing, keys, sizes, the start of the page

   Rita 2026-12-23, the opening: the page opens on the whole world alone, without the photographs. The plane goes from place to place in
   the order of the list, quite fast, each place named beside its town; after the last one of the list the photographs come in from the right
   and the page is as it was made on 2026-12-21: the map fills the screen and stays; her places are listed on the left like the menu of the
   other pages; the photographs of the place chosen fill the right side; a press on a place (map or list, also during the opening) flies the
   map there and shows its photographs; the country then wears its national flag, never on the whole world.
   The map is drawn by tools/travels_map.py (the numbers marked "= tool" must stay the same as there), the photographs by
   tools/travels_photos.py. Without JavaScript the page shows the map, the list and every city's photographs one after another.
   ========================================================================== */
(function () {
  "use strict";

  var voyage = document.getElementById("atlas");
  var svg = voyage && voyage.querySelector(".atlas-map");
  var root = document.documentElement;
  if (!svg) { root.classList.remove("world-first"); return; }
  var calm = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  var NS = "http://www.w3.org/2000/svg";
  function r2(n) { return Math.round(n * 100) / 100; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function smooth(x) { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }
  function wide() { return window.innerWidth >= 1181; }          /* the computer layout: the map fills the screen (part 14 of site.css) */
  /* true during the opening: the world has the page to itself and the photographs wait outside (html.world-first, set in the head of
     travels.html before the first picture; not when the address names a place, on "back", or for visitors who ask for less movement) */
  var worldFirst = root.classList.contains("world-first");

  /* ---------------------------------------------- 1. The map and its places */
  var VIEW = [-25, -19, 1050, 477], OY = 245, MAXZOOM = 120;                    /* = tool */
  var LON0 = 150;      /* = tool: the meridian in the middle of the map, in the Pacific between Southeast Asia and the United States */
  var MID = [VIEW[0] + VIEW[2] / 2, VIEW[1] + VIEW[3] / 2];
  /* Equal Earth (= tool): longitude, latitude to map units */
  var A1 = 1.340264, A2 = -0.081106, A3 = 0.000893, A4 = 0.003796, M = Math.sqrt(3) / 2, K = 1000 / (2 * Math.PI / (M * A1));
  function project(lon, lat) {
    var lam = (((lon - LON0 + 540) % 360) - 180) * Math.PI / 180, th = Math.asin(M * Math.sin(lat * Math.PI / 180)), t2 = th * th, t6 = t2 * t2 * t2;
    return [500 + K * lam * Math.cos(th) / (M * (A1 + 3 * A2 * t2 + t6 * (7 * A3 + 9 * A4 * t2))), OY - K * th * (A1 + A2 * t2 + t6 * (A3 + A4 * t2))];
  }

  var frame = voyage.querySelector(".atlas-frame"), stage = voyage.querySelector(".atlas-stage") || frame;
  var cam = svg.querySelector(".atlas-cam"), world = svg.querySelector(".atlas-world");
  var listNav = voyage.querySelector(".places"), listUl = voyage.querySelector(".places-list");
  var photos = document.getElementById("photos"), head = voyage.querySelector(".voyage-head");
  function ownText(el) {
    var t = "";
    [].forEach.call(el.childNodes, function (n) { if (n.nodeType === 3) t += n.nodeValue; });
    return t.replace(/\s+/g, " ").trim();
  }
  var places = [], byId = {}, cities = [], bySlug = {};
  [].forEach.call(document.querySelectorAll(".places .place"), function (li) {
    var id = li.getAttribute("data-place"), shapes = svg.querySelectorAll('.atlas-place[data-place="' + id + '"]');
    if (!shapes.length) return;
    var p = {
      id: id, li: li, i: places.length,
      name: li.querySelector(".place-name").textContent.trim(),
      fit: shapes[0].getAttribute("data-fit").split(" ").map(Number),
      cities: []
    };
    [].forEach.call(li.querySelectorAll("li[data-at]"), function (cl) {
      var at = cl.getAttribute("data-at").split(",").map(Number), a = cl.querySelector("a") || cl, small = cl.querySelector("small");
      var aside = small ? small.textContent.trim() : "";
      var c = {
        slug: cl.getAttribute("data-city"), name: ownText(a), aside: aside, li: cl, p: p,
        home: cl.hasAttribute("data-home"), xy: project(at[1], at[0]),
        section: photos && photos.querySelector('.city[data-city="' + cl.getAttribute("data-city") + '"]')
      };
      if (c.name === p.name) cl.classList.add("same");
      p.cities.push(c);
      cities.push(c);
      if (c.slug) bySlug[c.slug] = c;
    });
    p.mid = [0, 1].map(function (k) { return p.cities.reduce(function (s, c) { return s + c.xy[k]; }, 0) / p.cities.length; });
    places.push(p);
    byId[id] = p;
  });
  if (!places.length) { root.classList.remove("world-first"); return; }
  function shapesOf(p) { return svg.querySelectorAll('.atlas-place[data-place="' + p.id + '"]'); }
  var home = null;
  cities.forEach(function (c) { if (c.home) home = c; });
  var shown = cities.filter(function (c) { return c.section; });            /* the cities with photographs (Phnom Penh has none yet, but a section) */
  function hasPhotos(c) { return !!(c.section && c.section.querySelector(".shot")); }

  /* ---------------------------------------------- 2. The camera */
  /* The drawing stretches to the whole frame, whatever its shape: the visible part of the map is VIEW[2] units wide at s = 1, as tall as
     the frame's shape asks. view: the point of the map in the middle of the frame (x, y) and how much it is enlarged (s).
     A place is framed inside the free part of the screen: on a computer between the list (left) and the photographs (right). During the
     opening the photographs are not there yet, and the world takes the page from the middle of the list to the right edge. */
  var FW = 1, FH = 1, KX = 1, view = { x: MID[0], y: MID[1], s: 1 }, lastBox = "";
  function measure() {
    FW = frame.clientWidth || 1; FH = frame.clientHeight || 1; KX = FW / VIEW[2];
    var vh = VIEW[2] * FH / FW, box = r2(VIEW[0]) + " " + r2(MID[1] - vh / 2) + " " + VIEW[2] + " " + r2(vh);
    if (box !== lastBox) { svg.setAttribute("viewBox", box); svg.setAttribute("preserveAspectRatio", "none"); lastBox = box; }
  }
  function win() {                               /* the free part of the frame, in its own pixels */
    if (!wide()) return { L: 14, R: FW - 14, T: 14, B: FH - 14 };
    var fr = frame.getBoundingClientRect(), l = listUl.getBoundingClientRect();
    var hb = head ? head.getBoundingClientRect().bottom - fr.top + 22 : 92;      /* under the title and its two numbers, which stay over the map */
    if (worldFirst) return { L: OPEN[0], R: FW - OPEN[1], T: clamp(hb, 92, FH * 0.4), B: FH - FOOT };
    /* clear of the fade into the photographs (offsetLeft: where they stand, also while they are still sliding in) */
    return { L: clamp(l.right - fr.left + 40, 0, FW * 0.5), R: clamp(photos.offsetLeft - 72, FW * 0.5, FW), T: clamp(hb, 92, FH * 0.4), B: FH - FOOT };
  }
  var FOOT = 104;                                /* the bottom line, with the way on to the Bookshelf, has this much of the frame (= tool) */
  var OPEN = [180, 24];                          /* the opening: the world starts this far from the left edge and ends this far from the right one (= site.css) */
  function fitView(b, maxS, fx, fy) {            /* the view that frames box b (map units) in the free part of the screen */
    var w = win(), bw = Math.max(b[2] - b[0], 1e-3), bh = Math.max(b[3] - b[1], 1e-3);
    var s = Math.min((w.R - w.L) * (fx || 0.84) / (KX * bw), (w.B - w.T) * (fy || 0.78) / (KX * bh), maxS);
    return { x: (b[0] + b[2]) / 2 - ((w.L + w.R) / 2 - FW / 2) / (s * KX), y: (b[1] + b[3]) / 2 - ((w.T + w.B) / 2 - FH / 2) / (s * KX), s: s };
  }
  var BAND = places.reduce(function (b, p) { return [Math.min(b[0], p.fit[0]), Math.min(b[1], p.fit[1]), Math.max(b[2], p.fit[2]), Math.max(b[3], p.fit[3])]; }, [Infinity, Infinity, -Infinity, -Infinity]);
  var GLOBE = [12, 4, 992, 438];                 /* the whole drawn world, from coast to coast */
  /* the world: every country Rita has been to fills the free part of the screen from side to side, and the world stands in its middle.
     In the opening on a computer: the whole world, coast to coast */
  function worldView() {
    if (worldFirst && wide()) return fitView(GLOBE, 1.5, 1, 1);
    return fitView([BAND[0], VIEW[1] + 12, BAND[2], VIEW[1] + VIEW[3] - 34], 1.5, 0.96, 0.96);
  }
  function cityBox(c) {                          /* a city of a country with several: the region around it (= tool) */
    var f = c.p.fit, h = clamp(0.42 * Math.max(f[2] - f[0], f[3] - f[1]), 3.5, 24);
    return [c.xy[0] - h, c.xy[1] - h * 0.8, c.xy[0] + h, c.xy[1] + h * 0.8];
  }
  function viewOf(t) {                           /* t: { p: country, c: one of its cities, or null for the whole country } */
    if (!t) return worldView();
    if (t.c && t.p.cities.length > 1) return fitView(cityBox(t.c), MAXZOOM);
    return fitView(t.p.fit, MAXZOOM);
  }
  function toFrame(x, y) { return [FW / 2 + (x - view.x) * view.s * KX, FH / 2 + (y - view.y) * view.s * KX]; }
  var lastT = "";
  function apply() {
    var t = "translate(" + r2(MID[0] - view.x * view.s) + " " + r2(MID[1] - view.y * view.s) + ") scale(" + (Math.round(view.s * 1e4) / 1e4) + ")";
    if (t !== lastT) { cam.setAttribute("transform", t); lastT = t; }
    voyage.classList.toggle("zoomed", view.s > 2.4);
    layers();
    placePins();
    labels.forEach(function (l) { l.place(); });
  }
  /* The flight: the path a person would take, out and back in (van Wijk and Nuij, "Smooth and efficient zooming and panning",
     as d3 uses it), with a soft start and a soft landing. A, B: [x, y, width seen]. */
  function zoomPath(A, B) {
    var rho = Math.SQRT2, ux0 = A[0], uy0 = A[1], w0 = A[2], dx = B[0] - ux0, dy = B[1] - uy0, w1 = B[2], d2 = dx * dx + dy * dy, i, S;
    function cosh(x) { return ((x = Math.exp(x)) + 1 / x) / 2; }
    function sinh(x) { return ((x = Math.exp(x)) - 1 / x) / 2; }
    function tanh(x) { return ((x = Math.exp(2 * x)) - 1) / (x + 1); }
    if (d2 < 1e-12) {
      S = Math.log(w1 / w0) / rho;
      i = function (t) { return [ux0 + t * dx, uy0 + t * dy, w0 * Math.exp(rho * t * S)]; };
    } else {
      var d1 = Math.sqrt(d2), b0 = (w1 * w1 - w0 * w0 + 4 * d2) / (2 * w0 * 2 * d1), b1 = (w1 * w1 - w0 * w0 - 4 * d2) / (2 * w1 * 2 * d1),
        r0 = Math.log(Math.sqrt(b0 * b0 + 1) - b0), r1 = Math.log(Math.sqrt(b1 * b1 + 1) - b1);
      S = (r1 - r0) / rho;
      i = function (t) {
        var s = t * S, c0 = cosh(r0), u = w0 / (2 * d1) * (c0 * tanh(rho * s + r0) - sinh(r0));
        return [ux0 + u * dx, uy0 + u * dy, w0 * c0 / cosh(rho * s + r0)];
      };
    }
    i.S = Math.abs(S);
    return i;
  }
  var flight = 0, flying = false;
  function fly(to, done, instant, each, pace) {   /* each(e, t): called every frame of the flight (the plane rides along); pace: how many times longer */
    cancelAnimationFrame(flight);
    var path = zoomPath([view.x, view.y, VIEW[2] / view.s], [to.x, to.y, VIEW[2] / to.s]);
    var ms = calm || instant ? 0 : clamp(300 * path.S + 380, 700, 1400) * (pace || 1);
    if (!ms || path.S < 1e-4 && Math.abs(to.s - view.s) < 1e-4) {
      flying = false; voyage.classList.remove("flying"); view = { x: to.x, y: to.y, s: to.s }; if (onMap) raise(onMap.p); apply(); if (each) each(1, 1); if (done) done(); return;
    }
    var t0 = 0;
    flying = true;
    voyage.classList.add("flying");
    point(null);
    flight = requestAnimationFrame(function step(now) {
      if (!t0) t0 = now;
      var t = Math.min(1, (now - t0) / ms), e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, q = path(e);
      view = { x: q[0], y: q[1], s: VIEW[2] / q[2] };
      if (onMap && e > RISES) raise(onMap.p);
      apply();
      if (each) each(e, t);
      if (t < 1) { flight = requestAnimationFrame(step); return; }
      flight = 0; flying = false;
      voyage.classList.remove("flying");
      if (done) done();
    });
  }

  /* ---------------------------------------------- 3. The fine drawings, the lines of the globe, towns, labels, the plane */
  /* Each country Rita has been to has its region drawn in fine detail in media/map/<place>.js, and each city of a country with several
     cities its own (media/map/<city>.js), all by the tool. A drawing is fetched the moment someone points at its place, and takes over
     from the world drawing in the last part of the flight in: coastlines and borders sharpen as the place comes close. */
  var details = [];
  function aimOf(id) {                           /* how close the map comes for this drawing's place */
    var c = bySlug[id];
    if (c && c.p.cities.length > 1 && c.p.id !== id) return viewOf({ p: c.p, c: c }).s;
    return byId[id] ? viewOf({ p: byId[id], c: null }).s : 1;
  }
  window.atlasDetail = function (id, d) {
    if (details.some(function (x) { return x.id === id; })) return;
    var g = document.createElementNS(NS, "g"), inner = document.createElementNS(NS, "g");
    g.setAttribute("class", "atlas-detail");
    g.style.opacity = 0; g.style.visibility = "hidden";
    inner.setAttribute("transform", "translate(" + d.o[0] + " " + d.o[1] + ") scale(" + d.q + ")");
    function path(cls, dd, parent) { var e = document.createElementNS(NS, "path"); if (cls) e.setAttribute("class", cls); e.setAttribute("d", dd); (parent || inner).appendChild(e); return e; }
    path("atlas-land", d.land);
    if (d.lines) path("atlas-lines", d.lines);
    Object.keys(d.gold).forEach(function (k) {
      var q = byId[k];
      if (!q) return;
      var a = document.createElementNS(NS, "a");
      a.setAttribute("class", "atlas-place lit" + (onMap && onMap.p === q ? " here" : ""));
      a.setAttribute("href", "#" + k);
      a.setAttribute("data-place", k);
      a.setAttribute("aria-label", q.name);
      a.fromMap = "scale(" + 1 / d.q + ") translate(" + -d.o[0] + " " + -d.o[1] + ")";
      path("", d.gold[k], a);
      inner.appendChild(a);
    });
    g.appendChild(inner);
    details.push({ id: id, g: g, box: d.box, aim: aimOf(id), born: performance.now(), o: -1 });
    details.sort(function (a, b) { return a.aim - b.aim; });           /* the finest on top */
    details.forEach(function (x) { cam.appendChild(x.g); });
    if (flown) { dress(flown); wear(flown); }
    apply();
    if (!flying) fade();
  };
  var asked = {};
  function need(id) {
    if (!id || asked[id]) return;
    asked[id] = true;
    need("flags");
    var s = document.createElement("script");
    s.src = "media/map/" + id + ".js";
    s.async = true;
    s.onerror = function () { asked[id] = false; };
    document.head.appendChild(s);
  }
  function needAll(t) { if (!t) return; need(t.p.id); (t.c ? [t.c] : t.p.cities).forEach(function (c) { if (c.p.cities.length > 1) need(c.slug); }); }
  var fading = 0;
  function fade() {                              /* a drawing that arrives while the map stands still sharpens over 0.3s */
    cancelAnimationFrame(fading);
    fading = requestAnimationFrame(function step() {
      layers();
      if (details.some(function (d) { return performance.now() - d.born < 340; })) fading = requestAnimationFrame(step);
    });
  }
  /* The national flag on the land (Rita 2026-12-23): once the map has flown into a country, that country wears its flag; on the whole world
     everything keeps its gold. media/map/flags.js (tools/travels_flags.py) holds the flags and where each lies on the map. Every drawing lays
     it over its own shape of the country, so the edge of the flag is always the coast and the border on the screen.
     flown: the country whose flag is up. It comes with the last part of the flight in and goes as the map takes off again. Safari paints the
     map on the processor: there the flag rises the moment the map stands still and is down before it moves again, so the flight stays smooth.
     A flag that is not seen is taken out of the picture altogether (display: none), for the same reason. */
  var flags = null, flown = null, cuts = 0, furl = 0;
  var safari = /Apple/.test(navigator.vendor), RISES = safari ? 0.9999 : 0.6;      /* how far the flight has come when the flag rises */
  if (safari) voyage.style.setProperty("--flag-out", "140ms");
  window.atlasFlags = function (all) {
    var defs = document.createElementNS(NS, "defs");
    Object.keys(all).forEach(function (k) {
      var g = document.createElementNS(NS, "g");
      g.id = "flag-" + k;
      g.innerHTML = all[k].art;
      defs.appendChild(g);
    });
    svg.appendChild(defs);
    flags = all;
    if (flown) { raise(flown, true); if (!flying) { apply(); nameTowns(); } }      /* it came after the map had landed: the names make room for its emblem */
  };
  function dress(p) {                            /* lays the flag, unseen, over every shape of the country there is */
    var f = flags && flags[p.id];
    if (f) [].forEach.call(shapesOf(p), function (a) {
      if (a.flag) { a.flag.style.display = ""; return; }
      function make(tag, at, parent) { var e = document.createElementNS(NS, tag); Object.keys(at).forEach(function (n) { e.setAttribute(n, at[n]); }); parent.appendChild(e); return e; }
      var land = a.querySelector("path"), name = "land-" + (++cuts), g = document.createElementNS(NS, "g");
      land.id = name;
      g.setAttribute("class", "atlas-flag");
      make("use", { href: "#" + name }, make("clipPath", { id: name + "-cut" }, g));
      var on = make("g", { transform: a.fromMap || "scale(10)" }, make("g", { "clip-path": "url(#" + name + "-cut)" }, g));
      f.on.forEach(function (o) {                /* a country in several parts (Alaska and the other states) has a flag on each, in a window of its own */
        var part = o.length > 3 ? make("svg", { x: o[3], y: o[4], width: o[5], height: o[6] }, on) : on;
        make("use", { href: "#flag-" + p.id, transform: "translate(" + r2(o[0] - (o[3] || 0)) + " " + r2(o[1] - (o[4] || 0)) + ") scale(" + o[2] + ")" }, part);
      });
      a.parentNode.insertBefore(g, a.nextSibling);
      a.flag = g;
    });
  }
  /* where the emblem of the flag that is up lies on the screen (Angkor Wat, the moon and stars): the names of the towns keep clear of it */
  function emblems() {
    var f = flown && flags && flags[flown.id];
    return f ? f.marks.map(function (m) { var a = toFrame(m[0], m[1]), b = toFrame(m[2], m[3]); return [a[0], a[1], b[0], b[1]]; }) : [];
  }
  function wear(p) {
    places.forEach(function (q) { shapesOf(q).forEach(function (a) { a.classList.toggle("flagged", q === p && !!a.flag); }); });
    voyage.classList.toggle("has-flag", !!p && !!flags && !!flags[p.id]);
  }
  function raise(p, again) {                     /* p: null takes the flag down */
    if (p === flown && !again) return;
    flown = p;
    clearTimeout(furl);
    if (p) { dress(p); shapesOf(p).forEach(function (a) { if (a.flag) void getComputedStyle(a.flag).opacity; }); }      /* first unseen, so that it can come in softly */
    wear(p);
    furl = setTimeout(function () {              /* the others have faded */
      places.forEach(function (q) { if (q !== flown) shapesOf(q).forEach(function (a) { if (a.flag) a.flag.style.display = "none"; }); });
    }, 480);
  }

  /* which drawing shows: the finest one that holds the whole screen. It fades in over the world drawing (or a coarser one), which
     goes away underneath once it is complete */
  function layers() {
    var hw = FW / 2 / (view.s * KX), hh = FH / 2 / (view.s * KX), now = performance.now(), top = null, shown_ = [];
    details.forEach(function (d) {
      var b = d.box, mx = hw * 0.02, my = hh * 0.02;
      var inside = view.x - hw >= b[0] - mx && view.x + hw <= b[2] + mx && view.y - hh >= b[1] - my && view.y + hh <= b[3] + my;
      var o = inside ? smooth((view.s / d.aim - 0.78) / 0.19) * (calm ? 1 : smooth((now - d.born) / 300)) : 0;
      if (o > 0) shown_.push([d, o]);
    });
    shown_.forEach(function (e) { if (e[1] >= 0.999 && (!top || e[0].aim > top.aim)) top = e[0]; });
    details.forEach(function (d) {
      var e = shown_.filter(function (x) { return x[0] === d; })[0], o = e ? e[1] : 0;
      if (top && d.aim < top.aim) o = 0;                                  /* hidden under a complete finer drawing */
      if (Math.abs(o - d.o) < 0.004) return;
      d.o = o;
      d.g.style.opacity = r2(o);
      d.g.style.visibility = o > 0 ? "visible" : "hidden";
    });
    var w = top ? "hidden" : "visible";
    if (world.style.visibility !== w) world.style.visibility = w;
  }

  /* the lines of the globe, every 30 degrees, very faint under the land: the ocean reads as a map too */
  (function () {
    var g = document.createElementNS(NS, "path"), d = "";
    for (var k = -180; k <= 180; k += 30) {
      for (var lat = -58; lat <= 84; lat += 2) {
        var pt = k === 180 ? [1000 - project(LON0 - 180 + 1e-9, lat)[0], project(LON0, lat)[1]] : project(LON0 + k + (k === -180 ? 1e-9 : 0), lat);
        d += (lat === -58 ? "M" : "L") + r2(pt[0]) + " " + r2(pt[1]);
      }
    }
    [-30, 0, 30, 60].forEach(function (lat) { var a = project(LON0 - 180 + 1e-9, lat), b = [1000 - a[0], a[1]]; d += "M" + r2(a[0]) + " " + r2(a[1]) + "L" + r2(b[0]) + " " + r2(b[1]); });
    g.setAttribute("class", "atlas-grid");
    g.setAttribute("d", d);
    cam.insertBefore(g, cam.firstChild);
  })();

  /* towns: a small light on the gold; the name of the town on show beside it */
  var pinBox = document.createElement("div");
  pinBox.className = "atlas-pins";
  pinBox.setAttribute("aria-hidden", "true");
  stage.appendChild(pinBox);
  var pins = [];
  cities.forEach(function (c) {
    var el = document.createElement("span");
    el.className = "pin" + (c.home ? " home" : "");
    el.innerHTML = '<i class="pin-dot"></i><b class="pin-name"></b>';
    el.lastChild.textContent = c.name;
    pinBox.appendChild(el);
    c.pin = { el: el, name: el.lastChild, c: c, at: "" };
    pins.push(c.pin);
  });
  function placePins() {
    pins.forEach(function (pin) {
      var f = toFrame(pin.c.xy[0], pin.c.xy[1]), out = f[0] < -24 || f[0] > FW + 24 || f[1] < -24 || f[1] > FH + 24;
      var at = out ? "out" : "translate(" + r2(f[0]) + "px," + r2(f[1]) + "px)";
      if (at === pin.at) return;
      pin.at = at;
      pin.el.style.visibility = out ? "hidden" : "";
      if (!out) pin.el.style.transform = at;
    });
  }
  /* the names beside their points: the town on show, and (once the map has flown in) the other towns of its country. They keep clear
     of every other town, of each other, of the list and of the photographs. A name with no free place stays unwritten. */
  function nameTowns() {
    var t = onMap || here, mine = function (c) { return !!t && c.p === t.p && (!!onMap || !t.c || c === t.c); };
    pins.forEach(function (pin) {
      pin.el.classList.toggle("mine", !!t && pin.c.p === t.p);
      pin.el.classList.toggle("now", !!t && (t.c ? pin.c === t.c : pin.c.p === t.p));
      pin.el.classList.remove("named");
    });
    if (!t || flying || !onMap && arrival.on()) return;      /* on the whole world the label alone names a town: its neighbours lie a few pixels away */
    var w = win(), taken = [];
    pins.forEach(function (pin) {
      var f = toFrame(pin.c.xy[0], pin.c.xy[1]), s = mine(pin.c) ? 6 : 7;
      taken.push([f[0] - s, f[1] - s, f[0] + s, f[1] + s]);
    });
    emblems().forEach(function (m) { taken.push(m); });
    var hits = function (r) { return taken.some(function (q) { return r[0] < q[2] && q[0] < r[2] && r[1] < q[3] && q[1] < r[3]; }); };
    var tries = [[1, 0], [-1, 0], [1, -15], [1, 15], [-1, -15], [-1, 15]];
    var named = pins.filter(function (pin) { return mine(pin.c); });
    named.sort(function (a, b) { return (b.el.classList.contains("now") ? 1 : 0) - (a.el.classList.contains("now") ? 1 : 0); });
    named.forEach(function (pin) {
      var f = toFrame(pin.c.xy[0], pin.c.xy[1]), wd = pin.name.offsetWidth + 6, h = 20, spot = null;
      tries.some(function (q) {
        var y = f[1] + q[1], r = q[0] > 0 ? [f[0] + 9, y - h / 2, f[0] + 9 + wd, y + h / 2] : [f[0] - 9 - wd, y - h / 2, f[0] - 9, y + h / 2];
        if (r[0] < w.L - 30 || r[2] > w.R + 30 || r[1] < 2 || r[3] > FH - 2 || hits(r)) return false;
        spot = { t: q, r: r };
        return true;
      });
      pin.el.classList.toggle("named", !!spot);
      if (!spot) return;
      pin.el.classList.toggle("left", spot.t[0] < 0);
      pin.el.style.setProperty("--dy", spot.t[1] + "px");
      taken.push(spot.r);
    });
  }
  function ring(c, big) {                        /* one fine ring opens around a town and fades */
    if (calm || !c || !c.pin) return;
    var r = document.createElement("i");
    r.className = "pin-ring" + (big ? " big" : "");
    c.pin.el.appendChild(r);
    r.addEventListener("animationend", function () { r.remove(); });
  }

  /* The labels, all in Rita's format: a fine gold line, the country in small spaced capitals, the town under it. There are three: the place
     on show (it stays beside its town), the town the plane has just reached (the tour, part 5) and the place under the mouse, which also
     carries the invitation, the smallest line, in italics (Rita 2026-12-23). Only one of them is seen at a time. */
  var INVITATION = "See what I saw";
  /* On the whole world a label keeps clear of the gold and of the other towns: it stands beside its town, or just above or just under it,
     whichever covers the least (Seattle over Canada, Tucson over Mexico, Kuala Lumpur over Indonesia). Close by, it stands beside its town.
     gold: every piece of Rita's countries (mainland, islands), as a box in map units */
  var gold = [];
  [].forEach.call(world.querySelectorAll(".atlas-place path"), function (e) {
    e.getAttribute("d").split("M").forEach(function (piece) {
      var n = (piece.match(/-?\d*\.?\d+/g) || []).map(Number), x = n[0], y = n[1], b = [x, y, x, y];
      if (n.length < 4) return;
      for (var i = 2; i + 1 < n.length; i += 2) { x += n[i]; y += n[i + 1]; b = [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)]; }
      gold.push(b.map(function (v) { return v / 10; }));
    });
  });
  function stepAside(c, w, h, foot) {            /* how far up or down from its place beside the town, in pixels; foot: the invitation's line */
    var k = worldView().s * KX, best = 0, least = Infinity;
    [0, -0.38 * h - foot - 5, 0.62 * h + 5].forEach(function (dy, i) {
      var top = dy - 0.62 * h, r = [26, top, 16 + w, top + h + foot], cost = i ? 60 : 0;
      gold.forEach(function (g) {
        var a = [(g[0] - c.xy[0]) * k, (g[1] - c.xy[1]) * k, (g[2] - c.xy[0]) * k, (g[3] - c.xy[1]) * k];
        cost += Math.max(0, Math.min(r[2], a[2]) - Math.max(r[0], a[0])) * Math.max(0, Math.min(r[3], a[3]) - Math.max(r[1], a[1]));
      });
      cities.forEach(function (o) {              /* its line does not stand at another town */
        var x = (o.xy[0] - c.xy[0]) * k, y = (o.xy[1] - c.xy[1]) * k;
        if (o !== c && x > 2 && x < 30 && y > r[1] - 4 && y < r[3] + 4) cost += 2500;
      });
      if (cost < least) { least = cost; best = dy; }
    });
    return best;
  }
  var labels = [];
  function label(cls) {
    var el = document.createElement("div"), me = { el: el, c: null, xy: null, aside: 0 };
    el.className = "arrival" + cls;
    el.setAttribute("aria-hidden", "true");
    el.innerHTML = '<span class="arr-country"></span><span class="arr-city"></span><span class="arr-go">' + INVITATION + '<i class="fa-solid fa-arrow-right"></i></span>';
    stage.appendChild(el);
    me.show = function (c, xy) {                 /* xy: the point of the map it stands at (its town, unless told otherwise) */
      el.children[0].textContent = c.name === c.p.name ? "" : c.p.name;
      el.children[1].textContent = c.name;
      me.c = c;
      me.xy = xy || c.xy;
      me.aside = stepAside(c, el.offsetWidth, el.offsetHeight, cls === " tip" ? 19 : 0);
      el.style.transition = "none";              /* every time it comes in anew, also when it goes from one place straight to the next */
      el.classList.remove("on");
      me.place(true);
      void el.offsetWidth;
      el.style.transition = "";
      el.classList.add("on");
    };
    me.hide = function () { el.classList.remove("on"); };
    me.on = function () { return el.classList.contains("on"); };
    me.place = function (now) {
      if (!me.c || (!now && !me.on())) return;
      var f = toFrame(me.xy[0], me.xy[1]), w = el.offsetWidth, h = el.offsetHeight, room = win();
      var right = f[0] + 16 + w <= room.R + 30, x = right ? f[0] + 16 : f[0] - 16 - w;
      var top = f[1] - h * 0.62;
      emblems().forEach(function (m) {           /* just above or just under the emblem of the flag, never on it (not further away than its own height) */
        if (x > m[2] + 6 || x + w < m[0] - 6 || top > m[3] + 4 || top + h < m[1] - 6) return;
        var up = top + h - (m[1] - 6), down = m[3] + 4 - top;
        if (Math.min(up, down) < h * 1.1) top += up < down ? -up : down;
      });
      var y = clamp(top + me.aside * (1 - smooth((view.s - 1.6) / 1.4)), 6, FH - h - 28);      /* from the whole world to close by it glides beside its town */
      el.classList.toggle("left", !right);
      el.style.transform = "translate(" + Math.round(x) + "px," + Math.round(y) + "px)";
    };
    labels.push(me);
    return me;
  }
  var arrival = label(""), tourLabel = label(" tour-label"), tip = label(" tip");

  function cityOf(t) { return t ? (t.c || t.p.cities[0]) : null; }      /* a country seen whole lands on its first town (Phnom Penh, Seattle) */
  function townsOf(t) { return t.c ? [t.c] : t.p.cities; }
  /* the place on show: its label stays beside its town, whose own small name gives way to it */
  function standing() { return arrival.c; }
  function showArrival(t) {
    var c = cityOf(t);
    arrival.show(c);
    pins.forEach(function (pin) { pin.el.classList.toggle("labelled", pin.c === c); });
  }
  function hideArrival() { arrival.hide(); pins.forEach(function (pin) { pin.el.classList.remove("labelled"); }); }

  /* What the mouse points at (t: a place as go() takes it, { p, c }; null: nothing). Its country glows, its row in the list lights and its label
     comes beside its town, or beside the mouse when the town itself is out of sight (at: that point of the map; false: no label). The place
     already on show keeps the label it has, which then carries the invitation too. The plane's tour waits meanwhile. */
  var aimed = null;
  function point(t, at) {
    if (t === aimed || same(t, aimed)) return;
    var c = cityOf(t), its = !!t && !!onMap && arrival.on() && arrival.c === c;
    [[aimed, false], [t, true]].forEach(function (k) {
      if (!k[0]) return;
      shapesOf(k[0].p).forEach(function (s) { s.classList.toggle("hot", k[1]); });
      k[0].p.li.classList.toggle("hot", k[1]);
      cityOf(k[0]).li.classList.toggle("hot", k[1]);
    });
    aimed = t;
    arrival.el.classList.toggle("asks", its);
    var alone = !!t && !its && at !== false;
    if (alone) { tip.show(c, at); tip.el.classList.toggle("asks", townsOf(t).some(hasPhotos)); } else tip.hide();
    voyage.classList.toggle("tip-on", alone);
    voyage.classList.toggle("aiming", !!t);
    if (t) tourPause();
  }

  /* The plane between two places (Rita 2026-12-21: "a plane flying from that city to that city… quite fast… always showing the country name
     and city name when the plane arrive… make it stay the name right there on the map and stay zoom like that"). A press on another town: the
     small gold airliner (the same drawing as the site's line plane) takes off from the town on show and flies a gentle arc, bending north, to
     the new one, while the map flies with it; a fine dotted gold trail follows it and fades once it has landed. Then the label of the place
     appears beside the town and stays there, zoomed in, until the next flight. */
  var PLANE = '<svg viewBox="-20 -21 40 42" aria-hidden="true"><defs>' +
    '<linearGradient id="flyHull" x1="-2.7" x2="2.7" y1="0" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="var(--plane-a)"/><stop offset=".38" stop-color="var(--plane-c)"/><stop offset=".62" stop-color="var(--plane-b)"/><stop offset="1" stop-color="var(--plane-a)"/></linearGradient>' +
    '<linearGradient id="flyWing" x1="0" x2="0" y1="-4" y2="8" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="var(--plane-b)"/><stop offset="1" stop-color="var(--plane-a)"/></linearGradient></defs>' +
    '<path fill="url(#flyWing)" d="M-1.9-3.4C-6.2-1.5-12.2 2.1-17.3 5.3L-17.5 7.5C-12.1 6.1-6.1 4.9-1.9 4.3ZM1.9-3.4C6.2-1.5 12.2 2.1 17.3 5.3L17.5 7.5C12.1 6.1 6.1 4.9 1.9 4.3Z"/>' +
    '<path fill="url(#flyWing)" d="M-1.3 11.5-7.3 15.6-7.4 17.3-1.2 15.9ZM1.3 11.5 7.3 15.6 7.4 17.3 1.2 15.9Z"/>' +
    '<g fill="var(--plane-a)"><rect x="-9.5" y="-0.9" width="2.6" height="5.6" rx="1.3"/><rect x="6.9" y="-0.9" width="2.6" height="5.6" rx="1.3"/></g>' +
    '<g fill="var(--plane-c)" opacity=".7"><rect x="-9.1" y="-0.9" width="1.8" height="1.2" rx=".6"/><rect x="7.3" y="-0.9" width="1.8" height="1.2" rx=".6"/></g>' +
    '<path fill="url(#flyHull)" d="M0-19.6C1.6-18.5 2.5-15.1 2.6-10.6L2.5 12C2.4 15.3 1.4 17.9 0 19.1-1.4 17.9-2.4 15.3-2.5 12L-2.6-10.6C-2.5-15.1-1.6-18.5 0-19.6Z"/>' +
    '<path fill="var(--plane-glass)" d="M-1.25-15.3Q0-16.6 1.25-15.3L1.15-13.9Q0-14.8-1.15-13.9Z"/>' +
    '<path fill="none" stroke="var(--plane-c)" stroke-width=".5" stroke-linecap="round" opacity=".8" d="M0-12.5V14.5"/></svg>';
  var trail = document.createElementNS(NS, "svg"), trailPath = document.createElementNS(NS, "path");
  trail.setAttribute("class", "fly-trail");
  trail.setAttribute("aria-hidden", "true");
  trail.appendChild(trailPath);
  stage.appendChild(trail);
  var plane = document.createElement("span");
  plane.className = "fly-plane";
  plane.setAttribute("aria-hidden", "true");
  plane.innerHTML = PLANE;
  stage.appendChild(plane);
  var airborne = null;                           /* the flight under way: from A to B over C, how far along (u), where the plane is now */
  function arcAt(f, u) { var v = 1 - u; return [v * v * f.A[0] + 2 * v * u * f.C[0] + u * u * f.B[0], v * v * f.A[1] + 2 * v * u * f.C[1] + u * u * f.B[1]]; }
  function arcDir(f, u) { return [2 * (1 - u) * (f.C[0] - f.A[0]) + 2 * u * (f.B[0] - f.C[0]), 2 * (1 - u) * (f.C[1] - f.A[1]) + 2 * u * (f.B[1] - f.C[1])]; }
  function middleOf(v) { var w = win(); return [v.x + ((w.L + w.R) / 2 - FW / 2) / (v.s * KX), v.y + ((w.T + w.B) / 2 - FH / 2) / (v.s * KX)]; }
  function takeOff(from, dest, to, arrived) {    /* from: a point of the map (a town, or where the plane of the tour is now); arrived: called as it touches down */
    var A = airborne ? airborne.at : from.slice(), B = dest.xy.slice();
    var dx = B[0] - A[0], dy = B[1] - A[1], d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d;
    if (ny > 0) { nx = -nx; ny = -ny; }          /* the arc bends north, as long flights do on the map */
    var bend = Math.min(0.2 * d, 70);
    airborne = { A: A, B: B, C: [(A[0] + B[0]) / 2 + nx * bend, (A[1] + B[1]) / 2 + ny * bend], u: 0, at: A, M0: middleOf(view), M1: middleOf(to), s0: view.s, arrived: arrived };
    plane.classList.add("up");
    trail.classList.add("on");
    movePlane(0, 0);
  }
  /* The plane stays in sight all the way. Between two places seen close by, it goes as far along its arc as the map has gone towards the new
     place. From the whole world, where it is seen from the start, it draws evenly nearer to its town on the screen while the map comes closer,
     a little ahead of the map: at the end of the opening it is over the ocean before the photographs reach it.
     e: how far the map has flown, t: how much of the time has gone */
  function movePlane(e, t) {
    var f = airborne;
    if (!f) return;
    var u, ahead = Math.min(1, t / 0.82);
    if (f.s0 < 2.4) u = 1 - (1 - (ahead < 0.5 ? 2 * ahead * ahead : 1 - 2 * (1 - ahead) * (1 - ahead))) * Math.min(1, f.s0 / view.s);
    else {
      var m = middleOf(view), gx = f.M1[0] - f.M0[0], gy = f.M1[1] - f.M0[1], g2 = gx * gx + gy * gy;
      u = g2 > 1e-6 ? ((m[0] - f.M0[0]) * gx + (m[1] - f.M0[1]) * gy) / g2 : e;
    }
    u = clamp(Math.max(u, f.u, e > 0.995 ? 1 : 0), 0, 1);
    f.u = u;
    var p = arcAt(f, u), dir = arcDir(f, u), s = toFrame(p[0], p[1]);
    f.at = p;
    var turn = Math.atan2(dir[1], dir[0]) * 180 / Math.PI + 90, k = 0.74 + 0.4 * Math.sin(Math.PI * u);
    plane.style.transform = "translate(" + r2(s[0]) + "px," + r2(s[1]) + "px) rotate(" + r2(turn) + "deg) scale(" + k.toFixed(3) + ")";
    var d = "", n = Math.max(2, Math.round(32 * u));
    for (var i = 0; i <= n; i++) { var q = arcAt(f, u * i / n), z = toFrame(q[0], q[1]); d += (i ? "L" : "M") + r2(z[0]) + " " + r2(z[1]); }
    trailPath.setAttribute("d", d);
    if (u >= 1) { land(); if (f.arrived) f.arrived(); }      /* the map still settles a little while the name comes */
  }
  function land() {
    airborne = null;
    plane.classList.remove("up");
    trail.classList.remove("on");
  }

  /* ---------------------------------------------- 4. The light from home */
  /* As the opening begins, at home (Phnom Penh), a fine gold ring spreads from it across the whole world. */
  var fx = document.createElementNS(NS, "svg");
  fx.setAttribute("class", "atlas-fx");
  fx.setAttribute("aria-hidden", "true");
  var wave = document.createElementNS(NS, "circle"), glow = document.createElementNS(NS, "circle");
  glow.setAttribute("class", "wave-glow"); wave.setAttribute("class", "wave");
  fx.appendChild(glow); fx.appendChild(wave);
  stage.appendChild(fx);
  function lightAll() { places.forEach(function (p) { shapesOf(p).forEach(function (s) { s.classList.add("lit"); }); }); voyage.classList.remove("waiting"); }
  var lit = false;
  function glowFrom(c) {
    if (calm || !c) return;
    var h = toFrame(c.xy[0], c.xy[1]);
    var far = Math.max(Math.hypot(h[0], h[1]), Math.hypot(FW - h[0], h[1]), Math.hypot(h[0], FH - h[1]), Math.hypot(FW - h[0], FH - h[1]));
    var ms = clamp(far / 0.6, 1300, 2200), t0 = 0;
    fx.setAttribute("viewBox", "0 0 " + FW + " " + FH);
    [wave, glow].forEach(function (k) { k.setAttribute("cx", r2(h[0])); k.setAttribute("cy", r2(h[1])); });
    requestAnimationFrame(function step(now) {
      if (!t0) t0 = now;
      var t = Math.min(1, (now - t0) / ms), r = far * (1 - Math.pow(1 - t, 1.6)), o = Math.pow(1 - t, 1.2);
      wave.setAttribute("r", r2(r)); glow.setAttribute("r", r2(r));
      wave.style.opacity = r2(0.85 * o); glow.style.opacity = r2(0.5 * o);
      if (t < 1 && !flying) requestAnimationFrame(step); else { wave.style.opacity = 0; glow.style.opacity = 0; }
    });
  }

  /* ---------------------------------------------- 5. The place on show */
  /* here: whose photographs are on the right ({ p, c }; c null = every city of the country; null during the opening). onMap: where the map
     has flown in (null: the whole world). After the opening the page settles on Cambodia (its cities are marked "on" in the page). An
     address that names a place (travels.html#bangkok) opens there at once, already flown in. */
  var here = null, onMap = null;
  function resolve(slug) {
    if (!slug) return null;
    var c = bySlug[slug], p = byId[slug];
    if (c && (!p || c.p === p)) return { p: c.p, c: c };                  /* a city (Singapore: the city and the country are one) */
    if (p) return p.cities.length > 1 ? { p: p, c: null } : { p: p, c: p.cities[0] };
    return null;
  }
  function slugOf(t) { return t.c && t.p.cities.length > 1 ? t.c.slug : t.c && t.c.slug === t.p.id ? t.p.id : t.c ? t.c.slug : t.p.id; }
  function same(a, b) { return !!a && !!b && a.p === b.p && a.c === b.c; }
  function sectionsOf(t) { return (t.c ? [t.c] : t.p.cities).map(function (c) { return c.section; }).filter(Boolean); }

  /* the list: the country on show in ink with the menu's gold dash, its city with the gold mark on the rail. On a phone or tablet both are gold, and a
     fine gold line stands under the one that was chosen: the country when it is seen whole (.whole), or else its city */
  function markList(t) {
    places.forEach(function (p) { p.li.classList.toggle("on", !!t && t.p === p); p.li.classList.toggle("whole", !!t && t.p === p && !t.c); });
    cities.forEach(function (c) { c.li.classList.toggle("on", !!t && t.c === c); });
    places.forEach(function (p) { p.li.querySelector(".place-open").removeAttribute("aria-current"); p.cities.forEach(function (c) { var a = c.li.querySelector("a"); if (a) a.removeAttribute("aria-current"); }); });
    if (t) {
      var a = t.c && t.c.li.querySelector("a");
      (a || t.p.li.querySelector(".place-open")).setAttribute("aria-current", "true");
      inRow(t.c ? t.c.li : t.p.li);
    }
  }
  function inRow(el) {                           /* phones: the row of places slides so this one is in view */
    if (wide()) return;
    var r = el.getBoundingClientRect(), box = listUl.getBoundingClientRect();
    if (r.left < box.left + 10 || r.right > box.right - 10) listUl.scrollTo({ left: listUl.scrollLeft + r.left - box.left - 24, behavior: calm ? "auto" : "smooth" });
  }
  /* the map: the country on show glows a little; once flown in, it stays full gold and the others go soft */
  function markMap() {
    var t = onMap || here;
    places.forEach(function (p) { shapesOf(p).forEach(function (s) { s.classList.toggle("here", !!t && t.p === p); }); });
    voyage.classList.toggle("is-open", !!onMap);
    nameTowns();
  }
  /* the photographs: the sections of the place on show; the column fades out and in again around the change */
  var swapT = 0;
  function showPhotos(t, instant, onArrive) {
    var on = sectionsOf(t);
    var all = [].slice.call(photos.querySelectorAll(".city"));
    function swap() {
      all.forEach(function (s) { s.classList.toggle("on", on.indexOf(s) >= 0); s.classList.remove("then"); });
      on.forEach(function (s, i) { if (i < on.length - 1) s.classList.add("then"); });       /* the next stop is right below: no arrow to it */
      reveal();
      if (onArrive) onArrive(on[0]);
    }
    clearTimeout(swapT);
    if (instant || calm) { swap(); photos.style.opacity = ""; return; }
    photos.style.transition = "opacity 200ms ease";
    photos.style.opacity = "0";
    swapT = setTimeout(function () {
      swap();
      photos.style.transition = "opacity 520ms ease";
      photos.style.opacity = "";
    }, 210);
  }
  /* The end of the opening: the page takes its usual shape. On a computer the photographs come in from the right and the title moves to its
     place over the map (html.photos-in, part 14 of site.css); on a phone the map, which had the whole screen, draws back and the photographs
     rise under it. */
  var PHOTOS_IN = 1250;                          /* ms (= site.css) */
  function photosIn() {
    var tall = frame.offsetHeight, was = lines.getBoundingClientRect();
    worldFirst = false;
    root.classList.add("photos-in");
    root.classList.remove("world-first");
    footHome(was);
    measure();
    details.forEach(function (d) { d.aim = aimOf(d.id); });
    if (!wide() && frame.animate) frame.animate([{ height: tall + "px" }, { height: frame.offsetHeight + "px" }], { duration: PHOTOS_IN, easing: "cubic-bezier(0.65, 0, 0.35, 1)" });
    setTimeout(function () { root.classList.remove("photos-in"); }, PHOTOS_IN + 150);
    setTimeout(needCountries, PHOTOS_IN + 2000);
  }
  function showAll() { go(opening, { zoom: true, quiet: true }); }       /* the opening ends as it was made to: Cambodia, its photographs beside it */
  /* © and the date on a computer stand under the title: when the opening ends they glide with it, at the pace of the photographs */
  function footHome(was) {
    if (calm || !wide() || !lines.animate) return;
    var now = lines.getBoundingClientRect(), dx = was.left - now.left, dy = was.top - now.top;
    if (Math.abs(dx) + Math.abs(dy) > 0.5) lines.animate([{ transform: "translate(" + dx + "px, " + dy + "px)" }, { transform: "none" }], { duration: PHOTOS_IN, easing: "cubic-bezier(0.65, 0, 0.35, 1)" });
  }

  /* go: show a place. zoom: fly the map in too (a press on the map or the list); instant: no movement (the page opening there) */
  function go(t, how) {
    if (!t) return;
    how = how || {};
    var air = tour.pos || (tour.at ? tour.at.xy : null);      /* where the plane of the tour is: the flight starts there */
    tourStop();
    point(null);
    needAll(t);
    if (how.zoom && same(t, onMap) && !flying) { toPhotos(t); return; }
    var opens = worldFirst, prev = here, change = !same(t, here);
    if (opens) photosIn();
    if (change) {
      here = t;
      markList(t);
      showPhotos(t, how.instant || opens, function (first) {
        if (how.instant || opens || !first) return;
        /* computer: if the reader was deep in another city, the new one starts at the top of the column; phones: the map stays in view */
        if (wide()) {
          var top = first.getBoundingClientRect().top + window.scrollY - 24;
          if (window.scrollY > top) window.scrollTo({ top: top, behavior: "instant" });
        } else if (how.fromEnd) {
          var y = frame.getBoundingClientRect().top + window.scrollY - 70;
          window.scrollTo({ top: Math.max(0, y), behavior: "instant" });
        }
      });
      if (!how.quiet) try { history.replaceState(null, "", "#" + slugOf(t)); } catch (e) {}
    }
    if (how.zoom) {
      onMap = t;
      near = null;
      voyage.classList.remove("is-near");
      if (!lit) { lit = true; lightAll(); }
      markMap();
      if (flown !== t.p) raise(null);
      var to = viewOf(t), dest = cityOf(t), start = standing() || cityOf(prev), from = air || (start && start.xy);
      var withPlane = !how.instant && !calm && !!from && (Math.hypot(from[0] - dest.xy[0], from[1] - dest.xy[1]) > 0.01 || !!airborne);
      var arrived = function () {                /* the plane touches down (without a plane: the map has landed) */
        showArrival(t);
        if (!how.instant) townsOf(t).forEach(function (c, i) { setTimeout(function () { ring(c, true); }, 120 * i); });
      };
      if (withPlane) { hideArrival(); takeOff(from, dest, to, arrived); } else if (airborne) land();
      fly(to, function () {
        if (!same(onMap, t)) return;
        markMap();
        if (!withPlane) arrived();
      }, how.instant, withPlane ? movePlane : null, withPlane ? 2 : 1);      /* with the plane: twice as slow (Rita 2026-12-21: "slower than this x2"), 1.4–2.8s */
    } else {
      markMap();
      if (change && !how.instant) { townsOf(t).forEach(function (c) { ring(c, true); }); showArrival(t); }
    }
  }
  /* the place already on show is pressed again: its light answers, and its photographs come back to the top */
  function toPhotos(t) {
    ring(cityOf(t), true);
    var s = sectionsOf(t)[0], y = s ? Math.max(0, s.getBoundingClientRect().top + window.scrollY - (wide() ? 24 : 70)) : 0;
    if (s && (!wide() || window.scrollY > y)) window.scrollTo({ top: y, behavior: calm ? "auto" : "smooth" });
  }
  function backToWorld() {
    if (!onMap && !near) return;
    onMap = null; near = null;
    tour.next = 0;
    voyage.classList.remove("is-near");
    raise(null);
    markMap();
    var top = frame.getBoundingClientRect().top;
    if (!wide() && top < 58) window.scrollTo({ top: Math.max(0, top + window.scrollY - 70), behavior: calm ? "auto" : "smooth" });      /* a phone held sideways: the map comes back under the bar, or the press seems to do nothing */
    fly(worldView(), function () { markMap(); tourStart(1400); });
  }

  /* The plane's tour of every place (Rita 2026-12-21: "take turn to see the appearing of one city and another in the same order as the menu on
     the left side and then have the plane flight animation"; 2026-12-23: "make it quite fast"). The plane reaches a town: its label comes beside
     it, its country glows and its row in the list lights; then the plane flies a little arc to the next town of the list: Phnom Penh, Siem Reap,
     Bangkok, Seattle, Tucson, Kuala Lumpur, Singapore (Rita 2026-12-23). Short hops (the towns of Southeast Asia lie a few pixels apart on the whole world) still
     make a visible little arc.
     The page opens with it (worldFirst), once round; then the photographs come in. A place pressed on the way, on the map or in the list, is
     shown at once; a scroll, Escape or a press on the sea brings the photographs in early. The mouse on a country holds the plane while it moves
     there, but a mouse that only rests somewhere does not.
     It also runs, round and round, whenever the map is back at the whole world: there it rests while the mouse is on the map or on a name of
     the list, while the map is out of sight or the page hidden. */
  var STAY = 307, HOP = 253, CROSSING = 600;     /* its pace, in ms: a stay at a town, the shortest and the longest flight (Rita 2026-12-23: 1.5 times faster than 460, 380, 900) */
  var tour = { on: false, next: 0, at: null, pos: null, timer: 0, raf: 0 }, overMap = false, mapSeen = true, moved = 0;      /* moved: when the mouse last moved */
  function tourReady() { return !calm && !onMap && !near && !flying && !aimed && (worldFirst || !overMap) && mapSeen && !document.hidden; }
  function tourStart(delay) { if (calm) return; clearTimeout(tour.timer); tour.timer = setTimeout(tourStep, delay); }
  function tourStop(keepPlace) {
    clearTimeout(tour.timer);
    cancelAnimationFrame(tour.raf);
    tour.timer = 0; tour.pos = null;
    if (!keepPlace) tour.at = null;
    if (!tour.on) return;
    tour.on = false;
    voyage.classList.remove("touring");
    tourLabel.hide();
    plane.classList.remove("up");
    trail.classList.remove("on");
    tourMark(null);
    if (!onMap && here && !airborne) showArrival(here);
  }
  function tourPause() { if (tour.on || tour.timer) { tourStop(true); tourStart(worldFirst ? 300 : 1800); } }
  function tourStep() {
    if (worldFirst && aimed && performance.now() - moved > 2500) point(null);
    if (!tourReady()) { tourStart(worldFirst ? 200 : 900); return; }
    if (worldFirst && tour.at === cities[cities.length - 1]) {
      showAll(); return;
    }
    if (!tour.on) { tour.on = true; voyage.classList.add("touring"); hideArrival(); }
    var c = cities[tour.next % cities.length];
    if (tour.at) tourFly(tour.at, c); else tourLand(c);
  }
  function tourMark(c) {                         /* the country on the map, its row and its town's row in the list */
    cities.forEach(function (k) { k.li.classList.toggle("tour", k === c); });
    places.forEach(function (p) {
      var on = !!c && c.p === p;
      p.li.classList.toggle("tour", on);
      shapesOf(p).forEach(function (s) { s.classList.toggle("tour", on); });
    });
    if (c) inRow(c.li);
  }
  function tourName(c) { tourMark(c); tourLabel.show(c); }
  function tourLand(c) {
    var i = cities.indexOf(c), start = !tour.at;
    tour.at = c; tour.pos = c.xy;
    tour.next = (i + 1) % cities.length;
    if (tourLabel.c !== c || !tourLabel.on()) tourName(c);
    ring(c, true);
    if (worldFirst) {                            /* the fine drawings arrive while the plane stands still, never during a flight */
      if (start && c.home) glowFrom(c);
      need(c.p.id);
      if (c.p === opening.p) need(c.slug);
    }
    tourStart(STAY + (start || i === cities.length - 1 ? 160 : 0));      /* the first and the last one stay a little longer */
  }
  function tourFly(a, b) {
    tourLabel.hide();
    var A = a.xy, B = b.xy, k = view.s * KX, dx = B[0] - A[0], dy = B[1] - A[1], d = Math.hypot(dx, dy) || 1e-6;
    var nx = -dy / d, ny = dx / d;
    if (ny > 0) { nx = -nx; ny = -ny; }
    var bend = Math.max(0.2 * d, 30 / k);            /* at least a little hop of 30 pixels, so the plane is seen to fly */
    var f = { A: A, B: B, C: [(A[0] + B[0]) / 2 + nx * bend, (A[1] + B[1]) / 2 + ny * bend] };
    var ms = clamp(HOP + d * k * 0.7, HOP, CROSSING), t0 = 0, named = false;
    plane.classList.add("up");
    trail.classList.add("on");
    tour.raf = requestAnimationFrame(function step(now) {
      if (!t0) t0 = now;
      var t = Math.min(1, (now - t0) / ms), u = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      var p = arcAt(f, u), dir = arcDir(f, u), sc = toFrame(p[0], p[1]);
      var turn = Math.atan2(dir[1], dir[0]) * 180 / Math.PI + 90, z = 0.62 + 0.36 * Math.sin(Math.PI * u);
      tour.pos = p;
      plane.style.transform = "translate(" + r2(sc[0]) + "px," + r2(sc[1]) + "px) rotate(" + r2(turn) + "deg) scale(" + z.toFixed(3) + ")";
      var dd = "", n = Math.max(2, Math.round(32 * u));
      for (var i = 0; i <= n; i++) { var q = arcAt(f, u * i / n), w = toFrame(q[0], q[1]); dd += (i ? "L" : "M") + r2(w[0]) + " " + r2(w[1]); }
      trailPath.setAttribute("d", dd);
      if (t > 0.5 && !named) { named = true; tourName(b); }      /* the name comes halfway through the flight, so there is time to read it */
      if (t < 1) { tour.raf = requestAnimationFrame(step); return; }
      plane.classList.remove("up");
      trail.classList.remove("on");
      tourLand(b);
    });
  }
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (es) { mapSeen = es[0].isIntersecting; if (!mapSeen) tourPause(); }, { threshold: 0.3 }).observe(frame);
  }
  document.addEventListener("visibilitychange", function () { if (document.hidden) tourPause(); });
  /* the next and previous cities of the list, Phnom Penh too (the arrows of the keyboard, the next stop at the end of a city) */
  function step(k) {
    var list = cities, now = here ? here.c : tour.at, at = now ? list.indexOf(now) : -1;
    if (at < 0 && !here) at = k > 0 ? -1 : 0;
    if (at < 0 && here) at = list.indexOf(here.p.cities[k > 0 ? here.p.cities.length - 1 : 0]);
    var c = list[(at + k + list.length) % list.length];
    if (c) go(resolve(c.slug), { zoom: true });
  }

  /* back to the whole world, once the map has flown in: the first thing on the bottom line of the first screen (.voyage-foot, part 14 of site.css),
     in the corner at the bottom left on a computer, under the row of places on a phone */
  var back = document.createElement("button");
  back.className = "atlas-back";
  back.type = "button";
  back.innerHTML = '<i class="fa-solid fa-arrow-left" aria-hidden="true"></i>Back to the world view';
  var foot = voyage.querySelector(".voyage-foot"), lines = foot.querySelector(".vf-lines");
  foot.insertBefore(back, foot.firstChild);
  back.addEventListener("click", function (e) { e.stopPropagation(); backToWorld(); });

  /* photographs ease in as they come onto the screen (never before: Rita's rule) */
  var shotIO = "IntersectionObserver" in window && !calm ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); shotIO.unobserve(e.target); } });
  }, { rootMargin: "0px 0px -3% 0px" }) : null;
  function reveal() {
    [].forEach.call(photos.querySelectorAll(".city.on .shot:not(.in)"), function (f) {
      if (!shotIO) { f.classList.add("in"); return; }
      var r = f.getBoundingClientRect();
      if (r.top < window.innerHeight && r.bottom > 0 && (worldFirst || root.classList.contains("landing"))) f.classList.add("in");      /* out of sight during the opening: they come in with their column */
      else shotIO.observe(f);
    });
  }

  /* On a phone the whole of Southeast Asia is a few pixels wide: a tap there first flies to the countries around it, seen together
     and large enough for a finger. */
  var near = null;
  function gather(e, within) {
    var r = frame.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    return places.filter(function (p) {
      return p.cities.some(function (c) { var f = toFrame(c.xy[0], c.xy[1]); return Math.hypot(f[0] - x, f[1] - y) < within; });
    });
  }
  function closer(group) {
    var b = group.reduce(function (b, p) { return [Math.min(b[0], p.fit[0]), Math.min(b[1], p.fit[1]), Math.max(b[2], p.fit[2]), Math.max(b[3], p.fit[3])]; }, [Infinity, Infinity, -Infinity, -Infinity]);
    tourStop();
    point(null);
    near = group;
    raise(null);
    voyage.classList.add("is-near", "is-open");
    group.forEach(function (p) { need(p.id); });
    fly(fitView(b, 14, 0.8, 0.72));
  }

  /* ---------------------------------------------- 6. The menu as one round button (computer) */
  /* Rita 2026-12-21: "the menu on the right side gonna flip to one circle symbol and indicates menu and when the mouse hover over will
     appear the usual menu drop down". As the page opens, the menu of the other pages folds, row by row, into the round button at the
     top right, which turns over as it arrives. Under the mouse (or pressed) the button drops the usual menu down. Phones and tablets
     keep their own menu button in the bar on top. */
  var menu = document.getElementById("menu"), menuBtn = document.getElementById("menu-btn");
  var openT = 0, slowT = 0, closeT = 0, slipped = -1e4;      /* slipped: when it last closed because the mouse was away */
  var pinned = false;                            /* held open by a press on the symbol */
  function dot() { return root.classList.contains("menu-dot"); }
  function dropped() { return document.body.classList.contains("menu-open"); }
  function setDrop(open) {
    clearTimeout(openT); clearTimeout(slowT); clearTimeout(closeT); closeT = 0;
    pinned = false;
    if (!open) {
      setTimeout(function () { var g = menu.querySelector(".grp"); if (g && !dropped()) g.classList.remove("open"); }, 260);      /* once it has faded: the next time it opens as it began */
    }
    document.body.classList.toggle("menu-open", open);
    menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
    menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  }
  function foldMenu() {
    if (!menu || !menuBtn || dot() || !wide()) return;
    if (calm || document.hidden) { root.classList.add("menu-dot"); return; }
    root.classList.add("menu-folding");
    var b = menuBtn.getBoundingClientRect(), bx = b.left + b.width / 2, by = b.top + b.height / 2;
    var rows = [].filter.call(menu.children, function (el) { return el.getClientRects().length > 0; }), n = rows.length;
    var moves = rows.map(function (el, i) {
      var r = el.getBoundingClientRect(), dx = bx - (r.left + r.width / 2), dy = by - (r.top + r.height / 2);
      return el.animate([{ transform: "none", opacity: 1 }, { opacity: 0.55, offset: 0.45 }, { transform: "translate(" + r2(dx) + "px," + r2(dy) + "px) scale(0.12)", opacity: 0 }],
        { duration: 560, delay: (n - 1 - i) * 38, easing: "cubic-bezier(0.55, 0, 0.3, 1)", fill: "forwards" });
    });
    menuBtn.animate([{ transform: "perspective(260px) rotateY(-180deg) scale(0.35)", opacity: 0 }, { transform: "perspective(260px) rotateY(0deg) scale(1)", opacity: 1 }],
      { duration: 760, delay: 200 + n * 26, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "backwards" });
    var folded = function () {
      menu.style.transition = "none";            /* the menu is in the button now: the drop-down it has become starts out closed, it does not fade away in sight */
      root.classList.add("menu-dot");
      root.classList.remove("menu-folding");
      moves.forEach(function (m) { m.cancel(); });
      void getComputedStyle(menu).opacity;
      menu.style.transition = "";
    };
    Promise.all(moves.map(function (m) { return m.finished; })).then(folded, folded);
  }
  if (menu && menuBtn) {
    /* It opens as the mouse comes to the symbol (not when it only flies over it) and then holds on (Rita 2026-12-23: "it tends to automatically
       disappear as if i hover over something else"): it closes only when the mouse has been well away from both the symbol and the menu for a
       moment, and never because the menu itself changed its size. */
    menuBtn.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse" && dot() && !dropped()) { clearTimeout(slowT); slowT = setTimeout(setDrop, 110, true); } });
    menuBtn.addEventListener("pointermove", function (e) { if (e.pointerType === "mouse" && dot() && !dropped()) { clearTimeout(openT); openT = setTimeout(setDrop, 45, true); } });
    menuBtn.addEventListener("pointerleave", function () { clearTimeout(openT); clearTimeout(slowT); });
    var letGo = function () { if (!closeT) closeT = setTimeout(function () { setDrop(false); slipped = performance.now(); }, 700); };
    document.addEventListener("pointermove", function (e) {
      if (e.pointerType !== "mouse" || !dot() || !dropped() || pinned) return;
      if (handOn(menuBtn, e, 32) || handOn(menu, e, 36)) { clearTimeout(closeT); closeT = 0; }
      else letGo();
    });
    document.addEventListener("mouseleave", function () { if (dot() && dropped() && !pinned) letGo(); });      /* the mouse has left the window */
    menu.addEventListener("pointermove", function (e) {      /* the hand is back while it was fading away */
      if (e.pointerType === "mouse" && dot() && !dropped() && performance.now() - slipped < 300) setDrop(true);
    });
    /* A press on the symbol holds the menu open until the next press, wherever the mouse goes. (site.js turns the menu over on every press:
       the first one after the mouse has opened it is kept from it.) A press anywhere else closes it. */
    document.addEventListener("click", function (e) {
      if (!dot()) return;
      if (e.target.closest && e.target.closest("#menu-btn")) {
        clearTimeout(openT); clearTimeout(slowT); clearTimeout(closeT); closeT = 0;
        if (dropped() && !pinned) { pinned = true; e.stopPropagation(); }
        else pinned = !dropped();
        return;
      }
      if (dropped() && !menu.contains(e.target)) setDrop(false);
    }, true);
    /* the reader first sees the menu as on every other page, then it folds (while the page is still coming into focus) */
    setTimeout(foldMenu, calm ? 0 : 200);
    if (window.matchMedia) {
      var mq = window.matchMedia("(min-width: 1181px)");
      var onWide = function () { if (mq.matches && !dot()) { setDrop(false); root.classList.add("menu-dot"); } };
      if (mq.addEventListener) mq.addEventListener("change", onWide); else if (mq.addListener) mq.addListener(onWide);
    }
  }

  /* ---------------------------------------------- 7. Pointing, pressing, keys, sizes */
  function placeOf(el) { var a = el && el.closest && el.closest(".atlas-place"); return a ? byId[a.getAttribute("data-place")] : null; }
  /* the town nearest to the mouse or finger (a finger is wider than Singapore); p: only the towns of this country */
  function nearest(e, within, p) {
    var r = frame.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, best = null, bd = within;
    (p ? p.cities : cities).forEach(function (c) { var f = toFrame(c.xy[0], c.xy[1]), d = Math.hypot(f[0] - x, f[1] - y); if (d < bd) { bd = d; best = c; } });
    return best;
  }
  function reach() { return view.s > 2.4 ? 22 : 12; }      /* how near to a town the mouse means that town, in pixels */
  /* what a press on the map opens, and so what the label under the mouse announces: the town whose light is right there, or else the country
     there at the nearest of its towns, or else a town within reach (the wide unseen circle that makes tiny Singapore easy to press gives way
     to a nearer town: Kuala Lumpur lies inside it). The first town of a country, and a town without photographs yet, open the whole country,
     which lands on its first town. */
  function aimAt(e, within) {
    var c = nearest(e, 5), p = placeOf(e.target);
    if (!c) {
      c = nearest(e, within);
      if (p && (!c || c.p !== p && !e.target.classList.contains("atlas-reach"))) { c = nearest(e, Infinity, p); return resolve(c === p.cities[0] ? p.id : c.slug); }
    }
    if (!c) return null;
    return resolve(hasPhotos(c) || c.p.cities.length < 2 ? c.slug : c.p.id);
  }
  function rowPlace(a) {                         /* a name of the list: its city or its country */
    var cl = a.closest("li[data-at]"), pl = a.closest(".place");
    return resolve(cl ? cl.getAttribute("data-city") : pl.getAttribute("data-place"));
  }
  function inSight(c) { var f = toFrame(c.xy[0], c.xy[1]), w = win(); return f[0] > w.L - 60 && f[0] < w.R + 40 && f[1] > 20 && f[1] < FH - 20; }
  function mapPoint(e) { var r = frame.getBoundingClientRect(); return [view.x + (e.clientX - r.left - FW / 2) / (view.s * KX), view.y + (e.clientY - r.top - FH / 2) / (view.s * KX)]; }
  voyage.addEventListener("pointermove", function (e) {
    if (e.pointerType === "touch") return;
    moved = performance.now();
    if (flying) return;
    var a = e.target.closest(".places a"), t = a ? rowPlace(a) : frame.contains(e.target) ? aimAt(e, reach()) : null, at;
    if (!t || same(t, aimed)) { if (!t) point(null); return; }
    if (!inSight(cityOf(t))) at = a ? false : mapPoint(e);
    needAll(t);
    if (a && at !== false) ring(cityOf(t), true);
    point(t, at);
  });
  voyage.addEventListener("pointerleave", function () { point(null); });
  svg.addEventListener("focusin", function (e) {      /* the same with the keyboard */
    var p = placeOf(e.target), t = p && e.target.matches(":focus-visible") ? resolve(p.id) : null;
    if (t && !flying) { needAll(t); point(t, inSight(cityOf(t)) ? undefined : false); }
  });
  svg.addEventListener("focusout", function () { point(null); });

  var lastPointer = "mouse";
  frame.addEventListener("pointerdown", function (e) { lastPointer = e.pointerType; }, true);
  frame.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") { overMap = true; if (!worldFirst) tourPause(); } });
  frame.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") { overMap = false; } });
  frame.addEventListener("click", function (e) {
    e.preventDefault();
    var touch = lastPointer !== "mouse";
    if (touch && !onMap && !near && view.s < 2.4) {
      var group = gather(e, 22);
      if (group.length > 1) { closer(group); return; }
    }
    var t = aimAt(e, touch ? 26 : reach()), any = !t && touch && !onMap ? nearest(e, 34) : null;
    if (any) t = resolve(any.slug);
    if (t) go(t, { zoom: true });
    else if (worldFirst && !near) showAll();     /* the sea: during the opening the photographs come in, later the map goes back to the world */
    else backToWorld();
  });
  /* the list on the left (a row under the map on a phone) */
  listNav.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[href^='#']");
    if (!a) return;
    e.preventDefault();
    go(rowPlace(a), { zoom: true });
  });
  /* the next stop at the end of a city */
  photos.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest(".city-next");
    if (!a) return;
    e.preventDefault();
    go(resolve(a.getAttribute("data-go")), { zoom: true, fromEnd: true });
  });
  document.addEventListener("keydown", function (e) {
    if (e.metaKey || e.ctrlKey || e.altKey || document.body.classList.contains("menu-open")) return;
    var viewer = document.getElementById("viewer");
    if (viewer && viewer.classList.contains("on")) return;
    if (e.key === "Escape" && worldFirst) { showAll(); return; }
    if (e.key === "Escape" && (onMap || near)) { backToWorld(); return; }
    var el = document.activeElement, free = !el || el === document.body || voyage.contains(el);
    if (!free || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return;
    if (e.key === "ArrowRight") { e.preventDefault(); step(1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); }
  });
  window.addEventListener("hashchange", function () {
    var t = resolve(decodeURIComponent(location.hash.slice(1)));
    if (t) go(t, { zoom: true });
  });

  /* the opening gives way to the photographs as soon as someone looks for them: a scroll, or the keyboard reaching one */
  window.addEventListener("scroll", function () { if (worldFirst && window.scrollY > 24) showAll(); }, { passive: true });
  photos.addEventListener("focusin", function () { if (worldFirst) showAll(); });

  /* sizes: the frame follows the window; the place the map has flown into stays framed */
  var sized = 0;
  window.addEventListener("resize", function () {
    cancelAnimationFrame(sized);
    sized = requestAnimationFrame(function () {
      measure();
      details.forEach(function (d) { d.aim = aimOf(d.id); });
      if (!flying) view = near ? view : viewOf(onMap);
      apply();
      nameTowns();
    });
  });
  /* on a phone the map draws back at the end of the opening: the drawing follows its frame, picture by picture */
  if (window.ResizeObserver) new ResizeObserver(function () {
    if (frame.clientWidth === FW && frame.clientHeight === FH) return;
    measure();
    apply();
  }).observe(frame);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (!flying) { view = near ? view : viewOf(onMap); apply(); nameTowns(); } });

  /* the start: the opening, or the place named in the address, already flown in */
  measure();
  var first = resolve(decodeURIComponent(location.hash.slice(1)));
  /* Where the page settles (Rita 2026-12-21: "land on the Phnom Penh and then having Siem Reap continuing… like the United States"): Cambodia.
     The tool marks both its cities "on", so the photographs show Phnom Penh, then Siem Reap; the map lands on Phnom Penh, named beside it. */
  var ons = photos.querySelectorAll(".city.on"), opening = null;
  if (ons.length > 1) opening = { p: byId[ons[0].getAttribute("data-place")], c: null };
  else if (ons.length) opening = resolve(ons[0].getAttribute("data-city"));
  if (worldFirst && (first || !opening)) { worldFirst = false; root.classList.remove("world-first"); }
  lit = true;
  lightAll();
  if (first) go(first, { zoom: true, instant: true });
  else {
    view = worldView();
    if (opening && !worldFirst) go(opening, { instant: true, quiet: true });      /* the address stays as it is */
  }
  apply();
  nameTowns();
  reveal();
  function needCountries() { places.forEach(function (p) { need(p.id); }); }
  if (worldFirst) {
    /* the map grows to fill the page (1s), and the plane sets off as soon as the letters of the labels are there (2.5s at most) */
    var letters = document.fonts && document.fonts.load ? Promise.all(['500 30px "Cormorant Garamond"', "500 10px Inter"].map(function (f) { return document.fonts.load(f); })) : null;
    requestAnimationFrame(function () {
      setTimeout(function () {
        Promise.race([letters, new Promise(function (r) { setTimeout(r, 1500); })]).then(function () { if (worldFirst) tourStart(0); }, function () { if (worldFirst) tourStart(0); });
      }, 1000);
    });
    /* the photographs that come in first are fetched and unpacked meanwhile, so they slide in without a hitch */
    setTimeout(function () {
      [].slice.call(photos.querySelectorAll(".city.on .shot img"), 0, 2).forEach(function (m) { m.loading = "eager"; if (m.decode) m.decode().catch(function () {}); });
    }, 1500);
  } else {
    var arrive = function () {
      if (first || !opening) { if (here && !arrival.on()) showArrival(here); return; }
      setTimeout(function () { if (!onMap && !flying && same(here, opening)) go(opening, { zoom: true, quiet: true }); }, calm ? 0 : wide() ? 1300 : 600);
    };
    if (document.readyState === "complete") arrive(); else window.addEventListener("load", arrive);
    /* the fine drawings of the countries are fetched once the page has settled, so a press never waits; a city's closer one
       comes the moment someone points at it or its country */
    window.addEventListener("load", function () { setTimeout(needCountries, 2500); });
  }
})();
