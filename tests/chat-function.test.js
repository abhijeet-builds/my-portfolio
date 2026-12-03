import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import test, { afterEach, beforeEach } from 'node:test'
import { handler } from '../netlify/functions/chat.js'

const originalFetch = globalThis.fetch
const envNames = [
  'GROQ_API_KEY',
  'GROQ_MODEL',
  'CHAT_MAX_COMPLETION_TOKENS',
  'CHAT_UPSTREAM_TIMEOUT_MS',
  'CHAT_REDIS_TIMEOUT_MS',
  'CHAT_GLOBAL_REQUEST_LIMIT',
  'CHAT_GLOBAL_REQUEST_WINDOW_SECONDS',
  'CHAT_GLOBAL_DAILY_REQUEST_LIMIT',
  'UPSTASH_REDIS_REST_URL',
  'UPSTASH_REDIS_REST_TOKEN',
]
const originalEnv = Object.fromEntries(envNames.map((name) => [name, process.env[name]]))
const ipHeaders = { 'x-nf-client-connection-ip': '203.0.113.5' }

function makeEvent(payload, headers = ipHeaders) {
  return {
    httpMethod: 'POST',
    headers,
    body: typeof payload === 'string' ? payload : JSON.stringify(payload),
  }
}

function makeMessageEvent(ip = '203.0.113.5', payload = { messages: [{ role: 'user', content: 'hello' }] }) {
  return makeEvent(payload, { 'x-nf-client-connection-ip': ip })
}

