// The /courses page body ("Station Khun" design, v5). A port of Shawn's _build/build.py: keep the markup in step
// with his preview.html. Styles are in css/station.css, behaviour in station.js, wording in content.json.

const LOCK = "\u{1F512}";
const pad2 = (n) => String(n).padStart(2, "0");
const anchor = (id) => "lesson-" + String(id).replace(/\./g, "-");

// Fourth value: the tool's affiliate link. Add one ONLY after Shawn sends it; empty means the official link.
const tools = [
  ["Wispr Flow", "Voice-to-prompt dictation", "https://wisprflow.ai/"],
  ["Claude / Claude Code", "AI agent builder", "https://claude.ai/"],
  ["T3 Code", "Free open-source multi-agent harness", "https://github.com/pingdotgg/t3code"],
  ["OBS Studio", "Free screen and multi-track audio capture", "https://obsproject.com/"],
  ["FFmpeg + NVENC", "Free 4K60 rendering", "https://ffmpeg.org/"],
  ["faster-whisper", "Local word-timestamp transcription", "https://github.com/SYSTRAN/faster-whisper"],
  ["llama.cpp", "Free local AI model server (co-host brain)", "https://github.com/ggml-org/llama.cpp"],
  ["edge-tts", "Free text-to-speech (co-host voice)", "https://github.com/rany2/edge-tts"],
];

