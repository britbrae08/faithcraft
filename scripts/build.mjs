import { mkdir, readFile, writeFile } from "node:fs/promises";

const canonicalEmail = "kal@faithcraft.agency";
const bookingUrl = "https://faithcraft.agency/aiadvantage#calendar";
const legacyEmails = ["kalmanroller@gmail.com"];
const assetVersion = "20260909-nav-fix-2";

const canonicalHeader = `    <header class="site-header" data-header>
      <a class="brand" href="/" aria-label="FaithCraft Agency home">
        <img class="brand-logo brand-logo-header" src="/faithcraft-logo.jpg" alt="FaithCraft Agency" width="58" height="58" />
      </a>
      <nav class="desktop-nav" aria-label="Primary navigation">
        <a href="/">Home</a>
        <a class="nav-feature" href="/aiadvantage">The AI Advantage</a>
        <a href="/leadgen">Lead Generator</a>
        <a href="${bookingUrl}">Book a Call</a>
      </nav>
      <details class="mobile-nav">
        <summary aria-label="Open navigation menu">Menu</summary>
        <nav aria-label="Mobile navigation">
          <a href="/">Home</a>
          <a href="/aiadvantage">The AI Advantage</a>
          <a href="/leadgen">Lead Generator</a>
          <a href="${bookingUrl}">Book a Call</a>
        </nav>
      </details>
      <a class="button button-small button-outline" href="${bookingUrl}">Book a Free Call</a>
    </header>`;

const sharedNavCriticalStyles = `    <style id="shared-nav-critical">
      @media (max-width: 980px) {
        .site-header { display: flex !important; align-items: center !important; justify-content: space-between !important; }
        .site-header .desktop-nav { display: none !important; }
        .site-header .mobile-nav { display: block !important; position: relative; z-index: 1000; margin-left: auto; margin-right: 14px; visibility: visible !important; opacity: 1 !important; }
        .site-header .mobile-nav summary { display: block !important; visibility: visible !important; opacity: 1 !important; min-width: 78px; padding: 10px 14px; border: 1px solid rgba(229,181,91,.5); border-radius: 5px; color: #e5b55b; background: rgba(199,147,65,.06); cursor: pointer; font: 800 .67rem/1.3 Montserrat, Arial, sans-serif; letter-spacing: .08em; list-style: none; text-align: center; text-transform: uppercase; }
        .site-header .mobile-nav summary::-webkit-details-marker { display: none; }
        .site-header .mobile-nav[open] summary { color: #010c18; background: #e5b55b; }
        .site-header .mobile-nav nav { position: absolute; top: calc(100% + 12px); right: 0; width: min(280px, calc(100vw - 34px)); padding: 9px; display: grid; border: 1px solid rgba(235,233,222,.14); border-radius: 8px; background: rgba(1,12,24,.98); box-shadow: 0 24px 60px rgba(0,0,0,.48); }
        .site-header .mobile-nav nav a { padding: 13px 14px; border-radius: 4px; color: #ebe9de; font: 700 .72rem/1.4 Montserrat, Arial, sans-serif; letter-spacing: .05em; text-decoration: none; text-transform: uppercase; }
      }
      @media (max-width: 760px) { .site-header > .button { display: none !important; } }
    </style>`;

const canonicalFooter = `    <footer>
      <a class="brand brand-footer" href="/" aria-label="FaithCraft Agency home">
        <img class="brand-logo brand-logo-footer" src="/faithcraft-logo.jpg" alt="FaithCraft Agency" width="112" height="112" loading="lazy" />
      </a>
      <div class="footer-center">
        <p>Strategy. Creativity. Kingdom Impact.</p>
        <nav class="footer-nav" aria-label="Footer navigation"><a href="/">Home</a><a href="/aiadvantage">The AI Advantage</a><a href="/leadgen">Lead Generator</a><a href="${bookingUrl}">Book a Call</a></nav>
        <a class="reading-journey-link" href="https://tryjesusmedia.com/bibleandconflictoftheages/" target="_blank" rel="noopener noreferrer">Bible and Conflict of the Ages reading journey</a>
      </div>
      <div class="footer-contact"><a href="mailto:kal@faithcraft.agency">kal@faithcraft.agency</a><a href="sms:8162596486?body=faithcraft">816-259-6486</a><span>© <span data-year></span> FaithCraft Agency</span></div>
    </footer>`;

const canonicalMobileCta = `    <a class="mobile-cta" href="${bookingUrl}"><span>Book a Free Call</span><b>↗</b></a>`;

