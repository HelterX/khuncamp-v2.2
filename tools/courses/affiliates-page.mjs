// The /affiliates page body ("Station Khun" design, v5). A port of Shawn's affiliates.astro: keep the wording in step
// with his affiliates-preview.html. Styles are in css/pro.css. Gumroad runs the program (tracking and payouts):
// no forms, scripts, tracking or cookies of ours on this page.

export function renderAffiliates({ catalog, esc, price, signupUrl, email }) {
  const TL = catalog.tierLabels?.free || "Community Service Content";
  const lessons = catalog.modules.filter((m) => m.status !== "coming-soon").flatMap((m) => m.lessons);
  const nFree = lessons.filter((l) => l.tier === "free").length;
  const nPro = lessons.filter((l) => l.tier === "pro").length;
  const ready = /^https:\/\/\S+$/.test(signupUrl);
  // Until the signup link is in, the join buttons are not links.
  const join = (label, look) => ready ? `<a class="nb-btn${look}" href="${esc(signupUrl)}" target="_blank" rel="noopener">${label}</a>` : `<span class="nb-btn${look} is-off" aria-disabled="true">Signups open soon</span>`;

  const main = `<section class="nb-hero nb-dark" aria-labelledby="h-aff">
<p class="nb-kick">// Station Khun &middot; Affiliates</p>
<h1 id="h-aff"><span class="nb-steel">Promote The Members Room.</span> <span class="nb-hl">Earn 30% of each payment.</span></h1>
<div class="nb-swoosh" aria-hidden="true"></div>
<p class="nb-lede">Share your link with people who want to run their channel with AI agents. When someone joins through it, you get 30% of each payment, minus your share of Gumroad's fees. Renewals count too. Gumroad tracks the sale and pays you.</p>
<ul class="nb-chips" aria-label="Program basics"><li><b>30%</b> of each payment</li><li><b>${price}</b>/mo membership</li><li>Renewals included</li><li>Paid by Gumroad</li><li>Free to join</li></ul>
<div class="nb-actions">${join("Join the affiliate program", " is-pro")}<a class="nb-btn is-outline" href="/pro">See what's inside</a></div>
${ready ? "" : '<p class="nb-fine aff-soon">Check back, or follow the channel for the announcement.</p>'}
</section>
<section class="nb-sec" aria-labelledby="h-how">
<p class="nb-block">Block // How it works</p>
<h2 id="h-how">Three steps</h2>
<ol class="nb-steps">
<li><span class="n">01</span><span><b>Join on Gumroad</b>Use the button on this page. You need a free Gumroad account so Gumroad can pay you.</span></li>
<li><span class="n">02</span><span><b>Share your link</b>Gumroad gives you your own link to The Members Room. Post it where your audience already is, with an ad disclosure.</span></li>
<li><span class="n">03</span><span><b>Get paid</b>You earn 30% of each payment, minus your share of Gumroad's fees, renewals included. Gumroad tracks it and pays out on its normal schedule.</span></li>
</ol>
<p class="nb-fine">Commission is a share of what the buyer pays, after refunds. Gumroad's own affiliate terms and payout schedule apply.</p>
</section>
<section class="nb-sec" aria-labelledby="h-who">
<p class="nb-block">Block // Who it's for</p>
<h2 id="h-who">People who already help creators</h2>
<div class="nb-two">
<div class="nb-box"><h3>Good fit</h3><ul><li>Creators and streamers who teach their workflow</li><li>Discord mods and community leads for creator, gaming or AI servers</li><li>AI and automation communities, newsletters and study groups</li><li>Gaming and anime channels that want to show how their videos get made</li></ul></div>
<div class="nb-box"><h3>What you can point people to</h3><ul><li>The ${esc(TL)} path: ${nFree} lessons anyone can start today</li><li>The Members Room: the files for ${nPro} expert lessons, a weekly update and a members chat</li><li>The AI co-host track: build a stream co-host like Vex</li></ul></div>
</div>
</section>
<section class="nb-sec" aria-labelledby="h-rules">
<p class="nb-block">Block // Rules</p>
<h2 id="h-rules">Three rules, no exceptions</h2>
<div class="aff-rules">
<ol>
<li><b>No spam.</b> No unsolicited DMs, no mass emails, no link drops in other people's comments or servers where links aren't welcome. No paid ads that bid on "Khun Camp" or "KhunShawn".</li>
<li><b>No fake income claims.</b> Don't promise views, subscribers or money. Don't post earnings you or anyone else hasn't actually made. Talk about what the lessons teach.</li>
<li><b>Disclose it as an ad.</b> Every post with your link says it's an affiliate link, clearly and before the link. For example: "Ad: affiliate link, I earn a commission if you buy." On video, say it out loud too.</li>
</ol>
<p class="nb-fine">Breaking a rule ends the partnership and forfeits unpaid commission where Gumroad's terms allow. Questions go in writing to <a href="mailto:${email}?subject=Affiliate%20question">our inbox</a>.</p>
</div>
</section>
<section class="nb-sec" aria-labelledby="h-kit">
<p class="nb-block">Block // Affiliate kit</p>
<h2 id="h-kit">Ready-made posts and images</h2>
<p>Approved affiliates get a short kit: three post templates (Facebook, X and Discord), promo images and disclosure lines. Edit them into your own words.</p>
<div class="nb-actions">${join("Join and get the kit", "")}</div>
</section>
<section class="nb-sec" aria-labelledby="h-faq">
<p class="nb-block">Block // Quick answers</p>
<h2 id="h-faq">Quick answers</h2>
<div class="aff-faq">
<details><summary>Does it cost anything to join?</summary><p>No. You only need a free Gumroad account.</p></details>
<details><summary>Do renewals count?</summary><p>Yes. You earn 30% of each payment, minus your share of Gumroad's fees, renewals included.</p></details>
<details><summary>Can I buy through my own link?</summary><p>Please don't buy through your own link.</p></details>
<details><summary>Who handles payouts and tax forms?</summary><p>Gumroad. Payouts follow Gumroad's schedule and need your payout details in your Gumroad account.</p></details>
</div>
</section>
<div class="nb-guide aff-guide"><span class="nb-ava" aria-hidden="true">KS<img src="/images/courses/chibi.png" alt="" width="54" height="54" loading="lazy" onerror="this.remove()"></span><p class="nb-bubble"><b>Shawn</b>If the free lessons helped your community, share them first. The Members Room sells itself to the people who finish the path.</p></div>`;

  return {
    title: "Khun Camp Affiliates: promote The Members Room | Khun Camp",
    description: "Promote The Members Room and earn 30% of each payment, minus your share of Gumroad's fees. Free to join, tracked and paid by Gumroad.",
    mainAttrs: ' class="nb-wrap"',
    main,
  };
}

// Plain list of the promo images affiliates can download (affiliates/kit/*.png).
export function renderKit({ files, esc }) {
  const main = `<section class="nb-hero nb-dark" aria-labelledby="h-kit">
<p class="nb-kick">// Station Khun &middot; Affiliate kit</p>
<h1 id="h-kit"><span class="nb-steel">Promo images.</span></h1>
<div class="nb-swoosh" aria-hidden="true"></div>
<p class="nb-lede">Use them as they are. Don't crop out the branding or add claims to them. Say it's an ad, before your link.</p>
</section>
<section class="nb-sec" aria-label="Images">
<ul class="aff-kit">
${files.map((f) => `<li><a href="/affiliates/kit/${esc(f)}" download><img src="/affiliates/kit/${esc(f)}" alt="" loading="lazy"><span>${esc(f)}</span></a></li>`).join("\n")}
</ul>
<p class="nb-fine"><a href="/affiliates">&larr; Back to the affiliate page</a></p>
</section>`;
  return { title: "Affiliate promo images | Khun Camp", description: "Promo images for Khun Camp affiliates.", mainAttrs: ' class="nb-wrap"', main };
}
