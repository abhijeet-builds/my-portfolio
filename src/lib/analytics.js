// Google Analytics 4 — loaded ONLY if a real measurement ID is supplied at build time.
// No ID is hardcoded anywhere in this repo: there isn't one to hardcode, and a fabricated
// ID would silently fail and tell nobody. Set VITE_GA_MEASUREMENT_ID in Netlify's build
// environment variables (not committed to git) to turn this on.
export function initAnalytics() {
  const id = import.meta.env.VITE_GA_MEASUREMENT_ID
  if (!id || typeof id !== 'string' || !/^G-[A-Z0-9]+$/.test(id)) return

  const script = document.createElement('script')
  script.async = true
  script.src = `https://www.googletagmanager.com/gtag/js?id=${id}`
  document.head.appendChild(script)

  window.dataLayer = window.dataLayer || []
  function gtag() { window.dataLayer.push(arguments) }
  window.gtag = gtag
  gtag('js', new Date())
  gtag('config', id, { anonymize_ip: true })
}
