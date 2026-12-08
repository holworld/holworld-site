/* House of Legends: site behaviour.
   Everything here is an enhancement. Without JavaScript every page still reads top to bottom. */
(function () {
  "use strict";

  var doc = document.documentElement;
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var CFG = window.HOL || {};
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };

  /* ---------------- header: solid after the hero starts to scroll, hides on the way down ---------------- */
  var hdr = $("[data-header]");
  var lastY = window.scrollY;
  var ticking = false;

  function headerOffset() {
    if (!hdr || hdr.classList.contains("is-hidden")) return 0;
    return hdr.getBoundingClientRect().height;
  }

  function onScroll() {
    var y = window.scrollY;
    if (hdr) {
      hdr.classList.toggle("is-solid", y > 40);
      var goingDown = y > lastY;
      if (y > 420 && goingDown && Math.abs(y - lastY) > 4) hdr.classList.add("is-hidden");
      else if (!goingDown && Math.abs(y - lastY) > 4) hdr.classList.remove("is-hidden");
      if (y < 120) hdr.classList.remove("is-hidden");
    }
    doc.style.setProperty("--sub-top", (hdr && !hdr.classList.contains("is-hidden") && y > 40 ? headerOffset() : 0) + "px");
    lastY = y;
    parallax();
    threads();
    progress();
    ticking = false;
  }
  window.addEventListener("scroll", function () {
    if (!ticking) { window.requestAnimationFrame(onScroll); ticking = true; }
  }, { passive: true });
  window.addEventListener("resize", function () { window.requestAnimationFrame(onScroll); });

  /* ---------------- mobile menu ---------------- */
  var menu = $("#menu");
  var menuBtn = $("[data-menu-open]");
  function setMenu(open) {
    if (!menu) return;
    menu.classList.toggle("is-open", open);
    menu.setAttribute("aria-hidden", open ? "false" : "true");
    document.body.classList.toggle("menu-open", open);
    if (menuBtn) menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
    $$(".menu__nav a", menu).forEach(function (a, i) {
      a.style.transitionDelay = open ? (80 + i * 45) + "ms" : "0ms";
      a.tabIndex = open ? 0 : -1;
    });
    if (open) { var c = $("[data-menu-close]", menu); if (c) c.focus(); }
    else if (menuBtn) menuBtn.focus();
  }
  if (menu) {
    $$(".menu__nav a", menu).forEach(function (a) { a.tabIndex = -1; });
    if (menuBtn) menuBtn.addEventListener("click", function () { setMenu(true); });
    $$("[data-menu-close]", menu).forEach(function (b) { b.addEventListener("click", function () { setMenu(false); }); });
    $$("a", menu).forEach(function (a) { a.addEventListener("click", function () { setMenu(false); }); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && menu.classList.contains("is-open")) setMenu(false);
      if (e.key === "Tab" && menu.classList.contains("is-open")) {
        var f = $$("a,button", menu).filter(function (el) { return el.offsetParent !== null; });
        if (!f.length) return;
        if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
      }
    });
  }

  /* ---------------- reveal on scroll ---------------- */
  var revealables = $$("[data-reveal],[data-reveal-group],.hthread,.unveil");
  if ("IntersectionObserver" in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -10% 0px", threshold: 0.08 });
    revealables.forEach(function (el) {
      // an unveiling image is clipped to nothing until it reveals, so watch its frame instead
      if (el.classList.contains("unveil")) {
        var watch = new IntersectionObserver(function (es) {
          if (es[0].isIntersecting) { el.classList.add("in"); watch.disconnect(); }
        }, { threshold: 0.05 });
        watch.observe(el.parentElement);
      } else io.observe(el);
    });
  } else {
    revealables.forEach(function (el) { el.classList.add("in"); });
  }
  function sizeThreads() {
    $$(".hthread").forEach(function (t) {
      var can = t.scrollWidth > t.clientWidth + 4;
      t.classList.toggle("is-scrollable", can);
      t.classList.toggle("at-end", can && t.scrollLeft + t.clientWidth >= t.scrollWidth - 8);
    });
  }
  $$(".hthread").forEach(function (t) {
    t.addEventListener("scroll", sizeThreads, { passive: true });
  });
  window.addEventListener("resize", sizeThreads);
  window.addEventListener("load", sizeThreads);
  sizeThreads();
  $$(".hthread").forEach(function (t) {
    $$("li:not(.line)", t).forEach(function (li, i) {
      $$(".dot,.yr,.txt", li).forEach(function (el) { el.style.setProperty("--i", i); });
    });
  });

  /* ---------------- motifs drift slowly against the scroll ---------------- */
  var drifts = $$("[data-drift]");
  function parallax() {
    if (reduce || !drifts.length) return;
    var vh = window.innerHeight;
    drifts.forEach(function (el) {
      var box = el.parentElement.getBoundingClientRect();
      if (box.bottom < -200 || box.top > vh + 200) return;
      var k = parseFloat(el.getAttribute("data-drift")) || 0.08;
      var mid = box.top + box.height / 2 - vh / 2;
      el.style.transform = "translate3d(0," + (-mid * k).toFixed(1) + "px,0)";
    });
  }

  /* ---------------- vertical threads fill as you read ---------------- */
  var thrs = $$(".thr");
  thrs.forEach(function (t) {
    var f = document.createElement("span");
    f.className = "thr__fill";
    f.setAttribute("aria-hidden", "true");
    t.insertBefore(f, t.firstChild);
  });
  function threads() {
    if (!thrs.length) return;
    var line = window.innerHeight * 0.62;
    thrs.forEach(function (t) {
      var r = t.getBoundingClientRect();
      if (r.bottom < -100 || r.top > window.innerHeight + 100) return;
      var h = Math.max(0, Math.min(r.height - 10, line - r.top - 10));
      $(".thr__fill", t).style.height = h + "px";
      $$(".yr", t).forEach(function (y) {
        y.classList.toggle("on", y.getBoundingClientRect().top + 18 < line);
      });
    });
  }

  /* ---------------- reading progress ---------------- */
  var bar = $("[data-progress]");
  function progress() {
    if (!bar) return;
    var max = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.transform = "scaleX(" + (max > 0 ? Math.min(1, window.scrollY / max) : 0) + ")";
  }

  /* ---------------- sticky sub navigation follows the chapter you are in ---------------- */
  $$("[data-subnav]").forEach(function (nav) {
    var links = $$("a[href^='#']", nav);
    var map = {};
    links.forEach(function (a) { var s = document.getElementById(a.getAttribute("href").slice(1)); if (s) map[s.id] = a; });
    if (!("IntersectionObserver" in window)) return;
    var current = null;
    var so = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          if (current) current.classList.remove("on");
          current = map[en.target.id];
          if (current) {
            current.classList.add("on");
            var box = nav.firstElementChild;
            if (box && box.scrollWidth > box.clientWidth) {
              box.scrollTo({ left: current.offsetLeft - 20, behavior: reduce ? "auto" : "smooth" });
            }
          }
        }
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    Object.keys(map).forEach(function (id) { so.observe(document.getElementById(id)); });
  });

  /* ---------------- "Ask us about this work" ---------------- */
  $$("[data-ask]").forEach(function (box) {
    var openBtn = $("[data-ask-open]", box), closeBtn = $("[data-ask-close]", box);
    var intro = $("[data-ask-intro]", box), form = $("form", box);
    if (openBtn) openBtn.addEventListener("click", function () { intro.hidden = true; form.hidden = false; var f = $("input,textarea", form); if (f) f.focus(); });
    if (closeBtn) closeBtn.addEventListener("click", function () { form.hidden = true; intro.hidden = false; openBtn.focus(); });
  });

  /* ---------------- Write to us: who is writing ---------------- */
  $$("[data-roles]").forEach(function (group) {
    var form = group.closest("form");
    var chips = $$(".chip", group);
    var note = $("[data-role-note]", form), msgLab = $("[data-role-msg]", form);
    function pick(chip) {
      chips.forEach(function (c) { c.setAttribute("aria-pressed", c === chip ? "true" : "false"); });
      var role = chip.getAttribute("data-role");
      if (note) note.textContent = chip.getAttribute("data-note") || "";
      if (msgLab) msgLab.textContent = chip.getAttribute("data-msg") || "Your letter";
      $$("[data-for-role]", form).forEach(function (fs) { fs.hidden = fs.getAttribute("data-for-role") !== role; });
      var hidden = $("input[name='writing_as']", form);
      if (hidden) hidden.value = chip.textContent.trim();
    }
    chips.forEach(function (c) { c.addEventListener("click", function () { pick(c); }); });
    var preset = (location.hash.match(/as=([a-z]+)/) || [])[1];
    var first = chips.filter(function (c) { return c.getAttribute("data-role") === preset; })[0] || chips.filter(function (c) { return c.getAttribute("aria-pressed") === "true"; })[0] || chips[0];
    if (first) pick(first);
  });

  /* ---------------- letters pop-up: once for a new visitor, then not again for a month ---------------- */
  var pop = null;
  (function () {
    var page = (location.pathname.split("/").pop() || "index.html").replace(/\.html$/, "");
    if (/^(write-to-us|privacy|404)$/.test(page)) return;
    var KEY = "hol-letters-popup";
    var seen = null;
    try { seen = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) {}
    if (seen && (seen.done || Date.now() - seen.t < 30 * 864e5)) return;
    function remember(done) { try { localStorage.setItem(KEY, JSON.stringify({ t: Date.now(), done: !!done })); } catch (e) {} }

    pop = document.createElement("div");
    pop.className = "pop";
    pop.hidden = true;
    pop.setAttribute("role", "dialog");
    pop.setAttribute("aria-modal", "true");
    pop.setAttribute("aria-labelledby", "pop-title");
    pop.innerHTML =
      '<div class="pop__scrim" data-pop-close></div>' +
      '<div class="pop__card">' +
        '<button type="button" class="pop__x" data-pop-close aria-label="Close"><svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M5 5l10 10M15 5 5 15"/></svg></button>' +
        '<p class="mk eyebrow">Letters from the house</p>' +
        '<h2 class="h-l pop__title" id="pop-title">The masters can’t write to you any more. We can.</h2>' +
        '<p class="muted">New works as they come into the house, exhibitions before they open, and the odd story worth telling. One letter, on Sunday mornings.</p>' +
        '<form class="col gap-14" data-form="letters-popup" data-subject="Please add me to letters from the house" novalidate>' +
          '<input type="hidden" name="_subject" value="New sign-up: Letters from the House">' +
          '<div class="fld"><label for="pop-name">Your name</label><input id="pop-name" name="name" class="f-in" type="text" autocomplete="name" required></div>' +
          '<div class="fld"><label for="pop-email">Your email</label><input id="pop-email" name="email" class="f-in" type="email" autocomplete="email" required></div>' +
          '<div class="fld"><label for="pop-phone">Phone or WhatsApp <span class="muted">(if you like)</span></label><input id="pop-phone" name="phone" class="f-in" type="tel" autocomplete="tel" inputmode="tel"></div>' +
          '<input type="text" name="_gotcha" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px">' +
          '<div class="actions"><button type="submit" class="btn btn--ink">Write to me</button><button type="button" class="tl no-arrow muted" data-pop-close style="color:var(--muted)">Maybe later</button></div>' +
          '<p class="tiny muted">We use these only to write to you, and you can stop the letters whenever you like. <a href="privacy.html">Privacy</a></p>' +
        '</form>' +
        '<div class="col gap-14" data-sent hidden>' +
          '<p class="h-m">Welcome to the house.</p>' +
          '<p class="muted">Your first letter will find you on a Sunday morning.</p>' +
          '<p class="small muted" data-sent-mail hidden>Your email app should have opened with a short note to us. Press send there and we will add you.</p>' +
          '<div class="actions"><button type="button" class="btn btn--ink" data-pop-close>Back to the house</button></div>' +
        '</div>' +
      '</div>';
    document.body.appendChild(pop);

    var lastFocus = null, opened = false, timer = null;
    function open() {
      if (opened || document.body.classList.contains("menu-open")) return;
      opened = true;
      window.removeEventListener("scroll", onScrollOpen);
      clearTimeout(timer);
      lastFocus = document.activeElement;
      pop.hidden = false;
      document.documentElement.classList.add("pop-open");
      requestAnimationFrame(function () { pop.classList.add("is-on"); });
      var first = $("#pop-name", pop);
      setTimeout(function () { if (first) first.focus({ preventScroll: true }); }, reduce ? 0 : 250);
    }
    function close() {
      if (pop.hidden) return;
      pop.classList.remove("is-on");
      document.documentElement.classList.remove("pop-open");
      setTimeout(function () { pop.hidden = true; }, reduce ? 0 : 300);
      if (!pop.dataset.done) remember(false);
      if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
    }
    $$("[data-pop-close]", pop).forEach(function (el) { el.addEventListener("click", close); });
    pop.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { close(); return; }
      if (e.key !== "Tab") return;
      var f = $$("button, a[href], input:not([type=hidden]):not([tabindex='-1'])", pop).filter(function (el) { return el.offsetParent !== null; });
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    });
    $("form", pop).addEventListener("hol:sent", function () { pop.dataset.done = "1"; remember(true); });

    var start = Date.now();
    function onScrollOpen() {
      var depth = (window.scrollY + window.innerHeight) / Math.max(document.documentElement.scrollHeight, 1);
      if (depth > 0.45 && Date.now() - start > 6000) open();
    }
    window.addEventListener("scroll", onScrollOpen, { passive: true });
    timer = setTimeout(open, 15000);
  })();

  /* ---------------- forms: send to the gallery ----------------
     If a form service address is set (window.HOL.endpoint), letters are posted there.
     Until then, the visitor's own email app opens with the letter written out, addressed to the gallery. */
  $$("form[data-form]").forEach(function (form) {
    if (!CFG.endpoint) {
      $$("[data-needs-endpoint]", form).forEach(function (el) { el.hidden = true; });
      $$("[data-no-endpoint]", form).forEach(function (el) { el.hidden = false; });
    }
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var err = $(".form-err", form);
      if (err) err.remove();
      $$(".bad", form).forEach(function (el) { el.classList.remove("bad"); });
      var bad = $$("[required]", form).filter(function (i) {
        if (i.closest("[hidden]")) return false;
        var v = (i.value || "").trim();
        return !v || (i.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) || (i.type === "tel" && v.replace(/\D/g, "").length < 8);
      });
      if (bad.length) {
        bad.forEach(function (b) { b.classList.add("bad"); });
        var p = document.createElement("p");
        p.className = "form-err";
        p.setAttribute("role", "alert");
        p.textContent = bad[0].type === "email" ? "Please check your email address, so we can write back." : bad[0].type === "tel" ? "Please add a phone number we can reach you on." : "Please fill in the field marked in red.";
        var sub = $("[type=submit]", form);
        (sub ? sub.parentNode : form).appendChild(p);
        bad[0].focus();
        return;
      }
      var kind = form.getAttribute("data-form");
      var data = new FormData(form);
      $$("[hidden] input,[hidden] textarea", form).forEach(function (i) { if (i.name) data.delete(i.name); });
      data.append("form", kind);
      data.append("page", location.pathname);

      if (CFG.endpoint) {
        var btn = $("[type=submit]", form);
        if (btn) btn.disabled = true;
        fetch(CFG.endpoint, { method: "POST", body: data, headers: { Accept: "application/json" } })
          .then(function (r) { if (!r.ok) throw new Error(r.status); done(form); })
          .catch(function () {
            if (btn) btn.disabled = false;
            var p = document.createElement("p");
            p.className = "form-err";
            p.setAttribute("role", "alert");
            p.innerHTML = "Something went wrong on our side. Please try again, or write to us at <a href=\"mailto:" + CFG.email + "\">" + CFG.email + "</a>.";
            (btn ? btn.parentNode : form).appendChild(p);
          });
      } else {
        var subject = form.getAttribute("data-subject") || "A letter from the website";
        var lines = [];
        data.forEach(function (v, k) {
          if (typeof v !== "string" || !v.trim() || k === "form" || k === "page" || k === "_gotcha") return;
          var lab = form.querySelector("[name='" + k + "']");
          var labelEl = lab && lab.id ? form.querySelector("label[for='" + lab.id + "']") : null;
          var name = labelEl ? labelEl.textContent.trim() : k.replace(/_/g, " ");
          lines.push(name + ": " + v.trim());
        });
        var href = "mailto:" + CFG.email + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(lines.join("\n\n"));
        window.location.href = href;
        done(form, true);
      }
    });
  });
  function done(form, viaMail) {
    var sent = form.parentNode.querySelector("[data-sent]");
    form.hidden = true;
    try { form.dispatchEvent(new CustomEvent("hol:sent")); } catch (e) {}
    if (sent) {
      if (viaMail) { var m = $("[data-sent-mail]", sent); if (m) m.hidden = false; }
      sent.hidden = false;
      sent.setAttribute("tabindex", "-1");
      sent.focus({ preventScroll: true });
      sent.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" });
    }
  }

  /* ---------------- back to the top: a floating button once the page has been scrolled ---------------- */
  (function () {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "to-top";
    b.setAttribute("aria-label", "Back to the top of the page");
    b.innerHTML = '<svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M10 16V4M4.5 9.5 10 4l5.5 5.5"/></svg><span>Top</span>';
    document.body.appendChild(b);
    var shown = false;
    function check() {
      var on = window.scrollY > Math.max(600, window.innerHeight * 1.2);
      if (on !== shown) { shown = on; b.classList.toggle("is-on", on); }
    }
    window.addEventListener("scroll", check, { passive: true });
    b.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
      var target = document.getElementById("main") || document.body;
      if (target && target.focus) { target.setAttribute("tabindex", "-1"); target.focus({ preventScroll: true }); }
    });
    check();
  })();

  /* ---------------- year in footer ---------------- */
  $$("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });

  onScroll();
})();

