// The MCP directory files (server.json for the official MCP Registry,
// glama.json for Glama) must stay in step with the server and the docs.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
const server = JSON.parse(read('server.json'))
const glama = JSON.parse(read('glama.json'))

test('server.json has the version the MCP server reports', () => {
  const m = read('mcp/src/index.js').match(/new McpServer\(\{[^}]*version: '([^']+)'/)
  assert.ok(m, 'version not found in mcp/src/index.js')
  assert.equal(server.version, m[1])
})

test('server.json points at the address the docs give', () => {
  const [remote] = server.remotes
  assert.equal(remote.type, 'streamable-http')
  for (const doc of ['README.md', 'mcp/README.md', 'skill/buy-vs-rent-bangalore/SKILL.md']) {
    assert.ok(read(doc).includes(remote.url), `${doc} should give ${remote.url}`)
  }
})

test('the listings name the repo owner and fit the registry limits', () => {
  const owner = new URL(server.repository.url).pathname.split('/')[1]
  assert.ok(server.name.startsWith(`io.github.${owner}/`), 'registry name must be under io.github.<owner>/ for GitHub sign-in')
  assert.ok(server.description.length <= 100, 'registry descriptions are at most 100 characters')
  assert.ok(glama.maintainers.includes(owner))
})
