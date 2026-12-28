// Builds /courses, the free resource pages and the two waitlist pages from tools/courses/catalog.json.
//
//   node tools/courses/build.mjs                          rebuild the pages
//   node tools/courses/build.mjs --import "<pack folder>" take a new pack from Shawn, then rebuild
//
// This repo is PUBLIC. --import keeps only what the page shows: no Pro file names, paths or Pro video IDs,
// and only the free prompt and pipeline files. Never copy the full catalog.json or a pro/ folder in here.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, rmSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..", "..");
const CATALOG = join(HERE, "catalog.json");
const FREE = join(HERE, "free");
const OUT_FREE = join(ROOT, "courses", "free");

const NOINDEX = true; // set to false, and add the pages to sitemap.xml, when Shawn approves the launch
const CSS_V = 4;
const SHOW_AD_SLOTS = false; // AdSense is off until Shawn says yes; the slots stay in the page, hidden
const EMAIL = "Shawn@getkhuncamp.com";

const slug = (path) => path.split("/").pop().replace(/\.md$/, "");
const write = (path, text) => writeFileSync(path, text.replace(/\r\n/g, "\n"));

// ---------- import a pack, keeping only public data ----------
function importPack(pack) {
  const full = JSON.parse(readFileSync(join(pack, "catalog.json"), "utf8"));
  const used = new Set(full.flagship.videoIds || []);
  const modules = full.modules.map((m) => ({
    number: m.number,
    title: m.title,
    blurb: m.blurb,
    lessons: m.lessons.map((l) => {
      if (l.tier === "pro") return { id: l.id, tier: "pro", title: l.title, outcome: l.outcome, teaser: l.teaser };
      (l.videoIds || []).forEach((id) => used.add(id));
      return { id: l.id, tier: "free", title: l.title, outcome: l.outcome, videoIds: l.videoIds || [], videoStatus: l.videoStatus, resources: l.resources || [] };
    }),
  }));
  const videos = Object.fromEntries(Object.entries(full.videos).filter(([id]) => used.has(id)));
  const out = { version: full.version, title: full.title, tiers: full.tiers, flagship: full.flagship, videos, modules };
  write(CATALOG, JSON.stringify(out, null, 2) + "\n");

  rmSync(FREE, { recursive: true, force: true });
  mkdirSync(FREE, { recursive: true });
  for (const dir of ["prompts/free", "pipelines/free"]) {
    for (const f of readdirSync(join(pack, dir)).filter((f) => f.endsWith(".md"))) {
      write(join(FREE, f), readFileSync(join(pack, dir, f), "utf8"));
    }
  }
}

// ---------- video gate ----------
// Scheduled releases are members-only until their public time, so check signed out before embedding.
// YouTube sometimes bot-checks build servers; only a clear members-only or private answer holds a video back.
async function stillLocked(id) {
  try {
    const res = await fetch("https://www.youtube.com/watch?v=" + id + "&hl=en", {
      headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)", "Accept-Language": "en-US" },
      signal: AbortSignal.timeout(20000),
    });
    const m = (await res.text()).match(/"playabilityStatus":\{"status":"([A-Z_]+)"(?:,"reason":"((?:[^"\\]|\\.)*)")?/);
    return !!m && m[1] !== "OK" && /members-only|join this channel|private/i.test(m[2] || "");
  } catch {
    return false;
  }
}

async function embeddableIds(catalog) {
  const ok = new Set();
  for (const [id, v] of Object.entries(catalog.videos)) {
    if (v.status === "live") ok.add(id);
    else if (v.status === "scheduled" && Date.parse(v.availableFrom) <= Date.now()) {
      if (await stillLocked(id)) console.warn("held back, still members-only or private:", id);
      else ok.add(id);
    }
  }
  return ok;
}

