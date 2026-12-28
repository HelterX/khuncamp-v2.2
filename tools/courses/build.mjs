// Builds /courses, /pro, /affiliates, the free resource pages and the course waitlist page from tools/courses/catalog.json.
//
//   node tools/courses/build.mjs                          rebuild the pages
//   node tools/courses/build.mjs --import "<pack folder>" take a new pack from Shawn, then rebuild
//
// This repo is PUBLIC. --import keeps only what the page shows: no Pro file names, paths or Pro video IDs (Gumroad delivers the Pro files),
// and only the free prompt and pipeline files. Never copy the full catalog.json or a pro/ folder in here.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, rmSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { renderCourses } from "./courses-page.mjs";
import { renderPro } from "./pro-page.mjs";
import { renderAffiliates, renderKit } from "./affiliates-page.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..", "..");
const CATALOG = join(HERE, "catalog.json");
const FREE = join(HERE, "free");
const OUT_FREE = join(ROOT, "courses", "free");
const KIT = join(ROOT, "affiliates", "kit"); // promo images affiliates can download

const NOINDEX = true; // set to false, and add the pages to sitemap.xml, when Shawn approves the launch
const CSS_V = 5;
const STATION_CSS_V = 4;
const PRO_CSS_V = 3;
const SHOW_AD_SLOTS = false; // AdSense is off until Shawn says yes; the slots stay in the page, hidden
const EMAIL = "Shawn@getkhuncamp.com";

// ---------- Pro checkout (Gumroad overlay) ----------
// Paste Shawn's two product URLs here, then rebuild: this feeds both /courses and /pro.
// Until both are real https links, Pro buttons lead to /pro and its waitlist, and gumroad.js is not loaded.
const GUMROAD = {
  monthly: "PRODUCT_URL_MONTHLY", // Khun Camp Pro, membership, monthly tier
  lifetime: "PRODUCT_URL_LIFETIME", // Founding Lifetime, one-time, limited to 100
};
const PRO_PAGE = "/pro"; // /pro-waitlist redirects here (_redirects)
const PRO_READY = Object.values(GUMROAD).every((u) => /^https:\/\/\S+$/.test(u));
const checkout = {
  price: { monthly: "$19", lifetime: "$149" },
  cap: 100,
  ready: PRO_READY,
  page: PRO_PAGE,
  // href for a buy button; fallback is where it goes before checkout opens.
  // No data-gumroad-overlay-checkout and no ?wanted=true: gumroad.js then leaves the site instead of opening the overlay.
  buy: (plan, fallback = PRO_PAGE) => `href="${PRO_READY ? esc(GUMROAD[plan]) : fallback}"`,
};

// ---------- affiliates (Gumroad runs the program) ----------
// Paste Gumroad's affiliate signup link here when Shawn sends it. Until it is a real https link,
// the join buttons on /affiliates lead to /pro and a "Signups open soon" line shows.
const AFFILIATE_SIGNUP_URL = "AFFILIATE_SIGNUP_URL";

// The site's smooth scroll would move the page behind the open overlay instead of scrolling the overlay.
const overlayScrollFix = `  <script>
    new MutationObserver(function () {
      [].forEach.call(document.body.children, function (el) {
        if (el.shadowRoot && el.shadowRoot.querySelector(".widget")) el.setAttribute("data-lenis-prevent", "");
      });
    }).observe(document.body, { childList: true });
  </script>
`;

const slug = (path) => path.split("/").pop().replace(/\.md$/, "");
const write = (path, text) => writeFileSync(path, text.replace(/\r\n/g, "\n"));

