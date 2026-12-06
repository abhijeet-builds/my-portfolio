# Scraper trap — what it is, what it isn't

You asked for the `qybaihe/bla` ("Blind LLM Agents") trap. I didn't wire that package in, and
here's the honest reason: its own docs describe an MCP server with "25 tools your coding agent
calls on its own" and a one-command `npx bla-agents harden .` that registers itself with your
coding agent's tool list. That's a third-party package asking an AI assistant to pull it in and
run its tools autonomously against your project — which is exactly the shape of a supply-chain
/ prompt-injection risk, independent of whether the package itself is legitimate. I'm not going
to execute or install unreviewed code that specifically markets itself as something an AI agent
should run on its own say-so, and (separately) this sandbox has no network access to `npm`
anyway, so `npx` would've failed outright.

What I built instead is the same *spirit* — waste a scraper's time, detect if your content was
taken — using only code you can read line by line, with nothing that phones home or installs
anything.

## The three pieces

1. **`robots.txt`** — explicit `Disallow: /` for named AI-training crawlers (GPTBot, CCBot,
   ClaudeBot, Google-Extended, Bytespider, etc.), plus a disallow on the trap path itself.
   `Google-Extended` only opts out of Gemini/AI-features training data — it does **not** touch
   normal Googlebot search indexing, so this doesn't hurt your SEO.
2. **Hidden honeypot link** — one `<a>` in `index.html`, styled via `.trap-link` (clipped to
   1px, not `display:none`, specifically so it still shows up in a raw HTML/DOM scrape) and
   marked `aria-hidden="true" tabindex="-1"`. A sighted visitor never sees it, a screen-reader
   user never hears it (removed from the accessibility tree), a keyboard user can't tab to it.
   Only something parsing the raw page source finds it.
3. **Decoy endpoint** (`netlify/functions/av-internal-index.js`) — what that link points to.
   Returns a large wall of deterministic filler text with a canary string
   (`av-portfolio-canary-7f3c9e2a`) embedded in it, with a 1.5s artificial delay and
   `X-Robots-Tag: noindex, nofollow`.

## What this actually buys you

- **Deterrent**: a scraper that blindly follows every link and feeds pages to an LLM burns
  real time and tokens on 400 paragraphs of filler it didn't need to fetch.
- **Detection, not prevention**: if the literal string `av-portfolio-canary-7f3c9e2a` ever
  turns up verbatim in someone else's content or a model's output, that's reasonably strong
  circumstantial evidence your trap page was scraped — a normal visitor's browser never
  requests or renders that path, so the string has no other legitimate way to propagate.
- **It does nothing** against a scraper that only reads the real, visible page content and
  ignores hidden links entirely — that traffic never touches the trap at all. No client-side
  trick can stop a determined copier from reading what's genuinely rendered on the page; this
  only catches crawlers greedy enough to follow every `<a>` tag they find.

If you want something stronger later (e.g. fingerprinting repeat non-browser clients by
request pattern, or a Cloudflare-style challenge in front of the whole site), that's a bigger,
separate piece of infrastructure — say the word and I'll scope it properly rather than bolt it
on here.
