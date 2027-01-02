/* Catherine Jenishtha J, portfolio scripts. No libraries, no build step.
   One scroll loop drives the cinematic parts: HUD timecode, showreel,
   journey line, parallax and credits. */
(function () {
  "use strict";
  window.__cjReady = true;

  var root = document.documentElement;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(pointer: fine)").matches;
  var small = window.matchMedia("(max-width: 760px)");

  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
  function ease(t) { return 1 - Math.pow(1 - t, 3); }

  /* ---------- Opening titles (once per visit, never for Reduce Motion) ---------- */
  var opening = document.querySelector(".opening");
  var seen = false;
  try { seen = sessionStorage.getItem("cj-opening") === "1"; } catch (e) {}

  function start() {
    if (root.classList.contains("go")) return;
    root.classList.add("go");
    runCounters();
    /* the guide says hello once the titles have cleared */
    setTimeout(function () {
      if (!guide) return;
      guide.classList.add("talk");
      clearTimeout(talkTimer);
      talkTimer = setTimeout(function () { guide.classList.remove("talk"); }, 5000);
    }, 1800);
  }

  if (opening && !reduce && !seen && !root.classList.contains("no-anim")) {
    root.classList.add("play-opening");
    try { sessionStorage.setItem("cj-opening", "1"); } catch (e) {}
    var num = opening.querySelector(".leader-num");
    var ring = opening.querySelector(".leader-ring");
    var timers = [];
    var count = 3;
    var finish = function () {
      timers.forEach(clearTimeout);
      opening.classList.add("titles", "open");
      start();
      setTimeout(function () { root.classList.remove("play-opening"); }, 1300);
    };
    var t0 = performance.now();
    (function sweep(now) {
      var p = ((now - t0) % 380) / 380;
      if (ring) ring.style.setProperty("--sweep", (p * 360).toFixed(0) + "deg");
      if (!opening.classList.contains("titles")) requestAnimationFrame(sweep);
    })(t0);
    [380, 760].forEach(function (ms) {
      timers.push(setTimeout(function () { count -= 1; if (num) num.textContent = count; }, ms));
    });
    timers.push(setTimeout(function () { opening.classList.add("titles"); }, 1140));
    timers.push(setTimeout(finish, 2300));
    opening.querySelector(".opening-skip").addEventListener("click", finish);
    opening.addEventListener("click", finish);
  } else {
    requestAnimationFrame(start);
  }

  /* ---------- Header, menu ---------- */
  var header = document.querySelector(".header");
  var toggle = document.querySelector(".nav-toggle");
  var menu = document.getElementById("nav-menu");
  if (toggle && menu) {
    toggle.addEventListener("click", function () {
      var open = toggle.getAttribute("aria-expanded") === "true";
      toggle.setAttribute("aria-expanded", String(!open));
      toggle.querySelector(".sr-only").textContent = open ? "Open menu" : "Close menu";
      menu.classList.toggle("open", !open);
    });
    menu.addEventListener("click", function (e) {
      if (e.target.closest("a")) {
        toggle.setAttribute("aria-expanded", "false");
        toggle.querySelector(".sr-only").textContent = "Open menu";
        menu.classList.remove("open");
      }
    });
  }

  /* ---------- Split headings into words that rise from a mask ---------- */
  document.querySelectorAll(".split").forEach(function (el) {
    var i = 0;
    var walk = function (node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (child) {
        if (child.nodeType === 3) {
          var parts = child.textContent.split(/(\s+)/);
          var frag = document.createDocumentFragment();
          parts.forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            var w = document.createElement("span");
            w.className = "w";
            var inner = document.createElement("span");
            inner.style.setProperty("--i", i++);
            inner.textContent = part;
            w.appendChild(inner);
            frag.appendChild(w);
          });
          child.parentNode.replaceChild(frag, child);
        } else if (child.nodeType === 1) {
          walk(child);
        }
      });
    };
    el.setAttribute("aria-label", el.textContent.replace(/\s+/g, " ").trim());
    walk(el);
    Array.prototype.forEach.call(el.children, function (c) { c.setAttribute("aria-hidden", "true"); });
  });

  /* ---------- Decoding text for scene labels ---------- */
  var glyphs = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*+=<>/";
  function scramble(el) {
    if (reduce || el.dataset.done) return;
    el.dataset.done = "1";
    var final = el.textContent;
    var frame = 0;
    var total = 22;
    (function tick() {
      var out = "";
      for (var k = 0; k < final.length; k++) {
        var ch = final[k];
        if (ch === " " || k < (frame / total) * final.length) out += ch;
        else out += glyphs[(Math.random() * glyphs.length) | 0];
      }
      el.textContent = out;
      if (frame++ < total) requestAnimationFrame(tick); else el.textContent = final;
    })();
  }

  /* ---------- Reveal on scroll ---------- */
  var revealEls = document.querySelectorAll(".reveal, .reveal-media, .split, .role, .skill, .scene-head, .reel-head");
  document.querySelectorAll(".strengths, .bento, .skills, .roles, .case-media").forEach(function (g) {
    Array.prototype.forEach.call(g.querySelectorAll(".reveal, .reveal-media"), function (el, idx) {
      el.style.setProperty("--stagger", Math.min(idx, 6) * 80 + "ms");
    });
  });
  function show(el) {
    el.classList.add("in");
    el.querySelectorAll(".scramble").forEach(scramble);
    if (el.classList.contains("scramble")) scramble(el);
  }
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { show(entry.target); io.unobserve(entry.target); }
      });
    }, { rootMargin: "0px 0px -10% 0px", threshold: 0.12 });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(show);
  }

  /* ---------- Count-up numbers ---------- */
  var counted = false;
  function runCounters() {
    if (counted) return;
    counted = true;
    document.querySelectorAll("[data-count]").forEach(function (el) {
      var target = parseFloat(el.dataset.count);
      var decimals = parseInt(el.dataset.decimals || "0", 10);
      var suffix = el.dataset.suffix || "";
      if (reduce) return;
      var t0 = null;
      var dur = 1400;
      setTimeout(function () {
        (function step(now) {
          if (!t0) t0 = now;
          var p = clamp((now - t0) / dur, 0, 1);
          el.textContent = (target * ease(p)).toFixed(decimals) + suffix;
          if (p < 1) requestAnimationFrame(step);
        })(performance.now());
      }, 700);
    });
  }

  /* ---------- Scenes: HUD label, guide caption, nav highlight ---------- */
  var scenes = Array.prototype.slice.call(document.querySelectorAll(".scene"));
  var hudNum = document.querySelector(".hud-scene-num");
  var hudName = document.querySelector(".hud-scene-name");
  var guide = document.querySelector(".guide");
  var guideScene = guide && guide.querySelector(".guide-scene");
  var guideText = guide && guide.querySelector(".guide-text");
  var navLinks = document.querySelectorAll(".nav-menu a[href^='#']");
  var current = null;
  var talkTimer;

  function setScene(s) {
    if (s === current) return;
    current = s;
    var num = "SC " + s.dataset.scene;
    if (hudNum) hudNum.textContent = num;
    if (hudName) hudName.textContent = s.dataset.sceneName;
    if (guide) {
      guideScene.textContent = num + " · " + s.dataset.sceneName.toUpperCase();
      guideText.textContent = s.dataset.caption;
      guide.classList.add("talk");
      clearTimeout(talkTimer);
      talkTimer = setTimeout(function () { guide.classList.remove("talk"); }, small.matches ? 2600 : 4200);
      var last = scenes.indexOf(s) === scenes.length - 1;
      guide.classList.toggle("at-end", last);
      guide.setAttribute("aria-label", last ? "Back to the top" : "Go to the next scene");
    }
    navLinks.forEach(function (a) { a.classList.toggle("active", s.id && a.getAttribute("href") === "#" + s.id); });
  }

  if (guide) {
    guide.addEventListener("click", function () {
      var idx = scenes.indexOf(current);
      var next = idx >= scenes.length - 1 ? document.body : scenes[idx + 1];
      var y = next === document.body ? 0 : next.getBoundingClientRect().top + window.scrollY - (next.classList.contains("reel") ? 0 : 60);
      window.scrollTo({ top: y, behavior: reduce ? "auto" : "smooth" });
    });
  }

  /* ---------- The scroll loop ---------- */
  var progressBar = document.querySelector(".progress");
  var tc = document.querySelector(".hud-tc");
  var reel = document.querySelector(".reel");
  var rig = reel && reel.querySelector(".reel-rig");
  var chips = reel ? reel.querySelectorAll(".reel-chip") : [];
  var roles = document.querySelector(".roles");
  var credits = document.querySelector(".credits-roll");
  var hero = document.querySelector(".hero");
  var lastY = -1;
  var velocity = 0;

  function pad(n) { return (n < 10 ? "0" : "") + n; }

  function onFrame() {
    var y = window.scrollY;
    var vh = window.innerHeight;
    var max = Math.max(1, document.documentElement.scrollHeight - vh);
    velocity += ((y - (lastY < 0 ? y : lastY)) - velocity) * 0.2;
    if (y !== lastY) {
      lastY = y;
      var p = clamp(y / max, 0, 1);
      if (progressBar) progressBar.style.setProperty("--progress", p.toFixed(4));
      if (header) header.classList.toggle("scrolled", y > 20);
      if (hero) hero.style.setProperty("--sy", Math.min(y, vh * 1.5).toFixed(0));

      /* Timecode: the page reads as a 3 minute film */
      if (tc) {
        var frames = Math.round(p * 180 * 24);
        tc.textContent = "00:" + pad(Math.floor(frames / 1440)) + ":" + pad(Math.floor(frames / 24) % 60) + ":" + pad(frames % 24);
      }

      /* Which scene is on screen */
      var mid = vh * 0.45;
      for (var i = scenes.length - 1; i >= 0; i--) {
        if (scenes[i].getBoundingClientRect().top <= mid) { setScene(scenes[i]); break; }
        if (i === 0) setScene(scenes[0]);
      }

      /* Showreel: devices swing from tilted to flat, labels light up */
      if (rig && !reduce && !root.classList.contains("no-anim")) {
        var r = reel.getBoundingClientRect();
        var rp, t;
        if (small.matches) {
          /* phones: no pinning, the rig settles as the section comes up the screen */
          rp = clamp((vh * 0.95 - r.top) / (vh * 0.7), 0, 1);
          t = 1 - ease(rp);
        } else {
          rp = clamp(-r.top / Math.max(1, r.height - vh), 0, 1);
          t = 1 - ease(clamp(rp / 0.5, 0, 1));
        }
        rig.style.setProperty("--t", t.toFixed(4));
        chips.forEach(function (c, k) { c.classList.toggle("on", small.matches ? rp > 0.7 + k * 0.1 : rp > 0.32 + k * 0.14); });
      }

      /* Journey line fills as you read */
      if (roles) {
        var rr = roles.getBoundingClientRect();
        var fill = clamp((vh * 0.6 - rr.top) / rr.height, 0, 1);
        roles.style.setProperty("--fill", fill.toFixed(4));
      }

      /* Credits rise in at the end */
      if (credits && !reduce) {
        var cr = credits.getBoundingClientRect();
        credits.style.setProperty("--cp", clamp((vh - cr.top) / (vh * 0.6), 0, 1).toFixed(3));
      }
    }
    requestAnimationFrame(onFrame);
  }
  requestAnimationFrame(onFrame);

  /* ---------- Living background: stars that streak when you scroll ---------- */
  var canvas = document.querySelector(".stage");
  if (canvas && canvas.getContext) {
    var ctx = canvas.getContext("2d");
    var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    var W = 0, H = 0, stars = [];
    var COUNT = small.matches ? 70 : 160;
    var running = true;
    var resize = function () {
      W = canvas.clientWidth; H = canvas.clientHeight;
      canvas.width = W * dpr; canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    var spawn = function (s, far) {
      s.x = (Math.random() - 0.5) * 2;
      s.y = (Math.random() - 0.5) * 2;
      s.z = far ? 1 : Math.random() * 0.9 + 0.1;
      s.hue = Math.random() < 0.7 ? 190 : (Math.random() < 0.5 ? 265 : 315);
      return s;
    };
    for (var n = 0; n < COUNT; n++) stars.push(spawn({}, false));
    resize();
    window.addEventListener("resize", resize);

    var draw = function (speed) {
      ctx.clearRect(0, 0, W, H);
      var cx = W / 2, cy = H * 0.42;
      var scale = Math.max(W, H) * 0.6;
      /* grid horizon, only near the top of the page */
      var gridAlpha = clamp(1 - window.scrollY / (H * 0.9), 0, 1) * 0.35;
      if (gridAlpha > 0.01) {
        ctx.strokeStyle = "rgba(62,240,255," + gridAlpha.toFixed(3) + ")";
        ctx.lineWidth = 1;
        var horizon = H * 0.72;
        var off = (performance.now() / 40) % 40;
        ctx.beginPath();
        for (var g = 0; g < 14; g++) {
          var gy = horizon + Math.pow((g * 40 + off) / 560, 2) * (H - horizon + 80);
          if (gy > H) break;
          ctx.moveTo(0, gy); ctx.lineTo(W, gy);
        }
        for (var v = -12; v <= 12; v++) {
          ctx.moveTo(cx + v * 30, horizon);
          ctx.lineTo(cx + v * 30 * 14, H + 40);
        }
        ctx.stroke();
        var fade = ctx.createLinearGradient(0, horizon - 10, 0, horizon + 120);
        fade.addColorStop(0, "rgba(4,5,10,1)");
        fade.addColorStop(1, "rgba(4,5,10,0)");
        ctx.fillStyle = fade;
        ctx.fillRect(0, horizon - 10, W, 130);
      }
      for (var i = 0; i < stars.length; i++) {
        var s = stars[i];
        var pz = s.z;
        s.z -= speed;
        if (s.z <= 0.02) { spawn(s, true); continue; }
        var x = cx + (s.x / s.z) * scale, y = cy + (s.y / s.z) * scale;
        if (x < -20 || x > W + 20 || y < -20 || y > H + 20) { spawn(s, true); continue; }
        var px = cx + (s.x / pz) * scale, py = cy + (s.y / pz) * scale;
        var a = clamp(1 - s.z, 0, 1);
        ctx.strokeStyle = "hsla(" + s.hue + ",100%,78%," + (a * 0.9).toFixed(3) + ")";
        ctx.lineWidth = Math.max(0.6, (1 - s.z) * 2);
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(x + 0.1, y + 0.1);
        ctx.stroke();
      }
    };

    if (reduce) {
      draw(0);
      window.addEventListener("resize", function () { draw(0); });
    } else {
      var loop = function () {
        if (running) draw(0.0016 + Math.min(Math.abs(velocity) * 0.00012, 0.03));
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
      document.addEventListener("visibilitychange", function () { running = !document.hidden; });
    }
  }

  /* ---------- Screenshot slideshows ---------- */
  document.querySelectorAll("[data-slideshow]").forEach(function (show) {
    var imgs = show.querySelectorAll(".screen img");
    var url = show.querySelector(".url");
    if (imgs.length < 2) return;
    var idx = 0;
    var delay = parseInt(show.dataset.delay || "0", 10);
    setTimeout(function () {
      setInterval(function () {
        if (document.hidden) return;
        imgs[idx].classList.remove("is-active");
        idx = (idx + 1) % imgs.length;
        imgs[idx].classList.add("is-active");
        if (url && imgs[idx].dataset.url) url.textContent = imgs[idx].dataset.url;
      }, 4200);
    }, delay);
  });

  /* ---------- Pointer effects: hologram parallax, tilt, spotlight, cursor, magnetic ---------- */
  if (finePointer && !reduce) {
    var holo = document.querySelector(".holo");
    if (hero && holo) {
      hero.addEventListener("pointermove", function (e) {
        holo.style.setProperty("--mx", (e.clientX / window.innerWidth - 0.5).toFixed(3));
        holo.style.setProperty("--my", (e.clientY / window.innerHeight - 0.5).toFixed(3));
      });
    }

    document.querySelectorAll(".tilt").forEach(function (card) {
      card.addEventListener("pointermove", function (e) {
        var r = card.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        card.style.setProperty("--mx", (x * 100).toFixed(1) + "%");
        card.style.setProperty("--my", (y * 100).toFixed(1) + "%");
        card.style.transform = "perspective(900px) rotateX(" + ((0.5 - y) * 6).toFixed(2) + "deg) rotateY(" + ((x - 0.5) * 8).toFixed(2) + "deg) translateY(-4px)";
      });
      card.addEventListener("pointerleave", function () { card.style.transform = ""; });
    });

    var cursor = document.querySelector(".cursor");
    if (cursor) {
      var cx = -100, cy = -100, tx = -100, ty = -100;
      window.addEventListener("pointermove", function (e) {
        tx = e.clientX; ty = e.clientY;
        cursor.classList.toggle("is-link", !!e.target.closest("a, button, input, textarea, .tile"));
      });
      window.addEventListener("pointerdown", function () { cursor.classList.add("is-down"); });
      window.addEventListener("pointerup", function () { cursor.classList.remove("is-down"); });
      (function follow() {
        cx += (tx - cx) * 0.22; cy += (ty - cy) * 0.22;
        cursor.style.setProperty("--cx", cx.toFixed(1) + "px");
        cursor.style.setProperty("--cy", cy.toFixed(1) + "px");
        requestAnimationFrame(follow);
      })();
    }

    document.querySelectorAll(".magnetic").forEach(function (el) {
      el.addEventListener("pointermove", function (e) {
        var r = el.getBoundingClientRect();
        var x = e.clientX - (r.left + r.width / 2), y = e.clientY - (r.top + r.height / 2);
        el.style.transform = "translate(" + (x * 0.18).toFixed(1) + "px," + (y * 0.25).toFixed(1) + "px)";
      });
      el.addEventListener("pointerleave", function () { el.style.transform = ""; });
    });
  }

  /* ---------- Footer year ---------- */
  var year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();

  /* ---------- Contact form: inline checks, then send to Formspree ---------- */
  var form = document.querySelector(".contact-form");
  if (form) {
    var status = form.querySelector(".form-status");
    var emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    var inputs = form.querySelectorAll("input[required], textarea[required]");
    var check = function (input) {
      var v = input.value.trim();
      var ok = v !== "" && (input.type !== "email" || emailRe.test(v));
      input.closest(".field").classList.toggle("invalid", !ok);
      input.setAttribute("aria-invalid", String(!ok));
      return ok;
    };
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