/* ---------------- artists index, collection filters, soft image loading (Nov 2026) ---------------- */
(function () {
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };

  // tiles fade in as each picture arrives
  function soft(img) {
    if (img.complete && img.naturalWidth) { img.classList.add("is-in"); return; }
    img.addEventListener("load", function () { img.classList.add("is-in"); }, { once: true });
    img.addEventListener("error", function () { img.classList.add("is-in"); }, { once: true });
  }
  $$(".atile__pic img, .pn__pic img").forEach(soft);

  // Artists: show a group, or everyone A to Z
  var bar = document.querySelector("[data-abar]");
  if (bar) {
    var groups = $$("[data-agroup]"), wrap = document.querySelector("[data-agroups]"), az = document.querySelector("[data-az-grid]");
    var azBtn = bar.querySelector("[data-az]"), show = "all", sorted = false;
    var tiles = $$(".atile", wrap);
    tiles.forEach(function (t, i) { t.dataset.home = i; });
    function apply() {
      $$("[data-show]", bar).forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.show === show); });
      azBtn.setAttribute("aria-pressed", sorted);
      if (sorted) {
        var list = tiles.filter(function (t) { return show === "all" || t.dataset.group === show; })
          .sort(function (a, b) { return a.dataset.sort.localeCompare(b.dataset.sort); });
        az.innerHTML = ""; list.forEach(function (t) { az.appendChild(t); });
        wrap.hidden = true; az.hidden = false;
      } else {
        tiles.sort(function (a, b) { return a.dataset.home - b.dataset.home; }).forEach(function (t) {
          var g = groups.filter(function (x) { return x.dataset.agroup === t.dataset.group; })[0];
          g.querySelector(".atiles").appendChild(t);
        });
        groups.forEach(function (g) { g.hidden = !(show === "all" || g.dataset.agroup === show); });
        wrap.hidden = false; az.hidden = true;
      }
      try { var u = new URL(location.href); u.searchParams.delete("show"); u.searchParams.delete("sort");
        if (show !== "all") u.searchParams.set("show", show); if (sorted) u.searchParams.set("sort", "az");
        history.replaceState(null, "", u); } catch (e) {}
    }
    bar.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      if (b.hasAttribute("data-az")) sorted = !sorted; else if (b.dataset.show) show = b.dataset.show;
      apply();
    });
    try { var q = new URLSearchParams(location.search);
      if (q.get("show") && groups.some(function (g) { return g.dataset.agroup === q.get("show"); })) show = q.get("show");
      sorted = q.get("sort") === "az"; } catch (e) {}
    if (show !== "all" || sorted) apply();
  }

  // Collection: filter by artist and by kind of work
  var cbar = document.querySelector("[data-cbar]");
  if (cbar) {
    var grid = document.querySelector("[data-c-grid]"), cards = $$(".work-card", grid);
    var sel = cbar.querySelector("[data-c-artist]"), out = cbar.querySelector("[data-c-count]");
    var empty = document.querySelector("[data-c-empty]"), medium = "all", avail = false, ab = cbar.querySelector("[data-c-avail]");
    function run(push) {
      var a = sel.value, n = 0;
      cards.forEach(function (c) {
        var on = (!a || c.dataset.artist === a) && (medium === "all" || c.dataset.medium === medium) && (!avail || !c.querySelector(".sold-tag"));
        c.hidden = !on; if (on) n++;
      });
      $$("[data-c-medium]", cbar).forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.cMedium === medium); });
      if (ab) ab.setAttribute("aria-pressed", avail);
      out.textContent = n + (n === 1 ? " work" : " works");
      empty.hidden = n > 0;
      if (push) try { var u = new URL(location.href); u.searchParams.delete("artist"); u.searchParams.delete("kind"); u.searchParams.delete("available");
        if (a) u.searchParams.set("artist", a); if (medium !== "all") u.searchParams.set("kind", medium); if (avail) u.searchParams.set("available", "1");
        history.replaceState(null, "", u); } catch (e) {}
    }
    sel.addEventListener("change", function () { run(true); });
    cbar.addEventListener("click", function (e) { if (e.target.closest("[data-c-avail]")) { avail = !avail; run(true); return; } var b = e.target.closest("[data-c-medium]"); if (!b) return; medium = b.dataset.cMedium; run(true); });
    document.addEventListener("click", function (e) { if (e.target.closest("[data-c-clear]")) { sel.value = ""; medium = "all"; avail = false; run(true); } });
    try { var q = new URLSearchParams(location.search);
      if (q.get("artist") && sel.querySelector('option[value="' + q.get("artist").replace(/[^a-z-]/g, "") + '"]')) sel.value = q.get("artist");
      if (q.get("kind") && cbar.querySelector('[data-c-medium="' + q.get("kind").replace(/[^a-z]/g, "") + '"]')) medium = q.get("kind");
      if (q.get("available") === "1") avail = true; } catch (e) {}
    run(false);
  }
})();

