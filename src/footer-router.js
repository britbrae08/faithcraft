import app from "./router.js";
import gameAssets from "./faithwords-assets.js";
import { serveFaithWordsScripture } from "./faithwords-scripture.js";
import { handleFaithwordsAuth } from "./faithwords-auth.js";
export { FaithWordsProgress } from "./faithwords-auth.js";
import { privacyHtml } from "./privacy.js";
import { footerStyles, sharedFooter } from "./shared-footer.js";
import { readableType } from "./readable-type.js";
import { pageColorStyles, colorPageLink } from "./page-colors.js";
import { materialsGallery, materialsStyles } from "./materials-gallery.js";
import { withStickyNavigation } from "./sticky-navigation.js";

const bookingUrl = "https://faithcraft.agency/aiadvantage#calendar";

// Serve FaithWords as a first-party PWA, not a cross-origin game iframe.
const isSlingPath = pathname => pathname === "/sling" || pathname.startsWith("/sling/");
const gameTypes = {
  html: "text/html; charset=UTF-8",
  js: "application/javascript; charset=UTF-8",
  css: "text/css; charset=UTF-8",
  webmanifest: "application/manifest+json; charset=UTF-8",
  svg: "image/svg+xml",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  ico: "image/x-icon",
};
async function serveSling(request, url) {
  if (!["GET", "HEAD"].includes(request.method)) {
    return new Response("Method Not Allowed", {status:405,headers:{Allow:"GET, HEAD"}});
  }
  if (url.pathname === "/sling" || url.pathname === "/sling/index.html") {
    return Response.redirect(new URL("/sling/" + url.search, url.origin).href, 308);
  }
  const file = url.pathname.slice("/sling/".length) || "index.html";
  // Only public, flat game assets are served. No caller-controlled host, credentials or arbitrary upstream paths.
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]*\.(?:js|css|webmanifest|svg|png|jpe?g|webp|ico|html)$/.test(file) ||
      (file.endsWith(".html") && file !== "index.html")) {
    return new Response("Not Found", {status:404});
  }
  const asset = gameAssets.get(file);
  if (!asset) return new Response("Not Found", {status:404,headers:{"Cache-Control":"no-store"}});
  const headers = new Headers({
    "Content-Type": gameTypes[file.split(".").pop()],
    "Cache-Control": "no-cache",
    "X-Content-Type-Options": "nosniff",
    "Cross-Origin-Opener-Policy": "same-origin-allow-popups",
    "Referrer-Policy": "strict-origin-when-cross-origin",
  });
  if (file === "service-worker.js") headers.set("Service-Worker-Allowed", "/sling/");
  if (file === "index.html") headers.set("Link", '<https://faithcraft.agency/sling/>; rel="canonical"');
  const body = request.method === "HEAD" ? null : asset.binary
    ? Uint8Array.from(atob(asset.body), ch => ch.charCodeAt(0)) : asset.body;
  return new Response(body, {status:200,headers});
}

const normalizePath = (pathname) => {
  let value = pathname.replace(/\/index\.html$/i, "").replace(/\/+$/, "");
  return value || "/";
};

const footerFaithWordsStyles = `
<style id="faithcraft-footer-faithwords-style">
  .footer-contact > span:not(.footer-meta-line) { display: none !important; }
  .footer-meta-line { display: inline-flex; align-items: center; gap: 8px; white-space: nowrap; }
  .footer-faithwords-link { display: inline-block; padding-left: 8px; border-left: 1px solid currentColor; color: inherit; opacity: .68; font-size: inherit; line-height: inherit; letter-spacing: inherit; text-decoration: none; }
  .footer-faithwords-link:hover, .footer-faithwords-link:focus-visible { opacity: 1; text-decoration: underline; }
</style>`;

const seoStyles = `
<style id="faithcraft-seo-styles">
  .seo-service-links { width: min(1160px, calc(100% - 34px)); margin: 0 auto; padding: 94px 0 110px; }
  .seo-service-links .seo-kicker { color: #e5b55b; font: 800 .7rem/1.4 Montserrat,Arial,sans-serif; letter-spacing: .12em; text-transform: uppercase; }
  .seo-service-links h2 { max-width: 760px; margin: 14px 0 16px; }
  .seo-service-links > p { max-width: 720px; color: #aaa9a3; line-height: 1.75; }
  .seo-service-grid { display: grid; grid-template-columns: repeat(3,1fr); gap: 12px; margin-top: 30px; }
  .seo-service-grid a { min-height: 145px; padding: 24px; display: flex; flex-direction: column; justify-content: space-between; border: 1px solid rgba(235,233,222,.12); border-radius: 10px; color: #ebe9de; background: rgba(255,255,255,.025); text-decoration: none; transition: transform .2s ease,border-color .2s ease,background .2s ease; }
  .seo-service-grid a:hover { transform: translateY(-3px); border-color: rgba(229,181,91,.45); background: rgba(229,181,91,.045); }
  .seo-service-grid strong { font: 700 1rem/1.3 Montserrat,Arial,sans-serif; }
  .seo-service-grid span { color: #aaa9a3; font-size: .75rem; line-height: 1.55; }
  .seo-page { min-height: 100vh; background: #010c18; color: #ebe9de; }
  .seo-page main { padding-top: 90px; }
  .seo-hero { position: relative; overflow: hidden; padding: 110px 0 88px; border-bottom: 1px solid rgba(235,233,222,.09); }
  .seo-hero::before { content:""; position:absolute; inset:-40% -20%; background:radial-gradient(circle at 70% 35%,rgba(229,181,91,.13),transparent 26%),radial-gradient(circle at 18% 60%,rgba(24,96,89,.2),transparent 30%); pointer-events:none; }
  .seo-wrap { position: relative; width: min(1040px, calc(100% - 34px)); margin: 0 auto; }
  .seo-crumbs { margin-bottom: 30px; color: #8d8d89; font-size: .68rem; letter-spacing: .04em; }
  .seo-crumbs a { color: #c7c5bd; text-decoration: none; }
  .seo-eyebrow { color: #e5b55b; font: 800 .7rem/1.4 Montserrat,Arial,sans-serif; letter-spacing: .12em; text-transform: uppercase; }
  .seo-hero h1 { max-width: 900px; margin: 16px 0 24px; font-size: clamp(2.6rem,7vw,5.6rem); line-height: .98; }
  .seo-hero h1 em { color: #e5b55b; font-style: normal; }
  .seo-lead { max-width: 760px; color: #c5c3bb; font-size: clamp(1rem,2vw,1.2rem); line-height: 1.8; }
  .seo-cta-row { margin-top: 30px; display:flex; flex-wrap:wrap; gap:12px; }
  .seo-content { padding: 90px 0 110px; }
  .seo-content-grid { display:grid; grid-template-columns: minmax(0,1.4fr) minmax(260px,.6fr); gap: 70px; }
  .seo-copy h2 { margin: 0 0 20px; font-size: clamp(2rem,4vw,3.4rem); line-height:1.05; }
  .seo-copy h3 { margin: 42px 0 12px; font: 750 1.2rem/1.3 Montserrat,Arial,sans-serif; color:#e5b55b; }
  .seo-copy p { margin: 0 0 18px; color:#bbb9b1; line-height:1.82; }
  .seo-copy ul { margin: 18px 0 30px; padding:0; display:grid; gap:10px; list-style:none; }
  .seo-copy li { padding: 14px 16px 14px 42px; position:relative; border:1px solid rgba(235,233,222,.1); border-radius:8px; color:#cfcdc5; background:rgba(255,255,255,.025); line-height:1.55; }
  .seo-copy li::before { content:"✓"; position:absolute; left:15px; color:#e5b55b; font-weight:900; }
  .seo-side { align-self:start; position:sticky; top:110px; padding:24px; border:1px solid rgba(229,181,91,.2); border-radius:12px; background:rgba(229,181,91,.035); }
  .seo-side strong { display:block; margin-bottom:10px; color:#fff; }
  .seo-side p { margin:0 0 18px; color:#aaa9a3; font-size:.82rem; line-height:1.7; }
  .seo-related { padding-top: 50px; border-top: 1px solid rgba(235,233,222,.09); }
  .seo-related h2 { margin-bottom: 22px; }
  .seo-related-grid { display:grid; grid-template-columns:repeat(3,1fr); gap:10px; }
  .seo-related-grid a { padding:18px; border:1px solid rgba(235,233,222,.1); border-radius:8px; color:#ebe9de; text-decoration:none; background:rgba(255,255,255,.02); }
  .seo-related-grid a:hover { border-color:rgba(229,181,91,.4); }
  .seo-related-grid b { display:block; margin-bottom:5px; font-size:.84rem; }
  .seo-related-grid span { color:#999892; font-size:.69rem; line-height:1.45; }
  @media(max-width:900px){ .seo-service-grid,.seo-related-grid{grid-template-columns:1fr 1fr}.seo-content-grid{grid-template-columns:1fr;gap:38px}.seo-side{position:static} }
  @media(max-width:600px){ .seo-service-links{padding:70px 0 88px}.seo-service-grid,.seo-related-grid{grid-template-columns:1fr}.seo-hero{padding:86px 0 68px}.seo-content{padding:68px 0 90px} }
</style>`;


const bookingStickyStyles = `
<style id="faithcraft-booking-sticky">
  body.has-booking-sticky { padding-bottom: 88px !important; }
  .site-booking-sticky {
    position: fixed;
    z-index: 25000;
    right: 18px;
    bottom: 18px;
    min-height: 58px;
    max-width: 430px;
    padding: 0 20px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 18px;
    border: 1px solid rgba(255,255,255,.2);
    border-radius: 8px;
    color: #010c18;
    background: linear-gradient(135deg,#e5b55b,#c79341);
    box-shadow: 0 18px 55px rgba(0,0,0,.42);
    font: 800 .72rem/1.35 Montserrat,Arial,sans-serif;
    letter-spacing: .045em;
    text-decoration: none;
    text-transform: uppercase;
  }
  .site-booking-sticky:hover,
  .site-booking-sticky:focus-visible { transform: translateY(-2px); box-shadow: 0 22px 65px rgba(0,0,0,.5); }
  .site-booking-sticky b { flex: 0 0 auto; font-size: 1rem; }
  @media (max-width:760px) {
    body.has-booking-sticky { padding-bottom: 78px !important; }
    .site-booking-sticky {
      left: 10px;
      right: 10px;
      bottom: 10px;
      max-width: none;
      min-height: 58px;
      padding: 0 18px;
      border-radius: 7px;
      font-size: .69rem;
    }
  }
  @media (prefers-reduced-motion:reduce) {
    .site-booking-sticky { transition: none !important; }
  }
</style>`;

const criticalMobileNav = `
<style id="seo-mobile-nav-critical">
  @media (max-width:980px) {
    .site-header { left:0!important; right:0!important; width:100%!important; max-width:100vw!important; transform:none!important; display:flex!important; align-items:center!important; justify-content:space-between!important; padding-left:17px!important; padding-right:17px!important; }
    .site-header .desktop-nav { display:none!important; }
    .site-header .mobile-nav { display:block!important; position:relative!important; margin-left:auto!important; visibility:visible!important; opacity:1!important; }
    .site-header .mobile-nav summary { display:block!important; min-width:78px; padding:10px 14px; border:1px solid rgba(229,181,91,.6); border-radius:5px; color:#e5b55b; background:#010c18; cursor:pointer; font:800 11px/1.3 Montserrat,Arial,sans-serif; letter-spacing:.08em; list-style:none; text-align:center; text-transform:uppercase; }
    .site-header .mobile-nav summary::-webkit-details-marker { display:none; }
    .site-header .mobile-nav nav { position:absolute; top:calc(100% + 12px); right:0; width:min(280px,calc(100vw - 34px)); padding:9px; display:grid; border:1px solid rgba(235,233,222,.14); border-radius:8px; background:#010c18; box-shadow:0 24px 60px rgba(0,0,0,.48); }
    .site-header .mobile-nav nav a { padding:13px 14px; color:#ebe9de; font:700 12px/1.4 Montserrat,Arial,sans-serif; text-decoration:none; text-transform:uppercase; }
  }
  @media(max-width:760px){ .site-header > .button{display:none!important;} }
</style>`;