// ---------- shared page chrome ----------
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const icon = {
  youtube: '<rect width="32" height="32" rx="7" fill="#FF0000"/><path d="M13 11.5 21.5 16 13 20.5Z" fill="#fff"/>',
  tiktok: '<rect width="32" height="32" rx="7" fill="#000"/><path d="M20 11.8a5 5 0 0 1-2.9-1v6.5a5.3 5.3 0 1 1-4.4-5.2v2.6a2.7 2.7 0 1 0 1.9 2.6V5.6h2.5a5 5 0 0 0 2.9 4.4Z" fill="#fff"/>',
  facebook: '<rect width="32" height="32" rx="7" fill="#1877F2"/><path d="M18.5 11h2V7.5h-2.3c-2.6 0-4.2 1.6-4.2 4.3V14H11v3.5h2.9V25h3.6v-7.5h2.9l.5-3.5h-3.4v-2c0-.7.2-1 .9-1z" fill="#fff"/>',
  linkedin: '<rect width="32" height="32" rx="7" fill="#0A66C2"/><path d="M9.5 13h3.2v10H9.5zM11.1 8.3a1.85 1.85 0 1 1 0 3.7 1.85 1.85 0 0 1 0-3.7zM15 13h3.1v1.4h.04c.43-.8 1.5-1.7 3.1-1.7 3.3 0 3.9 2.2 3.9 5V23h-3.2v-4.7c0-1.1 0-2.6-1.6-2.6-1.6 0-1.8 1.2-1.8 2.5V23H15Z" fill="#fff"/>',
};
const social = [
  ["YouTube", "https://www.youtube.com/@KhunShawn", icon.youtube],
  ["TikTok", "https://www.tiktok.com/@khunshawn1", icon.tiktok],
  ["Facebook", "https://www.facebook.com/KhunShawnReacts", icon.facebook],
  ["LinkedIn", "https://www.linkedin.com/in/shawn-arrington-/", icon.linkedin],
].map(([name, url, svg]) => `<a href="${url}" aria-label="${name}" target="_blank" rel="noopener"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">${svg}</svg></a>`).join("\n            ");

const links = [["brands", "Brands"], ["events", "Events"], ["books", "Books"], ["courses", "Courses"], ["founder", "About"]];
const li = (list) => list.map(([h, t]) => `<li><a href="/${h}">${t}</a></li>`).join("");

function page({ path, title, description, main, scripts = "" }) {
  return `<!doctype html>
<!-- Built by tools/courses/build.mjs. Edit the builder or the catalog, not this file. -->
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
${NOINDEX ? '  <meta name="robots" content="noindex" />\n' : ""}  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}" />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="KhunShawn" />
  <meta property="og:url" content="https://khuncamp.com/${path}" />
  <link rel="canonical" href="https://khuncamp.com/${path}">
  <meta property="og:title" content="${esc(title)}" />
  <meta property="og:description" content="${esc(description)}" />
  <meta property="og:image" content="https://khuncamp.com/images/og-khunshawn.png" />
  <link rel="preconnect" href="https://api.fontshare.com">
  <link href="https://api.fontshare.com/v2/css?f[]=satoshi@400,500,700,900&display=swap" rel="stylesheet">
  <link rel="preload" as="font" type="font/woff2" href="/fonts/chakra-petch-700.woff2" crossorigin>
  <link rel="stylesheet" href="/css/style.css?v=194">
  <link rel="stylesheet" href="/css/courses.css?v=${CSS_V}">
  <link rel="icon" type="image/x-icon" href="/favicon.ico?v=3">
  <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png?v=3">
  <link rel="apple-touch-icon" href="/apple-touch-icon.png?v=3">
</head>
<body class="theme-dark-warm">

  <header class="nav nav--overlay">
    <div class="nav-inner">
      <a href="/" class="brand"><span class="brand-name">KHUN<b>SHAWN</b></span></a>
      <ul class="nav-links nav-desktop">${li(links)}<li><a href="/brands?src=nav#inquire" class="btn btn-primary">Work with me</a></li></ul>
      <button id="nav-toggle" class="nav-toggle" type="button" aria-expanded="false" aria-controls="nav-mobile-menu" aria-label="Toggle menu">
        <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 6h18M3 12h18M3 18h18" stroke-linecap="round" /></svg>
      </button>
    </div>
    <div id="nav-mobile-menu" class="nav-mobile">
      <ul>${li(links)}</ul>
      <a href="/brands?src=nav#inquire" class="btn btn-primary">Work with me</a>
    </div>
  </header>

  <main>
${main}
  </main>

  <footer class="footer theme-dark-warm">
    <div class="wrap">
      <div class="footer-editorial">
        <div>
          <div class="footer-mark"><span>KHUN<b>SHAWN</b></span></div>
          <p class="footer-statement">Gamer. Nomad. Event filmmaker. <span class="text-gold">Author.</span></p>
          <div class="footer-social-plain">
            ${social}
          </div>
        </div>
        <div class="footer-editorial-right">
          <div>
            <p class="eyebrow" style="margin:0;">Navigate</p>
            <ul>${li([["brands", "Brands"], ["events", "Events"], ["books", "Books"], ["founder", "About"], ["offer", "Content service"], ["proof", "Proof"], ["blog", "Blog"], ["press", "Press kit"], ["contact", "Contact"]])}</ul>
          </div>
          <div>
            <p class="eyebrow" style="margin:0;">Contact</p>
            <ul>
              <li><a href="mailto:${EMAIL}">${EMAIL}</a></li>
              <li><a href="https://www.youtube.com/@KhunShawn" target="_blank" rel="noopener">KhunShawn on YouTube</a></li>
              <li>Southeast Asia</li>
              <li class="footer-editorial-legal"><a href="/terms">Terms</a> <a href="/privacy">Privacy</a></li>
            </ul>
          </div>
        </div>
      </div>
      <div class="footer-bottom-simple">© 2026 KhunShawn (Rashaan Arrington). All rights reserved.</div>
    </div>
  </footer>

  <script src="https://cdn.jsdelivr.net/npm/lenis@1/dist/lenis.min.js"></script>
  <script src="/js/nav.js?v=17"></script>
  <script src="/js/tracking.js?v=5"></script>
${scripts}  <script src="/js/main.js?v=22"></script>
</body>
</html>
`;
}

