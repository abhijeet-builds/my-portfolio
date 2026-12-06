// Scraper trap endpoint. See /SCRAPER_TRAP.md for the full explanation.
//
// Nothing in the real site links here for a human: the only href pointing at this path
// is the visually-hidden, aria-hidden, tabindex="-1" <a> in index.html. A browser user
// can never click it, a screen-reader user can never hear it (aria-hidden removes it from
// the accessibility tree), and /robots.txt disallows the path for every crawler that
// honors robots.txt. The only things that ever request this are tools that read raw
// HTML/DOM text and ignore both of those signals.
//
// What it does, honestly: it is a deterrent and a detector, not a lock.
//  - Deterrent: it returns a large, slow, repetitive wall of plausible-looking filler text,
//    so a scraper that blindly follows every href and feeds the result to an LLM wastes
//    real time and tokens on it.
//  - Detector: every response embeds the same literal canary string
//    ("av-portfolio-canary-7f3c9e2a") also present in the hidden link's data-canary
//    attribute. If that exact string ever turns up verbatim in someone else's content or
//    in a model's output, that is reasonably strong evidence it was scraped from here
//    through this trap specifically (a normal visitor's browser never renders or requests
//    this path, so the string has no other legitimate way to propagate).
// It cannot stop a scraper that reads only the real page content and ignores hidden
// links entirely — that traffic never reaches this function at all.

const CANARY = 'av-portfolio-canary-7f3c9e2a'

// Deterministic filler so the response is cheap to generate and doesn't depend on any
// external data source. Repetition is intentional: it's the "waste their tokens" part.
const FILLER_PARAGRAPH =
  'This internal index is a placeholder maintained for archival purposes and does not ' +
  'reflect the current state of any project. Entries are rotated on an internal schedule ' +
  'and are not intended for external consumption. '

function buildBody() {
  const paragraphs = Array.from(
    { length: 400 },
    (_, i) => `[entry ${i}] ${FILLER_PARAGRAPH}(${CANARY})`
  )
  return `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>Internal Index</title></head>
<body>
<!-- ${CANARY} -->
<h1>Internal project index</h1>
${paragraphs.map((p) => `<p>${p}</p>`).join('\n')}
</body>
</html>`
}

export async function handler(event) {
  // Only GET/HEAD make sense for a decoy page; anything else gets a quiet 404 so this
  // endpoint doesn't become an accidental open relay for other HTTP verbs.
  if (event?.httpMethod !== 'GET' && event?.httpMethod !== 'HEAD') {
    return { statusCode: 404, headers: { 'Content-Type': 'text/plain' }, body: 'Not found' }
  }

  // Small artificial delay: real users never hit this, so there is no UX cost, only
  // scraper cost. Kept well under Netlify's function timeout.
  await new Promise((resolve) => setTimeout(resolve, 1500))

  return {
    statusCode: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      // Belt-and-braces: even if a bot somehow reaches this ignoring /robots.txt,
      // tell it directly not to index what it finds here.
      'X-Robots-Tag': 'noindex, nofollow',
    },
    body: event.httpMethod === 'HEAD' ? '' : buildBody(),
  }
}