const services = {
  "/christian-digital-marketing": {
    title: "Christian Digital Marketing Agency | FaithCraft",
    description: "FaithCraft is a Christian digital marketing agency helping churches, ministries, Christian businesses, and faith-driven creators grow through strategy, websites, content, lead generation, advertising, and AI.",
    eyebrow: "Christian digital marketing",
    h1: "Digital marketing built for <em>faith-driven work.</em>",
    lead: "FaithCraft helps Christian organizations become easier to discover, easier to trust, and easier to engage with online—without separating marketing strategy from the mission behind the work.",
    heading: "A Christian marketing agency focused on reach, trust, and action.",
    intro: "Good digital marketing should do more than make an organization look current. It should help the right people find you, understand what you offer, trust what they see, and take a meaningful next step. FaithCraft brings strategy, creative execution, technology, lead generation, and AI-assisted production together so faith-driven organizations can build momentum without managing a maze of disconnected vendors.",
    sections: [
      ["What FaithCraft can help you build", "Whether you are a church trying to reach your community, a ministry expanding beyond an existing audience, or a Christian business building a stronger digital presence, the work starts with the outcome—not a random list of tactics.", ["Search-friendly websites and landing pages", "Lead-generation funnels and outreach campaigns", "Content systems for social, video, email, and web", "Paid campaign concepts and conversion paths", "AI-assisted marketing workflows that save time and reduce unnecessary overhead"]],
      ["Why faith-driven organizations need a different approach", "Faith-based marketing has to communicate with clarity without becoming generic, manipulative, or disconnected from the values behind the organization. The goal is not to imitate the loudest brand online. It is to make a worthy message easier to find and easier to act on.", []],
      ["Start with the bottleneck", "You do not need to know which platform, funnel, ad format, or software stack you need. Bring the problem: low visibility, an outdated website, inconsistent content, weak follow-up, a launch that needs structure, or an idea you are not sure how to build. We can work backward from there.", []]
    ]
  },
  "/christian-web-design": {
    title: "Christian Web Design for Churches & Businesses | FaithCraft",
    description: "Christian web design from FaithCraft for churches, ministries, Christian businesses, and faith-driven organizations that need a clear, credible, conversion-focused website.",
    eyebrow: "Christian web design",
    h1: "A website that makes your mission <em>clear at a glance.</em>",
    lead: "FaithCraft designs websites for churches, ministries, Christian businesses, and faith-driven organizations that need more than a beautiful homepage. Your website should help people understand, trust, and respond.",
    heading: "Christian web design should connect mission with usability.",
    intro: "A visitor often decides whether to keep reading within seconds. Strong web design makes the next step obvious: visit, contact, register, request a resource, book a call, learn what you believe, or understand what makes your organization different. FaithCraft combines messaging, structure, visual design, conversion thinking, mobile usability, and technical implementation into one process.",
    sections: [
      ["What a FaithCraft website is built to do", "The goal is not simply to put information online. The site should create a path from first impression to meaningful action.", ["Clarify who you serve and what you offer", "Load quickly and work cleanly on mobile", "Use search-friendly titles, headings, and page structure", "Guide visitors toward one clear next step", "Connect naturally with lead generation, content, and campaigns"]],
      ["For churches and ministries", "Your website may be the first doorway someone walks through. People may check service times, beliefs, sermons, ministries, Bible studies, events, or whether your organization feels active and welcoming before they ever contact you. The website should answer those questions without friction.", []],
      ["For Christian businesses", "A strong website has to communicate professional competence and genuine values at the same time. Faith should be integrated naturally into the brand rather than treated as decoration. We help structure the message so customers understand the offer first—and understand the convictions behind the business as part of the trust story.", []]
    ]
  },
  "/christian-branding": {
    title: "Christian Branding & Brand Strategy | FaithCraft",
    description: "FaithCraft helps Christian businesses, ministries, and faith-driven organizations build clear brands, messaging, visual identity, positioning, and practical brand systems.",
    eyebrow: "Christian branding",
    h1: "Build a brand people can <em>recognize and trust.</em>",
    lead: "FaithCraft helps faith-driven organizations turn their mission, audience, values, and offer into a clear brand system that can guide websites, campaigns, content, and future growth.",
    heading: "Branding is the system behind the impression.",
    intro: "A brand is more than a logo. It is the collection of signals people use to decide what you are, who you are for, whether you understand them, and whether they should trust you. Strong Christian branding does not need to rely on clichés. It needs clarity, consistency, and a point of view rooted in the actual mission and audience.",
    sections: [
      ["What we can develop", "FaithCraft can use strategy and AI-assisted creative workflows to move from a loose idea to a useful working brand much faster than a traditional drawn-out process.", ["Positioning and audience definition", "Brand voice and core messaging", "Naming, taglines, and offer language", "Visual direction and identity concepts", "Website and campaign application", "Reusable guidelines for future content"]],
      ["Faith should feel integrated, not pasted on", "For some organizations, faith is explicit in every message. For others, it shapes how the business operates, serves, communicates, and makes decisions. The brand should reflect the right level of expression for the audience instead of forcing religious language where it does not belong.", []],
      ["A practical brand, not a presentation deck", "The work is most valuable when it makes future decisions easier. Your brand should help you know what to say on a landing page, how a social post should sound, what an ad should emphasize, how your website should feel, and what belongs—or does not belong—in the story.", []]
    ]
  },
  "/ai-marketing": {
    title: "AI Marketing for Christian Entrepreneurs | FaithCraft",
    description: "Learn practical AI marketing for Christian entrepreneurs and small businesses. FaithCraft helps you use AI for branding, websites, funnels, content, offers, lead generation, and workflows.",
    eyebrow: "AI marketing",
    h1: "Use AI to market faster—without making your brand <em>sound like AI.</em>",
    lead: "FaithCraft helps Christian entrepreneurs, small businesses, marketers, and agencies use AI as leverage for real marketing work while keeping strategy, judgment, values, and accountability human.",
    heading: "AI marketing is useful when it removes friction from work you already need to do.",
    intro: "The opportunity is not to collect more AI tools. It is to shorten the distance between an idea and a useful finished asset. With the right context and direction, AI can help you research, position, write, design, prototype, analyze, repurpose, and iterate. That can reduce outside costs, speed up launches, and give a smaller team more production capacity.",
    sections: [
      ["Where AI can create leverage", "The strongest use cases are usually connected to actual business bottlenecks rather than novelty.", ["Develop brand and messaging directions", "Plan and draft websites and landing pages", "Build funnels, offers, lead magnets, and follow-up", "Create content angles, scripts, ads, and email", "Prototype apps and interactive resources", "Analyze marketing information and generate next-step options"]],
      ["Keep the strategy human", "AI can produce options quickly, but it does not replace responsibility. Your audience knowledge, values, experience, taste, and judgment are still the difference between generic output and effective marketing. FaithCraft's approach is to use AI to multiply those things, not erase them.", []],
      ["Start with one workflow", "Instead of trying to transform everything at once, choose a repetitive or expensive marketing task. Build a repeatable AI-assisted workflow around it, measure whether it actually saves time or improves output, then expand from there.", []]
    ]
  },
  "/marketing-for-ministries": {
    title: "Digital Marketing for Ministries & Churches | FaithCraft",
    description: "Digital marketing for ministries and churches from FaithCraft: websites, outreach, Bible study lead generation, content, social media, paid campaigns, and digital strategy.",
    eyebrow: "Marketing for ministries",
    h1: "Help more people <em>find the ministry.</em>",
    lead: "FaithCraft helps churches and ministries build digital systems that increase discovery, trust, engagement, and opportunities for real-world ministry.",
    heading: "A strong ministry message still needs distribution.",
    intro: "People search for churches, Bible studies, answers, community, events, sermons, and spiritual resources online every day. A ministry can be doing meaningful work and still remain almost invisible outside its existing circle. Digital marketing helps build the bridges that let the message travel farther.",
    sections: [
      ["Ways FaithCraft can support ministry growth", "The exact mix depends on the ministry, community, resources, and desired next step.", ["Church and ministry website strategy", "Bible study lead-generation campaigns", "Landing pages and response forms", "Sermon and long-form content repurposing", "Short-form video and social campaign planning", "Community advertising, print, QR-code, email, and text follow-up"]],
      ["Visibility should lead somewhere", "Views and impressions are not the finish line. A campaign should make it easier for someone to visit, request a resource, join a Bible study, attend an event, watch a message, ask a question, or take another meaningful step.", []],
      ["Build a system your team can sustain", "The best marketing plan is not the one with the most channels. It is the one your ministry can consistently execute. FaithCraft can simplify the system, use AI where it saves production time, and focus your team's energy on the channels most connected to the mission.", []]
    ]
  },
  "/marketing-for-christian-businesses": {
    title: "Marketing for Christian Businesses | FaithCraft",
    description: "FaithCraft helps Christian businesses and entrepreneurs with digital marketing, branding, websites, lead generation, AI marketing, content, and conversion strategy.",
    eyebrow: "Marketing for Christian businesses",
    h1: "Grow the business without disconnecting from <em>what you believe.</em>",
    lead: "FaithCraft helps Christian business owners build brands, websites, marketing systems, and AI-assisted workflows that are commercially useful and consistent with the values behind the company.",
    heading: "Professional marketing and Christian conviction are not opposites.",
    intro: "A Christian business still has to communicate a strong offer, solve a real problem, earn trust, and compete for attention. Faith can shape how you serve and how you operate without replacing the fundamentals of good marketing. FaithCraft helps you build those fundamentals with a clear strategy and modern execution.",
    sections: [
      ["Build the parts that create momentum", "Depending on the stage of the business, the highest-leverage project may be a clearer offer, a stronger website, a better follow-up system, or a marketing workflow that no longer consumes your week.", ["Brand strategy and positioning", "Conversion-focused websites and landing pages", "Lead magnets and lead-generation funnels", "Content and campaign systems", "AI-assisted production and marketing operations", "Offer, messaging, and customer journey refinement"]],
      ["Express faith with the right level of clarity", "Some Christian businesses serve an explicitly Christian audience. Others serve a broad market while operating from Christian convictions. Your marketing should reflect the real business and customer relationship instead of forcing a tone that feels performative.", []],
      ["Use technology as stewardship", "AI and automation can help reduce repetitive work, test ideas faster, and lower the cost of creating. The goal is not automation for its own sake. It is freeing time and resources for the work that requires human judgment, relationships, and responsibility.", []]
    ]
  }
};

const serviceOrder = [
  ["/christian-digital-marketing", "Christian Digital Marketing", "Strategy, websites, campaigns, content and growth."],
  ["/christian-web-design", "Christian Web Design", "Clear, credible websites designed to create action."],
  ["/christian-branding", "Christian Branding", "Positioning, messaging and identity for faith-driven brands."],
  ["/ai-marketing", "AI Marketing", "Use AI to build and market faster with human judgment."],
  ["/marketing-for-ministries", "Marketing for Ministries", "Digital outreach for churches and ministry organizations."],
  ["/marketing-for-christian-businesses", "Marketing for Christian Businesses", "Modern growth systems aligned with Christian values."]
];

const canonicalHeader = `
<header class="site-header" data-header>
  <a class="brand" href="/" aria-label="FaithCraft home"><img class="brand-logo brand-logo-header" src="/faithcraft-logo.jpg" alt="FaithCraft" width="58" height="58" /></a>
  <nav class="desktop-nav" aria-label="Primary navigation"><a href="/">Home</a><a class="nav-feature" href="/aiadvantage">The AI Advantage</a><a href="/leadgen">Lead Generator</a><a href="${bookingUrl}">Book a Call</a></nav>
  <details class="mobile-nav"><summary aria-label="Open navigation menu">Menu</summary><nav aria-label="Mobile navigation"><a href="/">Home</a><a href="/aiadvantage">The AI Advantage</a><a href="/leadgen">Lead Generator</a><a href="${bookingUrl}">Book a Call</a></nav></details>
  <a class="button button-small button-outline" href="${bookingUrl}">Book a Free Call</a>
</header>`;