/* ---------------- artworks: click to view large and zoom ----------------
   The artwork on a work page can be opened in a full-screen viewer that loads the
   full-size .jpg master. Only the artwork on its own work page can be zoomed (click it or
   its zoom button); thumbnails elsewhere just link to that page and carry no zoom.
   Inside the viewer: click or double-tap to zoom in and out, scroll or pinch to zoom,
   drag to move around, Esc or the close button to leave. */
(function () {
  "use strict";
  var imgs = Array.prototype.slice.call(document.querySelectorAll('img.slot-img[src*="assets/img/works/"]'));
  if (!imgs.length) return;
  function master(src) { return src.replace("/thumb/", "/").replace(/\.webp(\?.*)?$/, ".jpg"); }
  var ICON = '<svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21M10.5 7.5v6M7.5 10.5h6"/></svg>';
  var box, stage, pic, cap, closeBtn, lastFocus, s = 1, tx = 0, ty = 0, bw = 0, bh = 0;
  var MAX = 4, ptrs = {}, startDist = 0, startS = 1, moved = false, down = null, lastTap = 0;

  function build() {
    box = document.createElement("div");
    box.className = "zoom"; box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-label", "Artwork, enlarged"); box.hidden = true;
    box.innerHTML = '<div class="zoom__stage"><img class="zoom__img" alt="" draggable="false"></div>' +
      '<div class="zoom__bar"><p class="zoom__cap"></p><p class="zoom__hint">Click or pinch to zoom · drag to look around</p></div>' +
      '<button type="button" class="zoom__close" aria-label="Close"><svg aria-hidden="true" width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M5 5l12 12M17 5L5 17"/></svg></button>';
    document.body.appendChild(box);
    stage = box.querySelector(".zoom__stage"); pic = box.querySelector(".zoom__img"); cap = box.querySelector(".zoom__cap"); closeBtn = box.querySelector(".zoom__close");
    closeBtn.addEventListener("click", close);
    box.addEventListener("click", function (e) { if (e.target === box || e.target.closest(".zoom__bar")) close(); });
    document.addEventListener("keydown", function (e) {
      if (box.hidden) return;
      if (e.key === "Escape") close();
      if (e.key === "Tab") { e.preventDefault(); closeBtn.focus(); }
      if (e.key === "+" || e.key === "=") zoomAt(s * 1.5, 0, 0);
      if (e.key === "-") zoomAt(s / 1.5, 0, 0);
    });
    pic.addEventListener("load", fit);
    window.addEventListener("resize", function () { if (!box.hidden) fit(); });
    stage.addEventListener("wheel", function (e) { e.preventDefault(); var p = rel(e); zoomAt(s * Math.exp(-e.deltaY * 0.0022), p.x, p.y); }, { passive: false });
    stage.addEventListener("pointerdown", function (e) {
      stage.setPointerCapture(e.pointerId); ptrs[e.pointerId] = { x: e.clientX, y: e.clientY };
      var ids = Object.keys(ptrs);
      if (ids.length === 1) { down = { x: e.clientX, y: e.clientY, tx: tx, ty: ty }; moved = false; }
      if (ids.length === 2) { startDist = dist(); startS = s; moved = true; }
    });
    stage.addEventListener("pointermove", function (e) {
      if (!ptrs[e.pointerId]) return;
      ptrs[e.pointerId] = { x: e.clientX, y: e.clientY };
      var ids = Object.keys(ptrs);
      if (ids.length === 2 && startDist) { var m = mid(); zoomAt(startS * dist() / startDist, m.x, m.y); return; }
      if (down) {
        var dx = e.clientX - down.x, dy = e.clientY - down.y;
        if (Math.abs(dx) + Math.abs(dy) > 6) moved = true;
        if (s > 1) { tx = down.tx + dx; ty = down.ty + dy; apply(); }
      }
    });
    function up(e) {
      var was = ptrs[e.pointerId]; delete ptrs[e.pointerId];
      if (Object.keys(ptrs).length < 2) startDist = 0;
      if (!was || Object.keys(ptrs).length) return;
      if (!moved) {
        var pr = pic.getBoundingClientRect(), onPic = e.clientX >= pr.left && e.clientX <= pr.right && e.clientY >= pr.top && e.clientY <= pr.bottom, now = Date.now();
        if (!onPic && s === 1) { close(); }
        else if (e.pointerType !== "mouse" && now - lastTap > 320) { lastTap = now; if (s > 1) { /* wait for a second tap */ } else { var p = rel(e); zoomAt(2.5, p.x, p.y); } }
        else { lastTap = 0; var q = rel(e); zoomAt(s > 1 ? 1 : 2.5, q.x, q.y); }
      }
      down = null;
    }
    stage.addEventListener("pointerup", up); stage.addEventListener("pointercancel", up);
  }
  function dist() { var p = Object.keys(ptrs).map(function (k) { return ptrs[k]; }); return Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) || 1; }
  function mid() { var p = Object.keys(ptrs).map(function (k) { return ptrs[k]; }); return rel({ clientX: (p[0].x + p[1].x) / 2, clientY: (p[0].y + p[1].y) / 2 }); }
  function rel(e) { var r = stage.getBoundingClientRect(); return { x: e.clientX - r.left - r.width / 2, y: e.clientY - r.top - r.height / 2 }; }
  function fit() {
    var r = stage.getBoundingClientRect(), nw = pic.naturalWidth || 1, nh = pic.naturalHeight || 1;
    var k = Math.min(r.width / nw, r.height / nh, 1.6); bw = nw * k; bh = nh * k;
    pic.style.width = bw + "px"; pic.style.height = bh + "px";
    MAX = Math.max(2.5, Math.min(5, (nw * 2.2) / bw)); s = 1; tx = ty = 0; apply();
  }
  function clamp() {
    var r = stage.getBoundingClientRect();
    var mx = Math.max(0, (bw * s - r.width) / 2), my = Math.max(0, (bh * s - r.height) / 2);
    tx = Math.max(-mx, Math.min(mx, tx)); ty = Math.max(-my, Math.min(my, ty));
  }
  function zoomAt(ns, px, py) {
    ns = Math.max(1, Math.min(MAX, ns));
    tx = px - (px - tx) * (ns / s); ty = py - (py - ty) * (ns / s); s = ns;
    if (s === 1) { tx = ty = 0; }
    apply();
  }
  function apply() { clamp(); pic.style.transform = "translate(-50%,-50%) translate(" + tx + "px," + ty + "px) scale(" + s + ")"; box.classList.toggle("is-zoomed", s > 1); }
  function open(img) {
    if (!box) build();
    lastFocus = document.activeElement;
    pic.removeAttribute("src"); pic.style.transform = "";
    pic.alt = img.alt || ""; cap.textContent = img.alt || "";
    box.hidden = false; document.documentElement.classList.add("zoom-open");
    pic.src = master(img.currentSrc || img.src);
    closeBtn.focus();
  }
  function close() {
    box.hidden = true; document.documentElement.classList.remove("zoom-open"); ptrs = {}; down = null;
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  imgs.forEach(function (img) {
    // Thumbnails link to their work page and never zoom; only the artwork on its own page does.
    if (img.closest("a")) return;
    var host = img.closest(".mat, .mat--chalk, .mat--wall") || img.closest(".slot-wrap") || img.parentNode;
    host.classList.add("zoom-host");
    img.classList.add("is-zoomable");
    img.setAttribute("tabindex", "0"); img.setAttribute("role", "button");
    img.setAttribute("aria-label", "View larger: " + (img.alt || "artwork"));
    img.addEventListener("click", function () { open(img); });
    img.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(img); } });
    var b = document.createElement("button");
    b.type = "button"; b.className = "zoom-btn"; b.innerHTML = ICON;
    b.setAttribute("aria-label", "View larger: " + (img.alt || "artwork"));
    b.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); open(img); });
    host.appendChild(b);
  });
})();