function mockServices({ redisHandler, groqResponse, onGroqRequest } = {}) {
  const counters = new Map()
  let commandQueue = Promise.resolve()
  let redisCalls = 0

  globalThis.fetch = async (url, options) => {
    if (String(url).startsWith('https://redis.example.test')) {
      redisCalls += 1
      if (redisHandler) return redisHandler(url, options)

      const command = JSON.parse(options.body)
      assert.equal(command[0], 'EVAL')
      assert.match(command[1], /redis\.call\('INCR'/)
      assert.match(command[1], /redis\.call\('EXPIRE'/)
      assert.equal(Number(command[2]), 3)
      const keys = command.slice(3, 6)
      const expiries = command.slice(6).map(Number)
      assert.equal(keys[0].startsWith('portfolio-chat:rate:'), true)
      assert.equal(keys[1].startsWith('portfolio-chat:global:requests:window:'), true)
      assert.equal(keys[2].startsWith('portfolio-chat:global:requests:day:'), true)

      const resultPromise = commandQueue.then(() => keys.flatMap((key, index) => {
        const count = (counters.get(key)?.count ?? 0) + 1
        counters.set(key, { count, ttl: expiries[index] })
        return [count, expiries[index]]
      }))
      commandQueue = resultPromise.then(() => undefined, () => undefined)
      return Response.json({ result: await resultPromise })
    }

    onGroqRequest?.(url, options)
    return groqResponse
      ? groqResponse(url, options)
      : Response.json({ choices: [{ message: { content: 'Hello from the assistant.' } }] })
  }

  return { counters, get redisCalls() { return redisCalls } }
}

async function json(response) {
  return JSON.parse(response.body)
}

async function withTrackedTimers(operation) {
  const setTimeoutOriginal = globalThis.setTimeout
  const clearTimeoutOriginal = globalThis.clearTimeout
  const active = new Set()

  globalThis.setTimeout = (callback, delay, ...args) => {
    let timer
    timer = setTimeoutOriginal(() => {
      active.delete(timer)
      callback(...args)
    }, delay)
    active.add(timer)
    return timer
  }
  globalThis.clearTimeout = (timer) => {
    active.delete(timer)
    return clearTimeoutOriginal(timer)
  }

  try {
    const result = await operation()
    return { result, activeTimers: active.size }
  } finally {
    globalThis.setTimeout = setTimeoutOriginal
    globalThis.clearTimeout = clearTimeoutOriginal
  }
}

beforeEach(() => {
  process.env.GROQ_API_KEY = 'test-groq-secret'
  process.env.GROQ_MODEL = ''
  process.env.CHAT_MAX_COMPLETION_TOKENS = ''
  process.env.CHAT_UPSTREAM_TIMEOUT_MS = '100'
  process.env.CHAT_REDIS_TIMEOUT_MS = '30'
  process.env.CHAT_GLOBAL_REQUEST_LIMIT = '60'
  process.env.CHAT_GLOBAL_REQUEST_WINDOW_SECONDS = '60'
  process.env.CHAT_GLOBAL_DAILY_REQUEST_LIMIT = '500'
  process.env.UPSTASH_REDIS_REST_URL = 'https://redis.example.test'
  process.env.UPSTASH_REDIS_REST_TOKEN = 'test-redis-secret'
})

afterEach(() => {
  globalThis.fetch = originalFetch
  for (const name of envNames) {
    if (originalEnv[name] === undefined) delete process.env[name]
    else process.env[name] = originalEnv[name]
  }
})

test('rejects JSON null, arrays, strings, numbers, and malformed JSON', async () => {
  for (const body of ['null', '[]', '"text"', '42', '{invalid']) {
    const response = await handler(makeEvent(body))
    assert.equal(response.statusCode, 400, body)
  }
})

test('requires a non-empty messages array and enforces count and body limits', async () => {
  for (const payload of [{}, { messages: [] }]) {
    assert.equal((await handler(makeEvent(payload))).statusCode, 400)
  }

  assert.equal(
    (await handler(makeEvent({ messages: Array.from({ length: 21 }, () => ({
      role: 'user',
      content: 'hello',
    })) }))).statusCode,
    413
  )
  assert.equal((await handler(makeEvent('x'.repeat(32 * 1024 + 1)))).statusCode, 413)

  const encodedOversizedBody = Buffer.from(JSON.stringify({
    messages: [{ role: 'user', content: 'x'.repeat(32 * 1024) }],
  })).toString('base64')
  assert.equal((await handler({
    ...makeEvent(''),
    body: encodedOversizedBody,
    isBase64Encoded: true,
  })).statusCode, 413)

  assert.equal(
    (await handler(makeEvent({ messages: [{ role: 'user', content: 'x'.repeat(16 * 1024 + 1) }] }))).statusCode,
    413
  )
})

test('rejects unsupported roles and non-string message content', async () => {
  for (const message of [
    { role: 'tool', content: 'hello' },
    { role: 'user', content: ['hello'] },
    { role: 'user', content: null },
    null,
  ]) {
    assert.equal((await handler(makeEvent({ messages: [message] }))).statusCode, 400)
  }
})

test('rejects requests without the trusted Netlify client IP', async () => {
  const response = await handler(makeEvent(
    { messages: [{ role: 'user', content: 'hello' }] },
    { 'x-forwarded-for': '203.0.113.5' }
  ))
  assert.equal(response.statusCode, 503)
})

test('fails closed when the persistent rate-limit store is unavailable', async () => {
  delete process.env.UPSTASH_REDIS_REST_TOKEN
  const response = await handler(makeMessageEvent())
  assert.equal(response.statusCode, 503)
})

test('enforces the per-IP limit under concurrent requests using serialized atomic EVALs', async () => {
  let groqCalls = 0
  const redis = mockServices({ onGroqRequest: () => { groqCalls += 1 } })
  const responses = await Promise.all(
    Array.from({ length: 12 }, () => handler(makeMessageEvent()))
  )

  assert.equal(responses.filter((response) => response.statusCode === 200).length, 8)
  assert.equal(responses.filter((response) => response.statusCode === 429).length, 4)
  assert.equal(groqCalls, 8)
  assert.equal(redis.redisCalls, 12)
})

test('enforces the global window limit under concurrent requests from different IPs', async () => {
  process.env.CHAT_GLOBAL_REQUEST_LIMIT = '3'
  process.env.CHAT_GLOBAL_DAILY_REQUEST_LIMIT = '100'
  mockServices()

  const responses = await Promise.all(
    Array.from({ length: 10 }, (_, index) =>
      handler(makeMessageEvent(`198.51.100.${index + 1}`))
    )
  )

  assert.equal(responses.filter((response) => response.statusCode === 200).length, 3)
  assert.equal(responses.filter((response) => response.statusCode === 429).length, 7)
})

test('enforces the global UTC-day request limit across different IPs', async () => {
  process.env.CHAT_GLOBAL_REQUEST_LIMIT = '100'
  process.env.CHAT_GLOBAL_DAILY_REQUEST_LIMIT = '2'
  mockServices()

  const responses = await Promise.all(
    Array.from({ length: 5 }, (_, index) =>
      handler(makeMessageEvent(`198.51.100.${index + 20}`))
    )
  )

  assert.equal(responses.filter((response) => response.statusCode === 200).length, 2)
  assert.equal(responses.filter((response) => response.statusCode === 429).length, 3)
})

test('fails closed on Redis errors, malformed results, and Redis timeout', async () => {
  const malformedResponses = [
    Response.json({ error: 'private Redis error' }),
    Response.json({ result: [1, 60] }),
    Response.json({ result: [1, 60, 1, 'bad', 1, 60] }),
  ]

  for (const redisResponse of malformedResponses) {
    mockServices({ redisHandler: async () => redisResponse })
    const response = await handler(makeMessageEvent())
    assert.equal(response.statusCode, 503)
    assert.doesNotMatch(response.body, /private Redis error|bad/)
  }

  mockServices({ redisHandler: async () => new Response('redis unavailable', { status: 500 }) })
  assert.equal((await handler(makeMessageEvent())).statusCode, 503)

  process.env.CHAT_REDIS_TIMEOUT_MS = '10'
  mockServices({
    redisHandler: (_url, options) => new Promise((_resolve, reject) => {
      options.signal.addEventListener('abort', () => reject(new Error('private Redis timeout')), {
        once: true,
      })
    }),
  })
  const timeoutResponse = await handler(makeMessageEvent())
  assert.equal(timeoutResponse.statusCode, 503)
  assert.doesNotMatch(timeoutResponse.body, /private Redis timeout/)
})

test('returns a controlled response when the Groq key is missing', async () => {
  delete process.env.GROQ_API_KEY
  const response = await handler(makeMessageEvent())
  assert.equal(response.statusCode, 503)
  assert.equal((await json(response)).error.message, 'Chat service is not configured.')
})

test('uses the server token cap and model, ignoring client-supplied token fields', async () => {
  process.env.CHAT_MAX_COMPLETION_TOKENS = '321'
  process.env.GROQ_MODEL = 'openai/gpt-oss-20b'
  let sent
  mockServices({
    onGroqRequest: (url, options) => {
      sent = { url, options }
    },
  })

  const response = await handler(makeMessageEvent(
    '203.0.113.5',
    {
      max_completion_tokens: 99999,
      messages: [{ role: 'user', content: 'hello', max_completion_tokens: 99999 }],
    }
  ))
  assert.equal(response.statusCode, 200)
  assert.equal((await json(response)).choices[0].message.content, 'Hello from the assistant.')
  assert.equal(sent.url, 'https://api.groq.com/openai/v1/chat/completions')
  assert.equal(sent.options.headers.Authorization, 'Bearer test-groq-secret')
  assert.equal(JSON.parse(sent.options.body).max_completion_tokens, 321)
  assert.equal(JSON.parse(sent.options.body).model, 'openai/gpt-oss-20b')
  assert.deepEqual(JSON.parse(sent.options.body).messages, [{ role: 'user', content: 'hello' }])
})

test('keeps the upstream timeout active while consuming the response body', async () => {
  process.env.CHAT_UPSTREAM_TIMEOUT_MS = '10'
  mockServices({
    groqResponse: (_url, options) => new Response(new ReadableStream({
      start(controller) {
        controller.enqueue(new TextEncoder().encode('{"choices":'))
        options.signal.addEventListener('abort', () => {
          controller.error(new DOMException('simulated body abort', 'AbortError'))
        }, { once: true })
      },
    })),
  })

  const { result, activeTimers } = await withTrackedTimers(() =>
    handler(makeMessageEvent())
  )
  assert.equal(result.statusCode, 504)
  assert.equal((await json(result)).error.message, 'Chat service timed out. Please try again.')
  assert.equal(activeTimers, 0)
})

test('clears timeout timers after successful and failed upstream body consumption', async () => {
  mockServices()
  let outcome = await withTrackedTimers(() => handler(makeMessageEvent()))
  assert.equal(outcome.result.statusCode, 200)
  assert.equal(outcome.activeTimers, 0)

  mockServices({
    groqResponse: () => new Response('not json', { status: 200 }),
  })
  outcome = await withTrackedTimers(() => handler(makeMessageEvent()))
  assert.equal(outcome.result.statusCode, 502)
  assert.equal(outcome.activeTimers, 0)
})

test('handles upstream rate limits, server errors, malformed JSON, and network failures', async () => {
  for (const status of [429, 500, 503]) {
    mockServices({
      groqResponse: () => new Response('provider private error', {
        status,
        headers: { 'Retry-After': '7' },
      }),
    })
    const response = await handler(makeMessageEvent())
    assert.equal(response.statusCode, status === 429 ? 429 : 502)
    assert.doesNotMatch(response.body, /provider private error/)
    if (status === 429) assert.equal(response.headers['Retry-After'], '7')
  }

  mockServices({ groqResponse: () => new Response('not json', { status: 200 }) })
  let response = await handler(makeMessageEvent())
  assert.equal(response.statusCode, 502)
  assert.doesNotMatch(response.body, /not json/)

  mockServices({
    groqResponse: async () => { throw new Error('private network details') },
  })
  response = await handler(makeMessageEvent())
  assert.equal(response.statusCode, 502)
  assert.doesNotMatch(response.body, /private network details/)
})

test('keeps API credentials and provider calls out of frontend source', async () => {
  const srcRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'src')
  const files = []
  async function visit(directory) {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const filePath = path.join(directory, entry.name)
      if (entry.isDirectory()) await visit(filePath)
      else if (/\.(js|jsx|ts|tsx)$/.test(entry.name)) files.push(filePath)
    }
  }
  await visit(srcRoot)
  const source = (await Promise.all(files.map((filePath) => readFile(filePath, 'utf8')))).join('\n')
  assert.doesNotMatch(source, /GROQ_API_KEY|UPSTASH_REDIS_REST_(?:URL|TOKEN)|api\.groq\.com|dangerouslyAllowBrowser/)
})