// ---------- import a pack, keeping only public data ----------
function importPack(pack) {
  const full = JSON.parse(readFileSync(join(pack, "catalog.json"), "utf8"));
  const used = new Set(full.flagship.videoIds || []);
  // coming-soon stations: outline only (id and title), nothing else reaches this repo
  const modules = full.modules.map((m) => m.status === "coming-soon" ? {
    number: m.number,
    title: m.title,
    blurb: m.blurb,
    status: m.status,
    lessons: m.lessons.map((l) => ({ id: l.id, title: l.title })),
  } : ({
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
  if (full.tiers?.pro) full.tiers.pro.href = PRO_PAGE;
  const out = { version: full.version, title: full.title, tiers: full.tiers, tierLabels: full.tierLabels, flagship: full.flagship, videos, modules };
  write(CATALOG, JSON.stringify(out, null, 2) + "\n");

  // A full pack (prompts/free and pipelines/free) replaces the free files. An update pack keeps its new ones
  // under free/: those are added to what we have. A design-only pack carries none.
  const dirs = ["prompts/free", "pipelines/free"];
  const copy = (from) => {
    mkdirSync(FREE, { recursive: true });
    for (const dir of dirs.filter((d) => existsSync(join(from, d)))) {
      for (const f of readdirSync(join(from, dir)).filter((f) => f.endsWith(".md"))) {
        write(join(FREE, f), readFileSync(join(from, dir, f), "utf8"));
      }
    }
  };
  if (dirs.every((d) => existsSync(join(pack, d)))) {
    rmSync(FREE, { recursive: true, force: true });
    copy(pack);
  }
  copy(join(pack, "free"));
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

// sheet: a "Station Khun" design page (own stylesheet and fonts, nav not floating over the page)
// plain: no analytics, checkout or form scripts (the affiliate pages)
function page({ path, title, description, main, scripts = "", sheet = "", mainAttrs = "", after = "", plain = false }) {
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
${sheet
    ? `  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Anton&family=Rajdhani:wght@500;600;700&family=Share+Tech+Mono&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="${sheet}">`
    : `  <link rel="stylesheet" href="/css/courses.css?v=${CSS_V}">`}
  <link rel="icon" type="image/x-icon" href="/favicon.ico?v=3">
  <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png?v=3">
  <link rel="apple-touch-icon" href="/apple-touch-icon.png?v=3">
${sheet && PRO_READY && !plain ? '  <script src="https://gumroad.com/js/gumroad.js"></script>\n' : ""}</head>
<body class="${sheet ? "nb-page" : "theme-dark-warm"}">

  <header class="nav ${sheet ? "theme-dark-warm" : "nav--overlay"}">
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

  <main${mainAttrs}>
${main}
  </main>
${after}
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
            <ul>${li([["brands", "Brands"], ["events", "Events"], ["books", "Books"], ["founder", "About"], ["offer", "Content service"], ["proof", "Proof"], ["blog", "Blog"], ["courses", "Courses"], ["pro", "Khun Camp Pro"], ["affiliates", "Affiliates"], ["press", "Press kit"], ["contact", "Contact"]])}</ul>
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
${plain ? "" : '  <script src="/js/tracking.js?v=5"></script>\n'}${sheet && PRO_READY && !plain ? overlayScrollFix : ""}${scripts}  <script src="/js/main.js?v=22"></script>
</body>
</html>
`;
}

// ---------- email capture (no payment, checkout or account) ----------
const COURSE = { type: "course-waitlist", subject: "Course waitlist signup", button: "Join the waitlist" };

const emailForm = ({ type, subject, button }) => `<form class="cr-form" action="https://formspree.io/f/xbgrqqbr" method="POST">
        <input type="text" name="_gotcha" tabindex="-1" autocomplete="off" class="cr-hp" aria-hidden="true">
        <input type="hidden" name="_subject" value="${subject}">
        <input type="hidden" name="inquiry_type" value="${type}">
        <label class="cr-sr" for="e-${type}">Email address</label>
        <div class="cr-row">
          <input type="email" id="e-${type}" name="email" placeholder="you@email.com" required autocomplete="email">
          <button type="submit" class="cr-btn">${button}</button>
        </div>
        <p class="cr-status" role="status"></p>
      </form>`;

const formScript = `  <!-- Must stay above main.js: it handles the submit here, so visitors are not sent to the inquiry thank-you page. -->
  <script>
    [].forEach.call(document.querySelectorAll(".cr-form, .nb-form"), function (f) {
      f.addEventListener("submit", function (e) {
        e.preventDefault();
        var btn = f.querySelector("button");
        var status = f.querySelector(".cr-status, .nb-status");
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

// ---------- /courses (markup in courses-page.mjs) ----------
function coursesPage(catalog, ok) {
  const freeHref = (r) => {
    if (!/^(prompts|pipelines)\/free\//.test(r.path) || !existsSync(join(FREE, r.path.split("/").pop()))) throw new Error("not a free file: " + r.path);
    return "/courses/free/" + slug(r.path);
  };
  const C = JSON.parse(readFileSync(join(HERE, "content.json"), "utf8"));
  const r = renderCourses({ catalog, ok, C, esc, freeHref, showAds: SHOW_AD_SLOTS, email: EMAIL, checkout });
  const scripts = `  <!-- Must stay above main.js: it handles the signup submit here, so visitors are not sent to the inquiry thank-you page. -->
  <script>
${readFileSync(join(HERE, "station.js"), "utf8").replace(/\r\n/g, "\n").trimEnd()}
  </script>
`;
  return { free: r.free, pro: r.pro, html: page({ path: "courses", title: r.title, description: r.description, main: r.main, mainAttrs: r.mainAttrs, after: r.after, sheet: "/css/station.css?v=" + STATION_CSS_V, scripts }) };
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
      <p class="cr-kick">${esc(TIER)}</p>
      ${markdown(src)}
      <p class="cr-note"><a href="/courses">&larr; Back to courses</a></p>
    </div>`;
  return page({ path: "courses/free/" + name, title: heading + " | Khun Camp", description: TIER + " from the Khun Camp AI Automations course: " + heading + ".", main, scripts: copyScript });
}

// ---------- run ----------
const at = process.argv.indexOf("--import");
if (at > -1) importPack(process.argv[at + 1]);

const catalog = JSON.parse(readFileSync(CATALOG, "utf8"));
const TIER = catalog.tierLabels?.free || "Community Service Content";
const ok = await embeddableIds(catalog);
const courses = coursesPage(catalog, ok);
write(join(ROOT, "courses.html"), courses.html);

write(join(ROOT, "build.html"), waitlistPage({
  path: "build", title: "Join the Waitlist | Khun Camp", kicker: TIER, heading: "Join the waitlist",
  lede: "Leave your email to hear when new lessons are up.", list: COURSE,
}));
const C = JSON.parse(readFileSync(join(HERE, "content.json"), "utf8"));
const pro = renderPro({ catalog, esc, checkout, waitlistAction: C.waitlistAction, email: EMAIL });
write(join(ROOT, "pro.html"), page({ path: "pro", ...pro, sheet: "/css/pro.css?v=" + PRO_CSS_V, scripts: formScript }));

const sheet = "/css/pro.css?v=" + PRO_CSS_V;
const aff = renderAffiliates({ catalog, esc, price: checkout.price, cap: checkout.cap, signupUrl: AFFILIATE_SIGNUP_URL, email: EMAIL });
write(join(ROOT, "affiliates.html"), page({ path: "affiliates", ...aff, sheet, plain: true }));
const images = readdirSync(KIT).filter((f) => f.endsWith(".png")).sort();
write(join(ROOT, "affiliates", "kit.html"), page({ path: "affiliates/kit", ...renderKit({ files: images, esc }), sheet, plain: true }));

rmSync(OUT_FREE, { recursive: true, force: true });
mkdirSync(OUT_FREE, { recursive: true });
const files = readdirSync(FREE).filter((f) => f.endsWith(".md")).sort();
for (const f of files) write(join(OUT_FREE, slug(f) + ".html"), resourcePage(f));

console.log(`lessons: ${courses.free} free, ${courses.pro} Pro | videos embeddable: ${ok.size} of ${Object.keys(catalog.videos).length} | free pages: ${files.length}`);
