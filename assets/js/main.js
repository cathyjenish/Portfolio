/* Catherine Jenishtha J, portfolio scripts. No libraries, no build step. */
(function () {
  "use strict";
  window.__cjReady = true;

  var root = document.documentElement;
  var reduceQuery = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  var reduce = !!(reduceQuery && reduceQuery.matches);
  var finePointer = window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  var year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();

  /* ---------- Header: solid on scroll, progress bar ---------- */
  var header = document.querySelector(".header");
  var progress = document.querySelector(".progress span");
  var ticking = false;
  function onScroll() {
    ticking = false;
    var y = window.pageYOffset || root.scrollTop;
    if (header) header.classList.toggle("scrolled", y > 12);
    if (progress) {
      var max = root.scrollHeight - window.innerHeight;
      progress.style.setProperty("--p", max > 0 ? Math.min(1, y / max).toFixed(4) : 0);
    }
  }
  window.addEventListener("scroll", function () {
    if (!ticking) { ticking = true; window.requestAnimationFrame(onScroll); }
  }, { passive: true });
  onScroll();

  /* ---------- Mobile menu ---------- */
  var toggle = document.querySelector(".nav-toggle");
  var menu = document.getElementById("nav-menu");
  function setMenu(open) {
    if (!toggle || !menu) return;
    toggle.setAttribute("aria-expanded", String(open));
    toggle.querySelector(".sr-only").textContent = open ? "Close menu" : "Open menu";
    menu.classList.toggle("open", open);
    if (header) header.classList.toggle("menu-open", open);
  }
  if (toggle && menu) {
    toggle.addEventListener("click", function () { setMenu(toggle.getAttribute("aria-expanded") !== "true"); });
    menu.addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") setMenu(false); });
  }

  /* ---------- Active nav link ---------- */
  var links = Array.prototype.slice.call(document.querySelectorAll('.nav-menu a[href^="#"]'));
  var sections = links.map(function (a) { return document.querySelector(a.getAttribute("href")); }).filter(Boolean);

  /* ---------- Scroll reveal (with a small stagger inside each group) ---------- */
  var revealEls = document.querySelectorAll(".reveal, .reveal-media");
  if (!("IntersectionObserver" in window)) {
    root.classList.add("no-anim");
  } else {
    var groups = new Map();
    revealEls.forEach(function (el) {
      var parent = el.parentElement;
      var i = groups.get(parent) || 0;
      groups.set(parent, i + 1);
      if (i) el.style.setProperty("--stagger", Math.min(i, 5) * 80 + "ms");
    });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { entry.target.classList.add("in"); io.unobserve(entry.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    revealEls.forEach(function (el) { io.observe(el); });

    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        links.forEach(function (a) { a.classList.toggle("active", a.getAttribute("href") === "#" + entry.target.id); });
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    sections.forEach(function (s) { spy.observe(s); });
  }

  /* ---------- Count-up stats ---------- */
  var counters = document.querySelectorAll("[data-count]");
  function runCount(el) {
    var target = parseFloat(el.getAttribute("data-count"));
    var decimals = parseInt(el.getAttribute("data-decimals") || "0", 10);
    var suffix = el.getAttribute("data-suffix") || "";
    if (reduce) { el.textContent = target.toFixed(decimals) + suffix; return; }
    var start = null, dur = 1600;
    function step(t) {
      if (!start) start = t;
      var k = Math.min(1, (t - start) / dur);
      var eased = 1 - Math.pow(1 - k, 3);
      el.textContent = (target * eased).toFixed(decimals) + suffix;
      if (k < 1) window.requestAnimationFrame(step);
    }
    el.textContent = (0).toFixed(decimals) + suffix;
    window.requestAnimationFrame(step);
  }
  if (counters.length && "IntersectionObserver" in window) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          var el = entry.target;
          setTimeout(function () { runCount(el); }, 700);
          cio.unobserve(el);
        }
      });
    }, { threshold: 0.6 });
    counters.forEach(function (el) { cio.observe(el); });
  }

  /* ---------- Screenshot slideshows (crossfade, pause off-screen) ---------- */
  var SLIDE_MS = 4200;
  document.querySelectorAll("[data-slideshow]").forEach(function (show) {
    var imgs = show.querySelectorAll(".screen img");
    if (imgs.length < 2) return;
    var url = show.querySelector(".url");
    var idx = 0, timer = null, visible = false, hover = false;
    function go() {
      imgs[idx].classList.remove("is-active");
      idx = (idx + 1) % imgs.length;
      imgs[idx].classList.add("is-active");
      var u = imgs[idx].getAttribute("data-url");
      if (url && u && url.textContent !== u) {
        url.style.opacity = "0";
        setTimeout(function () { url.textContent = u; url.style.opacity = "1"; }, 250);
      }
    }
    function sync() {
      clearInterval(timer); timer = null;
      if (visible && !hover && !document.hidden) timer = setInterval(go, SLIDE_MS);
    }
    var delay = parseInt(show.getAttribute("data-delay") || "0", 10);
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        visible = entries[0].isIntersecting;
        if (visible && delay) { var d = delay; delay = 0; setTimeout(sync, d); } else sync();
      }, { threshold: 0.2 }).observe(show);
    } else { visible = true; sync(); }
    show.addEventListener("mouseenter", function () { hover = true; sync(); });
    show.addEventListener("mouseleave", function () { hover = false; sync(); });
    document.addEventListener("visibilitychange", sync);
  });

  /* ---------- Hero mockups follow the pointer (desktop only) ---------- */
  var visual = document.querySelector(".hero-visual");
  if (visual && finePointer && !reduce) {
    var hero = document.querySelector(".hero");
    hero.addEventListener("pointermove", function (e) {
      var r = hero.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width - 0.5;
      var y = (e.clientY - r.top) / r.height - 0.5;
      visual.style.setProperty("--ry", (-6 + x * 8).toFixed(2) + "deg");
      visual.style.setProperty("--ry2", (-10 + x * 10).toFixed(2) + "deg");
      visual.style.setProperty("--rx", (4 - y * 6).toFixed(2) + "deg");
    });
    hero.addEventListener("pointerleave", function () {
      ["--ry", "--ry2", "--rx"].forEach(function (p) { visual.style.removeProperty(p); });
    });
  }

  /* ---------- Spotlight that follows the pointer on cards ---------- */
  if (finePointer) {
    document.querySelectorAll(".tile, .skill").forEach(function (card) {
      card.addEventListener("pointermove", function (e) {
        var r = card.getBoundingClientRect();
        card.style.setProperty("--mx", (e.clientX - r.left) + "px");
        card.style.setProperty("--my", (e.clientY - r.top) + "px");
      });
    });
  }

  /* ---------- Contact form: inline checks, then send to Formspree ---------- */
  var form = document.querySelector(".contact-form");
  if (form) {
    var status = form.querySelector(".form-status");
    var emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    var inputs = form.querySelectorAll("input[required], textarea[required]");
    function check(input) {
      var v = input.value.trim();
      var ok = v !== "" && (input.type !== "email" || emailRe.test(v));
      input.closest(".field").classList.toggle("invalid", !ok);
      input.setAttribute("aria-invalid", String(!ok));
      return ok;
    }
    inputs.forEach(function (input) {
      input.addEventListener("blur", function () { if (input.value) check(input); });
      input.addEventListener("input", function () {
        if (input.closest(".field").classList.contains("invalid")) check(input);
      });
    });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var firstBad = null;
      inputs.forEach(function (input) { if (!check(input) && !firstBad) firstBad = input; });
      if (firstBad) { firstBad.focus(); return; }
      var button = form.querySelector('button[type="submit"]');
      button.disabled = true;
      status.className = "form-status";
      status.textContent = "Sending...";
      fetch(form.action, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" } })
        .then(function (res) {
          if (!res.ok) throw new Error("Request failed");
          form.reset();
          status.className = "form-status ok";
          status.textContent = "Thanks! Your message was sent. I'll get back to you soon.";
        })
        .catch(function () {
          status.className = "form-status fail";
          status.innerHTML = 'Sorry, the message could not be sent. Please email <a href="mailto:cathyjenish02@gmail.com">cathyjenish02@gmail.com</a>.';
        })
        .then(function () { button.disabled = false; });
    });
  }
})();
