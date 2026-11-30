/* Compositing Engine — site interactions */
(function () {
  "use strict";
  document.documentElement.classList.add("js");
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Header border on scroll */
  var header = document.querySelector("[data-header]");
  function onScroll() { if (header) header.classList.toggle("is-scrolled", window.scrollY > 8); }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* Mobile menu */
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("site-nav");
  function setMenu(open) {
    if (!toggle || !nav) return;
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    nav.classList.toggle("open", open);
    document.body.classList.toggle("menu-open", open);
  }
  if (toggle) {
    toggle.addEventListener("click", function () { setMenu(toggle.getAttribute("aria-expanded") !== "true"); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") setMenu(false); });
    window.addEventListener("resize", function () { if (window.innerWidth > 991) setMenu(false); });
  }

  /* Images: if a remote image fails, keep the layered placeholder visible */
  document.querySelectorAll(".media img, .avatar img, .logo-cell img").forEach(function (img) {
    function fail() {
      var box = img.closest(".media, .avatar, .logo-cell");
      if (box) box.classList.add("img-failed");
      if (img.closest(".avatar")) { img.remove(); }
      else if (img.closest(".logo-cell")) { img.closest(".logo-cell").style.display = "none"; }
    }
    if (img.complete && img.naturalWidth === 0) fail();
    else img.addEventListener("error", fail);
  });

  /* Scroll reveal */
  var reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !reduceMotion) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add("in"); });
  }

  /* Count-up stats */
  var counters = document.querySelectorAll("[data-count]");
  function runCount(el) {
    var target = parseFloat(el.getAttribute("data-count"));
    var decimals = (el.getAttribute("data-count").split(".")[1] || "").length;
    if (reduceMotion) { el.textContent = target.toFixed(decimals); return; }
    var start = null, dur = 1200;
    function tick(t) {
      if (!start) start = t;
      var p = Math.min((t - start) / dur, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = (target * eased).toFixed(decimals);
      if (p < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }
  if ("IntersectionObserver" in window) {
    var co = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { runCount(en.target); co.unobserve(en.target); } });
    }, { threshold: 0.6 });
    counters.forEach(function (el) { co.observe(el); });
  } else { counters.forEach(runCount); }

  /* Portfolio filter */
  var filterBtns = document.querySelectorAll(".filter-btn");
  var items = document.querySelectorAll(".work-item");
  var empty = document.querySelector("[data-empty]");
  filterBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var f = btn.getAttribute("data-filter");
      filterBtns.forEach(function (b) { b.setAttribute("aria-pressed", String(b === btn)); });
      var shown = 0;
      items.forEach(function (it) {
        var match = f === "all" || it.getAttribute("data-cat") === f;
        it.hidden = !match;
        if (match) shown++;
      });
      if (empty) empty.hidden = shown !== 0;
      var live = document.querySelector("[data-filter-status]");
      if (live) live.textContent = "Showing " + shown + " project" + (shown === 1 ? "" : "s");
    });
  });

  /* FAQ: keep one open at a time */
  document.querySelectorAll(".faq").forEach(function (group) {
    var all = group.querySelectorAll("details");
    all.forEach(function (d) {
      d.addEventListener("toggle", function () {
        if (d.open) all.forEach(function (o) { if (o !== d) o.open = false; });
      });
    });
  });

  /* Contact form: validate, then email it via Web3Forms (set access_key in contact.html) */
  var form = document.querySelector("[data-contact-form]");
  if (form) {
    var status = form.querySelector(".form-status");
    var rules = {
      name: function (v) { return v.trim().length >= 2 || "Enter your name."; },
      email: function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) || "Enter an email like name@example.com."; },
      service: function (v) { return v !== "" || "Choose the service you need."; },
      message: function (v) { return v.trim().length >= 10 || "Tell us a bit more — at least 10 characters."; }
    };
    function check(input) {
      var rule = rules[input.name];
      if (!rule) return true;
      var res = rule(input.value);
      var field = input.closest(".field");
      var err = field.querySelector(".field-error");
      if (res === true) { field.classList.remove("has-error"); input.removeAttribute("aria-invalid"); return true; }
      field.classList.add("has-error"); input.setAttribute("aria-invalid", "true"); err.textContent = res; return false;
    }
    form.querySelectorAll(".input").forEach(function (inp) {
      inp.addEventListener("blur", function () { if (inp.value) check(inp); });
      inp.addEventListener("input", function () { if (inp.closest(".field").classList.contains("has-error")) check(inp); });
    });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var ok = true, firstBad = null;
      form.querySelectorAll(".input").forEach(function (inp) {
        if (!check(inp)) { ok = false; if (!firstBad) firstBad = inp; }
      });
      if (!ok) { firstBad.focus(); return; }
      var d = new FormData(form);
      if (d.get("botcheck")) return; // spam bot filled the hidden field
      var btn = form.querySelector('button[type="submit"]');
      var btnHTML = btn.innerHTML;
      function show(msg, isError) {
        status.textContent = msg;
        status.style.background = isError ? "#fdecea" : "";
        status.style.color = isError ? "#b42318" : "";
        status.classList.add("show");
      }
      d.set("subject", "New website enquiry: " + d.get("service") + " from " + d.get("name"));
      d.set("from_name", "Compositing Engine website");
      d.set("replyto", d.get("email"));
      btn.disabled = true;
      btn.innerHTML = "Sending…";
      status.classList.remove("show");
      fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: { "Accept": "application/json" },
        body: d
      })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok && j.success !== false, j: j }; }); })
        .then(function (res) {
          if (!res.ok) throw new Error((res.j && res.j.message) || "send failed");
          show("Thanks " + d.get("name") + "! Your message has been sent. We'll reply within one business day.");
          form.reset();
        })
        .catch(function () {
          show("Sorry, your message couldn't be sent. Please try again, or email us directly at contact@compositingengine.online.", true);
        })
        .then(function () { btn.disabled = false; btn.innerHTML = btnHTML; });
    });
  }

  /* Pre-select service from ?service= in the URL */
  var params = new URLSearchParams(window.location.search);
  var svc = params.get("service");
  var sel = document.querySelector("select[name=service]");
  if (svc && sel) { Array.prototype.forEach.call(sel.options, function (o) { if (o.value === svc) sel.value = svc; }); }

  /* Footer year */
  document.querySelectorAll("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });
})();
