import { createHash } from 'node:crypto'
import { isIP } from 'node:net'

const MODEL_DEFAULT = 'openai/gpt-oss-20b'
const COMPLETION_TOKENS_DEFAULT = 512
const COMPLETION_TOKENS_MAX = 2048
const REQUEST_BODY_BYTES_MAX = 32 * 1024
const MESSAGE_COUNT_MAX = 20
const MESSAGE_CONTENT_BYTES_MAX = 16 * 1024
const RATE_LIMIT_REQUESTS = 8
const RATE_LIMIT_WINDOW_SECONDS = 60
const RATE_LIMIT_TIMEOUT_MS_DEFAULT = 2000
const RATE_LIMIT_TIMEOUT_MS_MAX = 10000
const GLOBAL_REQUEST_LIMIT_DEFAULT = 60
const GLOBAL_REQUEST_LIMIT_MAX = 100000
const GLOBAL_REQUEST_WINDOW_SECONDS_DEFAULT = 60
const GLOBAL_REQUEST_WINDOW_SECONDS_MAX = 3600
const GLOBAL_DAILY_REQUEST_LIMIT_DEFAULT = 500
const GLOBAL_DAILY_REQUEST_LIMIT_MAX = 100000
const UPSTREAM_TIMEOUT_MS_DEFAULT = 15000
const UPSTREAM_TIMEOUT_MS_MAX = 60000

const RATE_LIMIT_SCRIPT = `
local function increment(key, expiry)
  local count = redis.call('INCR', key)
  if count == 1 then
    redis.call('EXPIRE', key, expiry)
  end
  return {count, redis.call('TTL', key)}
end
local ip = increment(KEYS[1], ARGV[1])
local global_window = increment(KEYS[2], ARGV[2])
local global_day = increment(KEYS[3], ARGV[3])
return {ip[1], ip[2], global_window[1], global_window[2], global_day[1], global_day[2]}
`

const jsonResponse = (statusCode, body, headers = {}) => ({
  statusCode,
  headers: { 'Content-Type': 'application/json', ...headers },
  body: JSON.stringify(body),
})

const errorResponse = (statusCode, message, headers = {}) =>
  jsonResponse(statusCode, { error: { message } }, headers)

function getPositiveIntegerEnv(name, defaultValue, maximum) {
  const value = process.env[name]
  if (value === undefined || value === '') return defaultValue
  if (!/^\d+$/.test(value)) return null

  const parsed = Number(value)
  return Number.isSafeInteger(parsed) && parsed > 0 && parsed <= maximum ? parsed : null
}

function getRateLimitConfig() {
  const restUrl = process.env.UPSTASH_REDIS_REST_URL?.trim()
  const restToken = process.env.UPSTASH_REDIS_REST_TOKEN?.trim()
  if (!restUrl || !restToken) return null

  try {
    const url = new URL(restUrl)
    if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash) {
      return null
    }
    return { url: url.toString().replace(/\/+$/, ''), token: restToken }
  } catch {
    return null
  }
}

function getClientIp(headers = {}) {
  const entry = Object.entries(headers).find(
    ([name]) => name.toLowerCase() === 'x-nf-client-connection-ip'
  )
  if (typeof entry?.[1] !== 'string') return null

  const ip = entry[1].trim()
  return isIP(ip) ? ip : null
}