const canonicalFooter = `
<footer>
  <a class="brand brand-footer" href="/" aria-label="FaithCraft home"><img class="brand-logo brand-logo-footer" src="/faithcraft-logo.jpg" alt="FaithCraft" width="112" height="112" loading="lazy" /></a>
  <div class="footer-center"><p>Strategy. Creativity. Kingdom Impact.</p><nav class="footer-nav" aria-label="Footer navigation"><a href="/">Home</a><a href="/aiadvantage">The AI Advantage</a><a href="/leadgen">Lead Generator</a><a href="${bookingUrl}">Book a Call</a></nav><a class="reading-journey-link" href="https://tryjesusmedia.com/bibleandconflictoftheages/" target="_blank" rel="noopener noreferrer">Bible and Conflict of the Ages reading journey</a></div>
  <div class="footer-contact"><a href="mailto:kal@faithcraft.agency">kal@faithcraft.agency</a><a href="sms:8162596486?body=faithcraft">816-259-6486</a><span>© <span data-year></span> FaithCraft</span></div>
</footer>`;

const serviceLinksMarkup = () => `
<section class="seo-service-links" aria-labelledby="seo-services-title">
  <span class="seo-kicker">Explore FaithCraft services</span>
  <h2 id="seo-services-title">Build the parts of your digital presence that create momentum.</h2>
  <p>FaithCraft combines Christian digital marketing, web design, branding, lead generation, and practical AI strategy for churches, ministries, Christian businesses, and faith-driven entrepreneurs.</p>
  <div class="seo-service-grid">${serviceOrder.map(([href,name,copy]) => `<a href="${href}"><strong>${name}</strong><span>${copy}</span></a>`).join("")}</div>
</section>`;

const servicePage = (path, data) => {
  const related = serviceOrder.filter(([href]) => href !== path).slice(0, 6);
  const canonical = `https://faithcraft.agency${path}`;
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${data.title}</title>
  <meta name="description" content="${data.description}" />
  <meta name="theme-color" content="#010C18" />
  <link rel="canonical" href="${canonical}" />
  <link rel="icon" href="/faithcraft-logo.jpg" type="image/jpeg" />
  <link rel="apple-touch-icon" href="/faithcraft-logo.jpg" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@600;700;800&family=Montserrat:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="/styles.css" />
  <meta property="og:type" content="website" /><meta property="og:url" content="${canonical}" /><meta property="og:title" content="${data.title}" /><meta property="og:description" content="${data.description}" /><meta property="og:image" content="https://faithcraft.agency/faithcraft-logo.jpg" />
  <meta name="twitter:card" content="summary_large_image" /><meta name="twitter:title" content="${data.title}" /><meta name="twitter:description" content="${data.description}" />
  ${criticalMobileNav}${seoStyles}
</head>
<body class="seo-page">
  <a class="skip-link" href="#main">Skip to content</a>
  ${canonicalHeader}
  <main id="main">
    <section class="seo-hero"><div class="seo-wrap"><div class="seo-crumbs"><a href="/">Home</a> / ${data.eyebrow}</div><span class="seo-eyebrow">${data.eyebrow}</span><h1>${data.h1}</h1><p class="seo-lead">${data.lead}</p><div class="seo-cta-row"><a class="button button-primary" href="${bookingUrl}"><span class="button-icon" aria-hidden="true">↗</span>Book a Free Call + Get the AI Advantage Guide</a><a class="button button-outline" href="/aiadvantage">Explore The AI Advantage</a></div></div></section>
    <section class="seo-content"><div class="seo-wrap"><div class="seo-content-grid"><article class="seo-copy"><h2>${data.heading}</h2><p>${data.intro}</p>${data.sections.map(([heading,copy,items]) => `<h3>${heading}</h3><p>${copy}</p>${items.length ? `<ul>${items.map(item => `<li>${item}</li>`).join("")}</ul>` : ""}`).join("")}<h3>Bring the goal. Let’s talk it through.</h3><p>You do not need a polished brief or all the answers first. Book a free FaithCraft call, bring the business, ministry, bottleneck, or idea, and we’ll help you identify a practical next step. When you book, you’ll also get the free AI Advantage guide.</p></article><aside class="seo-side"><strong>FaithCraft</strong><p>Strategy, creativity, technology, and AI-assisted execution for churches, ministries, Christian businesses, and faith-driven entrepreneurs.</p><a class="button button-primary" href="${bookingUrl}">Book Your Free Call</a></aside></div><div class="seo-related"><h2>Related FaithCraft services</h2><div class="seo-related-grid">${related.map(([href,name,copy]) => `<a href="${href}"><b>${name}</b><span>${copy}</span></a>`).join("")}<a href="/leadgen"><b>Bible Study Lead Generation</b><span>Outreach systems for churches and ministries.</span></a><a href="/aiadvantage"><b>The AI Advantage</b><span>Practical AI strategy for faster, leaner marketing.</span></a></div></div></div></section>
  </main>
  ${canonicalFooter}
  <script src="/script.js"></script>
</body>
</html>`;
};

const seoByPath = {
  "/": {
    title: "Christian Digital Marketing Agency | FaithCraft",
    description: "FaithCraft is a Christian digital marketing agency helping churches, ministries, Christian businesses, creators, and faith-driven organizations grow through websites, lead generation, content, advertising, and AI.",
    canonical: "https://faithcraft.agency/",
    ogTitle: "Christian Digital Marketing for Kingdom Impact | FaithCraft",
    schema: { type: "ProfessionalService", name: "FaithCraft", serviceType: "Christian digital marketing" }
  },
  "/aiadvantage": {
    title: "AI Marketing for Christian Entrepreneurs | FaithCraft",
    description: "Learn practical AI marketing for Christian entrepreneurs, small businesses, marketers, and agencies. Build brands, websites, funnels, content, offers, lead generators, and apps faster with FaithCraft.",
    canonical: "https://faithcraft.agency/aiadvantage",
    ogTitle: "The AI Advantage for Christian Entrepreneurs | FaithCraft",
    schema: { type: "Service", name: "AI Marketing Strategy", serviceType: "AI marketing for Christian entrepreneurs and small businesses" }
  },
  "/leadgen": {
    title: "Bible Study Lead Generation for Churches | FaithCraft",
    description: "FaithCraft helps churches and ministries generate Bible study leads with landing pages, community ads, print outreach, QR codes, lead capture, and follow-up systems.",
    canonical: "https://faithcraft.agency/leadgen",
    ogTitle: "Bible Study Lead Generation for Churches | FaithCraft",
    schema: { type: "Service", name: "Bible Study Lead Generation", serviceType: "Bible study lead generation for churches and ministries" }
  },
  "/faithwords": {
    title: "FaithWords – Free Bible Word Game | FaithCraft",
    description: "Play FaithWords, a free Bible word game where you find words, solve Bible-themed puzzles, and uncover Scripture. A simple Christian word puzzle from FaithCraft.",
    canonical: "https://faithcraft.agency/faithwords/",
    ogTitle: "FaithWords – Free Bible Word Game | FaithCraft",
    schema: { type: "WebApplication", name: "FaithWords", applicationCategory: "GameApplication" }
  }
};

for (const [path, data] of Object.entries(services)) {
  seoByPath[path] = {
    title: data.title,
    description: data.description,
    canonical: `https://faithcraft.agency${path}`,
    ogTitle: data.title,
    schema: { type: "Service", name: data.eyebrow.replace(/\b\w/g, char => char.toUpperCase()), serviceType: data.eyebrow }
  };
}

const schemaMarkup = (path, seo) => {
  const item = seo.schema || {};
  const graph = [
    { "@type": "Organization", "@id": "https://faithcraft.agency/#organization", name: "FaithCraft", url: "https://faithcraft.agency/", logo: "https://faithcraft.agency/faithcraft-logo.jpg", email: "kal@faithcraft.agency", telephone: "+1-816-259-6486" },
    { "@type": "WebSite", "@id": "https://faithcraft.agency/#website", url: "https://faithcraft.agency/", name: "FaithCraft", publisher: { "@id": "https://faithcraft.agency/#organization" } },
    { "@type": item.type || "WebPage", "@id": `${seo.canonical}#primary`, url: seo.canonical, name: item.name || seo.title, description: seo.description, ...(item.serviceType ? { serviceType: item.serviceType, provider: { "@id": "https://faithcraft.agency/#organization" } } : {}), ...(item.applicationCategory ? { applicationCategory: item.applicationCategory, operatingSystem: "Web" } : {}) }
  ];
  if (path !== "/") graph.push({ "@type": "BreadcrumbList", itemListElement: [{ "@type":"ListItem", position:1, name:"Home", item:"https://faithcraft.agency/" }, { "@type":"ListItem", position:2, name: item.name || seo.title, item:seo.canonical }] });
  return `<script type="application/ld+json">${JSON.stringify({ "@context":"https://schema.org", "@graph":graph })}</script>`;
};

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const path = normalizePath(url.pathname);
    if (path === "/timers/manifest.webmanifest" || Object.hasOwn(timerIcons, path)) {
      if (!["GET","HEAD"].includes(request.method)) return new Response(null,{status:405,headers:{Allow:"GET, HEAD"}});
      const icon = timerIcons[path];
      const body = icon ? Uint8Array.from(atob(icon), c => c.charCodeAt(0)) : JSON.stringify(timerManifest);
      return new Response(request.method === "HEAD" ? null : body, {headers:{
        "Content-Type":icon ? "image/png" : "application/manifest+json",
        "Cache-Control":"public, max-age=3600"
      }});
    }
    if (path === "/timers" || path === "/timers/chess") {
      if (!["GET", "HEAD"].includes(request.method)) return new Response("Method Not Allowed", { status: 405, headers: { Allow: "GET, HEAD" } });
      return new Response(request.method === "HEAD" ? null : (path === "/timers" ? timersHtml : chessHtml), {
        headers: { "Content-Type": "text/html; charset=utf-8", "X-Content-Type-Options": "nosniff" }
      });
    }
    if (path === "/privacy") {
      if (!["GET", "HEAD"].includes(request.method)) return new Response("Method Not Allowed", { status: 405, headers: { Allow: "GET, HEAD" } });
      const page = privacyHtml.replace('</head>', footerStyles + readableType + pageColorStyles(path) + '</head>').replace('</body>', sharedFooter() + '</body>');
      return new HTMLRewriter().on('a[href]', { element: colorPageLink }).transform(withStickyNavigation(new Response(request.method === "HEAD" ? null : page, { headers: { "Content-Type": "text/html; charset=UTF-8", "Cache-Control": "public, max-age=300", "X-Content-Type-Options": "nosniff" } })));
    }
    if (url.pathname.startsWith('/sling/auth/')) return handleFaithwordsAuth(request, env, ctx);
    if (url.pathname === '/sling/scripture') return serveFaithWordsScripture(request,env);
    if (isSlingPath(url.pathname)) return serveSling(request, url);
    // Consolidate the old iframe landing URL into the first-party game.
    if (path === '/faithwords' && ['GET','HEAD'].includes(request.method)) return Response.redirect(new URL('/sling/' + url.search, url.origin).href, 308);

    const service = services[path];
    const response = service
      ? new Response(request.method === "HEAD" ? null : servicePage(path, service), { status: 200, headers: { "Content-Type":"text/html; charset=UTF-8", "Cache-Control":"no-cache" } })
      : await app.fetch(request, env, ctx);

    const contentType = response.headers.get("Content-Type") || "";
    if (!contentType.includes("text/html")) return response;

    const year = new Date().getFullYear();
    const seo = seoByPath[path];
    const isGuide = path === "/aiadvantage/guide";
    const isGame = path === "/sling" || path === "/faithwords";
    const showBookingSticky = !isGame;
    const stickyHref = isGuide ? "#call-reminder" : bookingUrl;
    const stickyLabel = isGuide
      ? "You’re Booked — Prepare for Your Call"
      : (path === "/aiadvantage" ? "Book a Free AI Advice Call" : "Book a Free Call + Get the AI Advantage Guide");

    let rewriter = new HTMLRewriter()
      .on("footer", { element(element) { element.remove(); } })
      .on("head", {
        element(element) {
          element.append(footerStyles + seoStyles + bookingStickyStyles + readableType + pageColorStyles(path), { html: true });
          if (seo) element.append(schemaMarkup(path, seo), { html: true });
          if (isGuide) element.append('<meta name="robots" content="noindex,follow" />', { html: true });
        },
      })
      .on(".mobile-cta", {
        element(element) {
          element.remove();
        },
      })
      .on("body", {
        element(element) {
          element.append(sharedFooter(), { html: true });
          if (!showBookingSticky) return;
          const existingClass = element.getAttribute("class") || "";
          element.setAttribute("class", `${existingClass} has-booking-sticky`.trim());
          element.append(`<a class="site-booking-sticky" href="${stickyHref}"><span>${stickyLabel}</span><b aria-hidden="true">↗</b></a>`, { html: true });
        },
      })
      .on(".footer-contact", {
        element(element) {
          element.append(`<span class="footer-meta-line">© ${year} FaithCraft <a class="footer-faithwords-link" href="/sling/">FaithWords Bible Word Game</a></span>`, { html: true });
        },
      });

    if (seo) {
      rewriter = rewriter
        .on("title", { element(element) { element.setInnerContent(seo.title); } })
        .on('meta[name="description"]', { element(element) { element.setAttribute("content", seo.description); } })
        .on('link[rel="canonical"]', { element(element) { element.setAttribute("href", seo.canonical); } })
        .on('meta[property="og:title"]', { element(element) { element.setAttribute("content", seo.ogTitle || seo.title); } })
        .on('meta[property="og:description"]', { element(element) { element.setAttribute("content", seo.description); } })
        .on('meta[property="og:url"]', { element(element) { element.setAttribute("content", seo.canonical); } })
        .on('meta[name="twitter:title"]', { element(element) { element.setAttribute("content", seo.ogTitle || seo.title); } })
        .on('meta[name="twitter:description"]', { element(element) { element.setAttribute("content", seo.description); } });
    }

    if (path === "/") {
      rewriter = rewriter
        .on(".hero-support", { element(element) { element.setInnerContent("FaithCraft is a Christian digital marketing agency helping churches, ministries, Christian businesses, creators, and faith-driven organizations build websites, lead-generation systems, content, campaigns, and AI-powered marketing that make them easier to discover, trust, and engage with online."); } })
        .on("main", { element(element) { element.append(serviceLinksMarkup(), { html: true }); } });
    }

    if (path === '/leadgen') {
      rewriter = rewriter
        .on('head', { element(element) { element.append(materialsStyles, { html: true }); } })
        .on('.campaign-preview, .campaign-insets', { element(element) { element.remove(); } })
        .on('.leadgen-audience', { element(element) { element.after(materialsGallery, { html: true }); } });
    }
    // A second pass also colors footer and booking links inserted above.
    return new HTMLRewriter().on('a[href]', { element(element) { colorPageLink(element, path); } }).transform(withStickyNavigation(rewriter.transform(response)));
  },
};

