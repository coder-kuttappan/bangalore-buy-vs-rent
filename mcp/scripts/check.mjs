// Calls the MCP server the way an assistant would, in-process (no network,
// no wrangler): every tool answers, and the answers agree with the engine.
//
//   npm test        (from mcp/, after npm install)

import { test } from 'node:test'
import assert from 'node:assert/strict'
import worker from '../src/index.js'
import { AREAS } from '../../src/data/areas.js'

const SITE = 'https://buyvsrent.coderkuttappan.com'
let nextId = 1

async function rpc(method, params = {}, env = {}) {
  const res = await worker.fetch(new Request('http://localhost/mcp', {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream' },
    body: JSON.stringify({ jsonrpc: '2.0', id: nextId++, method, params }),
  }), env)
  const text = await res.text()
  // streamable HTTP may answer as JSON or as one server-sent event
  const body = text.startsWith('{') ? text : text.split('\n').find((l) => l.startsWith('data: '))?.slice(6)
  return { status: res.status, message: body ? JSON.parse(body) : null }
}

async function callTool(name, args = {}) {
  const { status, message } = await rpc('tools/call', { name, arguments: args })
  assert.equal(status, 200)
  assert.ok(message.result, `no result from ${name}: ${JSON.stringify(message)}`)
  const { isError, content } = message.result
  return { isError: Boolean(isError), text: content[0].text, data: isError ? null : JSON.parse(content[0].text) }
}

test('initialize names the server', async () => {
  const { message } = await rpc('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'check', version: '1' } })
  assert.equal(message.result.serverInfo.name, 'buy-vs-rent-bangalore')
})

test('lists the four read-only tools', async () => {
  const { message } = await rpc('tools/list')
  const tools = message.result.tools
  assert.deepEqual(tools.map((t) => t.name).sort(), ['calculate', 'get_area', 'list_areas', 'methodology'])
  for (const t of tools) assert.equal(t.annotations?.readOnlyHint, true, `${t.name} should be read-only`)
})

test('list_areas covers every area in all three cases', async () => {
  for (const bhk of ['1 BHK', '2 BHK', '3 BHK']) {
    const { data } = await callTool('list_areas', { bhk })
    assert.equal(data.bhk, bhk)
    assert.equal(data.areas.length, AREAS.length)
    for (const a of data.areas) {
      assert.deepEqual(Object.keys(a.breakEvenYears), ['fd', 'spend', 'equity'])
      assert.ok(a.price > 0 && a.rentMonthly > 0, a.area)
    }
  }
})

test('get_area finds areas by partial name and agrees with list_areas', async () => {
  const { data: list } = await callTool('list_areas')
  const { data } = await callTool('get_area', { area: 'hsr' })
  assert.equal(data.area, 'HSR Layout')
  assert.equal(data.nearest.length, 3)
  assert.ok(!data.nearest.some((n) => n.area === 'HSR Layout'))
  assert.ok(data.link.startsWith(`${SITE}/#a=`))
  const row = list.areas.find((a) => a.area === 'HSR Layout')
  assert.deepEqual(data.breakEvenYears, row.breakEvenYears)
})

test('get_area refuses blank and unknown names instead of guessing', async () => {
  for (const area of ['', '   ', 'Atlantis']) {
    const r = await callTool('get_area', { area })
    assert.equal(r.isError, true, `"${area}" should be an error`)
    assert.match(r.text, /^No area called/)
  }
})

test('calculate uses the numbers it is given', async () => {
  const { data } = await callTool('calculate', { area: 'Whitefield', totalPrice: 15000000, rentMonthly: 40000, loanRatePct: 8.5 })
  assert.equal(data.area, 'Whitefield')
  assert.equal(data.used.price, 15000000)
  assert.equal(data.used.rentMonthly, 40000)
  assert.equal(data.used.loanRatePct, 8.5)
  assert.deepEqual(Object.keys(data.results), ['fd', 'spend', 'equity'])
  assert.ok(data.emiMonthly > 0 && data.cashUpfront > 0)
  assert.equal((await callTool('calculate', { area: ' ' })).isError, true)
})

test('methodology counts the areas', async () => {
  const { data } = await callTool('methodology')
  assert.equal(data.areasCovered, AREAS.length)
  assert.ok(data.caveats.length > 0)
})

test('plain pages and the rate limit', async () => {
  const home = await worker.fetch(new Request('http://localhost/'), {})
  assert.equal(home.status, 200)
  assert.match(await home.text(), /list_areas, get_area, calculate, methodology/)
  assert.equal((await worker.fetch(new Request('http://localhost/nope'), {})).status, 404)
  const busy = { LIMITER: { limit: async () => ({ success: false }) } }
  const { status, message } = await rpc('tools/list', {}, busy)
  assert.equal(status, 429)
  assert.equal(message.error.code, -32000)
})
