(function () {
  "use strict";
  var KEY = "kc-courses-v4";
  var root = document.querySelector("[data-nb]");
  if (!root) return;
  var TOTAL = parseInt(root.getAttribute("data-total"), 10) || 0;
  var QUICK = (root.getAttribute("data-quick") || "").split(",").filter(Boolean);
  var TIER = root.getAttribute("data-tier-short") || "Community Service";
  var VERDICTS = [[0, "NOT STARTED"]];
  try { VERDICTS = JSON.parse(root.getAttribute("data-verdicts")) || VERDICTS; } catch (e) {}

  // ---- storage (works without it) ----
  var state = { done: [], days: [] };
  try {
    var raw = window.localStorage.getItem(KEY);
    if (raw) {
      var s = JSON.parse(raw);
      if (s && Array.isArray(s.done)) state.done = s.done;
      if (s && Array.isArray(s.days)) state.days = s.days;
    }
  } catch (e) {}
  function save() {
    try { window.localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
  }
  function isDone(id) { return state.done.indexOf(id) > -1; }
  function today() {
    var d = new Date();
    return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);
  }
  function touchDay() {
    var t = today();
    if (state.days.indexOf(t) < 0) state.days.push(t);
    state.days = state.days.slice(-60);
  }
  function streak() {
    var set = {}, n = 0, d = new Date();
    state.days.forEach(function (x) { set[x] = 1; });
    for (;;) {
      var k = d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);
      if (!set[k]) break;
      n++; d.setDate(d.getDate() - 1);
    }
    return n;
  }

  var $$ = function (sel, el) { return Array.prototype.slice.call((el || document).querySelectorAll(sel)); };
  var validIds = $$(".nb-check[data-lesson]").map(function (b) { return b.getAttribute("data-lesson"); });
  state.done = state.done.filter(function (id) { return validIds.indexOf(id) > -1; });

  // ---- toast ----
  var toast = document.createElement("div");
  toast.className = "nb-toast"; toast.setAttribute("role", "status");
  document.body.appendChild(toast);
  var tt;
  function say(msg) {
    toast.textContent = msg; toast.classList.add("is-on");
    clearTimeout(tt); tt = setTimeout(function () { toast.classList.remove("is-on"); }, 2600);
  }

  function setDone(id, on) {
    var i = state.done.indexOf(id);
    if (on && i < 0) state.done.push(id);
    if (!on && i > -1) state.done.splice(i, 1);
    if (on) touchDay();
    save();
  }

  var firstPaint = true;
  function render() {
    var n = state.done.length;
    var pct = TOTAL ? Math.round((n / TOTAL) * 100) : 0;

    $$(".nb-check[data-lesson]").forEach(function (b) {
      var id = b.getAttribute("data-lesson"), on = isDone(id);
      b.setAttribute("aria-pressed", on ? "true" : "false");
      b.textContent = on ? "✓" : "";
      var li = b.closest(".nb-lesson");
      if (li) li.classList.toggle("is-done", on);
    });

    var currentSet = false, nextSet = false, currentStation = null, nextLesson = null;
    $$(".nb-station").forEach(function (st) {
      var checks = $$(".nb-check[data-lesson]", st);
      var free = checks.length;
      var d = checks.filter(function (b) { return isDone(b.getAttribute("data-lesson")); }).length;
      var cnt = st.querySelector("[data-st-count]");
      if (cnt) cnt.textContent = free ? d + " / " + free + " DONE" : cnt.textContent;
      var done = free > 0 && d === free;
      st.classList.toggle("is-done", done);
      var cur = !currentSet && free > 0 && d < free;
      var nxt = !cur && currentSet && !nextSet && free > 0 && d < free;
      st.classList.toggle("is-current", cur);
      if (cur) {
        currentSet = true; currentStation = st;
        var nb = checks.filter(function (b) { return !isDone(b.getAttribute("data-lesson")); })[0];
        if (nb) nextLesson = nb.closest(".nb-lesson");
      }
      if (nxt) nextSet = true;
      var tag = st.querySelector("[data-status]");
      if (tag) {
        var num = ("0" + st.getAttribute("data-station")).slice(-2);
        var label = "ST " + num, cls = "";
        if (st.hasAttribute("data-soon")) { label = "COMING SOON"; cls = "is-soon"; }
        else if (free === 0) { label = "PRO // LOCKED"; cls = "is-pro"; }
        else if (done) { label = "CLEARED"; cls = "is-done"; }
        else if (cur) { label = "NOW PLAYING"; cls = "is-now"; }
        else if (nxt) { label = "UP NEXT"; cls = "is-next"; }
        tag.textContent = label;
        tag.className = "nb-st" + (cls ? " " + cls : "");
      }
    });
    if (firstPaint && currentStation) {
      var det = currentStation.querySelector("details");
      if (det) det.open = true;
    }

    // level pins
    var hereSet = false;
    $$("[data-level-pin]").forEach(function (pin) {
      var lv = pin.getAttribute("data-level-pin");
      var checks = $$('.nb-station[data-level="' + lv + '"] .nb-check[data-lesson]');
      var d = checks.filter(function (b) { return isDone(b.getAttribute("data-lesson")); }).length;
      var ct = pin.querySelector(".ct");
      if (ct) ct.textContent = d + "/" + checks.length;
      var done = checks.length > 0 && d === checks.length;
      pin.classList.toggle("is-done", done);
      var here = !hereSet && !done && checks.length > 0;
      pin.classList.toggle("is-here", here);
      if (here) hereSet = true;
    });

    $$("[data-progress-bar]").forEach(function (b) { b.style.width = pct + "%"; });
    $$("[data-progress-text]").forEach(function (t) { t.textContent = n + " of " + TOTAL; });
    var score = TOTAL ? Math.round((n / TOTAL) * 100) / 10 : 0;
    $$("[data-score]").forEach(function (t) { t.textContent = score.toFixed(1); });
    var verdict = VERDICTS[0][1];
    VERDICTS.forEach(function (v) { if (score >= v[0]) verdict = v[1]; });
    $$("[data-verdict]").forEach(function (t) { t.textContent = verdict; });
    $$("[data-xp]").forEach(function (t) { t.textContent = n * 10 + " XP"; });
    var sk = streak();
    $$("[data-streak]").forEach(function (t) {
      t.hidden = sk < 2;
      t.textContent = sk + "-day streak";
    });
    $$("[data-next]").forEach(function (a) {
      if (nextLesson) {
        a.href = "#" + nextLesson.id;
        a.textContent = a.getAttribute("data-label") || "Continue";
        a.setAttribute("aria-label", "Continue to lesson " + nextLesson.getAttribute("data-lesson"));
      } else {
        a.href = "#finish";
        a.textContent = "See what's next";
      }
    });
    $$("[data-next-title]").forEach(function (t) {
      var h = nextLesson && nextLesson.querySelector("h4");
      t.textContent = h ? nextLesson.getAttribute("data-lesson") + " " + h.textContent : TIER + " path complete";
    });
    var fin = n >= TOTAL && TOTAL > 0;
    $$("[data-finish-title]").forEach(function (t) {
      t.textContent = fin ? t.getAttribute("data-done") : t.getAttribute("data-todo");
    });
    var start = document.querySelector("[data-start-note]");
    if (start) start.textContent = n === 0 ? start.getAttribute("data-zero") : start.getAttribute("data-some");
    firstPaint = false;
  }

  // ---- lesson checkboxes ----
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest(".nb-check[data-lesson]");
    if (!b) return;
    var id = b.getAttribute("data-lesson"), on = !isDone(id);
    setDone(id, on);
    render();
    if (on) say(state.done.length >= TOTAL ? TIER + " path complete. +10 XP" : "Lesson " + id + " done. +10 XP");
  });

  // ---- quick win: copy ----
  function fallbackCopy(text) {
    var ta = document.createElement("textarea");
    ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select();
    var ok = false;
    try { ok = document.execCommand("copy"); } catch (e) {}
    document.body.removeChild(ta);
    return ok;
  }
  $$("[data-copy]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var src = document.querySelector(btn.getAttribute("data-copy"));
      if (!src) return;
      var text = src.textContent;
      var status = document.querySelector(btn.getAttribute("data-status"));
      function done(ok) {
        if (ok) {
          btn.textContent = "Copied";
          if (QUICK[0] && !isDone(QUICK[0])) { setDone(QUICK[0], true); render(); }
          if (status) status.textContent = "Copied. Lesson " + QUICK[0] + " checked off. Now paste it into any AI chat.";
        } else if (status) {
          status.textContent = "Copy blocked by your browser. Select the text and copy it.";
        }
        setTimeout(function () { btn.textContent = btn.getAttribute("data-label") || "Copy prompt"; }, 2200);
      }
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(fallbackCopy(text)); });
      } else {
        done(fallbackCopy(text));
      }
    });
  });
  $$("[data-win-done]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      QUICK.forEach(function (id) { setDone(id, true); });
      render();
      say("First win. " + state.done.length + " of " + TOTAL + " done.");
      var path = document.getElementById("path");
      if (path) path.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    });
  });

  // ---- jump links: open the station that holds the target ----
  function reveal(hash) {
    var el = hash && hash.length > 1 && document.getElementById(hash.slice(1));
    for (var n = el; n; n = n.parentElement) if (n.tagName === "DETAILS") n.open = true;
  }
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (a) reveal(a.getAttribute("href"));
  });
  reveal(window.location.hash);

  // ---- YouTube facades: load the player only on click ----
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a.nb-yt[data-yt]");
    if (!a) return;
    e.preventDefault();
    var id = a.getAttribute("data-yt");
    var f = document.createElement("iframe");
    f.src = "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(id) + "?autoplay=1&rel=0";
    f.title = a.getAttribute("data-title") || "YouTube video";
    f.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture";
    f.allowFullscreen = true;
    var wrap = document.createElement("div");
    wrap.className = "nb-yt";
    wrap.appendChild(f);
    a.parentNode.replaceChild(wrap, a);
  });

  // ---- waitlist form (same endpoint as v3) ----
  $$(".nb-form").forEach(function (f) {
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      var btn = f.querySelector("button"), st = f.querySelector(".nb-status");
      btn.disabled = true; if (st) st.textContent = "Sending...";
      fetch(f.action, { method: "POST", body: new FormData(f), headers: { Accept: "application/json" }, redirect: "manual" })
        .then(function (r) {
          if (!r.ok && r.type !== "opaqueredirect") throw new Error("not accepted");
          if (st) st.textContent = "You're on the list.";
          // its own event, so signups are not mixed into brand inquiry leads
          var data = new FormData(f);
          if (window.KC) window.KC.track({ ga: "waitlist_signup", meta: "WaitlistSignup" }, { list: data.get("inquiry_type") });
          fetch("/api/lead-notify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              email: data.get("email"),
              inquiry_type: data.get("inquiry_type"), source: window.location.pathname,
              utm_source: data.get("utm_source"), utm_medium: data.get("utm_medium"),
              utm_campaign: data.get("utm_campaign"), utm_content: data.get("utm_content")
            }),
            keepalive: true
          }).catch(function () {});
          f.reset();
        })
        .catch(function () { if (st) st.textContent = "That didn't send. Try again, or use the waitlist page."; })
        .then(function () { btn.disabled = false; });
    });
  });

  // ---- mobile sticky bar: show once the quick win is off screen ----
  var bar = document.querySelector(".nb-sticky");
  if (bar && window.IntersectionObserver) {
    var seen = [];
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (x) {
        var i = seen.indexOf(x.target);
        if (x.isIntersecting && i < 0) seen.push(x.target);
        if (!x.isIntersecting && i > -1) seen.splice(i, 1);
      });
      bar.classList.toggle("is-on", !seen.length);
    });
    ["#quick-win", "#finish", "footer"].forEach(function (s) {
      var el = document.querySelector(s);
      if (el) io.observe(el);
    });
  }

  render();
})();
