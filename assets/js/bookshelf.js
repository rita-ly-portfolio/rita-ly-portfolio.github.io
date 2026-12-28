/* ==========================================================================
   MY BOOKSHELF — loaded only by bookshelf.html, after site.js

   1  The rows: arrows, dragging with the mouse, the fine gold line
   2  In step with Goodreads: asks for the list a small program reads from
      Goodreads twice an hour (the separate project "bookshelf-data"), again and
      again while the page is open, and says how long ago that was. If it cannot
      be reached, the books saved in the page stay.
   ========================================================================== */
(function () {
  "use strict";
  var root = document.documentElement;
  var calm = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  var wrap = document.getElementById("shelves");
  if (!wrap) return;
  var shelves = [].slice.call(wrap.querySelectorAll(".shelf"));

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function icon(name) { var i = el("i", "fa-solid " + name); i.setAttribute("aria-hidden", "true"); return i; }

  /* ---------------------------------------------- 1. The rows */
  shelves.forEach(function (shelf) {
    var row = shelf.querySelector(".shelf-row"), raf = 0, glide = 0;
    var arrows = el("div", "shelf-arrows"), line = el("div", "shelf-line"), mark = el("i");
    var name = row.getAttribute("aria-label");
    var prev = el("button"), next = el("button");
    prev.type = next.type = "button";
    prev.setAttribute("aria-label", name + ": previous books");
    next.setAttribute("aria-label", name + ": more books");
    prev.appendChild(icon("fa-arrow-left")); next.appendChild(icon("fa-arrow-right"));
    arrows.appendChild(prev); arrows.appendChild(next);
    shelf.querySelector(".shelf-head").appendChild(arrows);
    line.setAttribute("aria-hidden", "true"); line.appendChild(mark);
    shelf.appendChild(line);

    function look() {
      raf = 0;
      var room = row.scrollWidth - row.clientWidth, x = Math.max(0, Math.min(room, row.scrollLeft));
      var fits = room < 4;
      shelf.classList.toggle("fits", fits);
      shelf.classList.toggle("more-left", !fits && x > 2);
      shelf.classList.toggle("more-right", !fits && x < room - 2);
      prev.disabled = x <= 2; next.disabled = x >= room - 2;
      row.classList.toggle("can-drag", !fits);
      if (fits) { row.removeAttribute("tabindex"); return; }
      row.setAttribute("tabindex", "0");                       /* the arrow keys move it too */
      var part = Math.max(0.08, row.clientWidth / row.scrollWidth);
      mark.style.width = part * 100 + "%";
      mark.style.transform = "translateX(" + x / room * (1 - part) / part * 100 + "%)";
    }
    function soon() { if (!raf) raf = requestAnimationFrame(look); }
    shelf.look = look;
    row.addEventListener("scroll", soon, { passive: true });
    if (window.ResizeObserver) { var ro = new ResizeObserver(soon); ro.observe(row); ro.observe(row.firstElementChild); }
    else window.addEventListener("resize", soon);

    function step(way) {
      cancelAnimationFrame(glide);
      row.scrollBy({ left: way * row.clientWidth * 0.8, behavior: calm ? "instant" : "smooth" });
    }
    prev.addEventListener("click", function () { step(-1); });
    next.addEventListener("click", function () { step(1); });

    /* click and drag; a trackpad and a finger slide the row by themselves */
    var down = false, lastX = 0, lastT = 0, speed = 0;
    row.addEventListener("pointerdown", function (e) {
      cancelAnimationFrame(glide);
      if (e.pointerType !== "mouse" || e.button !== 0 || !row.classList.contains("can-drag")) return;
      down = true; speed = 0; lastX = e.clientX; lastT = e.timeStamp;
      row.classList.add("dragging");
      try { row.setPointerCapture(e.pointerId); } catch (err) {}
    });
    row.addEventListener("pointermove", function (e) {
      if (!down) return;
      var dx = e.clientX - lastX, dt = Math.max(1, e.timeStamp - lastT);
      row.scrollLeft -= dx;
      speed = speed * 0.6 + Math.max(-3, Math.min(3, dx / dt)) * 0.4;
      lastX = e.clientX; lastT = e.timeStamp;
    });
    function drop(e) {
      if (!down) return;
      down = false;
      row.classList.remove("dragging");
      if (calm || e.timeStamp - lastT > 90) return;            /* held still before letting go: it stays there */
      var x = row.scrollLeft, t0 = performance.now();
      (function run(now) {
        var dt = Math.max(0, Math.min(50, now - t0)); t0 = now;
        x -= speed * dt; row.scrollLeft = x;
        speed *= Math.pow(0.995, dt);
        if (Math.abs(speed) > 0.02) glide = requestAnimationFrame(run);
      })(t0);
    }
    row.addEventListener("pointerup", drop);
    row.addEventListener("pointercancel", drop);
    row.addEventListener("wheel", function () { cancelAnimationFrame(glide); }, { passive: true });
    row.addEventListener("dragstart", function (e) { e.preventDefault(); });
    look();
  });

  function order(shelf) { [].slice.call(shelf.querySelectorAll(".book")).forEach(function (b, i) { b.style.setProperty("--i", i < 10 ? i : 0); }); }
  shelves.forEach(order);
  if (calm || !("IntersectionObserver" in window)) shelves.forEach(function (s) { s.classList.add("in"); });
  else {
    var arriving = new IntersectionObserver(function (list) {
      list.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); arriving.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -6% 0px" });
    shelves.forEach(function (s) {
      if (root.classList.contains("inside") && s.getBoundingClientRect().top < window.innerHeight) s.classList.add("in");   /* coming from another page: it is already there */
      else arriving.observe(s);
    });
  }

  /* ---------------------------------------------- 2. In step with Goodreads */
  /* The list stands at /bookshelf-data/ on this same address (also in the preview: tools/preview.py). */
  var SOURCE = (location.protocol === "file:" ? "https://rita-ly-portfolio.github.io" : "") + "/bookshelf-data/";
  var AGAIN = 5 * 60000;                                       /* an open page asks again every five minutes… */
  var BACK = 60000;                                            /* …and when the reader comes back to it after a minute or more */
  var synced = wrap.getAttribute("data-synced"), asked = 0;

  /* a cover: the same markup as tools/bookshelf_save.py writes */
  function card(b, rated) {
    var li = el("li", "book"), pic;
    li.setAttribute("data-book", tag(b, rated));
    if (b.cover) {
      pic = el("img", "cover");
      pic.loading = "lazy"; pic.decoding = "async"; pic.draggable = false;
      pic.width = b.cover.w; pic.height = b.cover.h;
      pic.alt = b.title + (b.author ? ", by " + b.author : "");
      pic.src = SOURCE + "covers/" + encodeURIComponent(b.cover.file);
    } else {
      pic = el("div", "cover plain");
      pic.appendChild(el("b", "", b.title)); pic.appendChild(el("small", "", b.author));
    }
    li.appendChild(pic);
    if (rated && b.stars > 0) {
      var s = el("span", "stars");
      s.setAttribute("role", "img"); s.setAttribute("aria-label", "My rating: " + b.stars + " out of 5");
      for (var i = 1; i <= 5; i++) { var st = icon("fa-star"); if (i > b.stars) st.classList.add("off"); s.appendChild(st); }
      li.appendChild(s);
    }
    return li;
  }
  function tag(b, rated) { return [b.key, b.cover ? b.cover.file : "", rated ? b.stars : 0].join("|"); }

  function show(data) {
    shelves.forEach(function (shelf) {
      var name = shelf.getAttribute("data-shelf"), books = data.books[name], list = shelf.querySelector(".books"), rated = name === "read";
      var have = [].slice.call(list.children), now = have.map(function (li) { return li.getAttribute("data-book"); });
      var want = books.map(function (b) { return tag(b, rated); });
      shelf.hidden = !books.length;
      if (want.join() !== now.join()) {
        /* someone who has slid the row keeps the same covers before their eyes while new ones slip in */
        var row = shelf.querySelector(".shelf-row"), x = row.scrollLeft;
        var edge = row.getBoundingClientRect().left, left = function (li) { return li.getBoundingClientRect().left; };
        var eye = x > 2 ? have.filter(function (li) { return li.getBoundingClientRect().right > edge; })[0] : null, was = eye ? left(eye) : 0;
        var part = document.createDocumentFragment();
        books.forEach(function (b, i) {                        /* a cover already on the page stays the same one */
          var at = now.indexOf(want[i]), li = at >= 0 ? have[at] : card(b, rated);
          if (at < 0) li.classList.add("new");
          part.appendChild(li);
        });
        list.textContent = "";
        list.appendChild(part);
        order(shelf);
        row.scrollLeft = x;
        if (eye && eye.parentNode) row.scrollLeft += left(eye) - was;
      }
      shelf.look();
      var num = document.querySelector('[data-count-of="' + name + '"]'), n = data.counts[name];
      if (num && +num.getAttribute("data-count") !== n) {
        num.setAttribute("data-count", n);                     /* a number that has yet to count up, or is doing so, ends on this one (site.js, part 12) */
        if (!num.classList.contains("to-count") && num.dataset.done !== "counting") num.textContent = n;
      }
    });
  }
  function proper(d) {
    return d && !isNaN(new Date(d.synced)) && d.books && d.counts && ["reading", "want", "read"].every(function (n) {
      return Array.isArray(d.books[n]) && typeof d.counts[n] === "number" && d.books[n].every(function (b) { return b && b.key && b.title; });
    }) && d.books.read.length > 0;
  }

  /* "This bookshelf was last updated 12 minutes ago": the last time Goodreads was read, new books or not.
     The date of the website itself stands in the footer and has nothing to do with this one. */
  var note = document.getElementById("shelf-updated"), time = note && note.querySelector("time");
  function ago() {
    var min = Math.floor((Date.now() - new Date(synced)) / 60000);
    function some(n, what) { return n + " " + what + (n === 1 ? "" : "s") + " ago"; }
    return min < 1 ? "just now" : min < 60 ? some(min, "minute") : min < 1440 ? some(Math.floor(min / 60), "hour") : some(Math.floor(min / 1440), "day");
  }
  function tell() {
    if (!time) return;
    var words = ago();
    if (time.textContent !== words) time.textContent = words;
    if (time.getAttribute("datetime") !== synced || !time.title) {
      time.setAttribute("datetime", synced);
      time.title = new Date(synced).toLocaleString("en-GB", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" });
    }
    note.classList.remove("waiting");                          /* it was kept back until the newest list had answered, so it never shows an old time first */
  }

  function ask() {
    asked = Date.now();
    if (!window.fetch) { tell(); return; }
    fetch(SOURCE + "books.json", { cache: "no-cache" })
      .then(function (r) { if (!r.ok) throw 0; return r.json(); })
      .then(function (d) { if (proper(d) && d.synced >= synced) { synced = d.synced; show(d); } })
      .catch(function () {})                                   /* not reachable: the books that are there stay */
      .then(tell);
  }
  function look(pause) {
    if (document.hidden) return;
    if (Date.now() - asked >= pause) ask();
    else if (!note || !note.classList.contains("waiting")) tell();
  }
  ask();
  setTimeout(tell, 2500);                                      /* a slow connection: say what is known */
  setInterval(function () { look(AGAIN); }, 20000);
  document.addEventListener("visibilitychange", function () { look(BACK); });
  window.addEventListener("pageshow", function () { look(BACK); });
})();
