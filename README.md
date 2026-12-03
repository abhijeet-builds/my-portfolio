# Abhijeet Verma — Portfolio v1.1

> Personal portfolio website built with **React 18 + Vite 6.4.6 + Tailwind CSS 3 + Three.js**

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new)

---

## ✨ Features

| Feature | Details |
|---|---|
| **Branded Loader** | `AV.` intro screen with progress bar — fades out before hero renders |
| **Warp Speed Hero** | Three.js starfield, blue/purple/white particles, HUD overlay, ENGAGE toggle |
| **⚡ Currently Learning Badge** | Animated cycling badge near hero — edit in `constants.js` |
| **Bento Grid About** | Apple-style asymmetric card grid with stats, status, CTA |
| **Gravity Attractor** | 20 tech skill particles that swarm toward cursor (Three.js) |
| **GitHub Stats** | Live cards via `github-readme-stats` API — no API key needed |
| **Corner Bracket + 3D Tilt** | Hover style 02+04 on all cards |
| **Smooth Scroll (Lenis)** | Buttery inertial scroll via Lenis.js CDN |
| **Noise / Grain Overlay** | Animated SVG grain texture adds depth to dark backgrounds |
| **Dark / Light Mode** | ☀ toggle in nav — persisted to `localStorage` |
| **Mobile Nav Drawer** | Full-screen slide-in hamburger menu for mobile |
| **Cursor Trail** | 14-dot fading trail follows the cursor |
| **Scroll Reveal** | IntersectionObserver fade-in on all sections |
| **SEO Ready** | Meta tags, Open Graph, custom SVG favicon |
| **Fully Responsive** | Breakpoints at 900px + 600px |

---

## 🗂 Project Structure

```
av-portfolio/
├── public/
│   └── favicon.svg
├── src/
│   ├── context/
│   │   └── ThemeContext.jsx        # Dark/Light mode state + localStorage
│   ├── components/
│   │   ├── layout/
│   │   │   ├── Loader.jsx          # AV. branded intro loader
│   │   │   ├── Cursor.jsx          # Dot + ring + 14-dot trail
│   │   │   ├── Navbar.jsx          # Nav + theme toggle + mobile trigger
│   │   │   ├── MobileNav.jsx       # Slide-in hamburger drawer
│   │   │   └── Footer.jsx
│   │   ├── sections/
│   │   │   ├── Hero.jsx            # Warp speed + typewriter + learning badge
│   │   │   ├── About.jsx           # Bento grid
│   │   │   ├── Experience.jsx      # Gravity canvas + timeline + skills + GitHub stats
│   │   │   ├── Projects.jsx        # Featured + regular cards
│   │   │   ├── Certifications.jsx  # 3-col cert grid
│   │   │   └── Contact.jsx         # CTA + social links
│   │   └── ui/
│   │       ├── BracketCard.jsx     # Reusable card: corner brackets + tilt
│   │       ├── CurrentlyLearning.jsx # ⚡ Animated learning badge
│   │       ├── GitHubStats.jsx     # Live GitHub stats cards
│   │       └── SectionLabel.jsx
│   ├── hooks/
│   │   ├── useLenis.js             # Smooth scroll (loads Lenis from CDN)
│   │   ├── useScrollReveal.js      # IntersectionObserver reveal
│   │   ├── useTypewriter.js        # Cycling typewriter
│   │   └── useCardTilt.js          # 3D perspective tilt
│   ├── lib/
│   │   ├── constants.js            # ← ALL content lives here
│   │   └── utils.js
│   ├── App.jsx                     # Root — loader → lenis → sections
│   ├── main.jsx
│   └── index.css                   # All styles + dark/light CSS vars
├── index.html
├── vite.config.js                  # Path aliases
├── tailwind.config.js
├── postcss.config.js
├── .eslintrc.cjs
├── .gitignore
└── package.json
```

---

## 🚀 Getting Started

```bash
# 1. Clone / unzip the project
cd av-portfolio

# 2. Install dependencies
npm install

# 3. Start dev server
npm run dev
# → http://localhost:5173
```

### Build for production
```bash
npm run build   # output: ./dist
npm run preview # preview production build
```

---

## ✏️ Updating Content

**Everything lives in `src/lib/constants.js`:**

| Export | What it controls |
|---|---|
| `SITE` | Name, email, LinkedIn, GitHub username, location |
| `CURRENTLY_LEARNING` | ⚡ Badge items — update whenever you level up |
| `TYPED_PHRASES` | Hero typewriter cycling phrases |
| `EXPERIENCE` | Employment progression, education, and bullets |
| `SKILLS` | Skill group tags |
| `GRAVITY_SKILLS` | 15 particles in the Three.js gravity canvas |
| `PROJECTS` | Evidence-grounded full-stack case studies, stack, links, and engineering highlights |
| `FRONTEND_EXPERIMENTS` | Clearly labeled frontend recreations and interaction studies |
| `CERTIFICATIONS` | Cert cards with issuer, date, color |

### Update GitHub username
Change `SITE.githubUsername` in `constants.js` — the GitHub Stats cards update automatically.

### Add your photo
Drop `photo.jpg` in `/public/` then in `About.jsx` replace:
```jsx
<div className="b-photo-inner" />
// with:
<img src="/photo.jpg" alt="Abhijeet Verma" className="b-photo-img" />
```

---

## 🌐 Deploy

### Netlify (chatbot enabled)

The chatbot uses the Netlify Function in `netlify/functions/chat.js`.

