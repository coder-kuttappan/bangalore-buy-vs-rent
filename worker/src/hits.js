// Which tally events the Worker accepts. Fixed events count things that
// happened; "from:<source>" events count where visits came from (a tag or a
// domain, never a full address). Anything else is ignored.

export const EVENTS = ['view', 'share', 'quote_sent']
// a cap on how many different sources one day can hold, so junk can't fill the table
export const MAX_SOURCES_PER_DAY = 200

export function acceptedEvent(event) {
  if (typeof event !== 'string') return null
  if (EVENTS.includes(event)) return event
  if (/^from:[a-z0-9.-]{1,40}$/.test(event)) return event
  return null
}
