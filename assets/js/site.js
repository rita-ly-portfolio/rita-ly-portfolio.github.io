/* ==========================================================================
   RITA LY — shared site script (every page loads this one file, last)

    1  Light / dark theme                  8  YouTube players + Grab film fallback
    2  Phone / tablet menu                 9  Filter tags (CCSP designs)
    3  From page to page                  10  Photo / video viewer
    4  Greeting + opening curtain (home)  11  Home menu highlight
    5  Reading line + next-chapter prompt 12  Numbers that count up, language bars
    6  Line tracks: the journey pin, the  13  The mouse dot
       Grab car, the certificate star,
       the volunteering heart, the plane
       of My Travels
    7  Photo stories + silent clips

   Nothing here is required to read the site: without JavaScript every page
   still shows all of its text and pictures.
   ========================================================================== */
(function () {
  "use strict";

  var root = document.documentElement;
  var calm = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  var isFile = location.protocol === "file:";
  var hasIO = "IntersectionObserver" in window;
  function wait(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }

  /* ---------------------------------------------- 1. Light / dark theme */
  /* Dark by default (Rita 2026-12-19). Only a press on the button is remembered, under "theme-choice":
     the first site saved "light" under "theme" for every visitor, chosen or not, so that old note is ignored. */
  var themeBtn = document.getElementById("theme-btn");
  function setTheme(t) {
    if (t === "dark") root.setAttribute("data-theme", "dark");
    else root.removeAttribute("data-theme");
    var bar = document.querySelector('meta[name="theme-color"]');      /* Android: the browser's own bar takes the colour of the page */
    if (bar) bar.content = t === "dark" ? "#121110" : "#ffffff";
    if (themeBtn) {
      var icon = themeBtn.querySelector("i");
      if (icon) icon.className = t === "dark" ? "fa-solid fa-sun" : "fa-solid fa-moon";
      themeBtn.setAttribute("aria-label", t === "dark" ? "Switch to light mode" : "Switch to dark mode");
      themeBtn.setAttribute("title", t === "dark" ? "Light mode" : "Dark mode");
    }
  }
  var savedTheme = "dark";
  try { if (localStorage.getItem("theme-choice") === "light") savedTheme = "light"; } catch (e) {}
  setTheme(savedTheme);
  if (themeBtn) {
    themeBtn.addEventListener("click", function () {
      var t = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
      change(function () { setTheme(t); }, true);
      try { localStorage.setItem("theme-choice", t); } catch (e) {}
    });
  }

  /* ---------------------------------------------- 2. Phone / tablet menu */
  var menuBtn = document.getElementById("menu-btn");
  var menu = document.getElementById("menu");
  function setMenu(open) {
    document.body.classList.toggle("menu-open", open);
    if (menuBtn) {
      menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
      menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    }
  }
  if (menuBtn && menu) {
    menuBtn.addEventListener("click", function () {
      setMenu(!document.body.classList.contains("menu-open"));
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && document.body.classList.contains("menu-open")) {
        setMenu(false);
        menuBtn.focus();
      }
    });
    /* rotating a tablet to a wide screen closes the full-screen menu */
    window.addEventListener("resize", function () {
      if (window.innerWidth > 1180 && document.body.classList.contains("menu-open")) setMenu(false);
    });
  }

  /* ---------------------------------------------- 3. From page to page */
  /* Part 5 of site.css draws the movement. Here: a press sends the old page out of focus at once and opens the next one 0.15s
     later, the menu's highlight moves with it, and links on this page change the view in the same way. */
  var menuLinks = [].slice.call(document.querySelectorAll("#menu .m, #menu .s"));
  /* The Professional Experiences drop-down on a computer (.grp.open; part 2 of site.css draws it). Rita 2026-12-23: "quite fragile… hard to
     actually click on it tends to automatically disappear": it used to open and close with every pass of the mouse, so the rows below it ran
     away from under the hand. Now it opens when the mouse rests on it or goes over it slowly, not when it only passes on its way to a row
     below, and once open nothing moves until the mouse has been away from the whole menu for a moment. */
  var grp = document.querySelector("#menu .grp"), restT = 0, slowT = 0, foldT = 0;
  function handOn(el, e, m) {                    /* the mouse is on this element, or no more than m pixels from it (also used by travels.js) */
    var r = el.getBoundingClientRect();
    return e.clientX > r.left - m && e.clientX < r.right + m && e.clientY > r.top - m && e.clientY < r.bottom + m;
  }
  window.handOn = handOn;
  function unfold(on) { clearTimeout(restT); clearTimeout(slowT); clearTimeout(foldT); foldT = 0; grp.classList.toggle("open", on); }
  if (grp) {
    var unfolded = function () { return grp.classList.contains("open"); };
    grp.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse" && !unfolded()) { clearTimeout(slowT); slowT = setTimeout(unfold, 180, true); } });
    grp.addEventListener("pointermove", function (e) { if (e.pointerType === "mouse" && !unfolded()) { clearTimeout(restT); restT = setTimeout(unfold, 70, true); } });
    grp.addEventListener("pointerleave", function () { clearTimeout(restT); clearTimeout(slowT); });
    document.addEventListener("pointermove", function (e) {
      if (e.pointerType !== "mouse" || !unfolded()) return;
      if (handOn(menu, e, 28)) { clearTimeout(foldT); foldT = 0; }
      else if (!foldT) foldT = setTimeout(unfold, 450, false);
    });
    document.addEventListener("mouseleave", function () { if (unfolded() && !foldT) foldT = setTimeout(unfold, 450, false); });      /* the mouse has left the window */
    /* the keyboard opens it too */
    grp.addEventListener("focusin", function (e) { if (e.target.matches(":focus-visible")) unfold(true); });
    grp.addEventListener("focusout", function (e) { if (!grp.contains(e.relatedTarget) && !menu.matches(":hover")) unfold(false); });
    /* a page opened from it finds it still open under the hand */
    grp.addEventListener("click", function (e) {
      var a = e.target.closest("a");
      if (a && a.pathname !== location.pathname) try { sessionStorage.setItem("menu-grp", "1"); } catch (er) {}
    });
    var grpKept = null, hand = null;
    try { grpKept = sessionStorage.getItem("menu-grp"); sessionStorage.removeItem("menu-grp"); hand = sessionStorage.getItem("dot"); } catch (e) {}
    if (grpKept) {
      grp.classList.add("open");
      hand = hand && hand.split(",");            /* from the drop-down of Travels & Arts the hand comes from elsewhere on the screen */
      if (hand && !handOn(menu, { clientX: +hand[0], clientY: +hand[1] }, 28)) grp.classList.remove("open");
    }
  }
  function placeOf(url) {                        /* where an address stands in the menu */
    var u = new URL(url, location.href), h = u.hash, home = /(^|\/)(index\.html)?$/.test(u.pathname), n = 0;
    if (home && (h === "#journey" || h === "#perspective")) h = "#experiences";
    if (home && (!h || h === "#about")) h = "#about-rita";
    menuLinks.forEach(function (l, i) { var m = new URL(l.href); if (m.pathname === u.pathname && (!home || m.hash === h)) n = i; });
    return n;
  }
  function placeNow() {
    var n = 0;
    menuLinks.forEach(function (l, i) { if (l.classList.contains("active")) n = i; });
    return n;
  }
  function highlight(n) {
    var l = menuLinks[n];
    menuLinks.forEach(function (m) { m.classList.toggle("active", m === l); });
    if (l && l.classList.contains("s")) { var up = l.parentNode.previousElementSibling; if (up) up.classList.add("active"); }
  }
  /* a change on this page: the old view goes out of focus, the new one comes into focus (plain: a simple fade, for the sun and moon button) */
  function change(update, plain) {
    function now() { root.classList.add("landing"); update(); settleView(); }
    if (calm) { now(); return; }
    root.classList.toggle("still", !!plain);
    if (document.startViewTransition) { var v = window.pageMove = document.startViewTransition(now); if (v.ready) v.ready.catch(function () {}); return v.updateCallbackDone; }
    if (plain) { update(); return; }
    root.classList.add("leave");                 /* older browsers: the same, by hand */
    setTimeout(function () { focusIn(now); }, 220);
  }
  /* the page comes into focus once more (first: what changes while it is out of focus) */
  function focusIn(first) {
    root.classList.add("settled");
    root.classList.remove("leave");
    if (first) first();
    void document.body.offsetWidth;
    root.classList.remove("settled");
  }
  function moving() { try { return root.matches(":active-view-transition"); } catch (e) { return false; } }      /* true while a page changes */
  /* the browser's back / forward buttons can bring back a page just as it was left */
  window.addEventListener("pageshow", function (e) {
    if (!e.persisted) return;
    clearTimeout(going); clearTimeout(lost);
    root.classList.remove("leave");
    setMenu(false);
    highlightHere();
  });
  function highlightHere() { highlight(homePlace >= 0 ? homePlace : placeOf(location.href)); }
  var homePlace = -1, dotAt = null, going = 0, lost = 0;
  document.addEventListener("click", function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest ? e.target.closest("a[href]") : null;
    if (!a || a.target === "_blank" || a.hasAttribute("download") || a.classList.contains("skip-link")) return;
    var href = a.getAttribute("href");
    if (!href || /^(https?:|mailto:|tel:)/i.test(href)) return;
    var url = new URL(href, location.href);      /* from the written address: a link drawn inside a map (SVG) has no plain a.href */
    if (url.pathname === location.pathname) {
      /* same page: near by it glides, further away it changes like a page and lands there */
      var target = url.hash.length > 1 ? document.getElementById(url.hash.slice(1)) : null;
      if (!target || calm) { setMenu(false); return; }
      e.preventDefault();
      var far = target.getBoundingClientRect().top, open = document.body.classList.contains("menu-open");
      var remember = function () { try { if (location.hash !== url.hash) history.pushState(null, "", url.hash); } catch (err) {} };
      if (!open && Math.abs(far) < window.innerHeight * 1.2) { remember(); target.scrollIntoView({ behavior: "smooth", block: "start" }); return; }
      change(function () { setMenu(false); remember(); target.scrollIntoView({ behavior: "instant", block: "start" }); });
      return;
    }
    if (!root.classList.contains("leave")) homePlace = document.body.classList.contains("pg-home") ? placeNow() : -1;
    try { sessionStorage.setItem("inside", "1"); if (dotAt) sessionStorage.setItem("dot", dotAt.join()); } catch (err) {}
    highlight(placeOf(url.href));
    if (calm) return;
    e.preventDefault();
    root.classList.add("leave");
    clearTimeout(going); clearTimeout(lost);
    requestAnimationFrame(function () {          /* counted from the first picture of the movement */
      clearTimeout(going);
      going = setTimeout(function () { location.href = url.href; }, 150);
    });
    lost = setTimeout(function () { focusIn(); highlightHere(); }, 6000);      /* the next page never came: this one comes back */
  });
  /* a pressed link makes its own movement: the browser must not add a second one */
  window.addEventListener("pageswap", function (e) {
    var v = e.viewTransition;
    if (!v || !root.classList.contains("leave")) return;
    v.ready.catch(function () {});
    v.skipTransition();
  });
  /* back and forward between two places of this page: the same movement, instead of racing through everything in between */
  if (window.navigation && navigation.addEventListener && document.startViewTransition && !calm) navigation.addEventListener("navigate", function (e) {
    if (e.navigationType !== "traverse" || !e.canIntercept || !e.destination.sameDocument || !e.scroll) return;
    e.intercept({ scroll: "manual", handler: function () { return change(function () { e.scroll(); }); } });
  });
  /* someone presses again while a page is still landing: the movement ends and the press counts */
  document.addEventListener("click", function (e) {
    var v = window.pageMove;
    if (!v || e.target !== root || !v.skipTransition) return;
    window.pageMove = null;
    v.skipTransition();
    v.finished.then(function () {
      var el = document.elementFromPoint(e.clientX, e.clientY);
      el = el && el.closest("a[href], button");
      if (el) el.click();
    }).catch(function () {});
  });
  /* the next page, the styles and letters it lists and its first photo are fetched as soon as the mouse or finger is on its link, so they are ready when it is pressed */
  var warmed = {};
  if (!isFile && window.fetch) ["pointerover", "touchstart", "focusin"].forEach(function (t) {
    document.addEventListener(t, function (e) {
      var a = e.target.closest ? e.target.closest('a[href*=".html"]') : null, p = a && new URL(a.href);
      if (!p || p.origin !== location.origin || p.pathname === location.pathname || warmed[p.pathname]) return;
      warmed[p.pathname] = true;
      fetch(p.pathname).then(function (r) { return r.text(); }).then(function (h) {
        var page = new DOMParser().parseFromString(h, "text/html"), pic = page.querySelector("main picture");
        page.querySelectorAll('link[rel="stylesheet"]').forEach(function (l) {
          if ([].some.call(document.querySelectorAll("link"), function (k) { return k.href === l.href; })) return;
          var f = document.createElement("link");
          f.rel = "prefetch"; f.as = "style"; f.href = l.href;
          document.head.appendChild(f);
        });
        if (pic && !p.hash) warmed[p.pathname] = document.importNode(pic, true);
      }).catch(function () {});
    }, { passive: true });
  });

  /* Arriving from another page at index.html#section: the page is already there when the curtain opens (no long
     glide from the top). A reader who starts scrolling is never pulled back. */
  (function () {
    var target = location.hash.length > 1 ? document.getElementById(location.hash.slice(1)) : null;
    var nav = performance.getEntriesByType ? performance.getEntriesByType("navigation")[0] : null;
    if (!target || (nav && nav.type !== "navigate")) return;
    var mine = true;
    function land() { if (mine) target.scrollIntoView({ behavior: "instant", block: "start" }); }
    function free() { mine = false; }
    ["wheel", "touchstart", "keydown", "pointerdown"].forEach(function (t) { window.addEventListener(t, free, { once: true, passive: true }); });
    setTimeout(free, 2500);
    land();
    requestAnimationFrame(land);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { requestAnimationFrame(land); });
    function loaded() { land(); setTimeout(function () { land(); free(); }, 300); }
    if (document.readyState === "complete") loaded(); else window.addEventListener("load", loaded);
  })();
  /* ---------------------------------------------- 4. Multilingual greeting */
  /* Home page only: the first live site's greeting with the languages Rita chose. [language, word, length]: one
     length unit is UNIT ms, so 7 x 250 + 500 + 750 = 3000 ms in all. Edit the words freely. */
  var GREETINGS = [
    ["km", "\u179f\u17bd\u179f\u17d2\u178f\u17b8", 1],                  /* Khmer, always first */
    ["th", "\u0e2a\u0e27\u0e31\u0e2a\u0e14\u0e35", 1],                  /* Thai */
    ["ms", "Helo", 1],                                                  /* Malay */
    ["ar", "\u0645\u0631\u062d\u0628\u064b\u0627", 1],                  /* Standard Arabic */
    ["fr", "Bonjour", 1],                                               /* French */
    ["de", "Hallo", 1],                                                 /* German */
    ["zh-Hans", "\u4f60\u597d", 1],                                     /* Mandarin Chinese */
    ["en", "Hello", 2],                                                 /* English, twice as long */
    ["en", "", 3]                                                       /* Nice to meet you here! + smile */
  ];
  var UNIT = 250;
  var BLINK = 60;                              /* the page is empty for a blink between two words */
  var FINALE = '<span>Nice to meet you here!</span><svg class="smile" viewBox="0 0 44 44" fill="none" stroke="currentColor" ' +
    'stroke-width="2.1" stroke-linecap="round" aria-hidden="true"><circle cx="22" cy="22" r="19"/>' +
    '<path d="M13.5 25.5c2.7 3.4 5.5 5.1 8.5 5.1s5.8-1.7 8.5-5.1"/>' +
    '<circle cx="15.5" cy="17.5" r="1.5" fill="currentColor" stroke="none"/>' +
    '<circle cx="28.5" cy="17.5" r="1.5" fill="currentColor" stroke="none"/></svg>';

  var overlay = document.getElementById("greeting");
  var word = document.getElementById("greet-word");
  var replayBtn = document.getElementById("replay-greeting");
  var gRaf = 0, gTimers = [], gRunning = false, gOpening = false;

  /* The very first time a computer draws the soft blur of a page change, Chrome and Edge have to prepare it, strength by strength, and stand
     still for 0.1 to 0.2s each time: the first change of page would stutter. So it is rehearsed under the greeting, unseen: one strength just
     after each word has appeared, when nothing moves, on two small pieces of the empty screen (a shaded one is drawn like a page, a plain one
     like the pictures the browser blends on one page). Once per browser version; other browsers do not need it. */
  var chrome = (/Chrome\/(\d+)/.exec(navigator.userAgent) || [])[1], specks = null;
  function rehearse(i) {
    var px = window.devicePixelRatio || 1, blur = [6, 12 / px, 7 / px, 3.9 / px, 3 / px, 1.6 / px, 0.85 / px, 0.5 / px, 0.2 / px][i];
    if (i === 0) {
      try { if (!chrome || calm || localStorage.getItem("blur-ready") === chrome) return; } catch (e) { return; }
      specks = ["speck", "speck shaded"].map(function (c) { var el = document.createElement("i"); el.className = c; overlay.appendChild(el); return el; });
    }
    if (specks && blur) gTimers.push(setTimeout(function () {
      /* so slow that it stands still, but running: only then does the graphics chip draw it, as it does in a page change */
      specks.forEach(function (el) { el.animate({ filter: ["blur(" + blur + "px)", "blur(0px)"] }, 60000); });
      if (i === 8) try { localStorage.setItem("blur-ready", chrome); } catch (e) {}
    }, 70));
  }

  function setWord(i) {
    var last = i === GREETINGS.length - 1;
    word.lang = GREETINGS[i][0];
    word.classList.toggle("finale", last);
    if (last) word.innerHTML = FINALE; else word.textContent = GREETINGS[i][1];
    word.style.opacity = 1;
    rehearse(i);
  }
  function runGreeting() {
    var starts = [], total = 0;
    GREETINGS.forEach(function (g) { starts.push(total); total += g[2] * UNIT; });
    var shown = -1, gone = -1, el = 0, last = null;
    (function frame(now) {
      if (!gRunning) return;
      /* a busy moment while the page loads may hold the greeting back, but never swallows a word */
      if (last !== null) el += Math.min(now - last, 50);
      last = now;
      var i = 0;
      while (i + 1 < starts.length && el >= starts[i + 1]) i++;
      if (i !== gone) { gone = i; word.style.opacity = 0; }
      if (i !== shown && (i === 0 || el - starts[i] >= BLINK)) { shown = i; setWord(i); }
      if (el >= total) { openCurtain(); return; }
      gRaf = requestAnimationFrame(frame);
    })(performance.now());
  }

  /* the curtain: the words fade as a fine gold line draws down the middle and the folds appear (0.58s), then the two
     halves are drawn aside (1.4s; Rita 2026-12-19: twice as fast). The times match part 7 of site.css.
     Each half is a plain sheet in the page's own colour. Nothing is painted on it: its folds are lines only, a fine grey one
     where the cloth turns and a wider, paler one beside it. */
  var DRAW_MS = 580, OPEN_MS = 1400;
  function drawCloth() {
    var cv = document.createElement("canvas"), c = cv.getContext("2d");
    cv.className = "cloth";
    cv.setAttribute("aria-hidden", "true");
    overlay.insertBefore(cv, word);
    var css = getComputedStyle(overlay);
    function token(n) { return css.getPropertyValue(n).trim(); }
    var bg = token("--bg"), line = token("--fold-line"), shade = token("--fold-shade"), gold = token("--gold"), shadow = token("--shadow");
    var ROWS = 24, LAG = 0.34, t0 = null, W = 0, H = 0, dpr = 1, N = 9, folds = [], g = null;
    function soft(k) { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); }
    function aside(k) { k = Math.max(0, Math.min(1, k)); return 1 - Math.pow(1 - Math.pow(k, 1.7), 2.3); }      /* sets off softly, arrives softly */
    function fade(col, a, b2, top, low) {            /* a line that is born and dies on its way down */
      var q = c.createLinearGradient(0, 0, 0, H);
      q.addColorStop(0, col + top); q.addColorStop(a, col + "ff"); q.addColorStop(b2, col + "ff"); q.addColorStop(1, col + low);
      return q;
    }
    function size() {
      W = overlay.clientWidth; H = overlay.clientHeight; dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      N = Math.max(5, Math.round(W / 2 / 78)); folds = [];
      for (var i = 0; i < N * 2; i++) {
        var main = i % 2 === 0, r = Math.abs(Math.sin(i * 12.9898 + 4.1) * 43758.5453) % 1;      /* the same curtain every time */
        folds.push({ u: (i + 0.55 + (r - 0.5) * 0.6) / (N * 2), a: main ? 0.8 + 0.2 * r : 0.3 + 0.25 * r, phase: r * 6.28, w: main ? 1 : 0.5,
          ink: main ? fade(line, 0.5, 0.9, "55", "bb") : i % 4 === 1 ? fade(line, 0.8, 0.95, "00", "cc") : fade(line, 0.12, 0.2, "bb", "00"),
          pale: main ? fade(shade, 0.5, 0.9, "44", "aa") : i % 4 === 1 ? fade(shade, 0.8, 0.95, "00", "aa") : fade(shade, 0.12, 0.2, "aa", "00") });
      }
      g = fade(gold, 0.28, 0.72, "00", "00");
    }
    /* where a point of the left half hangs: u = 0 at the side of the window, 1 at the middle; y = 0 at the top, 1 at the hem.
       The hem is drawn aside first and the top follows, so the halves part in a curve; the folds next to the
       middle crowd together first. */
    function at(u, y, t) {
      var half = W / 2, gather = Math.max(46, half * 0.17);
      var p = aside((t - LAG * (1 - Math.pow(y, 1.25)) - 0.07 * (1 - u)) / (1 - LAG - 0.07));
      return u * half * (1 - p) - (gather * (1 - u) + 30) * p - Math.sin(y * 4.6 - t * 7) * 10 * u * Math.sin(Math.PI * p);
    }
    function trace(u, t, off, f) {
      var px = 0, py = 0;
      c.beginPath();
      for (var r = 0; r <= ROWS; r++) {
        var y = r / ROWS, x = at(u, y, t) + off + (f ? Math.sin(y * 3.1 + f.phase) * 5 * (1 - t) : 0), Y = y * H;
        if (!r) c.moveTo(x, Y); else c.quadraticCurveTo(px, py, (px + x) / 2, (py + Y) / 2);
        px = x; py = Y;
      }
      c.lineTo(px, py);
    }
    function frame(now) {
      if (!cv.isConnected) return;
      if (t0 === null) t0 = now;
      var ms = now - t0, t = Math.max(0, Math.min(1, (ms - DRAW_MS) / OPEN_MS)), born = soft(ms / DRAW_MS), s, k;
      if (W !== overlay.clientWidth || H !== overlay.clientHeight) size();
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.clearRect(0, 0, W, H);
      c.lineJoin = "round";
      for (s = 0; s < 2; s++) {                      /* left, then mirrored */
        c.setTransform(s ? -dpr : dpr, 0, 0, dpr, s ? W * dpr : 0, 0);
        if (t > 0) {                                 /* the soft shadow it throws on the page */
          c.strokeStyle = shadow; c.globalAlpha = 0.14 * soft(t * 6);
          for (k = 1; k <= 4; k++) { c.lineWidth = k * 12; trace(1, t, 0); c.stroke(); }
        }
        c.globalAlpha = 1; c.fillStyle = bg;
        trace(1, t, 0.5); c.lineTo(-400, H); c.lineTo(-400, 0); c.closePath(); c.fill();
        for (k = 0; k < folds.length; k++) {
          var f = folds[k], room = Math.max(3, (at(Math.min(1, f.u + 0.04), 0.6, t) - at(Math.max(0, f.u - 0.04), 0.6, t)) / 0.08 / N);
          var wide = Math.min(5, room * 0.1) * f.w;
          c.strokeStyle = f.pale;
          c.globalAlpha = born * f.a * 0.2; c.lineWidth = wide * 2.2; trace(f.u, t, -wide * 1.1, f); c.stroke();
          c.globalAlpha = born * f.a * 0.3; c.lineWidth = wide; trace(f.u, t, -wide * 0.5, f); c.stroke();
          c.strokeStyle = f.ink; c.globalAlpha = born * f.a * 0.85; c.lineWidth = f.w < 1 ? 0.7 : 1; trace(f.u, t, 0, f); c.stroke();
        }
        if (t > 0) { c.globalAlpha = 1; c.strokeStyle = g; c.lineWidth = 1; trace(1, t, 0); c.stroke(); }      /* its fine gold hem */
      }
      if (t < 1) requestAnimationFrame(frame); else c.clearRect(0, 0, W, H);
    }
    size();
    frame(performance.now());
  }
  function openCurtain() {
    if (!overlay || gOpening) return;
    gOpening = true;
    gRunning = false;
    cancelAnimationFrame(gRaf);
    gTimers.forEach(clearTimeout); gTimers = [];
    if (specks) { specks.forEach(function (el) { el.remove(); }); specks = null; }
    try { sessionStorage.setItem("greeted", "1"); } catch (e) {}
    overlay.classList.add("opening");
    drawCloth();
    gTimers.push(setTimeout(function () {
      overlay.classList.add("open");
      root.classList.remove("greeting-on");
    }, DRAW_MS));
    gTimers.push(setTimeout(function () {
      overlay.hidden = true;
      overlay.className = "";
      overlay.querySelectorAll(".cloth").forEach(function (el) { el.remove(); });
      word.textContent = "";
      root.classList.add("settled");
      root.classList.remove("intro", "logo-on");
      gOpening = false;
      rebuildTracks();
    }, DRAW_MS + OPEN_MS + 60));
  }

  function startGreeting(force) {
    if (!overlay) return;
    if (!word || (calm && !force)) { overlay.hidden = true; root.classList.remove("greeting-on", "intro"); return; }
    gTimers.forEach(clearTimeout); gTimers = [];
    cancelAnimationFrame(gRaf);
    gOpening = false;
    root.classList.remove("no-greet");
    if (force) root.classList.add("logo-on");    /* "Say hello again": the logo is there already and simply stays */
    root.classList.add("greeting-on", "intro");
    overlay.hidden = false;
    overlay.className = "";
    word.style.opacity = 0;
    word.textContent = "";
    gRunning = true;
    /* the handwriting first (never more than 0.9s of waiting), then one clean frame, then the words */
    var ready = document.fonts && document.fonts.load ? Promise.race([wait(900), Promise.all([
      document.fonts.load("400 80px Caveat", "Hello"), document.fonts.load("600 80px Caveat", "HELLO"),
      document.fonts.load('400 80px "Noto Sans Khmer"', GREETINGS[0][1])]).catch(function () {})]) : Promise.resolve();
    ready.then(function () { requestAnimationFrame(function () { if (gRunning) runGreeting(); }); });
    /* the logo comes with the first word, or a little later on a slow line: as soon as its own letters are there (part 7 of site.css) */
    var letters = document.fonts && document.fonts.load ? Promise.all([
      document.fonts.load('300 42px "Cormorant Garamond"', "RL"), document.fonts.load('italic 400 50px "Cormorant Garamond"', "y"),
      document.fonts.load("600 9px Inter", "RITA LY")]).catch(function () {}) : Promise.resolve();
    Promise.all([ready, letters]).then(function () { requestAnimationFrame(function () { if (gRunning || gOpening) root.classList.add("logo-on"); }); });
  }

  if (overlay) {
    var seen = false;
    try { seen = sessionStorage.getItem("greeted") === "1"; } catch (e) {}
    if (seen || location.hash || root.classList.contains("no-greet")) overlay.hidden = true;
    else startGreeting(false);

    overlay.addEventListener("click", function () { if (gRunning) openCurtain(); });
    document.addEventListener("keydown", function (e) {
      if (gRunning && (e.key === "Escape" || e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        openCurtain();
      }
    });
  }
  if (replayBtn && overlay) {
    replayBtn.addEventListener("click", function () {
      /* jump (not glide) to the top: the page is held still while the greeting plays */
      function toTop() { try { window.scrollTo({ top: 0, left: 0, behavior: "instant" }); } catch (e) { window.scrollTo(0, 0); } }
      root.style.scrollBehavior = "auto";
      toTop();
      /* a glide that was still running (a menu link just clicked) must not carry the page away */
      requestAnimationFrame(function () { toTop(); requestAnimationFrame(function () { toTop(); root.style.scrollBehavior = ""; }); });
      startGreeting(true);
    });
  }

  /* ---------------------------------------------- 5. Reading line + next-chapter prompt */
  var progressEl = document.getElementById("read-progress");
  var ceNext = document.querySelector(".ce-next");
  var nf = null, nfDone = null, ceInView = false, NF_C = 2 * Math.PI * 17;
  if (ceNext) {
    /* the corner prompt repeats the chapter-end link, so it always goes to the same place */
    nf = document.createElement("a");
    nf.className = "next-float";
    nf.href = ceNext.getAttribute("href");
    var nfLabel = ceNext.querySelector(".ce-label");
    var nfTitle = ceNext.querySelector(".ce-title");
    var text = document.createElement("span");
    text.className = "nf-text";
    var small = document.createElement("small");
    small.textContent = nfLabel ? nfLabel.textContent : "Next";
    var bold = document.createElement("b");
    bold.textContent = nfTitle ? nfTitle.textContent : "";
    text.appendChild(small); text.appendChild(bold);
    var ring = document.createElement("span");
    ring.className = "nf-ring";
    var isMail = /^mailto:/i.test(nf.getAttribute("href"));
    ring.innerHTML = '<svg viewBox="0 0 38 38" aria-hidden="true"><circle class="nf-track" cx="19" cy="19" r="17"/>' +
      '<circle class="nf-done" cx="19" cy="19" r="17"/></svg><i class="fa-solid ' +
      (isMail ? "fa-envelope" : "fa-arrow-right") + '" aria-hidden="true"></i>';
    nf.appendChild(text); nf.appendChild(ring);
    nf.setAttribute("aria-label", small.textContent + ": " + bold.textContent);
    document.body.appendChild(nf);
    nfDone = ring.querySelector(".nf-done");
    nfDone.style.strokeDasharray = NF_C.toFixed(2);
    nfDone.style.strokeDashoffset = NF_C.toFixed(2);
    if (hasIO) {
      new IntersectionObserver(function (es) {
        ceInView = es[0].isIntersecting;
        onScroll();
      }, { threshold: 0.15 }).observe(ceNext.closest(".chapter-end") || ceNext);
    }
  }

  /* the corner prompt may only use the empty margin right of the content */
  var stageEl = document.querySelector(".stage"), nfRoomW = -1;
  function fitPrompt() {
    var w = window.innerWidth;
    if (w === nfRoomW || !stageEl) return;
    nfRoomW = w;
    var cs = getComputedStyle(stageEl);
    var contentRight = stageEl.getBoundingClientRect().right - parseFloat(cs.paddingRight);
    var edge = parseFloat(getComputedStyle(nf).right) || 24;
    var room = Math.floor(w - edge - contentRight - 20);
    nf.classList.toggle("no-room", room < 150);
    nf.style.maxWidth = Math.min(room, 240) + "px";
  }

  /* the home page goes on with Volunteering and Certifications: there the prompt waits until they are nearly read */
  var nfFrom = document.getElementById("certifications") ? 0.88 : 0.42;
  var years = [].slice.call(document.querySelectorAll(".c-year .c-chapter"));
  var ticking = false;
  function updateScroll() {
    ticking = false;
    var y = window.scrollY || window.pageYOffset || 0;
    root.classList.toggle("scrolled", y > 40);
    var vh = window.innerHeight || 800;
    var docH = root.scrollHeight - vh;
    var p = docH > 0 ? Math.min(1, Math.max(0, y / docH)) : 0;
    if (progressEl) progressEl.style.transform = "scaleX(" + p.toFixed(4) + ")";
    if (nf) {
      fitPrompt();
      /* offered once most of the page has been read, until the chapter end itself is in view */
      var on = p > nfFrom && !ceInView && docH > vh * 0.8 && !root.classList.contains("greeting-on");
      root.classList.toggle("nf-on", on);
    }
    if (nfDone) nfDone.style.strokeDashoffset = (NF_C * (1 - p)).toFixed(2);
    tracks.forEach(function (t) { t.update(); });
    /* a year of the certifications that is staying at the top of the screen */
    years.forEach(function (c) { c.classList.toggle("stuck", c.offsetTop > 24); });
  }
  function onScroll() {
    if (!ticking) { ticking = true; requestAnimationFrame(updateScroll); }
  }

  /* ---------------------------------------------- 6. Line tracks */
  /* A track is any .track[data-track] element. Its stops are the [data-stop]
     elements inside; each stop's .stop-anchor (a dot, a seal, a year) is where
     the line passes. site.js draws the line through them (straight, weaving or
     with a heartbeat), fills it in gold as you scroll, lights each stop's mark as
     the gold reaches it, and carries a small marker at the head of the line. */
  var SVG_NS = "http://www.w3.org/2000/svg";
  /* where the head of the gold line sits on the screen: near the bottom while you are at the
     very top of a page (so nothing on the first screen waits to be revealed), easing up to 64%
     down the screen over the first stretch of scrolling. It still only ever moves forward. */
  function headY(vh) {
    var y = window.scrollY || window.pageYOffset || 0;
    return vh * (0.64 + 0.26 * Math.max(0, 1 - y / (0.6 * vh)));
  }
  var MARKERS = {
    journey: '<canvas class="girl"></canvas>',      /* the little Rita: little-rita.js draws her, live() below walks her */
    /* a black Mercedes-Benz S-Class seen from above, front at the bottom (Rita 2026-12-19), and its chauffeur (chauffeur.js) */
    grab: '<span class="ride"><canvas class="driver"></canvas><span class="car-rig"><span class="car-beam"></span><span class="car-body"><svg viewBox="0 0 64 140" aria-hidden="true">' +
      '<defs><linearGradient id="carPaint" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="var(--car-deep)"/><stop offset=".13" stop-color="var(--car-shine)"/><stop offset=".27" stop-color="var(--car-body)"/><stop offset=".73" stop-color="var(--car-body)"/><stop offset=".87" stop-color="var(--car-shine)"/><stop offset="1" stop-color="var(--car-deep)"/></linearGradient><linearGradient id="carGlass" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="var(--car-glass)"/><stop offset=".5" stop-color="var(--car-glass-2)"/><stop offset="1" stop-color="var(--car-glass)"/></linearGradient></defs>' +
      '<g fill="var(--car-tyre)"><rect x="5.6" y="20" width="5" height="21" rx="2"/><rect x="53.4" y="20" width="5" height="21" rx="2"/><rect x="5.6" y="99" width="5" height="21" rx="2"/><rect x="53.4" y="99" width="5" height="21" rx="2"/></g>' +
      '<g fill="var(--car-body)" stroke="var(--car-chrome)" stroke-width=".9"><path d="M9 87.5L2.6 89.5Q1 90.2 1.6 92L2.4 93.6L9 92Z"/><path d="M55 87.5L61.4 89.5Q63 90.2 62.4 92L61.6 93.6L55 92Z"/></g>' +
      '<path d="M32 3C42 3 49.5 4 52.5 7.5C55.6 11.5 56.6 20 56.8 32L57.2 70L57 104C56.8 118 55.5 127 51.5 131.5C47.5 135.8 40 137 32 137C24 137 16.5 135.8 12.5 131.5C8.5 127 7.2 118 7 104L6.8 70L7.2 32C7.4 20 8.4 11.5 11.5 7.5C14.5 4 22 3 32 3Z" fill="url(#carPaint)" stroke="var(--car-edge)" stroke-width="1.1"/>' +
      '<g fill="none" stroke="var(--car-shine)" stroke-width=".9" stroke-linecap="round"><path d="M20 103C20.5 114 22.5 123 26 130"/><path d="M44 103C43.5 114 41.5 123 38 130"/><path d="M14 27C20 29.5 44 29.5 50 27"/></g>' +
      '<path d="M27 104Q32 102.8 37 104L36 121Q32 122.4 28 121Z" fill="#fff" opacity=".05"/><path d="M7.2 66.2H15M56.8 66.2H49M7.6 43L14.2 46.4M56.4 43L49.8 46.4M7.4 93L13 90.2M56.6 93L51 90.2" stroke="var(--car-shine)" stroke-width=".7"/><path d="M8.4 57.5V61.5M55.6 57.5V61.5M8.3 83V87M55.7 83V87" stroke="var(--car-chrome)" stroke-width="1" stroke-linecap="round"/>' +
      '<g fill="url(#carGlass)"><path d="M11.6 43L15.4 47L15.4 82L10.8 89Q10.2 66 11.6 43Z"/><path d="M52.4 43L48.6 47L48.6 82L53.2 89Q53.8 66 52.4 43Z"/></g>' +
      '<g fill="none" stroke="var(--car-chrome)" stroke-width="1" stroke-linecap="round"><path d="M12.4 35Q9.4 64 10.6 93"/><path d="M51.6 35Q54.6 64 53.4 93"/></g><path d="M15 32Q32 28.5 49 32L46.5 44Q32 41.5 17.5 44Z" fill="url(#carGlass)"/><path d="M17 83Q32 86.5 47 83L51.5 97.5Q32 105 12.5 97.5Z" fill="url(#carGlass)"/>' +
      '<path d="M21.5 98.8L31 100.3M33.6 100.4L43 99" stroke="var(--car-deep)" stroke-width=".8" stroke-linecap="round"/><ellipse cx="32" cy="45.6" rx=".9" ry="1.7" fill="var(--car-shine)"/>' +
      '<rect x="19" y="48" width="26" height="14" rx="2.5" fill="url(#carGlass)" opacity=".75"/><rect x="19" y="64.5" width="26" height="14.5" rx="2.5" fill="url(#carGlass)" opacity=".75"/>' +
      '<g fill="var(--car-tail)"><path d="M11.8 8.6Q14.6 5.3 22 4.7L22 7.3Q16.5 7.9 12.6 11.4Z"/><path d="M52.2 8.6Q49.4 5.3 42 4.7L42 7.3Q47.5 7.9 51.4 11.4Z"/></g><path d="M23 5.9H41" stroke="var(--car-chrome)" stroke-width="1"/>' +
      '<g fill="var(--car-light)" stroke="var(--car-chrome)" stroke-width=".5"><path d="M10.3 124.5Q12 130.5 19.5 133.2L20.5 130.8Q14.5 128.8 12 124Z"/><path d="M53.7 124.5Q52 130.5 44.5 133.2L43.5 130.8Q49.5 128.8 52 124Z"/></g><path d="M23.5 133.3Q32 135.2 40.5 133.3" fill="none" stroke="var(--car-chrome)" stroke-width="1.7" stroke-linecap="round"/>' +
      '<g fill="none" stroke="var(--car-chrome)" stroke-width="1" stroke-linecap="round"><circle cx="32" cy="126.5" r="3.7"/><path d="M32 122.8V126.5L28.8 128.4M32 126.5L35.2 128.4"/></g>' +
      /* the two doors on the driver's side, with the light leather behind them (chauffeur.js opens them) */
      '<g class="car-inside" fill="var(--car-leather)"><rect x="54" y="43" width="3.4" height="23" rx="1.6"/><rect x="54" y="69" width="3.4" height="23" rx="1.6"/></g>' +
      '<g class="car-door"><rect x="57.6" y="43" width="3" height="23" rx="1.5" fill="var(--car-body)" stroke="var(--car-chrome)" stroke-width=".8"/></g>' +
      '<g class="car-door"><rect x="57.6" y="69" width="3" height="23" rx="1.5" fill="var(--car-body)" stroke="var(--car-chrome)" stroke-width=".8"/></g>' +
      '</svg></span></span></span>',
    certs: '<svg viewBox="-10 -10 20 20" aria-hidden="true"><path d="M0-10C.8-2.6 2.6-.8 10 0 2.6.8.8 2.6 0 10-.8 2.6-2.6.8-10 0-2.6-.8-.8-2.6 0-10Z"/></svg>',
    vol: '<svg viewBox="0 0 24 22" aria-hidden="true"><path d="M12 21.2 10.4 19.8C4.6 14.6.8 11.2.8 7 .8 3.6 3.4 1 6.8 1c1.9 0 3.8.9 5.2 2.4C13.4 1.9 15.3 1 17.2 1c3.4 0 6 2.6 6 6 0 4.2-3.8 7.6-9.6 12.8z"/></svg>',
    /* My Travels (Rita 2026-12-21): a gold airliner seen from above, nose up; .plane-rig turns it to fly down the line, and back up.
       travels.js borrows the same drawing for the flight out of the map */
    travel: '<span class="plane-rig"><svg viewBox="-20 -21 40 42" aria-hidden="true"><defs>' +
      '<linearGradient id="planeHull" x1="-2.7" x2="2.7" y1="0" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="var(--plane-a)"/><stop offset=".38" stop-color="var(--plane-c)"/><stop offset=".62" stop-color="var(--plane-b)"/><stop offset="1" stop-color="var(--plane-a)"/></linearGradient>' +
      '<linearGradient id="planeWing" x1="0" x2="0" y1="-4" y2="8" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="var(--plane-b)"/><stop offset="1" stop-color="var(--plane-a)"/></linearGradient></defs>' +
      '<path fill="url(#planeWing)" d="M-1.9-3.4C-6.2-1.5-12.2 2.1-17.3 5.3L-17.5 7.5C-12.1 6.1-6.1 4.9-1.9 4.3ZM1.9-3.4C6.2-1.5 12.2 2.1 17.3 5.3L17.5 7.5C12.1 6.1 6.1 4.9 1.9 4.3Z"/>' +
      '<path fill="url(#planeWing)" d="M-1.3 11.5-7.3 15.6-7.4 17.3-1.2 15.9ZM1.3 11.5 7.3 15.6 7.4 17.3 1.2 15.9Z"/>' +
      '<g fill="var(--plane-a)"><rect x="-9.5" y="-0.9" width="2.6" height="5.6" rx="1.3"/><rect x="6.9" y="-0.9" width="2.6" height="5.6" rx="1.3"/></g>' +
      '<g fill="var(--plane-c)" opacity=".7"><rect x="-9.1" y="-0.9" width="1.8" height="1.2" rx=".6"/><rect x="7.3" y="-0.9" width="1.8" height="1.2" rx=".6"/></g>' +
      '<path fill="url(#planeHull)" d="M0-19.6C1.6-18.5 2.5-15.1 2.6-10.6L2.5 12C2.4 15.3 1.4 17.9 0 19.1-1.4 17.9-2.4 15.3-2.5 12L-2.6-10.6C-2.5-15.1-1.6-18.5 0-19.6Z"/>' +
      '<path fill="var(--plane-glass)" d="M-1.25-15.3Q0-16.6 1.25-15.3L1.15-13.9Q0-14.8-1.15-13.9Z"/>' +
      '<path fill="none" stroke="var(--plane-c)" stroke-width=".5" stroke-linecap="round" opacity=".8" d="M0-12.5V14.5"/>' +
      '</svg></span>'
  };
  var MARKER_CLASS = { journey: "marker-girl", grab: "marker-car", certs: "marker-star", vol: "marker-heart", travel: "marker-plane" };
  /* one heartbeat on the volunteering line: [down, sideways] over 64px */
  var PULSE = [[0, 0], [8, 0], [13, 6], [18, -4], [22, 0], [27, 0], [31, -9], [37, 24], [43, -17], [48, 0], [54, 5], [58, 0], [64, 0]];

  function r1(n) { return Math.round(n * 10) / 10; }

  function makeTrack(el) {
    var kind = el.getAttribute("data-track");
    var svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("class", "track-svg");
    svg.setAttribute("aria-hidden", "true");
    function path(cls) { var p = document.createElementNS(SVG_NS, "path"); p.setAttribute("class", cls); svg.appendChild(p); return p; }
    var base = path("track-base"), halo = path("track-halo"), fill = path("track-fill");
    el.insertBefore(svg, el.firstChild);

    var marker = document.createElement("span");
    marker.className = "track-marker " + (MARKER_CLASS[kind] || "");
    marker.setAttribute("aria-hidden", "true");
    marker.innerHTML = MARKERS[kind] || "";
    el.appendChild(marker);

    var stops = [].slice.call(el.querySelectorAll("[data-stop]"));
    var anchors = stops.map(function (s) { return s.querySelector(".stop-anchor") || s; });
    var L = 0, stopLen = [], lit = stops.map(function () { return false; });
    var last = null, dir = 1, idleT = null, lastGlint = 0, ready = false, onScreen = true, size = 1;      /* size: how large the car is drawn (smaller on phones) */

    /* The line as a chain of points a few pixels apart: how far along, x, y. (Asking the browser for every point,
       getPointAtLength, takes up to 0.4 seconds for one line, and the page stands still meanwhile; this takes about one
       thousandth of a second.) */
    var far = [0], PX = [0], PY = [0];
    function flatten(d) {
      var n = d.match(/[MLC]|-?[\d.]+/g), i = 0, c = "", x = 0, y = 0;
      far = []; PX = []; PY = [];
      function to(X, Y) { far.push(far.length ? far[far.length - 1] + Math.hypot(X - x, Y - y) : 0); PX.push(X); PY.push(Y); x = X; y = Y; }
      while (i < n.length) {
        if (n[i] === "M" || n[i] === "L" || n[i] === "C") c = n[i++];
        if (c !== "C") { to(+n[i], +n[i + 1]); i += 2; continue; }
        var a = x, b = y, q = n.slice(i, i + 6).map(Number), m = Math.max(6, Math.ceil((Math.hypot(q[0] - a, q[1] - b) + Math.hypot(q[2] - q[0], q[3] - q[1]) + Math.hypot(q[4] - q[2], q[5] - q[3])) / 4));
        for (var k = 1; k <= m; k++) { var t = k / m, u = 1 - t; to(u * u * u * a + 3 * u * u * t * q[0] + 3 * u * t * t * q[2] + t * t * t * q[4], u * u * u * b + 3 * u * u * t * q[1] + 3 * u * t * t * q[3] + t * t * t * q[5]); }
        i += 6;
      }
      L = far[far.length - 1];
    }
    function place(list, v) {                        /* where v lies in a growing list: the index below it, and how far on to the next */
      var lo = 0, hi = list.length - 1;
      if (v <= list[0]) return [0, 0];
      if (v >= list[hi]) return [Math.max(0, hi - 1), 1];
      while (hi - lo > 1) { var mid = (lo + hi) >> 1; if (list[mid] < v) lo = mid; else hi = mid; }
      return [lo, list[hi] > list[lo] ? (v - list[lo]) / (list[hi] - list[lo]) : 0];
    }
    function between(list, q) { var a = list[q[0]], b = list[q[0] + 1]; return b === undefined ? a : a + (b - a) * q[1]; }
    function pointAt(len) { var q = place(far, len); return { x: between(PX, q), y: between(PY, q) }; }
    function lenAtY(y) { return between(far, place(PY, y)); }

    function shape(pts) {
      var x = pts[0][0], d = "M" + x + " 0";
      if (kind === "certs") {
        /* a thread that weaves: smooth S-curves from one seal to the next */
        d += " L" + pts[0][0] + " " + pts[0][1];
        for (var i = 1; i < pts.length; i++) {
          var a = pts[i - 1], b = pts[i], dy = (b[1] - a[1]) * 0.55;
          if (Math.abs(a[0] - b[0]) < 2) {           /* phones: one seal under the other. It sways a little, so it never looks stiff */
            var by = (i % 2 ? 8 : -8) * Math.min(1, (b[1] - a[1]) / 150);
            d += " C" + r1(a[0] + by) + " " + r1(a[1] + (b[1] - a[1]) * 0.35) + " " + r1(b[0] + by) + " " + r1(b[1] - (b[1] - a[1]) * 0.35) + " " + b[0] + " " + b[1];
            continue;
          }
          d += " C" + a[0] + " " + r1(a[1] + dy) + " " + b[0] + " " + r1(b[1] - dy) + " " + b[0] + " " + b[1];
        }
      } else if (kind === "vol") {
        /* a soft ribbon, swaying gently from side to side, with one heartbeat halfway between two activities */
        var sway = r1(pts[0][0] * 0.45), turn = 1;
        var ribbon = function (x0, y0, x1, y1) {
          var waves = Math.max(1, Math.round((y1 - y0) / 190)), step = (y1 - y0) / waves;
          for (var w = 0; w < waves; w++, turn = -turn) {
            var ya = y0 + step * w, xb = w === waves - 1 ? x1 : x0;
            d += " C" + r1(x0 + turn * sway) + " " + r1(ya + step * 0.35) + " " + r1(xb + turn * sway) + " " + r1(ya + step * 0.65) + " " + xb + " " + r1(ya + step);
          }
        };
        pts.forEach(function (p, i) {
          var from = i ? pts[i - 1][1] : 0, start = r1((from + p[1]) / 2 - 32);
          if (p[1] - from > 130) {
            ribbon(x, from, x, start);
            PULSE.forEach(function (q) { d += " L" + r1(x + q[1]) + " " + r1(start + q[0]); });
            ribbon(x, start + 64, p[0], p[1]);
          } else d += " L" + p[0] + " " + p[1];
          x = p[0];
        });
      } else if (kind === "journey") {
        /* a ribbon: it leans gently to one side, then to the other, and passes through every stop without a corner
           (the lean grows with the distance, so the curve never breaks). On phones it sways only a few pixels. */
        var longest = 1;
        for (var m = 1; m < pts.length; m++) longest = Math.max(longest, pts[m][1] - pts[m - 1][1]);
        var bend = Math.min(0.1, (x > 100 ? el.offsetWidth * 0.115 - 34 : 6) / (0.75 * longest));   /* never close to the words */
        d += " L" + x + " " + pts[0][1];
        for (var n = 1, side = 1; n < pts.length; n++, side = -side) {
          var f = pts[n - 1], t = pts[n], cap = x > 100 && stops[n - 1].querySelector(".jd-cap");
          if (cap && cap.offsetWidth) {              /* behind the middle portrait and its caption: straight down */
            var er = el.getBoundingClientRect();
            f = [f[0], r1((cap.getBoundingClientRect().bottom - er.top) * (el.offsetHeight / er.height || 1))];
            d += " L" + f[0] + " " + f[1];
          }
          var h = t[1] - f[1], lean = side * h * bend;
          d += " C" + r1(f[0] + lean) + " " + r1(f[1] + h * 0.35) + " " + r1(t[0] + lean) + " " + r1(t[1] - h * 0.35) + " " + t[0] + " " + t[1];
        }
      } else if (kind === "grab") {
        /* a calm winding road: beside every service it leans to the empty side, away from the words, and it runs
           through each symbol without a corner. It is upright at both ends, where the car parks. */
        var far = 1, z = pts.length - 1;
        for (var v = 1; v < z; v++) far = Math.max(far, pts[v][1] - pts[v - 1][1]);
        var swing = Math.min(0.12, (x > 100 ? 40 : 6) / (0.75 * far)),      /* on phones only a few pixels: the words are close */
           to = stops[0].classList.contains("left") ? 1 : -1, y0 = pts[0][1];
        d += " C" + x + " " + r1(y0 * 0.45) + " " + r1(x - to * y0 * swing) + " " + r1(y0 * 0.65) + " " + x + " " + y0;
        for (var w2 = 1; w2 <= z; w2++, to = -to) {
          var g0 = pts[w2 - 1], g1 = pts[w2], gh = g1[1] - g0[1], off = r1(to * gh * swing);
          d += " C" + (g0[0] + off) + " " + r1(g0[1] + gh * 0.35) + " " + (w2 === z ? g1[0] : g1[0] + off) + " " + r1(g1[1] - gh * (w2 === z ? 0.5 : 0.35)) + " " + g1[0] + " " + g1[1];
        }
      } else {
        pts.forEach(function (p) { d += " L" + p[0] + " " + p[1]; });
      }
      return d;
    }

    var built = "", wide = 0;
    function build() {
      if (!el.offsetWidth) return;
      var tr = el.getBoundingClientRect();
      var k = tr.width / el.offsetWidth || 1;          /* undo any zoom of the page around it */
      var W = el.offsetWidth, H = el.offsetHeight;
      var pts = anchors.map(function (a) {
        var r = a.getBoundingClientRect();
        return [r1((r.left + r.width / 2 - tr.left) / k), r1((r.top + r.height / 2 - tr.top) / k)];
      });
      if (!pts.length) return;
      if (her) her.fit();
      if (him) him.fit();
      if (ready && built === W + "x" + H + " " + pts.join(" ")) return;      /* nothing has moved */
      built = W + "x" + H + " " + pts.join(" ");
      var stay = ready && wide === W ? pointAt(cur).y : null;                /* only something further up or down changed: the marker stays where it is */
      wide = W;
      svg.setAttribute("width", W);
      svg.setAttribute("height", H);
      svg.setAttribute("viewBox", "0 0 " + W + " " + H);
      var d = shape(pts);
      flatten(d);
      base.setAttribute("d", d);
      [halo, fill].forEach(function (p) { p.setAttribute("d", d); p.setAttribute("pathLength", r1(L)); p.style.strokeDasharray = r1(L) + " " + r1(L); });
      stopLen = pts.map(function (p) { return lenAtY(p[1]); });
      if (stay !== null && !calm) { cur = Math.min(L, lenAtY(stay)); render(cur); update(); }
      else { last = null; update(); }
      ready = true;
      if (her && stay === null) {                      /* new sizes: which way to look when the line is nearly straight (phones) */
        rush = 0; aside = pts[0][0] > 100 ? 0 : 0.36;
        if (!awake) her.tick(0.001, { dist: 0, left: 0, dir: 1, slope: 0, aside: aside, pose: cur < 10 ? "wai" : cur > L - 3 ? "bye" : "walk" });
      }
    }

    /* Every marker follows the reader like something with weight: it sets off softly and arrives softly (w: how
       eagerly). Left more than "room" behind, it is pulled along by a fast reader; left so far behind that nobody can
       see it, it is simply there. */
    var pace = 0, goal0 = 0;                         /* the reader's own speed: part of it is passed on, so the marker keeps its place on the screen */
    function follow(dt, aim, w, room) {
      pace += (Math.max(-2600, Math.min(2600, (goal - goal0) / dt)) - pace) * (1 - Math.exp(-11 * dt)); goal0 = goal;
      if (Math.abs(pace) < 4) pace = 0;
      if (aim === goal) aim = Math.max(0, Math.min(L, aim + pace * 0.7 / w));
      var e = Math.exp(-w * dt), x = cur - aim, b = rush + w * x;
      cur = aim + (x + b * dt) * e; rush = (rush - w * b * dt) * e;
      var late = Math.abs(goal - cur) - room, way2 = goal > cur ? 1 : -1;
      if (late > 1500) cur = goal - way2 * room; else if (late > 0) cur += way2 * late * (1 - Math.exp(-14 * dt));
      cur = Math.max(0, Math.min(L, cur));
      if (Math.abs(aim - cur) < 0.4 && Math.abs(rush) < 7 && !pace) { cur = aim; rush = 0; }
    }

    /* which way the line runs at a point (a step of length 1, down the line) */
    function along(len) {
      var a = pointAt(Math.max(0, len - 5)), b = pointAt(Math.min(L, len + 5)), l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      return [(b.x - a.x) / l, (b.y - a.y) / l];
    }
    /* small gold sparkles left on the line behind the car and behind the star; they follow its curves */
    function sparkle(p, len, n, idle) {
      var t = along(len), back = dir > 0 ? -1 : 1, car = kind === "grab";
      for (var i = 0; i < n; i++) {
        var b = document.createElement("span"), tail = back * (car ? 42 * size + Math.random() * 6 : 8 + Math.random() * 6),
            side = (Math.random() - 0.5) * (car ? 20 : 8), run = back * (10 + Math.random() * 26), drift = Math.random() * 26 - 13;
        b.className = "glint" + (Math.random() < 0.4 ? " pale" : "");
        b.style.setProperty("--size", r1(idle ? 5 + Math.random() * 3 : 4 + Math.random() * (car ? 6 : 3.5)) + "px");
        b.style.setProperty("--x", r1(p.x + t[0] * tail + t[1] * side) + "px");
        b.style.setProperty("--y", r1(p.y + t[1] * tail - t[0] * side) + "px");
        b.style.setProperty("--dx", r1(t[0] * run + t[1] * drift) + "px");
        b.style.setProperty("--dy", r1(t[1] * run - t[0] * drift) + "px");
        b.style.setProperty("--turn", Math.round(Math.random() * 90 - 45) + "deg");
        b.style.setProperty("--life", Math.round(900 + Math.random() * 700) + "ms");
        el.appendChild(b);
        b.addEventListener("animationend", function () { this.remove(); });
      }
    }

    function arrive(stop) {
      stop.classList.add("arrive");
      setTimeout(function () { stop.classList.remove("arrive"); }, 950);
    }

    /* The little Rita. The reader's scroll sets a goal further down (or up) the line; she walks there at her own calm
       pace, and the gold line is drawn as she goes. little-rita.js turns the distance into steps. */
    var her = kind === "journey" && !calm && window.LittleRita ? window.LittleRita.create(marker.querySelector("canvas")) : null;
    var goal = 0, cur = 0, rush = 0, way = 1, awake = false, herT = 0, nap = 0, seen = false, aside = 0;
    function wake() {
      if (!her) return;
      if (nap) { clearTimeout(nap); nap = 0; awake = false; }
      if (!awake) { awake = true; herT = performance.now(); requestAnimationFrame(live); }
    }
    function live(now) {
      var dt = Math.min(0.07, Math.max(0.001, (now - herT) / 1000)), was = cur, room = (window.innerHeight || 800) * 0.28;
      herT = now;
      var aim = cur < 10 && goal < room && her.greeting() ? Math.min(goal, 0) : goal;      /* first she finishes her greeting */
      follow(dt, aim, 7.5, room);
      if (Math.abs(rush) > 8) way = rush > 0 ? 1 : -1;
      if (cur !== was) render(cur);
      var p = pointAt(Math.max(0, cur - 5)), q = pointAt(Math.min(L, cur + 5));
      her.night(root.getAttribute("data-theme") === "dark");
      var busy = her.tick(dt, {
        dist: cur - was, left: Math.abs(aim - cur), dir: way, slope: q.y - p.y > 0.5 ? (q.x - p.x) / (q.y - p.y) : 0, aside: aside,
        pose: cur < 10 ? "wai" : cur > L - 3 ? "bye" : "walk"
      });
      if (cur !== goal || (seen && busy)) requestAnimationFrame(live);
      else if (seen) nap = setTimeout(function () { nap = 0; requestAnimationFrame(live); }, 34);      /* standing still she only breathes */
      else awake = false;
    }
    if (her) {
      if (hasIO) new IntersectionObserver(function (es) { seen = es[es.length - 1].isIntersecting; if (seen) wake(); }, { rootMargin: "0px 0px -7% 0px" }).observe(marker.firstChild);
      else seen = true;
    }

    /* The car (Grab page). It follows the reader's scroll softly and steers with the road. At both ends of the line its
       chauffeur (chauffeur.js) gets out; it waits until he is at the wheel again. */
    var car = kind === "grab" && !calm, rig = car ? marker.querySelector(".car-rig") : null, heading = 0, turning = 0;
    var him = car && window.Chauffeur ? window.Chauffeur.create(marker.querySelector("canvas")) : null;
    var doors = him ? marker.querySelectorAll(".car-door") : [], inside = him ? marker.querySelectorAll(".car-inside rect") : [], shown = "";
    var boarding = false, y0 = 0, yT = 0;
    function board() {                               /* he sees the reader coming */
      var y = window.scrollY, now = performance.now(), v = (y - y0) / Math.max(8, now - yT), d = headY(window.innerHeight) - el.getBoundingClientRect().top;
      y0 = y; yT = now;
      if (d < -0.3 * window.innerHeight || v < -0.05) boarding = false; else if (d > -0.25 * window.innerHeight && d < 0 && v > 0.3 && v < 6) boarding = true;
    }
    function ends(v) { return v <= 0.5 ? "start" : v >= L - 0.5 ? "end" : null; }
    function ride() {
      if (!awake) { awake = true; herT = performance.now(); requestAnimationFrame(drive); }
    }
    function drive(now) {
      var dt = Math.min(0.06, Math.max(0.001, (now - herT) / 1000)), was = cur, room = (window.innerHeight || 800) * 0.4;
      herT = now;
      if (boarding && goal < 5 && performance.now() - yT > 600) boarding = false;      /* the reader stopped beside the car: he gets out and greets */
      var at = ends(cur), stay = at && (at === "start" ? goal < 5 && !boarding : goal > L - 5), lag = Math.abs(goal - cur), r = { ready: true, rear: 0, front: 0 };
      if (stay) {
        cur = at === "start" ? 0 : L; rush = 0;
        if (dir < 0) { dir = 1; if (him) him.wait(0.75); }      /* back at the start: first the car turns round */
      }
      if (him) {
        him.night(root.getAttribute("data-theme") === "dark");
        r = him.tick(dt, stay ? at : null, boarding ? 2.3 : 1 + lag / 130);
        if (!stay && !r.ready && lag > room) { him.leave(); r.ready = true; }      /* a very fast scroll does not wait for him */
      }
      if (!stay && r.ready) follow(dt, goal, 9, room);
      if (cur !== was) render(cur);
      var t = along(cur), face = stay ? 0 : -Math.atan2(t[0], t[1]) * 180 / Math.PI + (dir < 0 ? 180 : 0), w = 8.5, q = heading - face, c = turning + w * q, f = Math.exp(-w * dt);
      heading = face + (q + c * dt) * f; turning = (turning - w * c * dt) * f;
      if (Math.abs(heading - face) < 0.05 && Math.abs(turning) < 1) { heading = face; turning = 0; }
      /* when the reader scrolls back the car swings round in a small arc, as a car does, not on the spot */
      var arc = Math.sin(Math.PI * Math.max(0, Math.min(1, heading / 180)));
      rig.style.transform = "translate(" + (-13 * arc * (size < 1 ? 0.4 : 1)).toFixed(2) + "px," + (dir < 0 ? 5 * arc : -5 * arc).toFixed(2) + "px) rotate(" + heading.toFixed(2) + "deg)";
      var key = r.rear.toFixed(3) + r.front.toFixed(3);
      if (him && key !== shown) {
        shown = key;
        ["rear", "front"].forEach(function (n, i) { doors[i].setAttribute("transform", him.door(n, r[n])); doors[i].style.opacity = inside[i].style.opacity = Math.min(1, r[n] * 6); });
      }
      if ((him && seen) || cur !== goal || heading !== face || !r.ready && !stay) requestAnimationFrame(drive); else awake = false;
    }
    if (him) {
      if (hasIO) new IntersectionObserver(function (es) { seen = es[es.length - 1].isIntersecting; if (seen) ride(); }, { rootMargin: "0px 0px -9% 0px" }).observe(marker.querySelector(".car-body"));
      else seen = true;
    }

    /* the heart and the star glide after the reader instead of jumping with every notch of the wheel */
    function glide(now) {
      var dt = Math.min(0.06, Math.max(0.001, (now - herT) / 1000)), room = (window.innerHeight || 800) * 0.3;
      herT = now;
      follow(dt, goal, 13, room);
      render(cur);
      if (cur !== goal) requestAnimationFrame(glide); else awake = false;
    }

    function settle() { var was = ready; last = null; ready = false; pace = 0; update(); goal0 = goal; ready = was; }
    function update() {
      if (!L) return;
      var len;
      if (calm) len = L;
      else {
        var r = el.getBoundingClientRect(), vh = window.innerHeight || 800;
        var k = r.height / el.offsetHeight || 1;
        len = lenAtY(Math.max(0, Math.min(el.offsetHeight, (headY(vh) - r.top) / k)));
      }
      if (!calm && last !== null && ready && Math.abs(len - goal) > 1.6 * (window.innerHeight || 800)) { settle(); return; }      /* the reader jumped to another part of the page */
      if (kind === "journey" && !calm && last !== null) {          /* the line is drawn at her pace */
        goal = len;
        if (her) wake(); else render(len);
        return;
      }
      if (car && last !== null) { goal = len; board(); ride(); return; }
      if ((kind === "certs" || kind === "vol" || kind === "travel") && !calm && last !== null) {
        goal = len;
        if (!awake && cur !== goal) { awake = true; herT = performance.now(); requestAnimationFrame(glide); }
        return;
      }
      goal = cur = len; rush = 0;
      render(len);
      if (car) { size = window.innerWidth < 688 ? 0.86 : 1; if (him) him.place(ends(len)); ride(); }
    }

    var beat = (kind === "certs" || kind === "vol") && !calm && marker.firstChild.getAnimations ? marker.firstChild.getAnimations()[0] : null;
    function hurry(rate) { if (beat && beat.updatePlaybackRate) beat.updatePlaybackRate(rate); }
    function render(len) {
      var off = r1(L - len);
      fill.style.strokeDashoffset = off;
      halo.style.strokeDashoffset = off;
      for (var i = 0; i < stops.length; i++) {
        var on = len >= stopLen[i] - 0.5;
        if (on !== lit[i]) {
          lit[i] = on;
          stops[i].classList.toggle("lit", on);
          if (on) {
            if (ready && !calm) arrive(stops[i]);
          }
        }
      }
      if (calm) return;
      var p = pointAt(len);
      var px = her ? window.devicePixelRatio || 1 : 10;      /* she stands on whole screen pixels, so she stays sharp */
      marker.style.transform = "translate(" + Math.round(p.x * px) / px + "px," + Math.round(p.y * px) / px + "px)";
      if (kind !== "journey" && last !== null && Math.abs(len - last) > 0.6) {
        dir = len > last ? 1 : -1;
        if (kind === "travel") marker.classList.toggle("back", dir < 0);      /* the plane turns round to fly back up */
        if (!marker.classList.contains("moving")) { marker.classList.add("moving"); hurry(kind === "certs" ? 4 : 1.7); }
        clearTimeout(idleT);
        idleT = setTimeout(function () { marker.classList.remove("moving"); hurry(1); }, 200);
        var now = Date.now();
        if ((kind === "grab" || kind === "certs") && now - lastGlint > (kind === "grab" ? 55 : 90) && len > 2 && len < L - 2) { lastGlint = now; sparkle(p, len, kind === "grab" ? 2 : 1, false); }
      }
      last = len;
      el._head = p;
    }

    /* the Grab car idles: one quiet sparkle now and then while it waits on screen */
    if (kind === "grab" && !calm) {
      if (hasIO) new IntersectionObserver(function (es) { onScreen = es[0].isIntersecting; }).observe(el);
      setInterval(function () {
        if (onScreen && el._head && !marker.classList.contains("moving") && !document.hidden) sparkle(el._head, last || 0, 1, true);
      }, 950);
    }

    if (window.ResizeObserver) {
      var rq = 0;
      new ResizeObserver(function () { cancelAnimationFrame(rq); rq = requestAnimationFrame(build); }).observe(el);
    }
    return { el: el, build: build, update: update, settle: settle };
  }

  var tracks = [].slice.call(document.querySelectorAll(".track[data-track]")).map(makeTrack);
  if (tracks.length) root.classList.add("tracks-on");
  function rebuildTracks() { tracks.forEach(function (t) { t.build(); }); }
  rebuildTracks();
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", function () { nfRoomW = -1; rebuildTracks(); onScroll(); });
  window.addEventListener("load", function () { rebuildTracks(); onScroll(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(rebuildTracks);

  /* ---------------------------------------------- 7. Photo stories + silent clips */
  /* words and photographs ease in the moment they enter the screen */
  var frames = document.querySelectorAll(".story-frame, .track .j-text, .track .j-shot, .track .t-card, .track .v-text");
  if (calm || !hasIO) {
    frames.forEach(function (f) { f.classList.add("in"); });
  } else {
    var frameIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("in"); frameIO.unobserve(e.target); }
      });
    }, { threshold: 0, rootMargin: "0px 0px -4% 0px" });
    frames.forEach(function (f) { frameIO.observe(f); });
  }
  /* the gold underlines draw themselves when their words have come a quarter of the way up the screen, so the reader
     sees it happen; the gold wave runs through "See more of my work" each time the button comes into view */
  var drawn = document.querySelectorAll(".drawn"), waves = document.querySelectorAll(".j-text .btn");
  if (calm || !hasIO) {
    drawn.forEach(function (d) { d.classList.add("go"); });
  } else {
    var drawIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("go"); drawIO.unobserve(e.target); }
      });
    }, { rootMargin: "0px 0px -25% 0px" });
    drawn.forEach(function (d) { drawIO.observe(d); });
    var waveIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { e.target.classList.toggle("wave", e.isIntersecting); });
    }, { rootMargin: "0px 0px -12% 0px" });
    waves.forEach(function (b) { waveIO.observe(b); });
  }
  /* subtitles come on by themselves when someone presses play; whoever turns them off in the player keeps them off */
  document.querySelectorAll("video").forEach(function (v) {
    if (v.querySelector("track")) v.addEventListener("play", function () {
      for (var i = 0; i < v.textTracks.length; i++) v.textTracks[i].mode = "showing";
    }, { once: true });
  });
  /* a press anywhere on the picture starts a film, not only the small button in its corner (some browsers do this
     themselves: then it is already playing and nothing more happens) */
  document.querySelectorAll("video[controls]").forEach(function (v) {
    var still = false, downX = 0, downY = 0, downT = 0;
    function start() { if (still && v.paused) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } }
    v.addEventListener("pointerdown", function (e) { still = v.paused; downX = e.clientX; downY = e.clientY; downT = e.timeStamp; });
    v.addEventListener("play", function () { still = false; if (!v.classList.contains("auto")) v.parentNode.classList.add("plays"); });
    v.addEventListener("pause", function () { v.parentNode.classList.remove("plays"); });      /* also at the end of the film */
    v.addEventListener("click", function () { if (still) setTimeout(start, 60); });
    /* Android: a finger on the picture only shows the player's own buttons, and the page hears no click. If the film still waits after
       0.45s (the player's own large button needs up to 0.3s), the tap starts it. Not a tap on the bar at the bottom, not a long press,
       not a finger that scrolls. */
    v.addEventListener("pointerup", function (e) {
      if (e.pointerType !== "touch" || !still || e.timeStamp - downT > 500 || Math.abs(e.clientX - downX) + Math.abs(e.clientY - downY) > 14) return;
      if (e.clientY < v.getBoundingClientRect().bottom - 52) setTimeout(start, 450);
    });
  });
  /* short muted loops play only while they are on screen */
  if (!calm && hasIO) {
    var clipIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var v = e.target;
        if (e.isIntersecting && e.intersectionRatio >= 0.45) {
          var pr = v.play();
          if (pr && pr.catch) pr.catch(function () {});
        } else if (!v.paused) {
          v.pause();
        }
      });
    }, { threshold: [0, 0.45] });
    document.querySelectorAll("video.auto").forEach(function (v) { clipIO.observe(v); });
  }

  /* ---------------------------------------------- 8. YouTube players + Grab film fallback */
  /* YouTube refuses to play inside a file opened straight from the disk
     (file://). There, the thumbnails open YouTube in a new tab instead. */
  document.querySelectorAll(".yt-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var id = btn.dataset.id;
      if (isFile) { window.open("https://www.youtube.com/watch?v=" + id, "_blank", "noopener"); return; }
      var box = document.createElement("div");
      box.className = "yt-frame";
      var title = (btn.getAttribute("aria-label") || "Video").replace("Play the ", "");
      box.innerHTML = '<iframe src="https://www.youtube.com/embed/' + id +
        '?autoplay=1&rel=0&playsinline=1" title="' + title +
        '" allow="autoplay; encrypted-media; picture-in-picture" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>';
      btn.replaceWith(box);
    });
  });
  var tvc = document.getElementById("tvc");
  var tvcFallback = document.getElementById("tvc-fallback");
  if (tvc && tvcFallback) {
    /* the film waits for the reader. It used to start with the page, so whoever read the first screen missed its beginning (2026-12-24).
       Without sound, as before; people who ask their device for less motion press play themselves */
    var startTvc = function () {
      var tvcOk = false;
      tvc.addEventListener("load", function () { tvcOk = true; tvc.classList.add("on"); tvcFallback.hidden = true; });
      setTimeout(function () { if (!tvcOk) tvcFallback.hidden = false; }, 8000);
      tvc.src = calm ? tvc.dataset.src.replace("autoplay=1", "autoplay=0") : tvc.dataset.src;
    };
    if (isFile) tvcFallback.hidden = false;
    else if (!hasIO) startTvc();
    else {
      var tvcIO = new IntersectionObserver(function (entries) {
        if (!entries.some(function (e) { return e.isIntersecting; })) return;
        tvcIO.disconnect();
        startTvc();
      }, { threshold: 0.5 });
      tvcIO.observe(tvc.parentNode);
    }
  }

  /* ---------------------------------------------- 9. Filter tags (CCSP designs) */
  /* A filter area is any element with data-filter-root. Inside it, .tab-btn[data-filter] are the tags
     and [data-cat] the items. Everything is shown until a tag is pressed. */
  document.querySelectorAll("[data-filter-root]").forEach(function (box) {
    var tabs = [].slice.call(box.querySelectorAll(".tab-btn[data-filter]"));
    var items = [].slice.call(box.querySelectorAll("[data-cat]"));
    tabs.forEach(function (tab) {
      tab.addEventListener("click", function () {
        var cat = tab.dataset.filter || "all", n = 0;
        tabs.forEach(function (t) {
          t.classList.toggle("on", t === tab);
          t.setAttribute("aria-pressed", t === tab ? "true" : "false");
        });
        items.forEach(function (it) {
          var hide = cat !== "all" && (it.dataset.cat || "").split(/\s+/).indexOf(cat) === -1;
          it.classList.toggle("is-hidden", hide);
          it.classList.remove("pop");
          if (!hide && !calm) {
            void it.offsetWidth;
            it.style.setProperty("--n", n++);
            it.classList.add("pop");
          }
          var v = it.querySelector("video");
          if (v && hide && !v.paused) v.pause();
        });
        onScroll();
      });
    });
  });

  /* ---------------------------------------------- 10. Photo / video viewer */
  /* Any element with data-lightbox opens here. data-full = the large picture,
     data-video = a clip, data-cap = the caption. Arrows step through the
     group it belongs to ([data-gallery]); Esc closes.
     When the clicked picture is a <picture>, the viewer offers the browser the
     same set of files (AVIF or JPEG, every width), so it loads the sharpest one
     this screen needs, never more. */
  var viewer = document.getElementById("viewer");
  if (viewer) {
    var vBox = viewer.querySelector(".viewer-box");
    var vImg = viewer.querySelector("img");
    if (!vImg) {                     /* the picture slot is made here, so the page never holds an empty <img> */
      vImg = document.createElement("img");
      vImg.alt = "";
      vImg.hidden = true;
      vBox.insertBefore(vImg, vBox.firstChild);
    }
    var vVid = viewer.querySelector("video");
    var vCap = viewer.querySelector(".viewer-cap");
    var vPrev = viewer.querySelector(".prev");
    var vNext = viewer.querySelector(".next");
    var vClose = viewer.querySelector(".x");
    var list = [];
    var at = 0;
    var opener = null;
    var vSrc = document.createElement("source");
    var vPic = document.createElement("picture");
    vSrc.type = "image/avif";
    vImg.parentNode.insertBefore(vPic, vImg);
    vPic.appendChild(vSrc);
    vPic.appendChild(vImg);

    /* how wide the picture will be shown, in CSS pixels: as large as the window
       allows (minus the viewer's margins and caption), but never wider than the
       picture really is, so it is never blown up past its own detail */
    function fitWidth(w, h) {
      var cs = getComputedStyle(viewer);
      var roomW = document.documentElement.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      var roomH = Math.max(window.innerHeight - 150, parseFloat(getComputedStyle(vImg).maxHeight) || 0);      /* site.css gives it more on a phone held sideways */
      return Math.max(1, Math.round(Math.min(roomW, roomH * w / h, w)));
    }
    function clearPicture() {
      vSrc.removeAttribute("srcset");
      vImg.removeAttribute("srcset");
      vImg.removeAttribute("sizes");
      vImg.removeAttribute("src");
    }

    function shown(n) { return !n.closest(".is-hidden") && n.getClientRects().length > 0; }
    function show(i) {
      if (!list.length) return;
      at = (i + list.length) % list.length;
      var item = list[at];
      vVid.pause();
      vVid.removeAttribute("src");
      if (item.dataset.video) {
        vImg.hidden = true;
        vVid.hidden = false;
        vVid.src = item.dataset.video;
        vVid.loop = true; /* the short motion posts loop, like they do on the page */
        var pr = vVid.play();
        if (pr && pr.catch) pr.catch(function () {});
      } else {
        vVid.hidden = true;
        vImg.hidden = false;
        clearPicture();
        var inner = item.querySelector("img");
        var avif = inner && inner.closest("picture") ? inner.closest("picture").querySelector('source[type="image/avif"]') : null;
        var w = inner ? +inner.getAttribute("width") : 0;
        var h = inner ? +inner.getAttribute("height") : 0;
        if (inner && inner.getAttribute("srcset") && w && h) {
          var size = fitWidth(w, h) + "px";
          if (avif) {
            vSrc.srcset = avif.getAttribute("srcset");
            vSrc.sizes = size;
          }
          vImg.srcset = inner.getAttribute("srcset");
          vImg.sizes = size;
        }
        vImg.src = item.dataset.full;
        vImg.alt = inner ? inner.alt : (item.dataset.cap || "");
      }
      vCap.textContent = item.dataset.cap || "";
      if (list.length > 1) {
        var count = document.createElement("b");
        count.textContent = (at + 1) + " / " + list.length;
        vCap.appendChild(count);
      }
      vPrev.hidden = vNext.hidden = list.length < 2;
    }
    /* the phone is turned (or the window changes) while a picture is open: it takes the new room, from a file sharp enough for it */
    function refit() {
      var inner = viewer.classList.contains("on") && list.length && list[at].querySelector("img");
      if (!inner || vImg.hidden || !vImg.getAttribute("srcset")) return;
      var size = fitWidth(+inner.getAttribute("width"), +inner.getAttribute("height")) + "px";
      if (vSrc.getAttribute("srcset")) vSrc.sizes = size;
      vImg.sizes = size;
    }
    window.addEventListener("resize", refit);
    function close() {
      viewer.classList.remove("on");
      document.body.style.overflow = "";
      vVid.pause();
      vVid.removeAttribute("src");
      clearPicture();
      if (opener) opener.focus();
    }
    document.querySelectorAll("[data-lightbox]").forEach(function (trigger) {
      trigger.addEventListener("click", function () {
        var group = trigger.closest("[data-gallery]") || document;
        list = [].slice.call(group.querySelectorAll("[data-lightbox]")).filter(shown);
        opener = trigger;
        show(Math.max(0, list.indexOf(trigger)));
        viewer.classList.add("on");
        document.body.style.overflow = "hidden";
        vClose.focus();
      });
    });
    vClose.addEventListener("click", close);
    vPrev.addEventListener("click", function () { show(at - 1); });
    vNext.addEventListener("click", function () { show(at + 1); });
    viewer.addEventListener("click", function (e) { if (e.target === viewer) close(); });
    /* a finger sliding sideways over the picture shows the next one or the one before; not with two fingers, not while it is zoomed in,
       not on a film (its own time bar), and not from the edge of the screen (there the phone itself goes back a page) */
    var slideX = null, slideY = 0;
    viewer.addEventListener("touchstart", function (e) {
      var t = e.touches[0], zoomed = window.visualViewport && window.visualViewport.scale > 1.05;
      slideX = e.touches.length > 1 || zoomed || e.target.tagName === "VIDEO" || t.clientX < 24 || t.clientX > window.innerWidth - 24 ? null : t.clientX;
      slideY = t.clientY;
    }, { passive: true });
    viewer.addEventListener("touchend", function (e) {
      if (slideX === null || e.touches.length) return;
      var dx = e.changedTouches[0].clientX - slideX, dy = e.changedTouches[0].clientY - slideY;
      slideX = null;
      if (list.length > 1 && Math.abs(dx) > 48 && Math.abs(dx) > 1.6 * Math.abs(dy)) show(at + (dx < 0 ? 1 : -1));
    }, { passive: true });
    document.addEventListener("keydown", function (e) {
      if (!viewer.classList.contains("on")) return;
      if (e.key === "Escape") close();
      else if (e.key === "ArrowLeft") show(at - 1);
      else if (e.key === "ArrowRight") show(at + 1);
      else if (e.key === "Tab") {
        /* keep keyboard focus inside the viewer while it is open */
        var stops = [vClose, vPrev, vNext].filter(function (b) { return !b.hidden; });
        if (!vVid.hidden) stops.push(vVid);
        var k = stops.indexOf(document.activeElement);
        e.preventDefault();
        stops[(k + (e.shiftKey ? stops.length - 1 : 1)) % stops.length].focus();
      }
    });
  }

  /* ---------------------------------------------- 11. Home menu highlight */
  /* The menu follows you down the home page. The Professional Journey belongs to Professional Experiences. */
  var spyLinks = [].slice.call(document.querySelectorAll('#menu a[href^="#"]'));
  if (spyLinks.length && hasIO) {
    var ORDER = ["about", "experiences", "volunteering", "certifications"];
    var inBand = {};
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) { inBand[entry.target.id] = entry.isIntersecting; });
      var current = null;
      ORDER.forEach(function (id) { if (inBand[id]) current = id; });
      if (!current) return;
      spyLinks.forEach(function (l) {
        var id = l.getAttribute("href").slice(1);
        l.classList.toggle("active", (id === "about-rita" ? "about" : id) === current);
      });
    }, { rootMargin: "-20% 0px -70% 0px" });      /* what stands a quarter of the way down the screen */
    ORDER.forEach(function (id) { var s = document.getElementById(id); if (s) spy.observe(s); });
  }

  /* ---------------------------------------------- 12. Numbers + language bars */
  function fmt(n) { return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ","); }
  function countUp(el) {
    if (calm || el.dataset.done) return;
    el.dataset.done = "counting";
    var pre = el.dataset.prefix || "";
    var t0 = null;
    el.style.minWidth = Math.ceil(el.getBoundingClientRect().width) + "px";      /* it keeps its full width while it counts: nothing beside or below it moves */
    function step(t) {
      if (!t0) t0 = t;
      var k = Math.min(1, (t - t0) / 1200);
      el.textContent = pre + fmt(Math.round(+el.dataset.count * (1 - Math.pow(1 - k, 3))));      /* read each time: a newer number may arrive on the way (bookshelf.js) */
      if (k < 1) requestAnimationFrame(step); else { el.style.minWidth = ""; el.dataset.done = "yes"; }
    }
    requestAnimationFrame(step);
  }
  var counts = [].slice.call(document.querySelectorAll("[data-count]"));
  if (!calm && hasIO) {                          /* a number waits unseen and counts up once, when it comes on the screen */
    counts.forEach(function (b) { b.classList.add("to-count"); });
    var countIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.remove("to-count"); countUp(e.target); countIO.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -8% 0px" });
    counts.forEach(function (b) { countIO.observe(b); });
  }
  var reveal = [].slice.call(document.querySelectorAll(".metric-row, .langs, .statement"));
  if (calm || !hasIO) {
    reveal.forEach(function (el) { el.classList.add("in"); });
  } else {
    var revealIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add("in");
        revealIO.unobserve(e.target);
      });
    }, { threshold: 0.4 });
    reveal.forEach(function (el) { revealIO.observe(el); });
  }

  /* ---------------------------------------------- 13. The mouse dot */
  /* The first live site's pointer, with its motion unchanged: each frame the dot covers a fifth of the way
     to the hand, and it grows over links and buttons. Not created on touch screens. */
  if (window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    var dot = document.createElement("div");
    dot.id = "cursor-dot";
    dot.setAttribute("aria-hidden", "true");
    document.body.appendChild(dot);
    root.classList.add("dot-on");
    var tx = 0, ty = 0, dx = 0, dy = 0, dotOn = false;
    var hideDot = function () { dot.style.opacity = 0; dotOn = false; };
    document.addEventListener("mousemove", function (e) {
      tx = e.clientX; ty = e.clientY; dotAt = [tx, ty];
      if (!dotOn) { dotOn = true; dx = tx; dy = ty; dot.style.opacity = 1; }
      if (!dotRaf) dotRaf = requestAnimationFrame(follow);
    });
    document.addEventListener("mouseleave", hideDot);
    document.addEventListener("mouseover", function (e) {
      if (e.target === root && moving()) return;        /* while a page changes nothing can be pointed at: the dot stays as it is */
      dot.classList.toggle("big", !!(e.target.closest && e.target.closest("a, button")));
      if (e.target.tagName === "IFRAME") hideDot();     /* inside a YouTube player the mouse is YouTube's */
    });
    var dotRaf = 0;
    function follow() {
      dx += (tx - dx) * 0.2;
      dy += (ty - dy) * 0.2;
      var still = Math.abs(tx - dx) + Math.abs(ty - dy) < 0.1;
      if (still) { dx = tx; dy = ty; }
      dot.style.transform = "translate(" + dx + "px," + dy + "px) translate(-50%,-50%)";
      dotRaf = still ? 0 : requestAnimationFrame(follow);
    }
    var kept = null;
    try { kept = sessionStorage.getItem("dot"); sessionStorage.removeItem("dot"); } catch (e) {}
    if (kept && root.classList.contains("inside")) {      /* from the page before: the dot is already where the hand is */
      dotAt = kept.split(",").map(Number); tx = dx = dotAt[0]; ty = dy = dotAt[1];
      dotOn = true; dot.style.opacity = 1;
      /* and what it rests on already looks that way: the browser itself only notices when the hand moves again */
      var rests = document.elementFromPoint(tx, ty), on = rests && rests.closest("a, button");
      if (on) {
        dot.classList.add("big"); on.classList.add("over");
        document.addEventListener("mousemove", function off(e) {
          var b = on.getBoundingClientRect();
          if (e.clientX > b.left && e.clientX < b.right && e.clientY > b.top && e.clientY < b.bottom) return;      /* still on it */
          on.classList.remove("over");
          document.removeEventListener("mousemove", off);
        });
      }
    }
    follow();
  }

  updateScroll();

  /* after a change of page or place: everything that is on the screen is already there, the lines are where they belong */
  function settleView() {
    root.classList.add("landing");
    updateScroll();
    tracks.forEach(function (t) { t.settle(); });
    function seen(el) { var r = el.getBoundingClientRect(); return r.top < window.innerHeight && r.bottom > 0; }
    [].filter.call(frames, seen).forEach(function (f) { f.classList.add("in"); });
    [].filter.call(document.images, seen).forEach(function (m) { m.loading = "eager"; m.decoding = "sync"; });      /* a photo on the screen comes with its page, not a moment later */
    requestAnimationFrame(function () { requestAnimationFrame(function () { root.classList.remove("landing"); }); });
  }
  if (root.classList.contains("inside") && !calm) settleView();

  /* ---------------------------------------------- 14. Personal Interests: move the line by hand */
  /* The line runs by itself (CSS). With the mouse on it, it rests and can be moved left or right: two fingers
     on a trackpad, or click and drag; on a phone, a finger. It glides a little after a drag and runs on from
     where it was left. Scrolling the page up and down over it works as usual. */
  var iBox = document.querySelector(".interests"), iTrack = document.querySelector(".int-track"), iBelt = document.querySelector(".int-belt");
  var iAnim = iBelt && iBelt.getAnimations && window.PointerEvent ? iBelt.getAnimations()[0] : null;
  if (iAnim && !calm) (function () {
    var LOOP = iAnim.effect.getTiming().duration;
    var over = false, drag = false, lastX = 0, lastT = 0, speed = 0, raf = 0, timer = 0;
    iTrack.classList.add("can-drag");
    function move(px) {                          /* px > 0 moves the words to the right */
      var t = ((iAnim.currentTime || 0) - px / (iBelt.offsetWidth / 2) * LOOP) % LOOP;
      iAnim.currentTime = t < 0 ? t + LOOP : t;
    }
    function rest() { cancelAnimationFrame(raf); clearTimeout(timer); iAnim.pause(); }
    function go() { if (!over && !drag) iAnim.play(); }
    function glide(now) {
      var dt = Math.min(50, now - lastT); lastT = now;
      move(speed * dt);
      speed *= Math.pow(0.995, dt);
      if (Math.abs(speed) > 0.02) raf = requestAnimationFrame(glide); else timer = setTimeout(go, 400);
    }
    iBox.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") { over = true; rest(); } });
    iBox.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") { over = false; if (!drag) { rest(); go(); } } });
    iTrack.addEventListener("wheel", function (e) {
      var dx = e.deltaX || (e.shiftKey ? e.deltaY : 0);
      if (!dx || (!e.shiftKey && Math.abs(dx) <= Math.abs(e.deltaY))) return;   /* up and down: the page scrolls */
      e.preventDefault();                        /* and the browser does not go "back" */
      rest();
      move(-dx);
      timer = setTimeout(go, 400);
    }, { passive: false });
    iTrack.addEventListener("pointerdown", function (e) {
      if (e.button !== 0 || !e.isPrimary) return;
      rest();
      drag = true; speed = 0; lastX = e.clientX; lastT = e.timeStamp;
      iTrack.classList.add("dragging");
      try { iTrack.setPointerCapture(e.pointerId); } catch (err) {}
    });
    iTrack.addEventListener("pointermove", function (e) {
      if (!drag || !e.isPrimary) return;
      var dx = e.clientX - lastX, dt = Math.max(1, e.timeStamp - lastT);
      move(dx);
      speed = speed * 0.6 + Math.max(-2, Math.min(2, dx / dt)) * 0.4;
      lastX = e.clientX; lastT = e.timeStamp;
    });
    function drop(e) {
      if (!drag || !e.isPrimary) return;
      drag = false;
      iTrack.classList.remove("dragging");
      if (e.timeStamp - lastT > 90) speed = 0;   /* held still before letting go: it stays there */
      lastT = performance.now();
      raf = requestAnimationFrame(glide);
    }
    iTrack.addEventListener("pointerup", drop);
    iTrack.addEventListener("pointercancel", drop);
  })();

  /* ---------------------------------------------- 15. The time in Cambodia */
  /* Beside "Phnom Penh, Cambodia" on the home page: the time there now, wherever the reader is. Cambodia is 7 hours ahead of
     world time all year (no summer time). It changes exactly as the minute does, and is set right at once when someone comes back to the page. */
  (function () {
    var el = document.getElementById("cambodia-time"), timer;
    if (!el) return;
    function tick() {
      var now = Date.now(), d = new Date(now + 7 * 3600000), h = d.getUTCHours(), m = d.getUTCMinutes();
      var text = (h % 12 || 12) + ":" + (m < 10 ? "0" : "") + m + "\u00a0" + (h < 12 ? "AM" : "PM");
      if (el.textContent !== text) {
        el.textContent = text;
        el.setAttribute("datetime", (h < 10 ? "0" : "") + h + ":" + (m < 10 ? "0" : "") + m + "+07:00");
      }
      clearTimeout(timer);
      if (!document.hidden) timer = setTimeout(tick, 60000 - now % 60000 + 20);
    }
    tick();
    el.parentNode.hidden = false;
    document.addEventListener("visibilitychange", tick);
    window.addEventListener("pageshow", tick);
  })();
})();