const aiCalendarStyles = `    <style id="ai-calendar-styles">
      .ai-calendar-section { width: var(--container); margin: 0 auto; padding: 118px 0 130px; scroll-margin-top: 100px; }
      .ai-calendar-intro { max-width: 830px; margin: 0 auto 38px; text-align: center; }
      .ai-calendar-intro .eyebrow { justify-content: center; }
      .ai-calendar-intro h2 { margin: 18px 0 20px; }
      .ai-calendar-intro p { max-width: 690px; margin: 0 auto; color: var(--muted); }
      .ai-calendar-frame { overflow: hidden; min-height: 760px; border: 1px solid rgba(229,181,91,.28); border-radius: 12px; background: #fff; box-shadow: 0 28px 80px rgba(0,0,0,.34); }
      .ai-calendar-frame iframe { display: block; width: 100%; height: 760px; border: 0; background: #fff; }
      @media (max-width: 760px) {
        .ai-calendar-section { width: calc(100% - 20px); padding: 88px 0 105px; }
        .ai-calendar-frame, .ai-calendar-frame iframe { min-height: 720px; height: 720px; }
      }
    </style>`;

const aiCalendarSection = `      <section class="ai-calendar-section" id="calendar" aria-labelledby="calendar-title">
        <div class="ai-calendar-intro" data-reveal>
          <p class="eyebrow"><span></span>Book your free AI Advantage call</p>
          <h2 id="calendar-title">Pick a time with Kal and get <em>The AI Advantage guide free.</em></h2>
          <p>Book your free consultation below so we can talk one-on-one about your ministry or business, what you want to grow, and who you want to reach. Bring your goals, challenges, or ideas, and together we’ll identify practical ways FaithCraft and AI can help you reach more people, move faster, and make smarter use of your resources.</p>
        </div>
        <div class="ai-calendar-frame" data-reveal>
          <iframe src="https://calendly.com/kalroller/kal?hide_gdpr_banner=1" title="Book a free AI Advantage call with Kal" loading="lazy"></iframe>
        </div>
      </section>`;

const assets = [
  ["/", "public/index.html", "text/html; charset=UTF-8", "no-cache", false],
  ["/index.html", "public/index.html", "text/html; charset=UTF-8", "no-cache", false],
  ["/aiadvantage", "public/aiadvantage/index.html", "text/html; charset=UTF-8", "no-cache", false],
  ["/aiadvantage/", "public/aiadvantage/index.html", "text/html; charset=UTF-8", "no-cache", false],
  ["/aiadvantage/index.html", "public/aiadvantage/index.html", "text/html; charset=UTF-8", "no-cache", false],
  ["/leadgen", "public/leadgen/index.html", "text/html; charset=UTF-8", "no-cache", false],
  ["/leadgen/", "public/leadgen/index.html", "text/html; charset=UTF-8", "no-cache", false],
  ["/leadgen/index.html", "public/leadgen/index.html", "text/html; charset=UTF-8", "no-cache", false],
  ["/faithwords", "public/faithwords/index.html", "text/html; charset=UTF-8", "no-cache", false],
  ["/faithwords/", "public/faithwords/index.html", "text/html; charset=UTF-8", "no-cache", false],
  ["/faithwords/index.html", "public/faithwords/index.html", "text/html; charset=UTF-8", "no-cache", false],
  ["/sling", "public/sling/index.html", "text/html; charset=UTF-8", "no-cache", false],
  ["/sling/", "public/sling/index.html", "text/html; charset=UTF-8", "no-cache", false],
  ["/sling/index.html", "public/sling/index.html", "text/html; charset=UTF-8", "no-cache", false],
  ["/styles.css", "public/styles.css", "text/css; charset=UTF-8", "no-cache", false],
  ["/aiadvantage.css", "public/aiadvantage.css", "text/css; charset=UTF-8", "no-cache", false],
  ["/leadgen.css", "public/leadgen.css", "text/css; charset=UTF-8", "no-cache", false],
  ["/script.js", "public/script.js", "text/javascript; charset=UTF-8", "no-cache", false],
  ["/faithcraft-logo.jpg", "public/faithcraft-logo.jpg", "image/jpeg", "public, max-age=604800, immutable", true],
  ["/leadgen-samples/bible-decoded.webp", "public/leadgen-samples/bible-decoded.webp", "image/webp", "public, max-age=604800, immutable", true],
  ["/leadgen-samples/free-bible-guides-mailer-front.webp", "public/leadgen-samples/free-bible-guides-mailer-front.webp", "image/webp", "public, max-age=604800, immutable", true],
  ["/leadgen-samples/free-bible-guides-mailer-back.webp", "public/leadgen-samples/free-bible-guides-mailer-back.webp", "image/webp", "public, max-age=604800, immutable", true],
  ["/leadgen-samples/bible-prophecy-series.webp", "public/leadgen-samples/bible-prophecy-series.webp", "image/webp", "public, max-age=604800, immutable", true],
  ["/leadgen-samples/zoom-bible-study-brand.webp", "public/leadgen-samples/zoom-bible-study-brand.webp", "image/webp", "public, max-age=604800, immutable", true],
  ["/leadgen-samples/live-online-discussion.webp", "public/leadgen-samples/live-online-discussion.webp", "image/webp", "public, max-age=604800, immutable", true],
  ["/leadgen-samples/follow-up-resource-card.webp", "public/leadgen-samples/follow-up-resource-card.webp", "image/webp", "public, max-age=604800, immutable", true],
  ["/leadgen-samples/healing-journey-follow-up.webp", "public/leadgen-samples/healing-journey-follow-up.webp", "image/webp", "public, max-age=604800, immutable", true],
  ["/leadgen-samples/door-hanger-campaign.webp", "public/leadgen-samples/door-hanger-campaign.webp", "image/webp", "public, max-age=604800, immutable", true],
  ["/leadgen-samples/audience-campaign-creative.webp", "public/leadgen-samples/audience-campaign-creative.webp", "image/webp", "public, max-age=604800, immutable", true],
  ["/robots.txt", "public/robots.txt", "text/plain; charset=UTF-8", "public, max-age=3600", false],
  ["/sitemap.xml", "public/sitemap.xml", "application/xml; charset=UTF-8", "public, max-age=3600", false],
];