/* ---------------- hanging rows ----------------
   Works in a grid are hung the way a gallery hangs a wall: each row shares one picture
   height, the gaps between frames are all the same, and a full row runs flush from the
   left margin to the right. Widths come from each picture's proportions (--r). */
(function () {
  "use strict";
  var grids = Array.prototype.slice.call(document.querySelectorAll(".grid:not(.pc-strip)"));
  grids = grids.filter(function (g) { return g.querySelector(":scope > .work-card .slot-img, :scope > .art .slot-img"); });
  if (!grids.length || !window.ResizeObserver) return;
  function px(v) { return parseFloat(v) || 0; }
  function ratio(item) {
    var w = item.querySelector(".slot-wrap"), r = w ? px(w.style.getPropertyValue("--r")) : 0;
    if (!r) { var im = item.querySelector(".slot-img"); if (im) r = (im.naturalWidth / im.naturalHeight) || (px(im.getAttribute("width")) / px(im.getAttribute("height"))); }
    return r > 0 && isFinite(r) ? r : 1;
  }
  function chrome(item) {
    var im = item.querySelector(".slot-img"); if (!im) return 0;
    var cs = getComputedStyle(im);
    var inner = im.getBoundingClientRect().width - px(cs.paddingLeft) - px(cs.paddingRight) - px(cs.borderLeftWidth) - px(cs.borderRightWidth);
    return item.getBoundingClientRect().width - inner;
  }
  function lay(g) {
    var W = g.clientWidth - 1; if (W < 50) return;
    var cs = getComputedStyle(g), gap = px(cs.columnGap) || 24;
    var H = px(cs.getPropertyValue("--row-h")) || px(cs.getPropertyValue("--hang")) || 240;
    var lc = g.hasAttribute("data-fill-rows") ? 1.6 : 1.12; // a short grid may stretch its last row flush
    var items = Array.prototype.slice.call(g.children).filter(function (c) { return !c.hidden && c.offsetParent !== null; });
    if (!items.length) return;
    // measure each frame's own border and mat at a trial width
    items.forEach(function (it) { it.style.width = "300px"; });
    var info = items.map(function (it) { return { el: it, r: ratio(it), c: chrome(it) }; });
    function fit(row) { var R = 0, C = 0; row.forEach(function (x) { R += x.r; C += x.c; }); return (W - gap * (row.length - 1) - C) / R; }
    // choose where each row breaks so every row sits as close as it can to the target height
    var n = info.length, best = [0], from = [0];
    function width(row, h) { var t = gap * (row.length - 1); row.forEach(function (x) { t += x.r * h + x.c; }); return t; }
    for (var j = 1; j <= n; j++) {
      best[j] = Infinity;
      for (var i = j - 1; i >= 0 && j - i <= 12; i--) {
        var row = info.slice(i, j), h = fit(row), cost, last = j === n, cap = i === 0 ? H * 1.3 : H * lc;
        if (h <= 0) break;
        if (last && h > cap && lc < 1.5) cost = 0.3 * (1 - width(row, Math.min(H, cap)) / W);
        else if (h > H * 1.6 || h < H * 0.45) cost = 50;
        else cost = Math.pow(Math.log(h / H), 2);
        if (best[i] + cost < best[j]) { best[j] = best[i] + cost; from[j] = i; }
      }
    }
    var rows = [], k = n;
    while (k > 0) { var a = from[k], r = info.slice(a, k), hh = fit(r);
      rows.unshift({ items: r, h: (k === n && hh > (a === 0 ? H * 1.3 : H * lc)) ? Math.min(H, a === 0 ? H * 1.3 : H) : hh }); k = a; }
    rows.forEach(function (rw) { rw.items.forEach(function (x) { x.el.style.width = (x.r * rw.h + x.c).toFixed(2) + "px"; }); });
  }
  grids.forEach(function (g) {
    g.classList.add("jg");
    var last = 0, q = 0;
    function go() { cancelAnimationFrame(q); q = requestAnimationFrame(function () { lay(g); last = g.clientWidth; }); }
    lay(g); last = g.clientWidth;
    new ResizeObserver(function () { if (g.clientWidth !== last) go(); }).observe(g);
    new MutationObserver(go).observe(g, { attributes: true, subtree: true, attributeFilter: ["hidden"] });
  });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { grids.forEach(lay); });
})();
