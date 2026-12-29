// Catherine Jenishtha J - portfolio interactions (no dependencies)
(function () {
  "use strict";
  document.documentElement.classList.add("js");

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Footer year
  var year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();

  // Header shadow on scroll
  var header = document.querySelector(".site-header");
  function onScroll() {
    if (header) header.classList.toggle("scrolled", window.scrollY > 10);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // Mobile menu
  var toggle = document.querySelector(".nav-toggle");
  var menu = document.getElementById("nav-menu");
  function setMenu(open) {
    if (!toggle || !menu) return;
    menu.classList.toggle("open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.querySelector(".sr-only").textContent = open ? "Close menu" : "Open menu";
    var icon = toggle.querySelector("i");
    if (icon) icon.className = open ? "fa-solid fa-xmark" : "fa-solid fa-bars";
  }
  if (toggle && menu) {
    toggle.addEventListener("click", function () {
      setMenu(toggle.getAttribute("aria-expanded") !== "true");
    });
    menu.addEventListener("click", function (e) {
      if (e.target.closest("a")) setMenu(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && menu.classList.contains("open")) {
        setMenu(false);
        toggle.focus();
      }
    });
  }

  // Highlight the nav link for the section in view, and reveal sections
  if ("IntersectionObserver" in window) {
    var links = {};
    document.querySelectorAll('.nav-menu a[href^="#"]').forEach(function (a) {
      links[a.getAttribute("href").slice(1)] = a;
    });
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var link = links[entry.target.id];
        if (!link) return;
        if (entry.isIntersecting) {
          Object.keys(links).forEach(function (k) { links[k].classList.remove("active"); });
          link.classList.add("active");
        }
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    document.querySelectorAll("main section[id]").forEach(function (s) { spy.observe(s); });

    var reveal = new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    document.querySelectorAll(".reveal").forEach(function (el) { reveal.observe(el); });
  } else {
    document.querySelectorAll(".reveal").forEach(function (el) { el.classList.add("visible"); });
  }

  // Soft sparkles in the hero (kept from the original site's look)
  var canvas = document.querySelector(".hero-sparkles");
  if (canvas && canvas.getContext && !reduceMotion) {
    var ctx = canvas.getContext("2d");
    var dots = [];
    var running = true;
    function size() {
      var r = canvas.getBoundingClientRect();
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = r.width * dpr;
      canvas.height = r.height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var count = Math.round((r.width * r.height) / 14000);
      dots = [];
      for (var i = 0; i < count; i++) {
        dots.push({
          x: Math.random() * r.width,
          y: Math.random() * r.height,
          r: Math.random() * 1.8 + 0.4,
          vy: Math.random() * 0.25 + 0.05,
          a: Math.random() * 0.6 + 0.2,
          t: Math.random() * Math.PI * 2
        });
      }
    }
    function draw() {
      if (!running) return;
      var w = canvas.width / Math.min(window.devicePixelRatio || 1, 2);
      var h = canvas.height / Math.min(window.devicePixelRatio || 1, 2);
      ctx.clearRect(0, 0, w, h);
      for (var i = 0; i < dots.length; i++) {
        var d = dots[i];
        d.y -= d.vy;
        d.t += 0.02;
        if (d.y < -5) { d.y = h + 5; d.x = Math.random() * w; }
        ctx.globalAlpha = d.a * (0.6 + 0.4 * Math.sin(d.t));
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fill();
      }
      requestAnimationFrame(draw);
    }
    size();
    draw();
    window.addEventListener("resize", size);
    // Pause the animation when the hero is off screen
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        var was = running;
        running = entries[0].isIntersecting;
        if (running && !was) draw();
      }).observe(canvas);
    }
  }

  // Contact form: inline validation, then send to Formspree without leaving the page
  var form = document.querySelector(".contact-form");
  if (form) {
    var status = form.querySelector(".form-status");
    var emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    function check(input) {
      var ok = input.value.trim() !== "" && (input.type !== "email" || emailRe.test(input.value.trim()));
      input.closest(".field").classList.toggle("invalid", !ok);
      input.setAttribute("aria-invalid", String(!ok));
      return ok;
    }
    var inputs = form.querySelectorAll("input[required], textarea[required]");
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
      fetch(form.action, {
        method: "POST",
        body: new FormData(form),
        headers: { Accept: "application/json" }
      }).then(function (res) {
        if (!res.ok) throw new Error("Request failed");
        form.reset();
        status.className = "form-status ok";
        status.textContent = "Thanks! Your message was sent. I'll get back to you soon.";
      }).catch(function () {
        status.className = "form-status fail";
        status.innerHTML = 'Sorry, the message could not be sent. Please email <a href="mailto:cathyjenish02@gmail.com">cathyjenish02@gmail.com</a>.';
      }).then(function () {
        button.disabled = false;
      });
    });
  }
})();