export function renderCourses({ catalog, ok, C, esc, freeHref, showAds, email, checkout }) {
  const TL = catalog.tierLabels?.free || "Community Service Content"; // what visitors see; the internal key stays "free"
  const TS = C.tierShort;
  const { price, ready, page: proPage, buy } = checkout;

  const freeView = (l) => {
    const vids = l.videoIds || [];
    const ids = vids.filter((id) => ok.has(id));
    const pending = vids.length - ids.length;
    const note = !ids.length
      ? l.videoStatus === "flagship chapter" ? "Covered in the overview video" : "Video coming soon"
      : pending ? `+${pending} more video${pending > 1 ? "s" : ""} coming soon` : "";
    return { pro: false, id: l.id, title: l.title, outcome: l.outcome, note, embeds: ids.map((id) => ({ id, title: catalog.videos[id].title })), links: (l.resources || []).map((r) => ({ label: r.label, href: freeHref(r) })) };
  };
  // Pro: only id, title, outcome and teaser leave the build.
  const proView = (l) => {
    if (l.videoIds || l.resources) throw new Error("Pro lesson " + l.id + " carries private data; re-run with --import");
    return { pro: true, id: l.id, title: l.title, outcome: l.outcome, teaser: l.teaser || "" };
  };

  // Coming-soon stations: outline only (id and title). Not tickable and not counted.
  const soonView = (l) => {
    if (l.outcome || l.teaser || l.tier) throw new Error("coming-soon lesson " + l.id + " carries private data; re-run with --import");
    return { soon: true, id: l.id, title: l.title };
  };

  const levelOf = (n) => C.levels.find((lv) => n >= lv.from && n <= lv.to) || C.levels.at(-1);
  const stations = catalog.modules.map((m) => {
    const soon = m.status === "coming-soon";
    const lessons = m.lessons.map((l) => (soon ? soonView(l) : l.tier === "pro" ? proView(l) : freeView(l)));
    const free = soon ? 0 : lessons.filter((l) => !l.pro).length;
    return { soon, number: m.number, title: m.title, blurb: m.blurb, level: m.level || levelOf(m.number).key, minutes: m.minutes || free * C.minutesPerLesson, free, pro: soon ? 0 : lessons.length - free, lessons, tip: C.tips[String(m.number)] || "" };
  });
  const levels = C.levels.map((lv) => ({ ...lv, stations: stations.filter((s) => s.level === lv.key) }));
  const live = stations.filter((s) => !s.soon);
  const soonCount = stations.length - live.length;
  const all = live.flatMap((s) => s.lessons);
  const nFree = all.filter((l) => !l.pro).length;
  const nPro = all.length - nFree;
  for (const id of C.quickLessons) if (!all.some((l) => l.id === id && !l.pro)) throw new Error("quick lesson is not a free lesson: " + id);

  const proof = C.proof.map((p) => ({ ...p, b: p.b === "__LESSONS__" ? String(all.length) : p.b }));
  const picks = C.finishPicks.flatMap((id) => all.filter((l) => l.pro && l.id === id));
  const flag = catalog.flagship;
  const flagEmbed = (flag.videoIds || []).find((id) => ok.has(id));

  const promptHtml = esc(C.quickPrompt)
    .replace(/^(ROLE:|CONTEXT:|COMMAND:|FORMAT:|QA before you answer:|MY IDEA:)/gm, '<span class="k">$1</span>')
    .replace(/\[([^\]]+)\]/g, '<span class="ph">[$1]</span>');

  const ava = '<span class="nb-ava" aria-hidden="true">KS<img src="/images/courses/chibi.png" alt="" width="54" height="54" loading="lazy" onerror="this.remove()"></span>';
  const thumb = (id) => `<img src="https://i.ytimg.com/vi/${esc(id)}/mqdefault.jpg" alt="" loading="lazy" width="320" height="180">`;
  const yt = (v) => `<a class="nb-yt" href="https://www.youtube.com/watch?v=${esc(v.id)}" data-yt="${esc(v.id)}" data-title="${esc(v.title)}">${thumb(v.id)}<span class="play" aria-hidden="true"></span><span class="cap">${esc(v.title)}</span></a>`;
  // AdSense is off until Shawn says yes: the slots stay in the page, hidden.
  const ad = (label, box) => `<div class="nb-ad" aria-label="Advertisement"${showAds ? "" : " hidden"}><span class="lbl">${label}</span><div class="box">${box}</div></div>`;

  const lessonHtml = (l) => {
    if (l.pro) {
      return `<li class="nb-lesson is-pro" id="${anchor(l.id)}" data-lesson="${esc(l.id)}"><div class="nb-lrow"><span class="nb-lock" aria-hidden="true">${LOCK}</span><div class="nb-ltxt"><span class="nb-lid">PRO // ${esc(l.id)}</span><h4>${esc(l.title)}</h4><p class="nb-teaser">${esc(l.teaser)}</p><div class="nb-frost" aria-hidden="true"><i></i><i></i><i></i></div><p>${esc(l.outcome)}</p><a class="nb-link nb-unlock" ${buy()}>Get Pro &middot; ${price}/mo &rarr;</a></div></div></li>`;
    }
    const vids = l.embeds.length ? `<div class="nb-vids">${l.embeds.map(yt).join("")}</div>` : "";
    const note = l.note ? `<p class="nb-soon">${esc(l.note)}</p>` : "";
    const links = l.links.length ? `<ul class="nb-res">${l.links.map((r) => `<li><a href="${esc(r.href)}">${esc(r.label)}</a></li>`).join("")}</ul>` : "";
    return `<li class="nb-lesson" id="${anchor(l.id)}" data-lesson="${esc(l.id)}"><div class="nb-lrow"><button type="button" class="nb-check" data-lesson="${esc(l.id)}" aria-pressed="false" aria-label="Mark lesson ${esc(l.id)} done"></button><div class="nb-ltxt"><span class="nb-lid">${esc(TS.toUpperCase())} // ${esc(l.id)}</span><h4>${esc(l.title)}</h4><p>${esc(l.outcome)}</p>${vids}${note}${links}</div></div></li>`;
  };

  const soonHtml = (s, lv) => `<article class="nb-station is-soon" id="station-${s.number}" data-station="${s.number}" data-level="${s.level}" data-soon>
<span class="nb-node" aria-hidden="true"><span class="num">${s.number}</span></span>
<details class="nb-card"><summary>
<div class="nb-thumb"><div class="nb-hud"><span class="nb-st is-soon" data-status>COMING SOON</span><span>Block ${lv.n} &middot; ${esc(lv.name)}</span></div><h3 class="nb-headline">${esc(s.title)}</h3><span class="nb-pill">${s.lessons.length} LESSONS PLANNED</span><span class="nb-code" aria-hidden="true"><small>B${lv.n} / ST</small>${pad2(s.number)}</span></div>
<div class="nb-sumbody"><div class="nb-meta"><span class="nb-time">Coming soon</span><span class="nb-badge">Outline</span></div><div class="nb-sumrow"><p class="nb-out"><b>You'll leave with:</b> ${esc(s.blurb)}</p><span class="nb-tog" aria-hidden="true"></span></div></div>
</summary><div class="nb-body"><ul class="nb-lessons">
${s.lessons.map((l) => `<li class="nb-lesson is-soon" id="${anchor(l.id)}"><div class="nb-lrow"><span class="nb-lock" aria-hidden="true">&#9675;</span><div class="nb-ltxt"><span class="nb-lid">SOON // ${esc(l.id)}</span><h4>${esc(l.title)}</h4></div></div></li>`).join("\n")}
</ul><p class="nb-fine"><a href="/build">Tell me when this station opens</a></p></div></details></article>`;

  const stationHtml = (s, lv) => {
    if (s.soon) return soonHtml(s, lv);
    const locked = s.free === 0;
    const node = locked ? LOCK : `<span class="num">${s.number}</span>`;
    const code = locked ? LOCK : pad2(s.number);
    const status = locked ? "PRO // LOCKED" : `ST ${pad2(s.number)}`;
    const pill = locked ? `${s.pro} PRO LESSONS` : `0 / ${s.free} DONE`;
    const proBadge = s.pro && !locked ? `<span class="nb-badge is-pro">+${s.pro} Pro</span>` : "";
    const freeBadge = locked ? "" : `<span class="nb-badge">${s.free} ${esc(TS)}</span>`;
    const time = locked ? "Pro station" : `About ${s.minutes} min`;
    const tip = s.tip ? `<div class="nb-guide">${ava}<p class="nb-bubble"><b>Shawn's tip</b>${esc(s.tip)}</p></div>` : "";
    return `<article class="nb-station${locked ? " is-locked" : ""}" id="station-${s.number}" data-station="${s.number}" data-level="${s.level}">
<span class="nb-node" aria-hidden="true">${node}</span>
<details class="nb-card"${s.number === 0 ? " open" : ""}><summary>
<div class="nb-thumb"><div class="nb-hud"><span class="nb-st${locked ? " is-pro" : ""}" data-status>${status}</span><span>Block ${lv.n} &middot; ${esc(lv.name)}</span></div><h3 class="nb-headline">${esc(s.title)}</h3><span class="nb-pill" data-st-count>${pill}</span><span class="nb-code" aria-hidden="true"><small>B${lv.n} / ST</small>${code}</span><span class="nb-stamp" aria-hidden="true">&#10003; Cleared</span></div>
<div class="nb-sumbody"><div class="nb-meta"><span class="nb-time">${time}</span>${freeBadge}${proBadge}</div><div class="nb-sumrow"><p class="nb-out"><b>You'll leave with:</b> ${esc(s.blurb)}</p><span class="nb-tog" aria-hidden="true"></span></div></div>
</summary><div class="nb-body"><ul class="nb-lessons">
${s.lessons.map(lessonHtml).join("\n")}
</ul>${tip}</div></details></article>`;
  };

  const path = levels.map((lv) => {
    const head = `<div class="nb-level" id="level-${lv.key}"><span class="nb-level-flag" aria-hidden="true">B${lv.n}</span><p class="nb-kick">Block ${lv.n} // ${esc(lv.name)} // stations ${pad2(lv.from)} to ${pad2(lv.to)}</p><h2>${esc(lv.title)}</h2><p>${esc(lv.blurb)}</p></div>`;
    const rest = lv.key === "builder" ? "\n" + ad("Station break &middot; ad", "Ad slot") : "";
    return head + "\n" + lv.stations.map((s) => stationHtml(s, lv)).join("\n") + rest;
  }).join("\n");

  const map = levels.map((lv) => `<li data-level-pin="${lv.key}"><a href="#level-${lv.key}"><span class="nb-pin">${lv.n}</span><span class="lv">${esc(lv.name)}</span><span class="ct">0/${lv.stations.reduce((n, s) => n + s.free, 0)}</span></a></li>`).join("");

  const rate = (rail) => {
    const t2 = rail ? `<span data-progress-text>0 of ${nFree}</span> ${esc(TS)}` : `${esc(TS)} path &middot; <span data-progress-text>0 of ${nFree}</span>`;
    const tail = rail
      ? `<div class="nb-chips"><span class="nb-chip" data-xp>0 XP</span><span class="nb-chip" data-streak hidden></span></div><p class="nb-next-up">Next up: <span data-next-title>${esc(C.quickLessons[0])}</span></p><div class="nb-actions" style="justify-content:center"><a class="nb-btn is-small" href="#quick-win" data-next data-label="Continue">Start</a></div>`
      : `<p class="nb-fine" data-start-note data-zero="Do the first win to start at 2 of ${nFree}" data-some="${esc(TS)} lessons done">Do the first win to start at 2 of ${nFree}</p>`;
    return `<div class="nb-rate"${rail ? "" : ' aria-live="polite"'}><div class="head"><span>KHUN <b>SHAWN</b></span><span>RATING</span></div><div class="body"><p class="t1">YOUR RUN</p><p class="t2">${t2}</p><p class="score"><span data-score>0.0</span><small>/10</small></p><span class="verdict" data-verdict>NOT STARTED</span><div class="nb-bar" aria-hidden="true"><i data-progress-bar></i></div>${tail}</div></div>`;
  };

  const flagThumb = flagEmbed
    ? `<a class="nb-yt" href="https://www.youtube.com/watch?v=${esc(flagEmbed)}" data-yt="${esc(flagEmbed)}" data-title="${esc(flag.title)}">${thumb(flagEmbed)}<span class="play" aria-hidden="true"></span></a>`
    : "<span>AI Automations<br>Overview<br>Coming soon</span>";
  const todo = `Finish the ${nFree} ${TS} lessons. Up next:`;
  const ex = C.example;

  const main = `<section class="nb-hero nb-dark" aria-labelledby="h-hero">
<div class="nb-hero-intro">
<p class="nb-kick">// Station Khun &middot; ${esc(TL)}</p>
<h1 id="h-hero"><span class="nb-steel">Build an AI team for your videos.</span> <span class="nb-hl">Start with one prompt.</span></h1>
<div class="nb-swoosh" aria-hidden="true"></div>
<p class="nb-lede">One path, ${live.length} stations, ${nFree} ${esc(TS)} lessons. You approve every step. Your first win takes 5 minutes, right here on this page.</p>
</div>
<div class="nb-win nb-frame" id="quick-win" aria-labelledby="h-win">
<span class="cn tl" aria-hidden="true"></span><span class="cn br" aria-hidden="true"></span>
<div class="nb-win-head"><span>KHUN <b>SHAWN</b></span><span class="hud">FIRST WIN // 5 MIN</span></div>
<div class="nb-win-in">
<h2 id="h-win">Get a real plan for your idea in 5 minutes</h2>
<ol class="nb-steps">
<li><span class="n">01</span><span><b>Paste it</b>Copy this into ChatGPT, Claude or Gemini.</span></li>
<li><span class="n">02</span><span><b>Speak your idea</b>Hit the mic and say it in one breath.</span></li>
<li><span class="n">03</span><span><b>Get a plan</b>3 options, a pick and your next 10 minutes.</span></li>
</ol>
<figure class="nb-prompt"><figcaption class="nb-sr">Starter prompt</figcaption><pre id="quick-prompt">${promptHtml}</pre></figure>
<div class="nb-copyrow">
<button type="button" class="nb-btn" data-copy="#quick-prompt" data-status="#copy-status" data-label="Copy prompt">Copy prompt</button>
<button type="button" class="nb-btn is-outline" data-win-done>I got my plan</button>
</div>
<p class="nb-status" id="copy-status" role="status"></p>
<details class="nb-example"><summary>See an example answer</summary><div class="body">
<p class="said">"${esc(ex.said)}"</p>
<p>${ex.options.map((o) => `<span style="display:block">${esc(o)}</span>`).join("")}</p>
<p><b>${esc(ex.pick)}</b></p>
<ol>${ex.steps.map((s) => `<li>${esc(s)}</li>`).join("")}</ol>
<p><span class="nb-hl">${esc(ex.next)}</span></p>
<p class="nb-fine">Example only. Yours will match what you say.</p>
</div></details>
</div>
</div>
<div class="nb-hero-aside">
${rate(false)}
<div class="nb-guide">${ava}<p class="nb-bubble"><b>Shawn</b>${esc(C.introTip)}</p></div>
<p class="nb-fine">${esc(TS)} lessons need no account or email.</p>
</div>
</section>
<ul class="nb-proof nb-dark" aria-label="Channel numbers">${proof.map((p) => `<li><b>${esc(p.b)}</b>${esc(p.t)}</li>`).join("")}</ul>
<section class="nb-flag" id="flagship" aria-labelledby="h-flag">
<div class="nb-flag-thumb">${flagThumb}</div>
<div>
<p class="nb-kick">Watch next // ${esc(flag.duration)} overview // ${esc(flag.channel)}</p>
<h3 id="h-flag">${esc(flag.title)}</h3>
<p class="nb-muted">${esc(flag.outcome)}</p>
<details class="nb-chap"><summary>${flag.chapters.length} chapters</summary><ul>${flag.chapters.map((c) => `<li><span>${esc(c.t)}</span>${esc(c.label)}</li>`).join("")}</ul></details>
${flagEmbed ? "" : '<p class="nb-fine"><a href="/build">Tell me when the video is up</a></p>'}
</div>
</section>
<div class="nb-layout">
<div class="nb-main">
<section class="nb-sec" id="path" aria-labelledby="h-path">
<div class="nb-sec-head">
<p class="nb-kick">// Program guide</p>
<h2 id="h-path">${C.levels.length} blocks, ${live.length} stations, <span class="nb-hl">one direction</span></h2>
${soonCount ? `<p class="nb-fine">+${soonCount} stations coming soon at the end of the path.</p>\n` : ""}
<p>Work top to bottom. Tick each lesson when you've done it. Your progress saves in this browser.</p>
</div>
<ol class="nb-map" aria-label="Levels">${map}</ol>
<div class="nb-path">
${path}
</div>
</section>
<section class="nb-finish" id="finish" aria-labelledby="h-finish">
<p class="nb-kick">// End of the ${esc(TL)} block</p>
<h2 id="h-finish" data-finish-title data-todo="${esc(todo)}" data-done="You finished the ${esc(TS)} path. Up next:">${esc(todo)}</h2>
<p>The ${nPro} Pro lessons fill in the locked stations with the exact files, templates and scripts behind the channel.</p>
<ul class="nb-next">${picks.map((l) => `<li><b>${LOCK} ${esc(l.id)} ${esc(l.title)}</b><span>${esc(l.teaser)}</span></li>`).join("")}</ul>
<p>+${nPro - picks.length} more Pro lessons on the path above.</p>
<p>Get Pro joins The Members Room: the files for all ${nPro} expert lessons, a weekly update and a members chat.</p>
<div class="nb-actions"><a class="nb-btn is-pro" ${buy()}>Get Pro &middot; ${price}/mo</a></div>
${ready ? `<p class="nb-fine">Secure checkout by Gumroad. Tax added at checkout where it applies. <a href="${proPage}">See what's inside</a></p>` : `<form class="nb-form" action="${esc(C.waitlistAction)}" method="POST">
<input type="text" name="_gotcha" tabindex="-1" autocomplete="off" class="nb-hp" aria-hidden="true">
<input type="hidden" name="_subject" value="Pro waitlist signup">
<input type="hidden" name="inquiry_type" value="pro-waitlist">
<label class="nb-sr" for="e-pro-waitlist">Email address</label>
<p style="margin:0 0 .4rem">Pro isn't open yet. Leave your email and hear first. No payment.</p>
<div class="row"><input type="email" id="e-pro-waitlist" name="email" placeholder="you@email.com" required autocomplete="email"><button type="submit" class="nb-btn is-outline">Join the waitlist</button></div>
<p class="nb-status" role="status"></p>
<p class="nb-fine">Used only for course updates. <a href="/privacy">Privacy</a></p>
</form>`}
<p class="nb-fine">Run a community? <a href="/affiliates">Promote The Members Room and earn 30% of each payment, minus your share of Gumroad's fees</a>.</p>
<div class="nb-guide">${ava}<p class="nb-bubble"><b>Shawn</b>${esc(C.finishTip)}</p></div>
<p class="nb-signoff">Standing by</p>
</section>
<section class="nb-two" aria-label="Setup service and tools">
<div class="nb-box">
<p class="nb-kick">// Done-for-you</p>
<h3>Want us to build yours?</h3>
<p>Khun Camp sets up AI content teams for creators and small businesses. Async, email only.</p>
<div class="nb-actions"><a class="nb-btn is-outline" href="mailto:${email}?subject=AI%20Automation%20Setup%20Inquiry">Email us</a></div>
</div>
<div class="nb-box">
<p class="nb-kick">// Core stack</p>
<h3>Tools shown in lessons</h3>
<ul class="nb-tools">${tools.map(([n, d, u, aff]) => `<li><a href="${aff || u}" target="_blank" rel="${aff ? "sponsored noopener" : "noopener"}">${esc(n)}</a>${esc(d)}</li>`).join("")}</ul>
<p class="nb-fine">Some tool links on this site may be affiliate links at no extra cost to you. Free lessons stay free.</p>
</div>
</section>
${ad("Ad", "Ad slot")}
</div>
<aside class="nb-rail" aria-label="Your progress">
${rate(true)}
<div class="nb-box is-pro-card">
<p class="nb-kick">${LOCK} ${nPro} Pro lessons ahead</p>
<h3>The exact files behind the channel</h3>
<p>Role files, the work queue, the full video factory, the AI co-host kit and the offline AI reviewer. Plus a weekly update and a members chat, in The Members Room.</p>
<div class="nb-actions"><a class="nb-btn is-pro is-small" ${buy()}>Get Pro &middot; ${price}/mo</a></div>
<p class="nb-fine"><a class="nb-link" href="/affiliates">Affiliates earn 30% of each payment, minus your share of Gumroad's fees</a></p>
</div>
${ad("Ad", "Ad slot")}
</aside>
</div>`;

  return {
    free: nFree,
    pro: nPro,
    title: `AI Automations Courses: ${TL} + Pro | Khun Camp`,
    description: `A step-by-step path to running an AI content team. ${TL} lessons cost nothing: your first win in 5 minutes, then ${live.length} stations from beginner prompts to your own AI co-host.`,
    mainAttrs: ` class="nb-wrap" data-nb data-total="${nFree}" data-quick="${esc(C.quickLessons.join(","))}" data-tier-short="${esc(TS)}" data-verdicts="${esc(JSON.stringify(C.verdicts))}"`,
    main,
    after: `  <div class="nb-sticky" aria-label="Your progress">
    <div class="txt"><b data-progress-text>0 of ${nFree}</b> ${esc(TS)}<div class="nb-bar" aria-hidden="true"><i data-progress-bar></i></div></div>
    <a class="nb-btn is-small" href="#quick-win" data-next data-label="Continue">Start</a>
  </div>
`,
  };
}
