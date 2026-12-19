// Tests for where a visit came from, and for which tally events the Worker accepts.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { visitSource, withoutRef } from '../src/lib/source.js'
import { acceptedEvent } from '../worker/src/hits.js'

const host = 'buyvsrent.coderkuttappan.com'

test('a ?ref= tag names the source, cleaned up', () => {
  assert.equal(visitSource({ search: '?ref=reddit-blr', referrer: 'https://www.reddit.com/r/bangalore', host }), 'reddit-blr')
  assert.equal(visitSource({ search: '?ref=Hacker News!', host }), 'hackernews')
})

test('without a tag, the referring domain is kept and nothing more', () => {
  assert.equal(visitSource({ referrer: 'https://www.linkedin.com/feed/update/123?x=1', host }), 'linkedin.com')
  assert.equal(visitSource({ referrer: 'https://news.ycombinator.com/item?id=1', host }), 'news.ycombinator.com')
})

test('our own area pages mean a shared link; no referrer means direct', () => {
  assert.equal(visitSource({ referrer: `https://${host}/a/whitefield/`, host }), 'shared-link')
  assert.equal(visitSource({ referrer: `https://${host}/`, host }), 'direct')
  assert.equal(visitSource({ referrer: '', host }), 'direct')
  assert.equal(visitSource({ referrer: 'not a url', host }), 'direct')
})

test('the ref tag is taken out of the address, everything else kept', () => {
  assert.equal(withoutRef('/', '?ref=reddit', '#a=HSR+Layout'), '/#a=HSR+Layout')
  assert.equal(withoutRef('/', '?ref=x&lang=en', ''), '/?lang=en')
})

test('the Worker accepts the fixed events and tidy source events only', () => {
  assert.equal(acceptedEvent('view'), 'view')
  assert.equal(acceptedEvent('from:reddit-blr'), 'from:reddit-blr')
  assert.equal(acceptedEvent('from:'), null)
  assert.equal(acceptedEvent('from:https://evil.example/path'), null)
  assert.equal(acceptedEvent('from:' + 'a'.repeat(41)), null)
  assert.equal(acceptedEvent('something'), null)
  assert.equal(acceptedEvent(42), null)
})