async function consumeRateLimit(config, ip) {
  const now = new Date()
  const dayKey = now.toISOString().slice(0, 10)
  const nextUtcDay = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1)
  const secondsUntilUtcDay = Math.max(1, Math.ceil((nextUtcDay - now.getTime()) / 1000))
  const ipKey = `portfolio-chat:rate:${createHash('sha256').update(ip).digest('hex')}`
  const globalWindowKey = `portfolio-chat:global:requests:window:${config.globalWindowSeconds}`
  const globalDayKey = `portfolio-chat:global:requests:day:${dayKey}`
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), config.redisTimeoutMs)

  try {
    const response = await fetch(`${config.url}/`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify([
        'EVAL',
        RATE_LIMIT_SCRIPT,
        '3',
        ipKey,
        globalWindowKey,
        globalDayKey,
        String(RATE_LIMIT_WINDOW_SECONDS),
        String(config.globalWindowSeconds),
        String(secondsUntilUtcDay),
      ]),
      signal: controller.signal,
    })
    if (!response.ok) return null

    const data = await response.json()
    if (data?.error || !Array.isArray(data?.result) || data.result.length !== 6) return null

    const [ipCount, ipTtl, globalWindowCount, globalWindowTtl, globalDayCount, globalDayTtl] =
      data.result.map(Number)
    const counters = [
      [ipCount, ipTtl],
      [globalWindowCount, globalWindowTtl],
      [globalDayCount, globalDayTtl],
    ]
    if (
      counters.some(([count, ttl]) =>
        !Number.isSafeInteger(count) || count < 1 || !Number.isSafeInteger(ttl) || ttl < 0
      )
    ) {
      return null
    }

    const exceededTtls = []
    if (ipCount > RATE_LIMIT_REQUESTS) exceededTtls.push(ipTtl)
    if (globalWindowCount > config.globalRequestLimit) exceededTtls.push(globalWindowTtl)
    if (globalDayCount > config.globalDailyRequestLimit) exceededTtls.push(globalDayTtl)

    return {
      limited: exceededTtls.length > 0,
      retryAfter: Math.max(1, ...exceededTtls),
    }
  } catch {
    return null
  } finally {
    clearTimeout(timeout)
  }
}

function parseMessages(event) {
  if (typeof event.body !== 'string') {
    return { error: errorResponse(400, 'Request body must be valid JSON.') }
  }

  let body
  try {
    body = event.isBase64Encoded
      ? Buffer.from(event.body, 'base64')
      : Buffer.from(event.body, 'utf8')
  } catch {
    return { error: errorResponse(400, 'Request body must be valid JSON.') }
  }

  if (body.byteLength > REQUEST_BODY_BYTES_MAX) {
    return { error: errorResponse(413, 'Request body is too large.') }
  }

  let payload
  try {
    payload = JSON.parse(body.toString('utf8'))
  } catch {
    return { error: errorResponse(400, 'Request body must be valid JSON.') }
  }

  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return { error: errorResponse(400, 'Request body must be a JSON object.') }
  }

  if (!Array.isArray(payload.messages) || payload.messages.length === 0) {
    return { error: errorResponse(400, 'A non-empty messages array is required.') }
  }

  if (payload.messages.length > MESSAGE_COUNT_MAX) {
    return { error: errorResponse(413, 'Too many messages in request.') }
  }

  const allowedRoles = new Set(['system', 'user', 'assistant'])
  const messages = []
  for (const message of payload.messages) {
    if (
      !message ||
      typeof message !== 'object' ||
      Array.isArray(message) ||
      !allowedRoles.has(message.role) ||
      typeof message.content !== 'string'
    ) {
      return { error: errorResponse(400, 'Messages must have an allowed role and string content.') }
    }
    if (Buffer.byteLength(message.content, 'utf8') > MESSAGE_CONTENT_BYTES_MAX) {
      return { error: errorResponse(413, 'Message content is too large.') }
    }
    messages.push({ role: message.role, content: message.content })
  }

  return { messages }
}

function getModel() {
  const model = process.env.GROQ_MODEL?.trim() || MODEL_DEFAULT
  return /^[a-zA-Z0-9][a-zA-Z0-9._/-]{0,127}$/.test(model) ? model : null
}