// ---------- Walkthrough layer ----------
(function () {
  "use strict";
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var root = document.documentElement;

  // Scroll progress (top bar and step rail)
  var bar = document.querySelector(".scroll-progress");
  var railList = document.querySelector(".rail ol");
  var journey = document.querySelector(".journey");
  var journeyItems = journey ? journey.querySelectorAll(".journey-item") : [];
  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      var max = root.scrollHeight - window.innerHeight;
      var p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      if (bar) bar.style.setProperty("--progress", p.toFixed(4));
      if (railList) railList.style.setProperty("--progress", p.toFixed(4));
      if (journey) {
        var r = journey.getBoundingClientRect();
        var line = window.innerHeight * 0.6;
        var fill = Math.min(1, Math.max(0, (line - r.top) / r.height));
        journey.style.setProperty("--fill", fill.toFixed(4));
        journeyItems.forEach(function (item) {
          var dot = item.querySelector(".journey-dot").getBoundingClientRect();
          item.classList.toggle("lit", dot.top + dot.height / 2 < line);
        });
      }
      ticking = false;
    });
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  onScroll();

  // Step rail: highlight the step in view, mark earlier ones done
  var railLinks = Array.prototype.slice.call(document.querySelectorAll(".rail a[data-step]"));
  if (railLinks.length && "IntersectionObserver" in window) {
    var order = railLinks.map(function (a) { return a.getAttribute("data-step"); });
    var stepObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var idx = order.indexOf(entry.target.id);
        railLinks.forEach(function (a, i) {
          a.classList.toggle("active", i === idx);
          a.classList.toggle("done", i < idx);
          if (i === idx) a.setAttribute("aria-current", "step"); else a.removeAttribute("aria-current");
        });
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    order.forEach(function (id) { var el = document.getElementById(id); if (el) stepObs.observe(el); });
  }

  // Rotating role text with a typing effect
  var word = document.querySelector(".rotator-word");
  if (word && !reduceMotion) {
    var words = ["full-stack web apps", "Flutter mobile apps", "admin panels", "REST APIs", "products people use"];
    var w = 0, c = words[0].length, deleting = true;
    var type = function () {
      var current = words[w];
      if (deleting) {
        c--;
        if (c <= 0) { deleting = false; w = (w + 1) % words.length; current = words[w]; }
      } else {
        c++;
      }
      word.textContent = words[w].slice(0, Math.max(0, c));
      var delay = deleting ? 45 : 85;
      if (!deleting && c >= words[w].length) { deleting = true; delay = 1800; }
      setTimeout(type, delay);
    };
    setTimeout(type, 2200);
  }

  // Count up the hero numbers when they come into view
  var counters = document.querySelectorAll("[data-count]");
  if (counters.length && "IntersectionObserver" in window && !reduceMotion) {
    var countObs = new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        obs.unobserve(entry.target);
        var el = entry.target;
        var target = parseFloat(el.getAttribute("data-count"));
        var decimals = parseInt(el.getAttribute("data-decimals") || "0", 10);
        var suffix = el.getAttribute("data-suffix") || "";
        var start = null;
        function step(ts) {
          if (!start) start = ts;
          var t = Math.min(1, (ts - start) / 1400);
          var eased = 1 - Math.pow(1 - t, 3);
          el.textContent = (target * eased).toFixed(decimals) + suffix;
          if (t < 1) requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
      });
    }, { threshold: 0.6 });
    counters.forEach(function (el) { countObs.observe(el); });
  }

  // Auto-playing screenshot slideshows inside the browser frames
  var SLIDE_MS = 4500;
  document.querySelectorAll("[data-slideshow]").forEach(function (frame) {
    var slides = frame.querySelectorAll(".browser-screen img");
    var dots = frame.querySelectorAll(".browser-dots span");
    if (slides.length < 2) return;
    frame.style.setProperty("--slide-ms", SLIDE_MS + "ms");
    var i = 0, timer = null, visible = false;
    function show(n) {
      slides[i].classList.remove("is-active");
      if (dots[i]) dots[i].classList.remove("is-active");
      i = n % slides.length;
      // restart the zoom animation on the new slide
      void slides[i].offsetWidth;
      slides[i].classList.add("is-active");
      if (dots[i]) { void dots[i].offsetWidth; dots[i].classList.add("is-active"); }
    }
    function play() { if (!timer && !reduceMotion) timer = setInterval(function () { show(i + 1); }, SLIDE_MS); }
    function stop() { clearInterval(timer); timer = null; }
    if (dots[0]) dots[0].classList.add("is-active");
    frame.addEventListener("mouseenter", stop);
    frame.addEventListener("mouseleave", function () { if (visible) play(); });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        visible = entries[0].isIntersecting;
        if (visible) play(); else stop();
      }, { threshold: 0.3 }).observe(frame);
    } else {
      play();
    }
  });

  // Stagger project cards and tilt them toward the pointer
  document.querySelectorAll(".project-grid .project").forEach(function (card, n) {
    card.style.setProperty("--stagger", n % 3);
    if (reduceMotion || !window.matchMedia("(pointer: fine)").matches) return;
    card.addEventListener("pointermove", function (e) {
      var r = card.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width - 0.5;
      var y = (e.clientY - r.top) / r.height - 0.5;
      card.style.transform = "perspective(900px) rotateX(" + (-y * 6).toFixed(2) + "deg) rotateY(" + (x * 8).toFixed(2) + "deg) translateY(-6px)";
    });
    card.addEventListener("pointerleave", function () { card.style.transform = ""; });
  });
})();