const timerManifest = {
  "name": "Timers",
  "short_name": "Timers",
  "id": "/timers",
  "start_url": "/timers",
  "scope": "/timers",
  "display": "standalone",
  "background_color": "#010c18",
  "theme_color": "#010c18",
  "icons": [
    {
      "src": "/timers/icon-192.png",
      "sizes": "192x192",
      "type": "image/png",
      "purpose": "any maskable"
    },
    {
      "src": "/timers/icon-512.png",
      "sizes": "512x512",
      "type": "image/png",
      "purpose": "any maskable"
    }
  ]
};
const timerIcons = {
  "/timers/icon-192.png": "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",
  "/timers/icon-512.png": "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"
};
const timersHtml = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>2027 New Year’s Countdown &amp; Free Chess Timer | FaithCraft</title>
<meta name="description" content="Count down to midnight on January 1, 2027 in your local time zone, or open a free two-player chess clock for Bullet, Blitz, Rapid and custom games.">
<meta property="og:title" content="2027 New Year’s Countdown &amp; Chess Timer">
<meta property="og:type" content="website">
<meta property="og:url" content="https://faithcraft.agency/timers">
<meta property="og:description" content="Watch the countdown to 2027 in your local time zone or play timed chess with two players on one device.">
<script type="application/ld+json">
{"@context":"https://schema.org","@type":"CollectionPage","name":"2027 New Year’s Countdown and Chess Timer","url":"https://faithcraft.agency/timers","description":"Free local New Year’s countdown and two-player chess clock from FaithCraft.","hasPart":[{"@type":"WebApplication","name":"2027 New Year’s Countdown","url":"https://faithcraft.agency/timers","applicationCategory":"UtilitiesApplication","operatingSystem":"Any","isAccessibleForFree":true},{"@type":"WebApplication","name":"FaithCraft Chess Timer","url":"https://faithcraft.agency/timers/chess","applicationCategory":"UtilitiesApplication","operatingSystem":"Any","isAccessibleForFree":true}]}
</script>
<link rel="canonical" href="https://faithcraft.agency/timers">
<link rel="manifest" href="/timers/manifest.webmanifest">
<link rel="icon" href="/timers/icon-192.png">
<link rel="apple-touch-icon" href="/timers/icon-192.png">
<meta name="apple-mobile-web-app-title" content="Timers">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="application-name" content="Timers">
<meta name="theme-color" content="#010c18">
<style>
*{box-sizing:border-box}
body{margin:0;background:radial-gradient(ellipse at 50% 110%,#11474b 0%,transparent 53%),linear-gradient(#010c18,#061c30);color:#fffaf0;font-family:Arial,sans-serif}
canvas{position:fixed;inset:0;width:100%;height:100%;pointer-events:none}
header{position:absolute;top:0;width:100%;display:flex;align-items:center;justify-content:space-between;padding:clamp(14px,3vw,36px) 4vw;z-index:1}
a{color:inherit;text-decoration:none;font: bold 23px Georgia,serif;letter-spacing:-.04em}
a span{color:#efc477}
button,.chessLink{letter-spacing:normal;font:600 16px Arial;color:#ffe2a8;background:#071828bf;border:1px solid #dcb77388;border-radius:50px;display:inline-flex;align-items:center;justify-content:center;gap:10px;height:50px;padding:0 28px}
#install{position:absolute;left:50%;transform:translateX(-50%);white-space:nowrap;height:44px;padding:0 20px;cursor:pointer;background:#f4ce87;color:#06192a}
#install:hover{background:#ffdfa2}
#installHelp{max-width:min(90vw,390px);padding:26px;border:1px solid #efc47788;border-radius:20px;background:#091e2e;color:#fffaf0}
#installHelp::backdrop{background:#010c18bf}
#installHelp h2{margin:0;color:#f4ce87}
#installHelp p{display:block;margin:18px 0;line-height:1.55}
#installHelp button{cursor:pointer;height:42px}
@media(max-width:485px){header a{font-size:16px}#install{font-size:14px;padding:0 12px;gap:5px}}
@media(max-width:350px){header a{font-size:14px}#install svg{display:none}}
@media(display-mode:standalone){#install{display:none}}
[hidden]{display:none}
main{position:relative;min-height:100svh;padding:90px 0 48px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}
h1{margin:0;color:#ffdc94;font-size:clamp(12px,1.45vw,21px);font-weight:500;letter-spacing:.28em;text-transform:uppercase}
strong{display:block;margin:.05em 0 .18em;font:normal min(17vw,23vh) / 1 Georgia,serif;letter-spacing:-.04em;padding-right:.04em;background:linear-gradient(#e2a342 6%,#fff2be 36%,#eab657 71%,#ffe4a1);background-clip:text;color:transparent;filter:drop-shadow(0 2px 22px #ffbb4926)}
section{display:grid;grid-template-columns:repeat(4,1fr);width:min(94vw,1250px);font-size:min(13vw,18vh,174px);font-weight:600;line-height:1;text-shadow:0 6px 30px #010c18;font-variant-numeric:tabular-nums}
section div{position:relative}
section div+div:before{content:"";position:absolute;top:.34em;left:-.04em;border-radius:50%;width:.08em;height:.08em;background:#f2c578;box-shadow:0 .25em #f2c578}
small{display:block;color:#f9d697;text-transform:uppercase;font-size:clamp(10px,1.15vw,17px);letter-spacing:.22em;font-weight:500;margin-top:1em}
p{display:flex;align-items:center;gap:8px;color:#c1d8db;font-size:15px;margin:clamp(30px,6vh,64px) 0 26px}
@media(max-width:650px){
strong{font-size:32vw;margin:.12em 0 .32em}
small{letter-spacing:.09em}
h1{letter-spacing:.18em}
p{font-size:14px;margin-top:48px}
}
@media(max-height:500px){main{padding:38px 0 12px}strong{font-size:21vh}p{margin:14px 0}header{padding:8px 3vw}button{height:40px}a{font-size:18px}}
header nav{display:flex;gap:8px}
#openMenu{cursor:pointer;width:44px;height:44px;padding:0;border-color:#ffffff42;color:white}
#openMenu:hover,.chessLink:hover,#timerMenu button:hover{background:#245458}
#timerMenu,#timerAbout{width:min(92vw,520px);padding:24px;max-height:86dvh;background:#091e2e;color:#fffaf0;border:1px solid #efc47788;border-radius:20px}
#timerMenu::backdrop,#timerAbout::backdrop{background:#010c18bf}
#timerMenu{width:min(90vw,300px);padding:14px}
#timerMenu button{width:100%;justify-content:flex-start;border-radius:12px;cursor:pointer}
#timerMenu form button{justify-content:center;border:none}
#timerAbout h2{color:#f4ce87;margin:0}
#timerAbout h3{font-size:18px;margin:18px 0 8px}
#timerAbout p{display:block;font-size:16px;line-height:1.55;margin:0 0 18px}
#timerAbout a{font:inherit;color:#ffdc94;letter-spacing:normal;text-decoration:underline}
#timerAbout button{cursor:pointer}
@media(max-width:420px){header{padding-inline:2vw}header nav{gap:3px}#openMenu{width:40px;height:40px}#install{padding:0 9px}}
@media(max-width:365px){#install svg{display:none}header a{font-size:14px}}
@media(max-height:500px){main{padding-top:62px}}
#chooseZone,#returnYear{cursor:pointer;color:#d3eeee;background:transparent;border:0;font-size:15px;padding:0 12px;min-height:44px;height:auto}
#chooseZone:hover,#returnYear:hover{background:#143548}
#zone{border-bottom:1px dotted #89afae;padding:4px 0}
main p{margin:clamp(8px,3vh,32px) 0 12px}
#returnYear{color:#ffdb94;margin-bottom:10px}
#shareDialog{width:min(92vw,400px);padding:24px;color:#fffaf0;background:#091e2e;border:1px solid #efc47788;border-radius:20px}
#shareDialog::backdrop{background:#010c18bf}
#shareTitle{margin:0;color:#ffdc94}
#shareLink{width:100%;padding:12px;margin:18px 0;background:#102c40;border:1px solid #587689;color:white;border-radius:10px;font-size:16px}
#shareDialog form{display:flex;gap:10px}
#shareDialog button{flex:1;cursor:pointer;padding:0 8px}
#copyTimers{background:#f4ce87;color:#06192a}
#shareStatus:not(:empty){margin-top:14px}
#yearDialog{width:min(92vw,400px);padding:24px;color:#fffaf0;background:#091e2e;border:1px solid #efc47788;border-radius:20px}
#yearDialog::backdrop{background:#010c18bf}
#yearDialog h2{color:#ffdc94;margin:0 0 18px;font-size:22px}
#yearDialog input{display:block;margin:10px 0 20px;width:100%;font:24px Arial;padding:12px;color:white;background:#102c40;border:1px solid #587689;border-radius:10px}
#yearDialog form div{display:flex;gap:10px}
#yearDialog button{flex:1;padding:0 10px;cursor:pointer}
#yearDialog button[type=submit]{background:#f4ce87;color:#06192a}
section[data-wide="true"]{grid-template-columns:repeat(3,1fr);row-gap:clamp(12px,3vh,34px);font-size:min(15vw,12vh,124px)}
section[data-wide="true"] div:first-child{grid-column:1/-1;font-size:min(17vw,12vh,124px)}
section[data-wide="true"] div:nth-child(2):before{display:none}
#zones{width:min(92vw,450px);border-radius:20px;padding:20px;background:#091e2e;color:#fffaf0;border:1px solid #efc47788}
#zones::backdrop{background:#010c18bf}
#zones h2{font-size:22px;color:#ffdc94;margin:0}
#zones form{display:flex;align-items:center;justify-content:space-between;margin-bottom:14px}
#zones button,#zones input{width:100%;padding:12px;border-radius:10px;text-align:left;justify-content:start;cursor:pointer;color:#fffaf0;background:#102c40;font:16px Arial;border:1px solid #37556a}
#zones form button{width:auto;height:40px}
#zones input{cursor:text}
#zones input::placeholder{color:#b7c6d0}
#zones #deviceZone{margin:10px 0;color:#ffda91;height:auto}
#placeList{overflow:auto;overscroll-behavior:contain;max-height:45dvh}
#placeList button{border:0;background:none;height:auto}
#zones button:hover,#placeList [aria-pressed=true]{background:#1a5559}
body:has(#show[open]){overflow:hidden}
#show{position:fixed;inset:0;width:100%;height:100%;max-height:none;max-width:none;padding:0;margin:0;border:0;background:radial-gradient(ellipse at bottom,#0d3848,#010716 77%);color:white;cursor:pointer;overflow:hidden}
#show[open]{display:grid;place-items:center}
#show button{position:absolute;inset:0;width:100%;height:100%;flex-direction:column;background:none;border:0;border-radius:0;cursor:pointer;gap:1vh;padding:0;text-shadow:0 3px 18px #00101c,0 0 40px #00101c}
#show span{font:normal min(9vw,10vh) Georgia,serif}
#show b{font:normal min(31vw,36vh)/1 Georgia,serif;color:#ffe29b}
</style>
</head>
<body>
<canvas aria-hidden="true"></canvas>
<header><a href="/">Faith<span>Craft</span></a>
<button id="install"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/></svg>Install Timers</button>
<nav aria-label="Timer controls">
<button id="openMenu" aria-label="Open menu" aria-haspopup="dialog" aria-controls="timerMenu"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M3 5h18M3 12h18M3 19h18"/></svg></button>
</nav></header>
<main>
<h1 aria-live="polite"><span>New Year’s Countdown</span><strong>2027</strong></h1>
<section role="timer" aria-label="Time until 2027">
<div><span>00</span><small>Days</small></div>
<div><span>00</span><small>Hours</small></div>
<div><span>00</span><small>Minutes</small></div>
<div><span>00</span><small>Seconds</small></div>
</section>
<p><button id="chooseZone" aria-haspopup="dialog" aria-controls="zones" title="Change time zone"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4" ry="10"/><path d="M2 12h20"/></svg><span id="zone"></span><span aria-hidden="true">⌄</span></button></p>
<button id="returnYear" hidden></button>
<a class="chessLink" href="/timers/chess"><svg width="22" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><path d="M5 21h15l-2-4c3-8-2-12-8-14L9 6 3 12l3 3 6-4c0 4-5 4-5 6zM7 17h11"/><circle cx="10" cy="8.5" r=".6"/></svg>Chess Timer</a>
<noscript>Enable JavaScript to see your local countdown.</noscript>
</main>
<dialog id="shareDialog" aria-labelledby="shareTitle">
<h2 id="shareTitle">Share Timers</h2>
<input id="shareLink" aria-label="Timers link" readonly value="https://faithcraft.agency/timers">
<form method="dialog"><button type="button" id="copyTimers">Copy Link</button><button>Close</button></form>
<div id="shareStatus" role="status"></div>
</dialog>
<dialog id="yearDialog" aria-labelledby="yearTitle">
<form id="yearForm">
<h2 id="yearTitle">Change countdown year</h2>
<label for="targetYear" id="yearHint">New Year’s Day</label>
<input type="number" id="targetYear" inputmode="numeric" step="1" max="99999" required autofocus>
<div><button type="button" id="cancelYear">Cancel</button><button type="submit">Set Year</button></div>
</form>
</dialog>
<dialog id="zones" aria-labelledby="zoneTitle">
<form method="dialog"><h2 id="zoneTitle">Time zone</h2><button>Close</button></form>
<input type="search" id="searchZone" aria-label="Search time zones" placeholder="Search by city or region" autocomplete="off" autofocus>
<button id="deviceZone">Automatic</button>
<div id="placeList"></div>
</dialog>
<dialog id="show" aria-label="New Year fireworks">
<canvas id="fireworks" aria-hidden="true"></canvas>
<button><span>Happy New Year!</span><b id="celebrationYear"></b></button>
</dialog>
<dialog id="timerMenu" aria-label="Timers menu">
<button id="changeYear" aria-haspopup="dialog" aria-controls="yearDialog">Change Year</button>
<button id="fanfare">Fanfare</button>
<button id="shareTimers">Share Timers</button>
<button id="openTimerAbout" aria-haspopup="dialog" aria-controls="timerAbout">About</button>
<form method="dialog"><button>Close</button></form>
</dialog>
<dialog id="timerAbout" aria-labelledby="timerAboutTitle">
<h2 id="timerAboutTitle">About FaithCraft Timers</h2>
<h3>When does the New Year’s countdown end?</h3>
<p>Choose Change Year in the menu to count down to any future year through 99999. The countdown reaches zero at midnight on January 1 in the selected time zone. It uses your device’s time zone by default. Tap the zone below the digits to search for another city or return to Automatic.</p>
<p>At midnight, fireworks continue until you tap anywhere to start the next year’s countdown. Choose Fanfare in the menu to start the show early. If you do, you can return to the upcoming New Year after the show.</p>
<h3>Free chess timer for two players</h3>
<p>Playing across a chessboard? Open the <a href="/timers/chess">two-player chess clock</a> on one phone, tablet or computer. Choose Bullet, Blitz, Rapid or a custom time control. Tap your clock after each move to start your opponent’s turn. Switch Sides matches the clocks to your seats.</p>
<h3>How do I add Timers to my home screen?</h3>
<p>Choose Install Timers at the top of this page for the install prompt or instructions for your browser. The Timers icon opens this countdown with the chess clock one tap away.</p>
<form method="dialog"><button>Close</button></form>
</dialog>
<dialog id="installHelp" aria-labelledby="helpTitle">
<h2 id="helpTitle">Install Timers</h2>
<p id="steps"></p>
<form method="dialog"><button>Close</button></form>
</dialog>
<script>
const timerMenu=document.getElementById('timerMenu');
document.getElementById('openMenu').onclick=()=>timerMenu.showModal();
const shareDialog=document.getElementById('shareDialog');
const shareLink=document.getElementById('shareLink');
const shareStatus=document.getElementById('shareStatus');
document.getElementById('shareTimers').onclick=async()=>{
  timerMenu.close();
  if(navigator.share){
    try{
      await navigator.share({title:'FaithCraft Timers',url:shareLink.value});
      return;
    }catch(error){
      if(error.name==='AbortError')return;
    }
  }
  shareStatus.textContent='';
  shareDialog.showModal();
};
shareLink.onclick=()=>shareLink.select();
document.getElementById('copyTimers').onclick=async()=>{
  try{
    await navigator.clipboard.writeText(shareLink.value);
    shareStatus.textContent='Link copied!';
  }catch{
    shareLink.focus();
    shareLink.select();
    shareStatus.textContent='Use Copy on the selected link.';
  }
};
document.getElementById('openTimerAbout').onclick=()=>{
  timerMenu.close();
  document.getElementById('timerAbout').showModal();
};
const installButton=document.getElementById('install');
const help=document.getElementById('installHelp');
let installEvent;
if(navigator.standalone)installButton.hidden=true;
window.addEventListener('beforeinstallprompt',event=>{
  event.preventDefault();
  installEvent=event;
});
window.addEventListener('appinstalled',()=>{
  installEvent=null;
  installButton.hidden=true;
  help.close();
});
installButton.onclick=async()=>{
  if(installEvent){
    const event=installEvent;
    installEvent=null;
    try{await event.prompt();return}catch{}
  }
  const ua=navigator.userAgent;
  const ios=/iPad|iPhone|iPod/.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1);
  document.getElementById('steps').textContent=ios
    ? 'Open this page in Safari. Tap Share, then Add to Home Screen. Use the name Timers, turn on Open as Web App if shown, and tap Add.'
    : /Android/.test(ua)
    ? 'Open this page in Chrome. Tap ⋮, then Add to Home screen or Install app. Confirm Install or add a shortcut named Timers.'
    : /Macintosh/.test(ua)&&/Safari/.test(ua)&&!/Chrome|Edg|Firefox/.test(ua)
    ? 'In Safari, choose File → Add to Dock. Name the app Timers and select Add.'
    : 'In Chrome or Edge, select the install icon in the address bar or look for Install Timers in the browser menu. If installation is unavailable, bookmark this page as Timers.';
  help.showModal();
};
const byId=id=>document.getElementById(id);
const digits=document.querySelectorAll('section span');
const picker=byId('zones'), show=byId('show'), search=byId('searchZone');
const screenCanvas=byId('fireworks'), brush=screenCanvas.getContext('2d');
const autoZone=()=>Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC';
const readable=z=>z.startsWith('Etc/GMT')?'UTC'+(z[7]==='-'?'+':'−')+z.slice(8).padStart(2,'0')+':00':z.replaceAll('_',' ').replaceAll('/',' / ');
let chosenYear=0;
try{chosenYear=Number(localStorage.getItem('timers.year'))}catch{}
function rememberYear(y){
  chosenYear=y;
  try{
    if(y)localStorage.setItem('timers.year',String(y));
    else localStorage.removeItem('timers.year');
  }catch{}
}
let returnDeadline=0;
let selected='',zone,year,deadline,tick,frame;
try{selected=localStorage.getItem('timers.zone')||'';new Intl.DateTimeFormat('en',{timeZone:selected||autoZone()})}catch{selected=''}
function localParts(time,z){
  const fmt=new Intl.DateTimeFormat('en-GB',{timeZone:z,year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric',second:'numeric',hourCycle:'h23'});
  return Object.fromEntries(fmt.formatToParts(time).map(p=>[p.type,Number(p.value)]));
}
function midnight(y,z){
  const target=Date.UTC(y,0,1);
  let guess=target;
  for(let i=0;i<4;i++){
    const p=localParts(guess,z);
    const delta=target-Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute,p.second);
    if(!delta)break;
    guess+=delta;
  }
  return guess;
}
function setYear(y){
  year=y;
  deadline=midnight(y,zone);
  document.querySelector('h1 strong').textContent=y;
  document.querySelector('section').setAttribute('aria-label','Time until '+y);
  document.title=y+' New Year’s Countdown & Free Chess Timer | FaithCraft';
  const next=localParts(Date.now(),zone).year+1;
  returnDeadline=y>next?midnight(next,zone):0;
  byId('returnYear').hidden=y<=next;
  byId('returnYear').textContent='Return to '+next+' countdown';
}
function syncZone(){
  zone=selected||autoZone();
  byId('zone').textContent=readable(zone);
  const next=localParts(Date.now(),zone).year+1;
  if(!Number.isInteger(chosenYear)||chosenYear<next||chosenYear>99999)chosenYear=0;
  setYear(chosenYear||next);
}
function refresh(){
  clearTimeout(tick);
  if(show.open)return;
  if(!selected&&autoZone()!==zone)syncZone();
  const now=Date.now();
  const seconds=Math.max(0,Math.ceil((deadline-now)/1000));
  const parts=[Math.floor(seconds/86400),Math.floor(seconds/3600)%24,Math.floor(seconds/60)%60,seconds%60];
  const section=document.querySelector('section');
  const wide=String(parts[0]>=1000);
  if(section.getAttribute('data-wide')!==wide)section.setAttribute('data-wide',wide);
  digits.forEach((el,i)=>{
    const value=String(parts[i]).padStart(2,'0');
    if(el.textContent!==value)el.textContent=value;
  });
  if(!seconds){celebrate();return}
  if(!byId('returnYear').hidden && now>=returnDeadline)byId('returnYear').hidden=true;
  tick=setTimeout(refresh,1000-now%1000);
}
const yearDialog=byId('yearDialog'),yearInput=byId('targetYear');
byId('changeYear').onclick=()=>{
  timerMenu.close();
  yearInput.min=localParts(Date.now(),zone).year+1;
  byId('yearHint').textContent='Choose a year from '+yearInput.min+' to 99999.';
  yearInput.value=year;
  yearInput.setCustomValidity('');
  yearDialog.showModal();
  yearInput.select();
};
byId('cancelYear').onclick=()=>yearDialog.close();
yearInput.oninput=()=>yearInput.setCustomValidity('');
byId('yearForm').onsubmit=e=>{
  e.preventDefault();
  const y=yearInput.valueAsNumber;
  const next=localParts(Date.now(),zone).year+1;
  if(!Number.isInteger(y)||y<next||y>99999){
    yearInput.setCustomValidity('Enter a whole year from '+next+' to 99999.');
    yearInput.reportValidity();
    return;
  }
  yearDialog.close();
  rememberYear(y===next?0:y);
  setYear(y);
  refresh();
};
byId('returnYear').onclick=()=>{rememberYear(0);syncZone();refresh()};
function chooseZone(value){
  selected=value;
  try{localStorage.setItem('timers.zone',value)}catch{}
  picker.close();
  syncZone();refresh();
}
const fallback='Europe/Andorra Asia/Dubai Asia/Kabul America/Antigua America/Anguilla Europe/Tirane Asia/Yerevan Africa/Luanda Antarctica/McMurdo Antarctica/Casey Antarctica/Davis Antarctica/DumontDUrville Antarctica/Mawson Antarctica/Palmer Antarctica/Rothera Antarctica/Syowa Antarctica/Troll Antarctica/Vostok America/Argentina/Buenos_Aires America/Argentina/Cordoba America/Argentina/Salta America/Argentina/Jujuy America/Argentina/Tucuman America/Argentina/Catamarca America/Argentina/La_Rioja America/Argentina/San_Juan America/Argentina/Mendoza America/Argentina/San_Luis America/Argentina/Rio_Gallegos America/Argentina/Ushuaia Pacific/Pago_Pago Europe/Vienna Australia/Lord_Howe Antarctica/Macquarie Australia/Hobart Australia/Melbourne Australia/Sydney Australia/Broken_Hill Australia/Brisbane Australia/Lindeman Australia/Adelaide Australia/Darwin Australia/Perth Australia/Eucla America/Aruba Europe/Mariehamn Asia/Baku Europe/Sarajevo America/Barbados Asia/Dhaka Europe/Brussels Africa/Ouagadougou Europe/Sofia Asia/Bahrain Africa/Bujumbura Africa/Porto-Novo America/St_Barthelemy Atlantic/Bermuda Asia/Brunei America/La_Paz America/Kralendijk America/Noronha America/Belem America/Fortaleza America/Recife America/Araguaina America/Maceio America/Bahia America/Sao_Paulo America/Campo_Grande America/Cuiaba America/Santarem America/Porto_Velho America/Boa_Vista America/Manaus America/Eirunepe America/Rio_Branco America/Nassau Asia/Thimphu Africa/Gaborone Europe/Minsk America/Belize America/St_Johns America/Halifax America/Glace_Bay America/Moncton America/Goose_Bay America/Blanc-Sablon America/Toronto America/Iqaluit America/Atikokan America/Winnipeg America/Resolute America/Rankin_Inlet America/Regina America/Swift_Current America/Edmonton America/Cambridge_Bay America/Inuvik America/Vancouver America/Creston America/Dawson_Creek America/Fort_Nelson America/Whitehorse America/Dawson Indian/Cocos Africa/Kinshasa Africa/Lubumbashi Africa/Bangui Africa/Brazzaville Europe/Zurich Africa/Abidjan Pacific/Rarotonga America/Santiago America/Coyhaique America/Punta_Arenas Pacific/Easter Africa/Douala Asia/Shanghai Asia/Urumqi America/Bogota America/Costa_Rica America/Havana Atlantic/Cape_Verde America/Curacao Indian/Christmas Asia/Nicosia Asia/Famagusta Europe/Prague Europe/Berlin Europe/Busingen Africa/Djibouti Europe/Copenhagen America/Dominica America/Santo_Domingo Africa/Algiers America/Guayaquil Pacific/Galapagos Europe/Tallinn Africa/Cairo Africa/El_Aaiun Africa/Asmara Europe/Madrid Africa/Ceuta Atlantic/Canary Africa/Addis_Ababa Europe/Helsinki Pacific/Fiji Atlantic/Stanley Pacific/Chuuk Pacific/Pohnpei Pacific/Kosrae Atlantic/Faroe Europe/Paris Africa/Libreville Europe/London America/Grenada Asia/Tbilisi America/Cayenne Europe/Guernsey Africa/Accra Europe/Gibraltar America/Nuuk America/Danmarkshavn America/Scoresbysund America/Thule Africa/Banjul Africa/Conakry America/Guadeloupe Africa/Malabo Europe/Athens Atlantic/South_Georgia America/Guatemala Pacific/Guam Africa/Bissau America/Guyana Asia/Hong_Kong America/Tegucigalpa Europe/Zagreb America/Port-au-Prince Europe/Budapest Asia/Jakarta Asia/Pontianak Asia/Makassar Asia/Jayapura Europe/Dublin Asia/Jerusalem Europe/Isle_of_Man Asia/Kolkata Indian/Chagos Asia/Baghdad Asia/Tehran Atlantic/Reykjavik Europe/Rome Europe/Jersey America/Jamaica Asia/Amman Asia/Tokyo Africa/Nairobi Asia/Bishkek Asia/Phnom_Penh Pacific/Tarawa Pacific/Kanton Pacific/Kiritimati Indian/Comoro America/St_Kitts Asia/Pyongyang Asia/Seoul Asia/Kuwait America/Cayman Asia/Almaty Asia/Qyzylorda Asia/Qostanay Asia/Aqtobe Asia/Aqtau Asia/Atyrau Asia/Oral Asia/Vientiane Asia/Beirut America/St_Lucia Europe/Vaduz Asia/Colombo Africa/Monrovia Africa/Maseru Europe/Vilnius Europe/Luxembourg Europe/Riga Africa/Tripoli Africa/Casablanca Europe/Monaco Europe/Chisinau Europe/Podgorica America/Marigot Indian/Antananarivo Pacific/Majuro Pacific/Kwajalein Europe/Skopje Africa/Bamako Asia/Yangon Asia/Ulaanbaatar Asia/Hovd Asia/Macau Pacific/Saipan America/Martinique Africa/Nouakchott America/Montserrat Europe/Malta Indian/Mauritius Indian/Maldives Africa/Blantyre America/Mexico_City America/Cancun America/Merida America/Monterrey America/Matamoros America/Chihuahua America/Ciudad_Juarez America/Ojinaga America/Mazatlan America/Bahia_Banderas America/Hermosillo America/Tijuana Asia/Kuala_Lumpur Asia/Kuching Africa/Maputo Africa/Windhoek Pacific/Noumea Africa/Niamey Pacific/Norfolk Africa/Lagos America/Managua Europe/Amsterdam Europe/Oslo Asia/Kathmandu Pacific/Nauru Pacific/Niue Pacific/Auckland Pacific/Chatham Asia/Muscat America/Panama America/Lima Pacific/Tahiti Pacific/Marquesas Pacific/Gambier Pacific/Port_Moresby Pacific/Bougainville Asia/Manila Asia/Karachi Europe/Warsaw America/Miquelon Pacific/Pitcairn America/Puerto_Rico Asia/Gaza Asia/Hebron Europe/Lisbon Atlantic/Madeira Atlantic/Azores Pacific/Palau America/Asuncion Asia/Qatar Indian/Reunion Europe/Bucharest Europe/Belgrade Europe/Kaliningrad Europe/Moscow Europe/Simferopol Europe/Kirov Europe/Volgograd Europe/Astrakhan Europe/Saratov Europe/Ulyanovsk Europe/Samara Asia/Yekaterinburg Asia/Omsk Asia/Novosibirsk Asia/Barnaul Asia/Tomsk Asia/Novokuznetsk Asia/Krasnoyarsk Asia/Irkutsk Asia/Chita Asia/Yakutsk Asia/Khandyga Asia/Vladivostok Asia/Ust-Nera Asia/Magadan Asia/Sakhalin Asia/Srednekolymsk Asia/Kamchatka Asia/Anadyr Africa/Kigali Asia/Riyadh Pacific/Guadalcanal Indian/Mahe Africa/Khartoum Europe/Stockholm Asia/Singapore Atlantic/St_Helena Europe/Ljubljana Arctic/Longyearbyen Europe/Bratislava Africa/Freetown Europe/San_Marino Africa/Dakar Africa/Mogadishu America/Paramaribo Africa/Juba Africa/Sao_Tome America/El_Salvador America/Lower_Princes Asia/Damascus Africa/Mbabane America/Grand_Turk Africa/Ndjamena Indian/Kerguelen Africa/Lome Asia/Bangkok Asia/Dushanbe Pacific/Fakaofo Asia/Dili Asia/Ashgabat Africa/Tunis Pacific/Tongatapu Europe/Istanbul America/Port_of_Spain Pacific/Funafuti Asia/Taipei Africa/Dar_es_Salaam Europe/Kyiv Africa/Kampala Pacific/Midway Pacific/Wake America/New_York America/Detroit America/Kentucky/Louisville America/Kentucky/Monticello America/Indiana/Indianapolis America/Indiana/Vincennes America/Indiana/Winamac America/Indiana/Marengo America/Indiana/Petersburg America/Indiana/Vevay America/Chicago America/Indiana/Tell_City America/Indiana/Knox America/Menominee America/North_Dakota/Center America/North_Dakota/New_Salem America/North_Dakota/Beulah America/Denver America/Boise America/Phoenix America/Los_Angeles America/Anchorage America/Juneau America/Sitka America/Metlakatla America/Yakutat America/Nome America/Adak Pacific/Honolulu America/Montevideo Asia/Samarkand Asia/Tashkent Europe/Vatican America/St_Vincent America/Caracas America/Tortola America/St_Thomas Asia/Ho_Chi_Minh Pacific/Efate Pacific/Wallis Pacific/Apia Asia/Aden Indian/Mayotte Africa/Johannesburg Africa/Lusaka Africa/Harare';
const places=[...new Set(['UTC',autoZone(),...(Intl.supportedValuesOf?.('timeZone')||fallback.split(' ')),...Array.from({length:27},(_,i)=>i===12?'UTC':'Etc/GMT'+(i<12?'+':'')+(12-i))])];
const normalize=value=>value.toLowerCase().normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').replace(/[\\s_\\/]+/g,' ');
function listZones(){
  const list=byId('placeList'),query=normalize(search.value.trim());
  list.replaceChildren();
  const exact=search.value.trim().replaceAll(' ','_');
  let matches=places.filter(z=>normalize(z).includes(query)||normalize(readable(z)).includes(query));
  if(exact&&!matches.includes(exact)){
    try{const id=new Intl.DateTimeFormat('en',{timeZone:exact}).resolvedOptions().timeZone;
      if(!matches.includes(id))matches.unshift(id);
    }catch{}
  }
  for(const z of matches){
    const row=document.createElement('button');
    row.type='button';
    row.textContent=readable(z);
    row.setAttribute('aria-pressed',String(selected===z));
    row.onclick=()=>chooseZone(z);
    list.append(row);
  }
  if(!matches.length)list.textContent='No match. Try a nearby city in the same time zone.';
  list.scrollTop=0;
}
byId('chooseZone').onclick=()=>{
  search.value='';
  byId('deviceZone').textContent='Automatic · '+readable(autoZone());
  listZones();picker.showModal();
};
search.oninput=listZones;
search.onkeydown=e=>{if(e.key==='Enter')byId('placeList').querySelector('button')?.click()};
byId('deviceZone').onclick=()=>chooseZone('');
const colors=['#ffd36a','#53ffdb','#ff7296','#81bcff','#f2b0ff','#fff0b5'];
let particles=[],nextLaunch=0,lastFrame=0;
function fitShow(){
  if(!show.open)return;
  const d=Math.min(devicePixelRatio,1.5);
  screenCanvas.width=innerWidth*d;
  screenCanvas.height=innerHeight*d;
  brush.setTransform(d,0,0,d,0,0);
}
function launch(initial=false){
  const x=innerWidth*(.08+.84*Math.random()),y=innerHeight*(.09+.61*Math.random());
  const color=colors[Math.floor(Math.random()*colors.length)];
  if(initial)explode(x,y,color);
  else particles.push({x:x+(Math.random()-.5)*100,y:innerHeight,tx:x,ty:y,color,rocket:true,life:.8});
}
function explode(x,y,color){
  const radius=Math.min(360,Math.min(innerWidth,innerHeight)*.5)*(.65+Math.random()*.6);
  for(let i=0;i<104;i++){
    const angle=i*2.4,speed=radius*(.42+Math.random()*1.15);
    particles.push({x,y,vx:speed*Math.cos(angle),vy:speed*Math.sin(angle),life:1+Math.random()*1.3,color:i%6?color:'#ffffda'});
  }
}
function animate(ms){
  const dt=Math.min(.05,(ms-lastFrame)/1000);
  lastFrame=ms;
  if(ms>=nextLaunch){launch();nextLaunch=ms+300+Math.random()*440}
  brush.globalCompositeOperation='destination-out';
  brush.fillStyle='rgba(0,0,0,'+(1-Math.exp(-dt*10))+')';
  brush.fillRect(0,0,innerWidth,innerHeight);
  brush.globalCompositeOperation='lighter';
  brush.lineCap='round';
  for(let i=particles.length-1;i>=0;i--){
    const p=particles[i],x=p.x,y=p.y;
    p.life-=dt;
    if(p.life<=0){
      particles.splice(i,1);
      if(p.rocket)explode(p.tx,p.ty,p.color);
      continue;
    }
    if(p.rocket){
      const step=dt/(p.life+dt);
      p.x+=(p.tx-p.x)*step;
      p.y+=(p.ty-p.y)*step*(2-step);
    }else{
      p.x+=p.vx*dt;p.y+=p.vy*dt;
      const drag=Math.exp(-1.45*dt);
      p.vx*=drag;p.vy=p.vy*drag+95*dt;
    }
    brush.globalAlpha=p.rocket?1:Math.min(1,p.life)*(.55+.45*Math.random());
    brush.lineWidth=p.rocket?3:1.9;
    brush.strokeStyle=p.color;
    brush.beginPath();brush.moveTo(x,y);brush.lineTo(p.x,p.y);brush.stroke();
  }
  brush.globalAlpha=1;
  frame=requestAnimationFrame(animate);
}
function celebrate(){
  if(show.open)return;
  clearTimeout(tick);
  document.querySelectorAll('dialog[open]').forEach(d=>d.close());
  byId('celebrationYear').textContent=year;
  show.showModal();fitShow();
  lastFrame=performance.now();nextLaunch=lastFrame;
  launch(true);launch(true);
  frame=requestAnimationFrame(animate);
}
function endShow(){
  if(!show.open)return;
  cancelAnimationFrame(frame);
  particles=[];
  show.close();
  screenCanvas.width=1;
  const current=localParts(Date.now(),zone).year;
  if(chosenYear && chosenYear<=current)rememberYear(0);
  setYear(chosenYear||Math.max(current+1,year===current+1?year+1:year));
  refresh();
}
show.onclick=endShow;
show.oncancel=e=>{e.preventDefault();endShow()};
byId('fanfare').onclick=celebrate;
window.addEventListener('resize',fitShow);
document.addEventListener('visibilitychange',refresh);
window.addEventListener('pageshow',refresh);
syncZone();
refresh();

// Draw sparkling trails once per viewport size.
const canvas = document.querySelector('body > canvas'), ctx = canvas.getContext('2d');
function sky(){
  const w=innerWidth,h=innerHeight,d=Math.min(2,devicePixelRatio);
  canvas.width=w*d;canvas.height=h*d;ctx.scale(d,d);
  let seed=47;
  const random=()=> (seed=seed*16807%2147483647)/2147483647;
  function spark(x,y,size,alpha){
    ctx.globalAlpha=alpha;
    ctx.beginPath();ctx.arc(x,y,size,0,Math.PI*2);ctx.fill();
  }
  ctx.fillStyle='#fff2c8';
  for(let i=0;i<w*h/1650;i++) spark(random()*w,random()*h,random()*1.1,random()*.65);
  function burst(x,y,r,color){
    const glow=ctx.createRadialGradient(x,y,0,x,y,r);
    glow.addColorStop(0,color);glow.addColorStop(1,'transparent');
    ctx.fillStyle=glow;ctx.globalAlpha=.18;ctx.fillRect(x-r,y-r,2*r,2*r);
    for(let i=0;i<145;i++){
      const a=i*2.4,len=r*(.26+.74*random()),dx=Math.cos(a)*len,dy=Math.sin(a)*len;
      ctx.fillStyle=i%5?color:'#fff4cc';
      const start=random()*.55;
      for(let t=start;t<1;t+=.008+random()*.026){
        spark(x+dx*t,y+dy*t+r*t*t*.19,.35+random()*.92,(1-t*.75)*random());
      }
      spark(x+dx,y+dy+r*.19,random()*1.65,.75);
    }
  }
  const radius=Math.min(w*.17,h*.25);
  const gold='#ffc563',teal='#50eddd';
  burst(w*.125,h*.226,radius,gold);burst(w*.245,h*.12,radius*.43,teal);
  burst(w*.9,h*.19,radius*1.12,teal);burst(w*.775,h*.25,radius*.54,gold);
  burst(w*.035,h*.91,radius*1.15,teal);burst(w*.945,h*.89,radius,gold);
}
sky();
window.addEventListener('resize',sky);
</script>
</body>
</html>
`;

const chessHtml = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Free Online Chess Timer for Two Players | Bullet, Blitz &amp; Rapid</title>
<meta name="description" content="Play over-the-board chess with a free two-player chess clock. Choose Bullet, Blitz, Rapid or custom time controls with per-move increments on one phone or computer.">
<link rel="canonical" href="https://faithcraft.agency/timers/chess">
<meta property="og:title" content="Free Online Chess Timer for Two Players | FaithCraft">
<meta property="og:description" content="Share one device for Bullet, Blitz or Rapid chess. Choose from 18 presets or set your own time and increment.">
<meta property="og:type" content="website">
<meta property="og:url" content="https://faithcraft.agency/timers/chess">
<script type="application/ld+json">
{"@context":"https://schema.org","@type":"WebApplication","name":"FaithCraft Chess Timer","url":"https://faithcraft.agency/timers/chess","applicationCategory":"UtilitiesApplication","operatingSystem":"Any","isAccessibleForFree":true,"offers":{"@type":"Offer","price":"0","priceCurrency":"USD"},"description":"Two-player online chess clock with Bullet, Blitz, Rapid and custom time controls and Fischer increments."}
</script>
<link rel="manifest" href="/timers/manifest.webmanifest">
<link rel="icon" href="/faithcraft-logo.jpg">
<meta name="theme-color" content="#010c18">
<style>
*{box-sizing:border-box}
[hidden]{display:none!important}
body{margin:0;background:radial-gradient(ellipse at 90% 0,#0b3741,transparent 50%),#010c18;color:#fffaf2;font:16px Arial,sans-serif;min-height:100svh}
a{color:#e9ce98;text-decoration:none}
header,.row,.bar,summary,h2{display:flex;align-items:center;gap:10px}
header{justify-content:space-between;padding:24px 5%;font-size:15px}
.brand{font:bold 23px Georgia,serif;letter-spacing:-.04em;color:white}
.brand span,h2 svg,summary svg{color:#edc373}
main{width:min(94%,900px);margin:3vh auto 0;padding:0 0 36px}
h1{text-align:center;font:normal clamp(42px,6vw,70px) Georgia,serif;margin:0}
p{color:#c0d2d9;text-align:center;line-height:1.5;margin:10px auto 32px;text-wrap:balance}
.row{margin:16px 0}
h2,summary{font-size:19px;font-weight:600;margin:0}
h2{min-width:116px}
svg{width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.choices,.fields{display:grid;grid-template-columns:repeat(6,1fr);gap:9px;flex:1}
button,input,details{background:#102333;border:1px solid #294253;color:inherit;border-radius:14px;font:inherit}
button,summary{cursor:pointer;touch-action:manipulation;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent}
button{font-weight:bold;padding:13px 16px}
.choices button{padding:22px 0;font-size:clamp(17px,2vw,21px);white-space:nowrap}
.choices button span{font-size:.74em;color:#bad7d7}
@media(hover:hover){.choices button:hover,.bar button:hover,summary:hover{background:#174b50;border-color:#6bb9b0}}
button:active{filter:brightness(1.35)}
details{margin-top:24px;background:#0a1c2a}
summary{padding:17px;border-radius:14px;list-style:none}
summary::-webkit-details-marker{display:none}
summary:after{content:'+';margin-left:auto;color:#edc373}
details[open] summary:after{content:'−'}
form{padding:0 16px 16px}
.fields{grid-template-columns:repeat(3,1fr);margin:6px 0 14px}
label{font-size:14px;color:#c0d2d9}
input{display:block;width:100%;padding:12px;font-size:18px;color:white;margin-top:6px}
.primary{color:#071729;background:#f6cd82;border-color:#f6cd82}
form button{width:100%}
#game{height:100vh;height:100dvh;display:grid;grid-template-rows:1fr auto 1fr;overscroll-behavior:none}
.face{border:none;border-radius:0;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:1vh;font-size:clamp(14px,3vh,22px);background:#112539;color:#e4edf3;cursor:default;padding:0}
#white{background:#f5efe2;color:#122638}

.face b{font:700 min(22vw,22dvh)/1 Arial;font-variant-numeric:tabular-nums;letter-spacing:-.045em}
.face b.long{font-size:min(16vw,21dvh)}
.face small{font-weight:400}
#game .active{background:#11665f;color:white;cursor:pointer;box-shadow:inset 0 0 0 5px #65d5b4}
#game .active.lowTime{background:#941c32;box-shadow:inset 0 0 0 5px #ff8981;animation:timeWarning 1.6s ease-in-out infinite}
@keyframes timeWarning{
  50%{background:#bc2436;box-shadow:inset 0 0 0 8px #ffb7a9,inset 0 0 55px #ff544f80}
}
@media(prefers-reduced-motion:reduce){#game .active.lowTime{animation:none}}
#game .expired{background:#9a3236;color:white}
.bar{justify-content:center;flex-wrap:wrap;padding:12px 4px;gap:8px}
.bar button{font-size:15px;padding:12px}
.bar .primary:hover{background:#ffe3aa}
@media(max-width:760px){
header{padding:16px 5%}
main{width:91%;margin-top:10px}
p{font-size:14px;margin:8px auto 18px}
.row{display:block;margin:14px 0}
h2{margin-bottom:7px;font-size:17px}
.choices{grid-template-columns:repeat(3,1fr);gap:6px}
.choices button{padding:12px 0;border-radius:10px}
details{margin-top:16px}
summary{padding:13px;font-size:17px}
}
@media(max-height:500px){.bar{padding:5px}.face b{font-size:18dvh}}

@media (orientation:landscape) {
 #game{grid-template-columns:1fr 1fr;grid-template-rows:1fr auto}
 #white{grid-area:1/1}
 #black{grid-area:1/2}
 .bar{grid-area:2/1/3/3}
 .face b{font-size:min(15vw,32dvh)}
 .face b.long{font-size:min(11vw,30dvh)}
}
.face b{white-space:nowrap}
header a:nth-child(2){margin-left:auto}
.menuButton{padding:9px;display:flex}
dialog{width:min(92vw,550px);padding:24px;border:1px solid #486572;background:#081c2c;color:#fffaf0;border-radius:20px;max-height:88dvh}
dialog::backdrop{background:#000b}
dialog p{text-align:left;margin:12px 0 20px;line-height:1.55;text-wrap:pretty}
dialog h2{color:#f6cd82;font-size:23px}
dialog h3{font-size:17px;margin:0}
dialog form{padding:0}
#menu{width:min(90vw,300px);padding:14px}
#menu button{width:100%;text-align:left}
#menu form button{background:none;border:none;color:#edc373;text-align:center}
#party{position:fixed;inset:0;overflow:hidden;pointer-events:none}
#party i{position:absolute;width:9px;height:16px;top:-20px;animation:fall 2.6s ease-in both}
@keyframes fall{to{transform:translate(var(--drift),110dvh) rotate(720deg) rotateY(900deg)}}
#game.celebrate .expired b{animation:glow 1s ease-in-out 5}
@keyframes glow{50%{text-shadow:0 0 24px #ffc770;transform:scale(1.05)}}
@media(prefers-reduced-motion:reduce){#party i{display:none}#game.celebrate .expired b{animation:none}}
@media(max-width:400px){.bar{gap:5px}.bar button{padding:10px 8px;font-size:14px}}
@media (orientation:portrait){
 #game.swapped #white{grid-row:1}
 #game.swapped #black{grid-row:3}
 #game.swapped .bar{grid-row:2}
}
@media (orientation:landscape){
 #game.swapped #white{grid-column:2}
 #game.swapped #black{grid-column:1}
}
.bar button{min-height:44px}
#swap{color:#ffdc94}
@media(max-width:480px){.bar{gap:4px}.bar button{padding:9px 7px;font-size:14px}}
@media(max-width:365px){.bar button{font-size:13px;padding-inline:5px}}
</style>
</head>
<body>
<div id="picker">
<header><a class="brand" href="/">Faith<span>Craft</span></a><a href="/timers">← All timers</a><button class="menuButton" aria-label="Open menu" aria-haspopup="dialog" aria-controls="menu"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h18M3 12h18M3 19h18"/></svg></button></header>
<main>
<h1>Chess Timer</h1>
<p>Choose a starting time for each player. The number after + is the seconds added after each move.</p>
<div id="groups"></div>
<details>
<summary><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h4m6 0h8M3 17h9m6 0h3"/><circle cx="10" cy="7" r="3"/><circle cx="15" cy="17" r="3"/></svg>Custom</summary>
<form>
<div class="fields">
<label>Minutes<input type="number" name="minutes" min="0" max="999" required value="5" inputmode="numeric"></label>
<label>Seconds<input type="number" name="seconds" min="0" max="59" required value="0" inputmode="numeric"></label>
<label>+ Sec/move<input type="number" name="bonus" min="0" max="999" required value="0" inputmode="numeric"></label>
</div>
<button class="primary">Set clock</button>
</form>
</details>
</main>
</div>
<div id="game" hidden>
<button class="face" id="black"><span>Black</span><b></b><small></small></button>
<div class="bar">
<button id="back">Timers</button>
<button class="primary" id="toggle">Start</button>
<button id="reset">Reset</button>
<button id="swap" aria-pressed="false" title="Swap the positions of White and Black">Switch Sides</button><button class="menuButton" aria-label="Open menu" aria-haspopup="dialog" aria-controls="menu"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h18M3 12h18M3 19h18"/></svg></button>
</div>
<button class="face" id="white"><span>White</span><b></b><small></small></button>
</div>
<div id="party" aria-hidden="true" hidden></div>
<dialog id="menu" aria-label="Chess timer menu">
<button id="openAbout">About</button>
<form method="dialog"><button>Close</button></form>
</dialog>
<dialog id="about" aria-labelledby="aboutTitle">
<h2 id="aboutTitle">About the FaithCraft Chess Timer</h2>
<p>This free online chess clock lets two players share a phone, tablet or computer while playing on a physical chessboard. Both clocks face the same way. No account or download is required.</p>
<h3>Bullet, Blitz and Rapid time controls</h3>
<p>Choose one of 18 presets, from 20 seconds + 1 for Bullet to 3 + 2 for Blitz or 15 + 10 for Rapid. For a custom chess timer, set the minutes, seconds and bonus time per move.</p>
<h3>How does a chess clock with increment work?</h3>
<p>In a 3 + 2 game, each player starts with three minutes. Tap your clock after moving to add two seconds to your remaining time and start your opponent’s clock. Chess players call this a Fischer increment.</p>
<h3>How to use the two-player timer</h3>
<p>Press Start to begin White’s turn. Tap the highlighted clock after each move. Use Switch Sides to match the clocks to the board without changing either player’s time or turn. Pause stops both clocks. When either clock reaches zero, choose Restart to play again immediately with the same settings.</p>
<form method="dialog"><button class="primary">Close</button></form>
</dialog>
<script>
const get = id => document.getElementById(id);
const presets = [
  ['Bullet','M13 2c1 6-4 6-3 11-2-1-3-3-3-5-6 7-2 14 5 14s12-9 1-20Z',[[20,1],[30,0],[60,0],[60,1],[120,0],[120,1]]],
  ['Blitz','M14 2 4 14h7l-1 8 10-13h-7Z',[[180,0],[180,2],[300,0],[300,3],[300,5],[360,0]]],
  ['Rapid','M12 7v5l3 2M12 2a10 10 0 1 0 .01 0',[[600,0],[600,5],[900,0],[900,10],[1800,0],[3600,0]]]
];
for(const [name,path,options] of presets){
  const row=document.createElement('section');
  row.className='row';
  row.innerHTML='<h2><svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+path+'"/></svg>'+name+'</h2><div class="choices"></div>';
  for(const [seconds,inc] of options){
    const button=document.createElement('button');
    const unit=seconds<60?'sec':'min';
    const amount=seconds<60?seconds:seconds/60;
    button.innerHTML=amount+(seconds<60||!inc?' <span>'+unit+'</span>':'')+(inc?' + '+inc:'');
    button.title=amount+' '+unit+' per player, '+inc+(inc===1?' second':' seconds')+' added per move';
    button.setAttribute('aria-label',button.title);
    button.onclick=()=>setup(seconds,inc);
    row.lastChild.append(button);
  }
  get('groups').append(row);
}
const form=document.querySelector('#picker form');
form.oninput=()=>form.elements.seconds.setCustomValidity('');
form.onsubmit=e=>{
  e.preventDefault();
  const {minutes,seconds,bonus}=form.elements;
  const total=minutes.valueAsNumber*60+seconds.valueAsNumber;
  if(!total){
    seconds.setCustomValidity('Choose at least one second of starting time.');
    seconds.reportValidity();
    return;
  }
  setup(total,bonus.valueAsNumber);
};
const faces=[get('white'),get('black')];
let base,bonus,left,turn,deadline,state,frame,previous;
let audio, alarm, stopTimer;
function enableAudio(){
  try{
    const Context=window.AudioContext||window.webkitAudioContext;
    if(!Context)return;
    if(!audio)audio=new Context();
    if(audio.state!=='running')audio.resume().catch(()=>{});
  }catch{}
}
// Two short impacts simulate a clock plunger landing and its latch engaging.
let clickBuffer;
function mechanicalClick(){
  try{
    enableAudio();
    if(!audio)return;
    if(!clickBuffer){
      const rate=audio.sampleRate;
      clickBuffer=audio.createBuffer(1,Math.ceil(rate*.085),rate);
      const data=clickBuffer.getChannelData(0);
      for(let i=0;i<data.length;i++){
        const t=i/rate,noise=Math.random()*2-1;
        const impact=.45*noise*Math.exp(-t*550)+.23*Math.sin(2*Math.PI*720*t)*Math.exp(-t*150);
        const u=t-.018;
        const latch=u<0?0:(.33*noise*Math.exp(-u*410)+.27*Math.sin(2*Math.PI*295*u)*Math.exp(-u*97));
        data[i]=impact+latch;
      }
    }
    const source=audio.createBufferSource();
    source.buffer=clickBuffer;
    source.connect(audio.destination);
    source.start();
  }catch{}
}
function stopParty(){
  clearTimeout(stopTimer);
  if(alarm){alarm.stop();alarm.disconnect();alarm=null}
  get('party').replaceChildren();
  get('party').hidden=true;
  get('game').classList.remove('celebrate');
}
function celebrate(){
  const party=get('party');
  party.hidden=false;
  get('game').classList.add('celebrate');
  stopTimer=setTimeout(stopParty,5000);
  if(audio && audio.state==='running'){
    const gain=audio.createGain();
    alarm=audio.createOscillator();
    alarm.frequency.value=880;
    alarm.connect(gain);
    gain.connect(audio.destination);
    const start=audio.currentTime;
    gain.gain.setValueAtTime(0,start);
    for(let i=0;i<10;i++){
      const t=start+i*0.5;
      gain.gain.setValueAtTime(0,t);
      gain.gain.linearRampToValueAtTime(0.14,t+0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001,t+0.49);
    }
    alarm.start(start);
    alarm.stop(start+5);
  }
  for(let i=0;i<130;i++){
    const piece=document.createElement('i');
    piece.style.left=Math.random()*100+'%';
    piece.style.background=['#ffc354','#54e4c7','#fff7da','#ee8591'][i%4];
    piece.style.animationDelay=Math.random()*2.4+'s';
    piece.style.setProperty('--drift',(Math.random()-.5)*36+'vw');
    party.append(piece);
  }
}
document.querySelectorAll('.menuButton').forEach(button=>button.onclick=()=>{
  if(state==='running')get('toggle').click();
  stopParty();
  get('menu').showModal();
});
get('openAbout').onclick=()=>{
  get('menu').close();
  get('about').showModal();
};
window.addEventListener('pagehide',stopParty);
function setup(seconds,inc){
  stopParty();
  if(!get('picker').hidden)previous=document.activeElement;
  base=seconds;bonus=inc;left=[seconds*1000,seconds*1000];turn=0;state='ready';
  get('picker').hidden=true;get('game').hidden=false;
  window.scrollTo(0,0);
  render();
  get('toggle').focus({preventScroll:true});
}
function format(ms){
  const s=Math.ceil(ms/1000);
  return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');
}
function render(){
  clearTimeout(frame);
  faces.forEach((face,i)=>{
    const active=state==='running'&&i===turn;
    const expired=state==='ended'&&i===turn;
    face.classList.toggle('active',active);
    face.classList.toggle('expired',expired);
    face.classList.toggle('lowTime',active&&left[i]>0&&left[i]<=60000);
    face.disabled=!active;
    const b=face.querySelector('b'), time=format(left[i]);
    if(b.textContent!==time)b.textContent=time;
    b.classList.toggle('long',time.length>5);
    const hint=expired?'Time’s up':state==='ended'?'Game over':active?'Tap after your move':state==='running'?'Waiting':state==='paused'?'Paused':bonus?'+'+bonus+' sec per move':'No increment';
    const small=face.querySelector('small');
    if(small.textContent!==hint)small.textContent=hint;
  });

  get('toggle').textContent=state==='ended'?'Restart':state==='running'?'Pause':state==='paused'?'Resume':'Start';
  if(state==='running')frame=setTimeout(()=>{sync(Date.now());render()},left[turn]%1000||1000);
}
function sync(now){
  if(state!=='running')return;
  left[turn]=Math.max(0,deadline-now);
  if(!left[turn]){state='ended';celebrate()}
}
function move(i){
  if(state!=='running'||i!==turn)return;
  const now=Date.now();
  sync(now);
  if(state==='running'){
    left[i]+=bonus*1000;
    turn=1-i;
    deadline=now+left[turn];
    mechanicalClick();
  }
  render();
}
faces.forEach((face,i)=>face.onclick=()=>move(i));
get('toggle').onclick=()=>{
  if(state==='ended')setup(base,bonus);
  if(state!=='running')enableAudio();
  const now=Date.now();
  if(state==='running'){
    sync(now);
    if(state==='running')state='paused';
  }else if(state!=='ended'){
    deadline=now+left[turn];
    state='running';
  }
  render();
};
function discard(action){
  if(state==='running')get('toggle').click();
  if(state==='paused'&&!confirm('Discard the current game?'))return;
  action();
}
get('swap').onclick=()=>{
  const switched=get('game').classList.toggle('swapped');
  get('swap').setAttribute('aria-pressed',String(switched));
};
get('reset').onclick=()=>discard(()=>setup(base,bonus));
get('back').onclick=()=>discard(()=>{
  stopParty();
  get('game').hidden=true;get('picker').hidden=false;
  previous?.focus();
});
</script>
</body>
</html>
`;
