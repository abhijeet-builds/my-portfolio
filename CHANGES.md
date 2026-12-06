# Portfolio audit & changes

Audited against the two checklists in your screenshots (the generic "ship it safely" security
list, and the SEO list) plus the BLA anti-scraping request. One item at a time: what the
checklist asked for, whether `av-portfolio-project.zip` already had it, and — only where it
didn't — what I added and why. Items that don't apply to a static one-page portfolio with no
login/database are called out as not applicable rather than padded out with busywork.

## Security checklist

| Item | Status before | What I did |
|---|---|---|
| Hide API keys | **Already done.** `GROQ_API_KEY` is read from `process.env` in `netlify/functions/chat.js`, never in client code; `.env*` is git-ignored. | Nothing. |
| Keep secrets off GitHub | **Already done.** Same as above. | Nothing. |
| Protect admin routes | N/A — no admin area exists. | Nothing. |
| Add secure login | N/A — no accounts/auth in this app. | Nothing. |
| Users see own data | N/A — no user data is stored at all. | Nothing. |
| Validate form inputs | **Already done.** `parseMessages()` in `chat.js` bounds body size, message count, per-message size, and role. | Nothing. |
| Rate-limit logins | N/A (no login), but the one real endpoint (chat) **already has** per-IP + global + daily rate limits via Upstash Redis. | Nothing. |
| Use HTTPS | **Already enforced** — Netlify serves HTTPS by default; the Redis REST URL is checked to be `https:` only. | Nothing. |
| Hash passwords | N/A — no passwords anywhere. | Nothing. |
| Lock down database | N/A — no database; Redis is accessed only server-side via a scoped REST token. | Nothing. |
| Disable debug mode | **Already fine.** `vite.config.js` has `sourcemap: false`; no `debugger` statements; the one `console.error` only logs an error message, no secrets. | Nothing. |
| Back up daily | N/A — static site, nothing stateful to back up. | Nothing. |
| Hide internal errors | **Already done.** Every error path in `chat.js` returns a generic message, never a stack trace or upstream body. | Nothing. |
| Remove unused code | Spot-checked — didn't find dead code worth pulling. | Nothing. |
| Run a security audit | This table is that audit. | — |
| **General security headers** | **Missing entirely** — no `netlify.toml`/`_headers` file existed, so there were zero security headers in production. | **Added** `netlify.toml` with `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` locking camera/mic/geolocation/payment. This wasn't on the checklist by name but is the same category of work and was a real, concrete gap. |

## SEO checklist

| Item | Status before | What I did |
|---|---|---|
| Server-side rendering | Not present — this is a Vite SPA. **Left as-is**: switching rendering strategy is a framework-level change (Next.js/Remix-style rewrite), way outside "fix what's missing," and the page is a single static view so the SEO cost is small. Flagged here, not silently fixed. |
| robots.txt | **Already present**, just minimal. Extended it (see "Scraper trap" below) rather than replacing its meaning. |
| sitemap.xml | **Already present and correct.** | Nothing. |
| Unique title tags | Single-page site → only one title exists by construction. N/A beyond what's there. | Nothing. |
| Meta descriptions | **Already present**, good length. | Nothing. |
| One H1 per page | **Already correct** — exactly one `<h1>` in `Hero.jsx`. | Nothing. |
| Canonical tags | **Already present** in `index.html`. | Nothing. |
| Open Graph images | **Missing** — `og:title`/`og:description`/`og:url` existed, but no `og:image` at all, so link previews on Slack/Discord/LinkedIn/etc. rendered with no image. | **Added** a generated 1200×630 `public/og-image.png` (on-brand, built from the same name/role/stack already in `constants.js` — nothing invented) plus `og:image`, `og:image:width/height/alt`, `og:locale`, and a full Twitter Card block (none of that existed either). |
| Custom 404 page | **Missing** — no `public/404.html`, so broken links hit Netlify's default error page. | **Added** `public/404.html`, dark-themed to match the site, with a link home. |
| 301 redirects | No broken/renamed URLs exist to redirect from. N/A right now. |
| Alt text | **Already done** — the one real `<img>` (`About.jsx`) has a descriptive `alt`. | Nothing. |
| WebP images | **Already done** — the photo is already `.webp`. | Nothing. |
| Lazy loading | **Already done** — `loading="lazy" decoding="async"` on the same image. | Nothing. |
| Organization schema | Skipped on purpose — this is a `Person` schema (already present and correct for a personal portfolio); adding `Organization` schema for an individual's site is the "unnecessary shit" you asked me to leave out. |
| Breadcrumbs | N/A — single-page site, there's no navigation hierarchy to show a breadcrumb trail for. |
| Internal links | **Already done** — nav anchors link to every section (`#about`, `#experience`, etc.). | Nothing. |
| Google Analytics | **Missing**, but I'm not faking a tracking ID to "complete" this. **Added** `src/lib/analytics.js`, wired from `main.jsx`: it loads GA4 only if `VITE_GA_MEASUREMENT_ID` is set as a real Netlify build env var. No ID ships in the repo. |
| Search Console | **Already done** — `public/google6c28e7d41393fcd3.html` verification file is present. | Nothing. |
| Privacy policy | **Missing** — and this one's real, not decorative: the chat widget sends your messages to a third-party (Groq) and the rate limiter hashes visitor IPs. That's an actual data flow that should be disclosed. **Added** `public/privacy.html` describing exactly what this site does, linked from the footer. It's written in plain language, not legal boilerplate, and says so — it is **not** a substitute for real legal review if you ever need GDPR/CCPA-level compliance. |
| Working contact form | The "Get In Touch" section uses a `mailto:` link, not a `<form>`. **Left as-is**: a `mailto:` link is a working way to contact you, and building a real form means a new serverless endpoint with its own spam/validation/rate-limiting surface (i.e. a second `chat.js`-sized feature) — that's scope creep for a checklist tick, not a "missing thing," so I didn't invent it. Say the word if you actually want a form instead of mailto and I'll build it properly, with the same rate-limiting rigor as `chat.js`. |