function getServerConfig() {
  const completionTokens = getPositiveIntegerEnv(
    'CHAT_MAX_COMPLETION_TOKENS',
    COMPLETION_TOKENS_DEFAULT,
    COMPLETION_TOKENS_MAX
  )
  const upstreamTimeoutMs = getPositiveIntegerEnv(
    'CHAT_UPSTREAM_TIMEOUT_MS',
    UPSTREAM_TIMEOUT_MS_DEFAULT,
    UPSTREAM_TIMEOUT_MS_MAX
  )
  const redisTimeoutMs = getPositiveIntegerEnv(
    'CHAT_REDIS_TIMEOUT_MS',
    RATE_LIMIT_TIMEOUT_MS_DEFAULT,
    RATE_LIMIT_TIMEOUT_MS_MAX
  )
  const globalRequestLimit = getPositiveIntegerEnv(
    'CHAT_GLOBAL_REQUEST_LIMIT',
    GLOBAL_REQUEST_LIMIT_DEFAULT,
    GLOBAL_REQUEST_LIMIT_MAX
  )
  const globalWindowSeconds = getPositiveIntegerEnv(
    'CHAT_GLOBAL_REQUEST_WINDOW_SECONDS',
    GLOBAL_REQUEST_WINDOW_SECONDS_DEFAULT,
    GLOBAL_REQUEST_WINDOW_SECONDS_MAX
  )
  const globalDailyRequestLimit = getPositiveIntegerEnv(
    'CHAT_GLOBAL_DAILY_REQUEST_LIMIT',
    GLOBAL_DAILY_REQUEST_LIMIT_DEFAULT,
    GLOBAL_DAILY_REQUEST_LIMIT_MAX
  )
  const model = getModel()

  if (
    !completionTokens ||
    !upstreamTimeoutMs ||
    !redisTimeoutMs ||
    !globalRequestLimit ||
    !globalWindowSeconds ||
    !globalDailyRequestLimit ||
    !model
  ) {
    return null
  }

  return {
    completionTokens,
    upstreamTimeoutMs,
    redisTimeoutMs,
    globalRequestLimit,
    globalWindowSeconds,
    globalDailyRequestLimit,
    model,
  }
}

function getRetryAfter(response) {
  const value = response.headers.get('retry-after')
  if (!value || !/^\d+$/.test(value)) return RATE_LIMIT_WINDOW_SECONDS
  return Math.max(1, Math.min(Number(value), 3600))
}

export async function handler(event) {
  if (event?.httpMethod !== 'POST') {
    return errorResponse(405, 'Method not allowed.', { Allow: 'POST' })
  }

  const parsed = parseMessages(event)
  if (parsed.error) return parsed.error

  const apiKey = process.env.GROQ_API_KEY?.trim()
  if (!apiKey) return errorResponse(503, 'Chat service is not configured.')

  const serverConfig = getServerConfig()
  if (!serverConfig) return errorResponse(503, 'Chat service configuration is invalid.')

  const rateLimitConfig = getRateLimitConfig()
  const clientIp = getClientIp(event.headers)
  if (!rateLimitConfig || !clientIp) {
    return errorResponse(503, 'Chat protection is not configured.')
  }

  const rateLimit = await consumeRateLimit(
    { ...rateLimitConfig, ...serverConfig },
    clientIp
  )
  if (!rateLimit) return errorResponse(503, 'Chat protection is temporarily unavailable.')
  if (rateLimit.limited) {
    return errorResponse(
      429,
      'Request limit reached. Please try again later.',
      { 'Retry-After': String(rateLimit.retryAfter) }
    )
  }

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), serverConfig.upstreamTimeoutMs)
  let response
  let responseText
  try {
    response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: serverConfig.model,
        messages: parsed.messages,
        temperature: 0.7,
        max_completion_tokens: serverConfig.completionTokens,
      }),
      signal: controller.signal,
    })
    responseText = await response.text()
  } catch (error) {
    if (controller.signal.aborted || error?.name === 'AbortError') {
      return errorResponse(504, 'Chat service timed out. Please try again.')
    }
    return errorResponse(502, 'Chat service is temporarily unavailable.')
  } finally {
    clearTimeout(timeout)
  }

  if (response.status === 429) {
    return errorResponse(429, 'Chat service is busy. Please try again later.', {
      'Retry-After': String(getRetryAfter(response)),
    })
  }
  if (response.status >= 500) {
    return errorResponse(502, 'Chat service is temporarily unavailable.')
  }
  if (!response.ok) {
    return errorResponse(502, 'Chat service could not process the request.')
  }

  let data
  try {
    data = JSON.parse(responseText)
  } catch {
    return errorResponse(502, 'Chat service returned an invalid response.')
  }

  if (typeof data?.choices?.[0]?.message?.content !== 'string') {
    return errorResponse(502, 'Chat service returned an invalid response.')
  }

  return jsonResponse(200, data)
}