// ---------- email capture (no payment, checkout or account) ----------
const PRO = { type: "pro-waitlist", subject: "Pro waitlist signup", button: "Join the Pro waitlist" };
const COURSE = { type: "course-waitlist", subject: "Course waitlist signup", button: "Join the waitlist" };

const emailForm = ({ type, subject, button }) => `<form class="cr-form" action="https://formspree.io/f/xbgrqqbr" method="POST">
        <input type="text" name="_gotcha" tabindex="-1" autocomplete="off" class="cr-hp" aria-hidden="true">
        <input type="hidden" name="_subject" value="${subject}">
        <input type="hidden" name="inquiry_type" value="${type}">
        <label class="cr-sr" for="e-${type}">Email address</label>
        <div class="cr-row">
          <input type="email" id="e-${type}" name="email" placeholder="you@email.com" required autocomplete="email">
          <button type="submit" class="cr-btn${type === PRO.type ? " is-pro" : ""}">${button}</button>
        </div>
        <p class="cr-status" role="status"></p>
      </form>`;

const formScript = `  <!-- Must stay above main.js: it handles the submit here, so visitors are not sent to the inquiry thank-you page. -->
  <script>
    [].forEach.call(document.querySelectorAll(".cr-form"), function (f) {
      f.addEventListener("submit", function (e) {
        e.preventDefault();
        var btn = f.querySelector("button");
        var status = f.querySelector(".cr-status");
        var data = new FormData(f);
        btn.disabled = true;
        status.textContent = "Sending...";
        fetch(f.action, { method: "POST", body: data, headers: { Accept: "application/json" }, redirect: "manual" })
          .then(function (r) {
            if (!r.ok && r.type !== "opaqueredirect") throw new Error("not accepted");
            status.textContent = "You're on the list.";
            // its own event, so signups are not mixed into brand inquiry leads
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
            btn.disabled = false;
          })
          .catch(function () {
            btn.disabled = false;
            status.textContent = "That did not send. Please try again, or email ${EMAIL}.";
          });
      });
    });
  </script>
`;

