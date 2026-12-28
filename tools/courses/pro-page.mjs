// The /pro page body ("Station Khun" design, pro-checkout v1). A port of Shawn's _build/pro.template.html: keep the
// markup in step with his pro-preview.html. Styles are in css/pro.css. Gumroad hosts checkout and delivers the files.

export function renderPro({ catalog, esc, checkout, waitlistAction, email }) {
  const TL = catalog.tierLabels?.free || "Community Service Content";
  const TS = TL.replace(/ Content$/, "");
  const { price, cap, ready, buy } = checkout;
  // Pro: only id, title and outcome reach this page.
  const lessons = catalog.modules.filter((m) => m.status !== "coming-soon").flatMap((m) => m.lessons.filter((l) => l.tier === "pro"));
  const n = lessons.length;

  const main = `<section class="nb-hero nb-dark" aria-labelledby="h-pro">
<p class="nb-kick">// Station Khun &middot; Pro</p>
<h1 id="h-pro"><span class="nb-steel">The exact files behind the channel.</span> <span class="nb-hl">All ${n} Pro lessons.</span></h1>
<div class="nb-swoosh" aria-hidden="true"></div>
<p class="nb-lede">The role files, the video factory, the upload system and the templates I run my own channels on. One pack, delivered by Gumroad. The ${esc(TL)} lessons stay free.</p>
<ul class="nb-chips" aria-label="What you get"><li><b>${n}</b> lessons</li><li><b>57</b> files</li><li><b>11</b> templates</li><li>AI co-host kit</li><li>Instant download</li></ul>
</section>
<section class="nb-plans nb-dark" id="plans" aria-label="Pick a plan">
<article class="nb-plan" aria-labelledby="h-monthly">
<div class="head"><span>KHUN <b>SHAWN</b></span><span class="hud">PRO // MONTHLY</span></div>
<div class="body">
<h2 class="name" id="h-monthly">Khun Camp Pro</h2>
<p class="price">${price.monthly}<small> / month</small></p>
<span class="pill">CANCEL ANYTIME</span>
<ul><li>The full Pro pack: all ${n} lessons' files</li><li>Every pack update while you're subscribed</li><li>Start-here guide and setup checklist</li></ul>
<div class="nb-actions"><a class="nb-btn is-pro is-block" ${buy("monthly", "#waitlist")}>Get Pro &middot; ${price.monthly}/mo</a></div>
<p class="nb-fine">Billed monthly by Gumroad. Cancel any time from your Gumroad receipt.</p>
</div>
</article>
<article class="nb-plan is-founding" aria-labelledby="h-lifetime">
<span class="cn tl" aria-hidden="true"></span><span class="cn br" aria-hidden="true"></span>
<div class="head"><span>KHUN <b>SHAWN</b></span><span class="hud">FOUNDING // LIFETIME</span></div>
<div class="body">
<h2 class="name" id="h-lifetime">Founding Lifetime</h2>
<p class="price">${price.lifetime}<small> one time</small></p>
<span class="pill">FIRST ${cap} ONLY</span>
<ul><li>Everything in Pro, paid once</li><li>Every update to the Pro pack, no subscription</li><li>Start-here guide and setup checklist</li></ul>
<div class="nb-actions"><a class="nb-btn is-block" ${buy("lifetime", "#waitlist")}>Get Founding &middot; ${price.lifetime}</a></div>
<p class="nb-fine">Capped at ${cap} copies. When they're gone, it's monthly only.</p>
</div>
</article>
</section>
${ready ? "" : '<p class="nb-note" role="note">Checkout opens soon. Leave your email at the bottom of this page and you\'ll hear first. No payment today.</p>\n'}<section class="nb-sec" aria-labelledby="h-inside">
<p class="nb-block">Block // What's inside</p>
<h2 id="h-inside">${n} Pro lessons, mapped file by file</h2>
<p>Each lesson on the course path unlocks with the files below. The pack's start-here file puts them in order.</p>
<ul class="nb-inside">
${lessons.map((l) => `<li><span class="nb-lid">PRO // ${esc(l.id)}</span><b>${esc(l.title)}</b><span class="o">${esc(l.outcome)}</span></li>`).join("\n")}
</ul>
</section>
<section class="nb-sec" aria-labelledby="h-how">
<p class="nb-block">Block // How it works</p>
<h2 id="h-how">Three steps, about two minutes</h2>
<ol class="nb-steps">
<li><span class="n">01</span><span><b>Pick a plan</b>Monthly or Founding Lifetime. Checkout opens right on this page.</span></li>
<li><span class="n">02</span><span><b>Pay with Gumroad</b>Card or PayPal. Gumroad handles receipts and sales tax.</span></li>
<li><span class="n">03</span><span><b>Download the pack</b>It lands in your Gumroad library and your inbox. Open the start-here file.</span></li>
</ol>
</section>
<section class="nb-sec" aria-labelledby="h-who">
<p class="nb-block">Block // Who it's for</p>
<h2 id="h-who">Built for solo creators who want a crew</h2>
<div class="nb-two">
<div class="nb-box"><h3>Good fit</h3><ul><li>You make videos and want AI agents doing the editing, packaging and checks</li><li>You already use an AI chat or coding agent and want real files, not theory</li><li>You want to approve every public step yourself</li></ul></div>
<div class="nb-box"><h3>Not a fit</h3><ul><li>You want a done-for-you channel or guaranteed views or income</li><li>You want a finished app. Most of the pack is prompts, specs and templates your agent builds from. The AI co-host kit is the one runnable part</li><li>You haven't tried the ${esc(TS)} path yet. Start there</li></ul></div>
</div>
</section>
<section class="nb-sec" aria-labelledby="h-faq">
<p class="nb-block">Block // Questions</p>
<h2 id="h-faq">Quick answers</h2>
<div class="nb-faq">
<details><summary>Do I need to code?</summary><p>No. You need an AI coding agent (Claude Code, Codex or Gemini CLI). The pipelines are written as specs it builds from. You copy, paste and approve.</p></details>
<details><summary>What happens if I cancel monthly?</summary><p>You keep the version you downloaded. You stop getting new pack updates.</p></details>
<details><summary>Can I get a refund?</summary><p>Refunds follow Gumroad's standard refund policy, shown at checkout. <a href="mailto:${email}">Email me</a> if something's wrong with your files.</p></details>
</div>
</section>
<section class="nb-finish" id="waitlist" aria-labelledby="h-wl">
<p class="nb-kick">// Standing by</p>
<h2 id="h-wl">${ready ? "Not ready yet? Get the free updates." : "Checkout opens soon. Hear first."}</h2>
<p>New Pro lessons, pack updates and the free ${esc(TL)} drops. One email when something ships.</p>
<form class="nb-form" action="${esc(waitlistAction)}" method="POST">
<input type="text" name="_gotcha" tabindex="-1" autocomplete="off" class="nb-hp" aria-hidden="true">
<input type="hidden" name="_subject" value="Pro waitlist signup">
<input type="hidden" name="inquiry_type" value="pro-waitlist">
<label class="nb-sr" for="e-pro">Email address</label>
<div class="row"><input type="email" id="e-pro" name="email" placeholder="you@email.com" required autocomplete="email"><button type="submit" class="nb-btn is-outline">Keep me posted</button></div>
<p class="nb-status" role="status"></p>
<p class="nb-fine">Used only for course updates. <a href="/privacy">Privacy</a></p>
<p class="nb-fine">Run a community or a channel? <a href="/affiliates">Promote Khun Camp Pro and earn 30% per sale</a>.</p>
</form>
<div class="nb-guide"><span class="nb-ava" aria-hidden="true">KS<img src="/images/courses/chibi.png" alt="" width="54" height="54" loading="lazy" onerror="this.remove()"></span><p class="nb-bubble"><b>Shawn</b>These are the same files I use every day. Start with lesson 2.2, set up one chief of staff, then add the factory. Take it one station at a time.</p></div>
<p class="nb-signoff">Standing by</p>
</section>`;

  return {
    title: "Khun Camp Pro: the files behind the channel | Khun Camp",
    description: `All ${n} Pro lessons as one pack: role files, the video factory, the upload system, templates and a runnable AI co-host kit. ${price.monthly}/month or ${price.lifetime} lifetime.`,
    mainAttrs: ' class="nb-wrap"',
    main,
  };
}