Everything from the second screenshot's extra items (FAQ schema, "link orphan pages," "backlink
from Forbes," "AI content" flag, redirect chains) is either not applicable to a one-page site
or outside anything I can implement for you (a Forbes backlink isn't something code produces) —
skipped, per "no unnecessary shit."

**Correction (after first delivery):** the first `robots.txt` I shipped disallowed every AI
bot it named, including `ChatGPT-User` and `PerplexityBot`. Those aren't training crawlers —
they're the agents that fire when someone asks ChatGPT/Perplexity to look at this exact URL,
which is exactly how a recruiter would discover this portfolio through an AI assistant.
Blocking them worked against your own job-search goal. Fixed: `robots.txt` now disallows only
real training crawlers (`GPTBot`, `ClaudeBot`, `CCBot`, `Google-Extended`, `Bytespider`,
`Meta-ExternalAgent`, `Omgilibot`, `Diffbot`) and explicitly allows the search/user-initiated
ones (`OAI-SearchBot`, `ChatGPT-User`, `PerplexityBot`, `Perplexity-User`, `Claude-SearchBot`,
`Claude-User`). I also dropped `anthropic-ai` and `Claude-Web` from the first version — those
are retired identifiers, not current ones.

## Scraper trap (your BLA request)

I did **not** install `qybaihe/bla`. Short version: its own docs describe an MCP server with
tools your coding agent registers and calls "on its own," and a one-command installer meant to
be run by an AI agent against your project. That's a real supply-chain / prompt-injection shape
regardless of whether the package itself is legitimate, so I'm not pulling in and executing
unreviewed code that's specifically designed to get an AI assistant to run it autonomously.
Separately, this sandbox has no network access, so `npx` would have failed outright anyway.

What I built instead, by hand, with nothing that installs or phones home:

- `robots.txt` now explicitly disallows named AI-training crawlers (GPTBot, CCBot, ClaudeBot,
  Google-Extended, Bytespider, etc.) — a courtesy signal honored only by crawlers that respect
  robots.txt in the first place.
- A hidden honeypot link in `index.html` (`.trap-link` class — clipped, not `display:none`, so
  it still shows up in a raw HTML scrape; `aria-hidden` + `tabindex="-1"` so a real visitor,
  including screen-reader users, never sees or reaches it).
- A decoy endpoint (`netlify/functions/av-internal-index.js`) that link points to: a wall of
  filler text carrying a unique canary string, with an artificial delay.

Full honest writeup of what this does and doesn't accomplish is in **`SCRAPER_TRAP.md`** —
short version: it's a deterrent + a detector, not a lock. It cannot stop a scraper that only
reads your real, visible page content.

## Files changed

- `index.html` — OG image/Twitter Card meta, theme-color, AI-training opt-out meta, hidden trap
  link.
- `src/index.css` — `.trap-link` styles, footer link color.
- `src/components/layout/Footer.jsx` — privacy link.
- `src/main.jsx` — calls `initAnalytics()`.
- `public/robots.txt` — rewritten with AI-crawler disallows + trap path.

## Files added

- `public/og-image.png` — generated OG/Twitter preview image.
- `public/404.html` — themed custom 404.
- `public/privacy.html` — privacy policy.
- `src/lib/analytics.js` — gated GA4 loader.
- `netlify.toml` — build config, security headers, trap redirect.
- `netlify/functions/av-internal-index.js` — decoy endpoint for the trap.
- `SCRAPER_TRAP.md` — honest writeup of the trap.
- `CHANGES.md` — this file.

## Not built here / verify yourself

I don't have network access or your Netlify project in this session, so **none of this has been
built or deployed** — I only reviewed the source. Before you ship:

```bash
npm install
npm run build
npm run preview   # smoke-test locally
```

Then on Netlify specifically:
- Confirm the redirect for `/__av-internal-index/` actually resolves to the function (hit it
  directly once after deploy and check you get the filler page + a `1500`ms-ish delay).
- Paste `https://abhijeetbuilds.netlify.app/` into Facebook's Sharing Debugger / Twitter's Card
  Validator / LinkedIn's Post Inspector to confirm `og-image.png` actually renders (those tools
  cache aggressively, so a re-scrape may be needed).
- If you want analytics on, set `VITE_GA_MEASUREMENT_ID` in Netlify's build environment
  variables and redeploy — without it, `analytics.js` is a no-op.