// Sticky signup bar: shown once the hero is gone, hidden while a signup form or the footer is on screen.
const stickyScript = `  <script>
    (function () {
      var bar = document.querySelector(".cr-sticky");
      if (!bar || !window.IntersectionObserver) return;
      var seen = [];
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (x) {
          var i = seen.indexOf(x.target);
          if (x.isIntersecting && i < 0) seen.push(x.target);
          if (!x.isIntersecting && i > -1) seen.splice(i, 1);
        });
        bar.classList.toggle("is-on", !seen.length);
      });
      [".cr-hero", ".cr-capture", ".footer"].forEach(function (s) {
        var el = document.querySelector(s);
        if (el) io.observe(el);
      });
    })();
  </script>
`;

// ---------- /courses ----------
function subscriberProof() {
  try {
    const n = JSON.parse(readFileSync(join(ROOT, "data", "stats.json"), "utf8")).channels.khunshawn.subscribers_total;
    return n >= 10000 ? [`${Math.floor(n / 10000) * 10}K+`, "subscribers"] : null;
  } catch {
    return null;
  }
}

function coursesPage(catalog, ok) {
  const proHref = catalog.tiers.pro.href;
  const freeHref = (r) => {
    if (!/^(prompts|pipelines)\/free\//.test(r.path) || !existsSync(join(FREE, r.path.split("/").pop()))) throw new Error("not a free file: " + r.path);
    return "/courses/free/" + slug(r.path);
  };
  const resources = (list) => (list.length ? `<ul class="cr-res">${list.map((r) => `<li><a href="${freeHref(r)}">${esc(r.label)}</a></li>`).join("")}</ul>` : "");
  const frame = (id, title) => `<div class="cr-player"><iframe src="https://www.youtube-nocookie.com/embed/${id}" title="${esc(title)}" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></div>`;
  const ad = (label) => `<div class="cr-ad" aria-label="Advertisement slot"${SHOW_AD_SLOTS ? "" : " hidden"}>${label}</div>`;

  const lessons = catalog.modules.flatMap((m) => m.lessons);
  const pro = lessons.filter((l) => l.tier === "pro").length;
  const free = lessons.length - pro;
  const freeFiles = readdirSync(FREE).filter((f) => f.endsWith(".md")).length;
  const f = catalog.flagship;
  const starter = f.resources?.[0] ? freeHref(f.resources[0]) : "#curriculum";
  const fid = (f.videoIds || []).find((id) => ok.has(id));

  const lesson = (l) => {
    if (l.tier === "pro") {
      if (l.videoIds || l.resources) throw new Error("Pro lesson " + l.id + " carries private data; re-run with --import");
      return `<article class="cr-lesson is-pro">
              <p class="cr-kick">&#128274; Pro &middot; Lesson ${esc(l.id)}</p>
              <h3>${esc(l.title)}</h3>
              <p class="cr-teaser">${esc(l.outcome)} ${esc(l.teaser)}</p>
              <a class="cr-link" href="${proHref}">Get Pro &rarr;</a>
            </article>`;
    }
    const ids = l.videoIds.filter((id) => ok.has(id));
    const waiting = l.videoIds.length - ids.length;
    const note = !ids.length
      ? l.videoStatus === "flagship chapter" ? "Covered in the flagship lesson" : "Video coming soon"
      : waiting ? `+${waiting} more video${waiting > 1 ? "s" : ""} coming soon` : "";
    return `<article class="cr-lesson">
              <p class="cr-kick">Free &middot; Lesson ${esc(l.id)}</p>
              <h3>${esc(l.title)}</h3>
              <p>${esc(l.outcome)}</p>
              ${ids.map((id) => frame(id, catalog.videos[id].title)).join("\n              ")}
              ${note ? `<p class="cr-soon">${note}</p>` : ""}
              ${resources(l.resources)}
            </article>`;
  };

  const modules = catalog.modules.map((m, i) => {
    const p = m.lessons.filter((l) => l.tier === "pro").length;
    const fr = m.lessons.length - p;
    const count = [fr ? `${fr} free lesson${fr > 1 ? "s" : ""}` : "", p ? `${p} Pro` : ""].filter(Boolean).join(" &middot; ");
    return `
        <details class="cr-module" id="module-${m.number}"${i === 0 ? " open" : ""}>
          <summary><span class="cr-num">${m.number}</span><span><b>${esc(m.title)}</b><small>${count}</small></span></summary>
          <div class="cr-body">
            <p class="cr-blurb">${esc(m.blurb)}</p>
            ${m.lessons.map(lesson).join("\n            ")}
          </div>
        </details>${i === 4 ? "\n        " + ad("Ad placeholder: in feed") : ""}`;
  }).join("");

  const proof = [subscriberProof(), [catalog.modules.length, "modules"], [free, "free lessons"], [freeFiles, "copy-ready files"]].filter(Boolean);
  const chapters = `<ul class="cr-chapters">${f.chapters.map((c) => `<li><span>${esc(c.t)}</span>${esc(c.label)}</li>`).join("")}</ul>`;
  const faq = [
    ["Is the free part really free?", "Yes. The free lessons, prompts and checklists open without an account, an email or a card."],
    ["When does Pro open, and what will it cost?", "There is no date or price yet. Join the Pro waitlist and you will hear first."],
    ["Are all the lesson videos up?", "Not yet. They are added as they are recorded, and most free lessons without a video already have a prompt or checklist you can use today."],
    ["Can you set this up for me?", `Yes. Khun Camp sets up AI content teams for creators and small businesses, async and by email. <a href="mailto:${EMAIL}?subject=AI%20Automation%20Setup%20Inquiry">Email us</a>.`],
  ];
  const tools = [
    ["Wispr Flow", "Voice-to-prompt dictation", "https://wisprflow.ai/"],
    ["Claude / Claude Code", "AI agent builder", "https://claude.ai/"],
    ["T3 Code", "Free open-source multi-agent harness", "https://github.com/pingdotgg/t3code"],
    ["OBS Studio", "Free screen and multi-track audio capture", "https://obsproject.com/"],
    ["FFmpeg + NVENC", "Free 4K60 rendering", "https://ffmpeg.org/"],
    ["faster-whisper", "Local word-timestamp transcription", "https://github.com/SYSTRAN/faster-whisper"],
  ];

  const main = `    <div class="cr cr-land">
      <header class="cr-hero">
        <p class="cr-kick">${esc(catalog.title)}</p>
        <h1>Build an AI team for your videos</h1>
        <p class="cr-lede">${free} free lessons, from your first prompt to a full video pipeline. You approve every step.</p>
        <div class="cr-actions">
          <a class="cr-btn" href="${starter}">Get the free starter prompt</a>
          <a class="cr-btn is-outline" href="#curriculum">See all ${lessons.length} lessons</a>
        </div>
        <p class="cr-fine">Free lessons need no account or email.</p>
      </header>

      <ul class="cr-proof">${proof.map(([n, t]) => `<li><b>${n}</b>${t}</li>`).join("")}</ul>

      ${ad("Ad placeholder: top")}

      <section class="cr-sec" id="flagship" aria-labelledby="h-flagship">
        <p class="cr-kick">Flagship lesson &middot; ${esc(f.duration)} &middot; ${fid ? "Free" : "Video coming soon on " + esc(f.channel)}</p>
        <h2 id="h-flagship">${esc(f.title)}</h2>
        <p>${esc(f.outcome)}</p>
        ${fid ? frame(fid, f.title) : ""}
        ${chapters}
        <div class="cr-actions">
          <a class="cr-btn" href="${starter}">Start with the first prompt</a>
          ${fid ? "" : '<a class="cr-btn is-outline" href="/build">Tell me when the video is up</a>'}
        </div>
        ${resources(f.resources || [])}
      </section>

      <section class="cr-sec" id="curriculum" aria-labelledby="h-curriculum">
        <p class="cr-kick">The curriculum</p>
        <h2 id="h-curriculum">${catalog.modules.length} modules, ${lessons.length} lessons</h2>
        <p class="cr-blurb">${free} free and ${pro} Pro. Open a module to see its lessons.</p>${modules}
      </section>

      <section class="cr-capture" aria-labelledby="h-capture">
        <h2 id="h-capture">Want the full pipelines?</h2>
        <p>Pro is not open yet. Leave your email and hear about it first. No payment.</p>
        ${emailForm(PRO)}
        <p class="cr-fine">Used only for course updates. <a href="/privacy">Privacy</a></p>
      </section>

      <section class="cr-sec cr-two" aria-label="Free and Pro">
        <div class="cr-card">
          <h3>Free</h3>
          <ul><li>Concepts and rules</li><li>Starter prompts</li><li>Short checklists</li><li>AI video case studies</li></ul>
          <a class="cr-link" href="#curriculum">Start learning &rarr;</a>
        </div>
        <div class="cr-card is-pro">
          <h3>Pro</h3>
          <ul><li>Full step-by-step pipelines</li><li>Full prompt library</li><li>Agent crew role files</li><li>Templates and scripts</li></ul>
          <a class="cr-link" href="${proHref}">Get Pro &rarr;</a>
        </div>
      </section>

      <section class="cr-sec" aria-labelledby="h-faq">
        <h2 id="h-faq">Questions</h2>
        ${faq.map(([q, a]) => `<details class="cr-faq"><summary>${q}</summary><p>${a}</p></details>`).join("\n        ")}
      </section>

      <section class="cr-sec cr-two" aria-label="Setup service and tools">
        <div class="cr-card">
          <p class="cr-kick">Done-For-You</p>
          <h3>Want us to build yours?</h3>
          <p>Khun Camp sets up AI content teams for creators and small businesses. Async, email only.</p>
          <a class="cr-btn" href="mailto:${EMAIL}?subject=AI%20Automation%20Setup%20Inquiry">Email us</a>
        </div>
        <div class="cr-card">
          <p class="cr-kick">Core stack</p>
          <h3>Tools shown in lessons</h3>
          <ul class="cr-tools">${tools.map(([n, d, u]) => `<li><a href="${u}" target="_blank" rel="noopener">${n}</a>${d}</li>`).join("")}</ul>
          <p class="cr-fine">Some tool links on this site may be affiliate links at no extra cost to you. Free lessons stay free.</p>
        </div>
      </section>

      ${ad("Ad placeholder: bottom")}
    </div>
    <div class="cr-sticky">
      <a class="cr-btn is-outline" href="${starter}">Free prompt</a>
      <a class="cr-btn" href="${proHref}">Join Pro waitlist</a>
    </div>`;

  return { free, pro, html: page({
    path: "courses",
    title: "AI Automations Courses | Khun Camp",
    description: "Learn how one creator runs a multi-agent AI content pipeline, from your first prompt to a full video factory. Free lessons, plus a Pro library of the full pipelines.",
    main,
    scripts: formScript + stickyScript,
  }) };
}

// ---------- waitlist pages ----------
function waitlistPage({ path, kicker, heading, lede, list, title }) {
  const main = `    <div class="cr cr-narrow">
      <p class="cr-kick">${kicker}</p>
      <h1>${heading}</h1>
      <p class="cr-lede">${lede}</p>
      ${emailForm(list)}
      <p class="cr-note">We only use your email for course updates. Ask any time and we will remove it. <a href="/privacy">Privacy</a></p>
      <p class="cr-note"><a href="/courses">&larr; Back to courses</a></p>
    </div>`;
  return page({ path, title, description: lede, main, scripts: formScript });
}

// ---------- free resource pages (a small markdown subset: what the pack uses) ----------
const inline = (s) => esc(s).replace(/`([^`]+)`/g, "<code>$1</code>").replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");

function markdown(src) {
  const lines = src.replace(/<!--[\s\S]*?-->/g, "").replace(/\r\n/g, "\n").split("\n");
  const out = [];
  let para = [], list = null;
  const flushPara = () => { if (para.length) out.push(`<p>${inline(para.join(" "))}</p>`); para = []; };
  const flushList = () => { if (list) out.push(`<${list.tag}${list.start > 1 ? ` start="${list.start}"` : ""}>${list.items.map((t) => `<li>${inline(t)}</li>`).join("")}</${list.tag}>`); list = null; };
  const flush = () => { flushPara(); flushList(); };
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    let m;
    if (line.startsWith("```")) {
      flush();
      const code = [];
      while (++i < lines.length && !lines[i].startsWith("```")) code.push(lines[i]);
      out.push(`<div class="cr-code"><button type="button">Copy</button><pre><code>${esc(code.join("\n"))}</code></pre></div>`);
    } else if (line.trim().startsWith("|")) {
      flush();
      const rows = [];
      for (; i < lines.length && lines[i].trim().startsWith("|"); i++) rows.push(lines[i].trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim()));
      i--;
      const [head, , ...body] = rows;
      out.push(`<div class="cr-table"><table><thead><tr>${head.map((c) => `<th>${inline(c)}</th>`).join("")}</tr></thead><tbody>${body.map((r) => `<tr>${r.map((c) => `<td>${inline(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`);
    } else if ((m = line.match(/^(#{1,3})\s+(.*)/))) {
      flush();
      out.push(`<h${m[1].length}>${inline(m[2])}</h${m[1].length}>`);
    } else if ((m = line.match(/^(?:(\d+)\.|-)\s+(.*)/))) {
      flushPara();
      const tag = m[1] ? "ol" : "ul";
      if (!list || list.tag !== tag) { flushList(); list = { tag, start: Number(m[1] || 1), items: [] }; }
      list.items.push(m[2]);
    } else if (!line.trim()) {
      flush();
    } else if (list && /^\s+/.test(line)) {
      list.items[list.items.length - 1] += " " + line.trim();
    } else {
      flushList();
      para.push(line.trim());
    }
  }
  flush();
  return out.join("\n      ");
}

const copyScript = `  <script>
    [].forEach.call(document.querySelectorAll(".cr-code button"), function (b) {
      b.addEventListener("click", function () {
        navigator.clipboard.writeText(b.parentNode.querySelector("code").textContent).then(function () {
          b.textContent = "Copied";
          setTimeout(function () { b.textContent = "Copy"; }, 1500);
        });
      });
    });
  </script>
`;

function resourcePage(file) {
  const src = readFileSync(join(FREE, file), "utf8");
  const name = slug(file);
  const heading = (src.match(/^#\s+(.*)$/m) || [, name])[1].trim();
  const main = `    <div class="cr cr-narrow cr-doc">
      <p class="cr-kick">Free resource</p>
      ${markdown(src)}
      <p class="cr-note"><a href="/courses">&larr; Back to courses</a></p>
    </div>`;
  return page({ path: "courses/free/" + name, title: heading + " | Khun Camp", description: "Free resource from the Khun Camp AI Automations course: " + heading + ".", main, scripts: copyScript });
}

// ---------- run ----------
const at = process.argv.indexOf("--import");
if (at > -1) importPack(process.argv[at + 1]);

const catalog = JSON.parse(readFileSync(CATALOG, "utf8"));
const ok = await embeddableIds(catalog);
const courses = coursesPage(catalog, ok);
write(join(ROOT, "courses.html"), courses.html);

write(join(ROOT, "build.html"), waitlistPage({
  path: "build", title: "Join the Waitlist | Khun Camp", kicker: "Free courses", heading: "Join the waitlist",
  lede: "Leave your email to hear when new lessons are up.", list: COURSE,
}));
write(join(ROOT, "pro-waitlist.html"), waitlistPage({
  path: "pro-waitlist", title: "Pro Waitlist | Khun Camp", kicker: "Pro", heading: "Join the Pro waitlist",
  lede: "Leave your email to hear when Pro opens. No payment and no account.", list: PRO,
}));

rmSync(OUT_FREE, { recursive: true, force: true });
mkdirSync(OUT_FREE, { recursive: true });
const files = readdirSync(FREE).filter((f) => f.endsWith(".md")).sort();
for (const f of files) write(join(OUT_FREE, slug(f) + ".html"), resourcePage(f));

console.log(`lessons: ${courses.free} free, ${courses.pro} Pro | videos embeddable: ${ok.size} of ${Object.keys(catalog.videos).length} | free pages: ${files.length}`);
