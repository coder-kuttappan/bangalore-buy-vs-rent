// Where a visit came from, as one short word for the anonymous daily tally.
// Nothing about the visitor is kept: only a tag from the link (?ref=reddit) or
// the domain of the site that linked here, never the full address.
//
// - ?ref=<tag> wins. Promotion links carry one, so each channel can be told apart.
// - Otherwise the referring site's domain, without "www." (e.g. "reddit.com").
// - Arriving from one of our own /a/<area>/ pages means a shared link.
// - Nothing else is "direct" (typed, bookmarked, or the referrer was withheld).

const clean = (s) => s.toLowerCase().replace(/[^a-z0-9.-]/g, '').slice(0, 40)

export function visitSource({ search = '', referrer = '', host = '' }) {
  const ref = new URLSearchParams(search).get('ref')
  if (ref && clean(ref)) return clean(ref)
  if (!referrer) return 'direct'
  let url
  try { url = new URL(referrer) } catch { return 'direct' }
  if (url.host === host) return url.pathname.startsWith('/a/') ? 'shared-link' : 'direct'
  return clean(url.hostname.replace(/^www\./, '')) || 'direct'
}

// the address without its ?ref= tag, so a copied link doesn't carry it along
export function withoutRef(pathname, search, hash) {
  const params = new URLSearchParams(search)
  params.delete('ref')
  const rest = params.toString()
  return pathname + (rest ? `?${rest}` : '') + hash
}