1. Connect the GitHub repository to Netlify.
2. Set the build command to `npm run build` and the publish directory to `dist`.
3. Create an Upstash Redis database and copy its REST URL and REST token.
4. Add the required server-side environment variables in Netlify:
   - `GROQ_API_KEY` — secret Groq API key.
   - `UPSTASH_REDIS_REST_URL` — HTTPS REST URL for the Upstash database.
   - `UPSTASH_REDIS_REST_TOKEN` — Upstash REST token.
5. Optionally configure these server-side controls:
   - `CHAT_GLOBAL_REQUEST_LIMIT` — default `60` requests per `CHAT_GLOBAL_REQUEST_WINDOW_SECONDS` (default `60`; maximum `3600` seconds). This fixed window expires after its first request.
   - `CHAT_GLOBAL_DAILY_REQUEST_LIMIT` — default `500` requests per UTC day.
   - `CHAT_MAX_COMPLETION_TOKENS` — default `512`, maximum `2048` tokens per completion.
   - `CHAT_REDIS_TIMEOUT_MS` — default `2000`, maximum `10000` milliseconds.
   - `CHAT_UPSTREAM_TIMEOUT_MS` — default `15000`, maximum `60000` milliseconds.
   - `GROQ_MODEL` — optional server-side model override.
6. Deploy or redeploy the site so the function receives the variables.

Netlify detects functions in `netlify/functions` and serves the chatbot endpoint used by the frontend.
The function fails closed if Upstash or Netlify's client-IP header is unavailable. It allows up to 8 requests per client IP in a shared 60-second window and applies the shared global and daily request limits above; Upstash is required for limits to work across function instances. These are usage limits, not a hard monetary spending cap. Configure Groq billing/usage controls separately. Running the function locally requires `netlify dev` with all three required variables configured.

### Vercel (static frontend)

You can also deploy the static frontend to Vercel:

1. Run `npm run build`, or connect the GitHub repository to Vercel.
2. Set the build command to `npm run build` and the output directory to `dist`.

The chatbot endpoint in this repository is a Netlify Function. Chat will require an equivalent server-side function if the site is hosted on Vercel; do not put the Groq key in frontend code or a `VITE_` variable.

---

## 🛠 Tech Stack

| Tool | Version | Purpose |
|---|---|---|
| React | 18.2 | UI framework |
| Vite | 6.4.6 | Build tool + dev server |
| Tailwind CSS | 3.4 | Utility-first styles |
| Three.js | 0.160 | Warp hero + gravity canvas |
| Lenis | 1.0 (CDN) | Smooth inertial scroll |
| Bebas Neue | — | Display headings |
| DM Mono | — | Code / labels |
| DM Sans | — | Body text |

---

## 📄 License
MIT © Abhijeet Verma

---

## 🤖 AI Chatbot Setup (Groq & GPT-OSS)

The floating **AV Assistant** sends requests to `/.netlify/functions/chat`. That server-side function calls Groq's `openai/gpt-oss-20b` model using the `GROQ_API_KEY` environment variable.

The default `openai/gpt-oss-20b` is smaller than the previously used Llama 3.3 70B model. Change it with the server-side `GROQ_MODEL` variable if needed. No live model access is implied by this configuration.

Create a key at [Groq Console](https://console.groq.com/keys) and configure the required Netlify variables described above. Never add the key to frontend code, commit it, or use a `VITE_`-prefixed variable: Vite exposes those variables in the browser bundle.

The function caps completion output at 512 tokens by default (configurable up to 2048), applies the shared IP limit, and caps global traffic at 60 requests per 60-second window and 500 requests per UTC day by default. Change these with `CHAT_GLOBAL_REQUEST_LIMIT`, `CHAT_GLOBAL_REQUEST_WINDOW_SECONDS`, and `CHAT_GLOBAL_DAILY_REQUEST_LIMIT`. There is no aggregate token accounting; the per-request completion cap and request limits do not guarantee a monetary ceiling.

In [Groq Console → Settings → Limits](https://console.groq.com/settings/limits), review your organization's RPM, RPD, and token limits; Groq says these can be customized per project, with higher limits available by subscription or request. Review usage and billing in the console and enable budget or usage alerts if your account offers them. Groq's documented API rate limits regulate throughput and are not a guaranteed spending cap; monitor usage and do not rely on rate limits alone to prevent charges.

For local chatbot development, run `netlify dev` with all required server-side variables available to the function process. Running `npm run dev` alone starts Vite and does not serve Netlify Functions.

### Chatbot tests

`npm test` uses a deterministic Redis EVAL test double that serializes concurrent script executions and validates the three-key Lua command. It does not replace testing against a real Redis deployment. The optional Upstash integration test mocks the Groq call and rewrites all limiter keys into a required test-only namespace plus a unique UUID for each run. Its cleanup guard refuses keys outside that run-specific namespace, including production `portfolio-chat:` keys.

1. Configure an Upstash Redis REST URL and token. A dedicated non-production database is recommended.
2. Set `CHAT_REDIS_INTEGRATION_URL`, `CHAT_REDIS_INTEGRATION_TOKEN`, and `CHAT_REDIS_INTEGRATION_NAMESPACE`, for example `portfolio-chat-test:staging`. The namespace must match `portfolio-chat-test:<lowercase-label>`; the test appends its own unique run ID.
3. Run `npm run test:redis`. The integration test is skipped when all three settings are absent and fails before connecting if only partially configured or the namespace is invalid.
