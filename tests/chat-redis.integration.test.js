import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import test from 'node:test'
import { handler } from '../netlify/functions/chat.js'

const redisUrl = process.env.CHAT_REDIS_INTEGRATION_URL?.trim()
const redisToken = process.env.CHAT_REDIS_INTEGRATION_TOKEN?.trim()
const redisNamespace = process.env.CHAT_REDIS_INTEGRATION_NAMESPACE?.trim()
const hasIntegrationConfig = Boolean(redisUrl || redisToken || redisNamespace)

const envNames = [
  'GROQ_API_KEY',
  'UPSTASH_REDIS_REST_URL',
  'UPSTASH_REDIS_REST_TOKEN',
  'CHAT_GLOBAL_REQUEST_LIMIT',
  'CHAT_GLOBAL_REQUEST_WINDOW_SECONDS',
  'CHAT_GLOBAL_DAILY_REQUEST_LIMIT',
]
const originalEnv = Object.fromEntries(envNames.map((name) => [name, process.env[name]]))

function makeEvent(ip) {
  return {
    httpMethod: 'POST',
    headers: { 'x-nf-client-connection-ip': ip },
    body: JSON.stringify({ messages: [{ role: 'user', content: 'integration test' }] }),
  }
}

function isValidNamespace(namespace) {
  return /^portfolio-chat-test:[a-z0-9][a-z0-9-]{0,62}$/.test(namespace)
}

function assertSafeTestKeys(keys, runPrefix) {
  if (
    !runPrefix.startsWith('portfolio-chat-test:') ||
    !Array.isArray(keys) ||
    keys.length === 0 ||
    keys.some((key) =>
      typeof key !== 'string' ||
      !key.startsWith(`${runPrefix}:`) ||
      key.startsWith('portfolio-chat:')
    )
  ) {
    throw new Error('Refusing to access Redis keys outside this integration-test run.')
  }
}

async function redisCommand(fetchImpl, baseUrl, token, command) {
  const response = await fetchImpl(`${baseUrl}/`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(command),
  })
  if (!response.ok) throw new Error('Redis integration command failed.')
  const data = await response.json()
  if (data?.error) throw new Error('Redis integration command failed.')
  return data.result
}

test('requires a separate integration namespace and refuses production keys', () => {
  assert.equal(isValidNamespace('portfolio-chat-test:staging'), true)
  assert.equal(isValidNamespace('portfolio-chat:production'), false)
  assert.equal(isValidNamespace('other-test-namespace'), false)

  const runPrefix = 'portfolio-chat-test:staging:run-123'
  assert.doesNotThrow(() =>
    assertSafeTestKeys([`${runPrefix}:global:requests:window:60`], runPrefix)
  )
  assert.throws(
    () => assertSafeTestKeys(['portfolio-chat:global:requests:window:60'], runPrefix),
    /Refusing to access Redis keys/
  )
})

test('real Upstash EVAL enforces global limits across simultaneous IPs', {
  skip: !hasIntegrationConfig && 'Set the Redis integration URL, token, and dedicated namespace to run this optional test.',
}, async () => {
  assert.ok(
    redisUrl && redisToken && redisNamespace,
    'Integration URL, token, and CHAT_REDIS_INTEGRATION_NAMESPACE are all required.'
  )
  assert.ok(
    isValidNamespace(redisNamespace),
    'Namespace must use the dedicated format portfolio-chat-test:<lowercase-label>.'
  )

  const parsedUrl = new URL(redisUrl)
  assert.equal(parsedUrl.protocol, 'https:')
  assert.equal(parsedUrl.username, '')
  assert.equal(parsedUrl.password, '')
  assert.equal(parsedUrl.search, '')
  assert.equal(parsedUrl.hash, '')

  const baseUrl = redisUrl.replace(/\/+$/, '')
  const originalFetch = globalThis.fetch
  const runPrefix = `${redisNamespace}:${randomUUID()}`
  const testKeys = new Set()
  const ips = Array.from({ length: 10 }, (_, index) => `198.51.100.${index + 100}`)

  const clearTestKeys = async () => {
    const keys = Array.from(testKeys)
    if (keys.length === 0) return
    assertSafeTestKeys(keys, runPrefix)
    await redisCommand(originalFetch, baseUrl, redisToken, ['DEL', ...keys])
  }

  try {
    process.env.GROQ_API_KEY = 'integration-test-placeholder'
    process.env.UPSTASH_REDIS_REST_URL = redisUrl
    process.env.UPSTASH_REDIS_REST_TOKEN = redisToken
    process.env.CHAT_GLOBAL_REQUEST_LIMIT = '3'
    process.env.CHAT_GLOBAL_REQUEST_WINDOW_SECONDS = '60'
    process.env.CHAT_GLOBAL_DAILY_REQUEST_LIMIT = '500'

    globalThis.fetch = async (url, options) => {
      if (String(url).startsWith(`${baseUrl}/`)) {
        const command = JSON.parse(options.body)
        assert.equal(command[0], 'EVAL')
        const keyCount = Number(command[2])
        assert.equal(keyCount, 3)

        const productionKeys = command.slice(3, 3 + keyCount)
        assert.ok(productionKeys.every((key) => key.startsWith('portfolio-chat:')))
        const isolatedKeys = productionKeys.map((key) => {
          const isolatedKey = `${runPrefix}:${key.slice('portfolio-chat:'.length)}`
          assertSafeTestKeys([isolatedKey], runPrefix)
          testKeys.add(isolatedKey)
          return isolatedKey
        })
        command.splice(3, keyCount, ...isolatedKeys)
        return originalFetch(url, { ...options, body: JSON.stringify(command) })
      }

      return Response.json({
        choices: [{ message: { content: 'Mocked integration completion.' } }],
      })
    }

    const results = await Promise.allSettled(ips.map((ip) => handler(makeEvent(ip))))
    assert.ok(results.every((result) => result.status === 'fulfilled'))
    const responses = results.map((result) => result.value)
    assert.equal(responses.filter((response) => response.statusCode === 200).length, 3)
    assert.equal(responses.filter((response) => response.statusCode === 429).length, 7)
  } finally {
    globalThis.fetch = originalFetch
    try {
      await clearTestKeys()
    } finally {
      for (const name of envNames) {
        if (originalEnv[name] === undefined) delete process.env[name]
        else process.env[name] = originalEnv[name]
      }
    }
  }
})