const normalizeContactEmail = (text) =>
  legacyEmails.reduce((value, email) => value.replaceAll(email, canonicalEmail), text);

const rewriteAnchorButtons = (html, href, label) => {
  let value = html.replace(/<a([^>]*class="[^"]*\bbutton\b[^"]*"[^>]*)>[\s\S]*?<\/a>/g, (_match, attrs) => {
    const cleaned = attrs
      .replace(/\s+href="[^"]*"/g, "")
      .replace(/\s+target="[^"]*"/g, "")
      .replace(/\s+rel="[^"]*"/g, "");
    return `<a${cleaned} href="${href}"><span class="button-icon" aria-hidden="true">↗</span>${label}</a>`;
  });

  value = value.replace(/<a([^>]*class="mobile-cta"[^>]*)>[\s\S]*?<\/a>/g, (_match, attrs) => {
    const cleaned = attrs
      .replace(/\s+href="[^"]*"/g, "")
      .replace(/\s+target="[^"]*"/g, "")
      .replace(/\s+rel="[^"]*"/g, "");
    return `<a${cleaned} href="${href}"><span>${label}</span><b>↗</b></a>`;
  });

  return value;
};

const normalizeSiteShell = (text, path) => {
  let value = normalizeContactEmail(text);
  if (!value.includes("<html")) return value;

  if (
    path === "/sling" || path === "/sling/" || path === "/sling/index.html" ||
    path === "/faithwords" || path === "/faithwords/" || path === "/faithwords/index.html"
  ) return value;

  value = value
    .replace(/\/styles\.css(?:\?v=[^"]*)?/g, `/styles.css?v=${assetVersion}`)
    .replace(/\/aiadvantage\.css(?:\?v=[^"]*)?/g, `/aiadvantage.css?v=${assetVersion}`)
    .replace(/\/leadgen\.css(?:\?v=[^"]*)?/g, `/leadgen.css?v=${assetVersion}`)
    .replace(/\/script\.js(?:\?v=[^"]*)?/g, `/script.js?v=${assetVersion}`);

  if (!value.includes('id="shared-nav-critical"')) {
    value = value.replace(/\s*<\/head>/, `\n${sharedNavCriticalStyles}\n  </head>`);
  }

  const headerPattern = /\s*<header\b[^>]*class="[^"]*\bsite-header\b[^"]*"[^>]*>[\s\S]*?<\/header>/;
  if (headerPattern.test(value)) {
    value = value.replace(headerPattern, `\n${canonicalHeader}`);
  } else {
    value = value.replace(/(<body[^>]*>)/, `$1\n${canonicalHeader}`);
  }

  if (value.includes("<footer")) {
    value = value.replace(/\s*<footer(?:\s+class="[^"]*")?>[\s\S]*?<\/footer>/, `\n${canonicalFooter}`);
  } else {
    value = value.replace(/\s*<\/body>/, `\n${canonicalFooter}\n  </body>`);
  }

  const isAiPage = value.includes('class="ai-page"');

  if (isAiPage) {
    if (!value.includes('id="ai-calendar-styles"')) {
      value = value.replace(/\s*<\/head>/, `\n${aiCalendarStyles}\n  </head>`);
    }
    if (!value.includes('id="calendar"')) {
      value = value.replace(/\s*<\/main>/, `\n${aiCalendarSection}\n    </main>`);
    }
    value = rewriteAnchorButtons(value, "#calendar", "Book a Call + Get the AI Advantage Guide Free");
  }

  return value;
};

const loaded = await Promise.all(
  assets.map(async ([path, file, contentType, cacheControl, binary]) => {
    const body = await readFile(file);
    return [
      path,
      {
        body: binary ? body.toString("base64") : normalizeSiteShell(body.toString("utf8"), path),
        contentType,
        cacheControl,
        encoding: binary ? "base64" : "utf8",
      },
    ];
  }),
);

const worker = `// Generated by scripts/build.mjs. Edit files in public/ instead.\n` +
`const assets = new Map(${JSON.stringify(loaded)});\n` +
`const securityHeaders = {\n` +
`  "Content-Security-Policy": "default-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; script-src 'self'; img-src 'self' data:; connect-src 'self'; frame-src https://britbrae08.github.io https://calendly.com; frame-ancestors 'none'; base-uri 'self'; form-action 'self' mailto:",\n` +
`  "Referrer-Policy": "strict-origin-when-cross-origin",\n` +
`  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",\n` +
`  "X-Content-Type-Options": "nosniff",\n` +
`  "X-Frame-Options": "DENY",\n` +
`  "Cross-Origin-Opener-Policy": "same-origin",\n` +
`};\n` +
`export default {\n` +
`  async fetch(request) {\n` +
`    const url = new URL(request.url);\n` +
`    if (request.method !== "GET" && request.method !== "HEAD") {\n` +
`      return new Response("Method Not Allowed", { status: 405, headers: { Allow: "GET, HEAD" } });\n` +
`    }\n` +
`    const asset = assets.get(url.pathname);\n` +
`    if (!asset) {\n` +
`      return new Response("Not Found", { status: 404, headers: securityHeaders });\n` +
`    }\n` +
`    const headers = new Headers(securityHeaders);\n` +
`    headers.set("Content-Type", asset.contentType);\n` +
`    headers.set("Cache-Control", asset.cacheControl);\n` +
`    const body = asset.encoding === "base64" ? Uint8Array.from(atob(asset.body), (char) => char.charCodeAt(0)) : asset.body;\n` +
`    return new Response(request.method === "HEAD" ? null : body, { status: 200, headers });\n` +
`  },\n` +
`};\n`;

await mkdir("src", { recursive: true });
await writeFile("src/worker.js", worker);
console.log(`Built src/worker.js with ${loaded.length} routes.`);
// Keep the first-party game available even when GitHub Pages is unavailable.
await import('./bundle-faithwords.mjs');

// FaithWords release v47: persistent center-wheel feedback (8112edbcd6f34d20b20d4a1e97daf201072407cd).

// FaithWords v48: 20 ten-level journey maps (b94b35279af9b5deea0e2b87a7089400ce3bb2b8).

// FaithWords v49: 20 unique route and terrain layouts (1cf6307b003360d36ab4b448eef93205bbc8aefb).

// FaithWords v50: lifecycle sync and renewable Google authorization (87a3a1293359d47720fe6eaf63c25fe38bbc91e4).

// FaithWords v51: gameplay motion and horizontal map navigation (a104f9bd84e8e2520f131ecfbb2f04f7efee6ac3).

// FaithWords v52: double animation durations (f05378c1593a14b45e51d7bd194cdb92e64b43c7).

// FaithWords v53: persistent first-party cloud saves and automatic sessions (50e4f3c7dc405ce515f429499a5a9902204d6f82).

// FaithWords v54: repair completed-by-hints crosswords including Level 78 (e5284e3e431a036d25133fdbfbe0884df4e9bb70).

// FaithWords v55: darker locked journey markers (f604ddbc642b5c4917217afad51fa24d24edc9ef).

// FaithWords v56: 300 levels, larger letter wheels and ten more unique maps (425f527ee6cd43e5f2a041e5756fdb5fa04b4b47).

// FaithWords v57: dark gray locked journey markers (ab32f621617bdcb1fbca78682440be4e2c57030d).

// FaithWords v58: plucked harp gameplay sounds (c7a6d13b41732b5ec7f5ecfaa7b589a5503b006c).

// FaithWords v59: two-second five-plus-letter fanfare (cde1f5fb56883687f4e2b6197bfde491d27b88dc).

// FaithWords v60: reward journey, challenges, collectibles and Word Rush (dad2a37f1b80dc7b15f5fcb2694e905c9b734785).

// FaithWords v61: completion XP, personal-best stars and illuminated trail (bc5ca801ba49e60edaf11bae47fa9ab8c03475f3).

// FaithWords v62: daily puzzle launch and separated mobile HUD (5c1e2262646816c4dd01bae0d4f41c3d2a7e2eba).

// FaithWords v63: completed boards stay filled, explicit clear preserves progression (75cac74f135c172be2b1cc401aa1d53acdc3e402).

// FaithWords v64: nighttime backgrounds, high contrast words and scrambled Word Rush (98d83ebd676b2fd33defdd37a94520d8e3abed95).

// FaithWords v65: escalating five-to-nine-letter harp and screen fanfares (c0a46c7104010ca2577a5c3d3d0bfc612085d27c).

// FaithWords v66: completed-level Clear button and custom confirmation (710f518e75387105d0dab75a2d8fbc4476b1765b).

// FaithWords v67: readable dark mode menu and accessibility controls (746c36513fa13460f2cc8b2301e080b0e8bf179b).

// FaithWords v68: Sunday weeks, hint price swap, day/night skins, streamlined menu and FFB link (13ee74cd4836ae7e11d94c2efbe9076117004b0f).

// FaithWords v69: viewport-fitting completion popup, persistent footer and high contrast hint balance (0ae86e1b78ec9665b6b8588173b93f99e1ab85fe).

// FaithWords v70: left-aligned title and rank with centered install control (9c8516447891f393380f67f7b6f87ce9ad1f8293).

// FaithWords v71: retain daily, mini and challenge board discoveries and hints (c75baa25086589b6658e494b0c4883e728697ee2).

// FaithWords v72: two-finger crossword pinch zoom and continuous one-finger panning (4cb5ad7d4f90fc8eab9341480805422e2141607e).

// FaithWords v73: authenticated global lifetime XP leaderboard (130b6be0d34439cca765d54aca16b1d5ec22b329).

// FaithWords v74: grand prize certificate, reveal, 300-level progress and leaderboard date (1c8fa8b47f105f7f386ffbcf6851a84c94a479d9).

// FaithWords v75: search metadata, About menu and canonical game sitemap entry (649bfb06b82a182a2265c549794908f453049a65).

// FaithWords v77: simplified completion reviews, last-attempt stats and licensed NIV integration (a56e69328b331364f916f65f6a50453611ca8c87).

// FaithWords v78: actual KJV passages for all 300 levels, bundled for offline reading (2651c44281f35df2db6e31c52f163437f2c81329).

// FaithWords v79: classic green/cream board-game visual refresh; gameplay, geometry and state unchanged (c64ddfe348c34075c3b4ebcd073cadd6941bc1bb).

// FaithWords v80: always-visible Previous and completion-gated Next, direct adjacent level navigation (f25ffc573e5661797077a076060bf74eb86a532a).

// FaithWords v81: wheel-side control stacks, permanent Stats and Clear, first-completion-only popups, no leaderboard hide button (ede80522f325e3bf0b66708fcc1141f190f767df).

// FaithWords v82: permanent animated golden map-completion badges (c63b1091f4f9a858e9cf4f336dcaa4b62aa35f50).

// FaithWords v83: next collection reward previews, rank/XP requirements and progress (d2e747c7e63b2acd1a72f526a1438323622dc604).

// FaithWords v84: circular animated completion medallions inside the least occupied map corner (209374243e06535c9bd1d9e5d06221b3ba7275c8).

// FaithWords v85: expanded milestone collections, actual skins/sound profiles, longest answer per map (30aef9a375df519bb60eb2e5160e817f1cf0fdf0).

// FaithWords v86.1: all 300 levels playable, grey unfinished stops, enabled navigation/reset/stats, special puzzle clear sync (c9171b98ba07975a8b9f51d97bcb3868904339ea).
