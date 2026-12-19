import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { simulate, appreciationTippingPoint, findBreakEven, BREAK_EVEN_LIMIT_YEARS as LIMIT } from './lib/calc'
import { inr, inrFull, inrShort, aboutYears, halfYears } from './lib/format'
import { AREAS, BHK_PRESETS, DEFAULTS, CITY_APPRECIATION } from './data/areas'
import { HPI_SOURCE_URL, hpiStatus } from './data/hpi'
import { MARKET } from './markets/india'
import {
  defaultRent, defaultsFor, sizeCosts, defaultInteriors, toSimInputs, dealPrice,
  investOption, compareAreas, equityThreshold, areaScenario, INVEST_KINDS, FD_RETURN, EQUITY_RETURN,
} from './lib/scenario'
import { readLink, writeLink, investKind } from './lib/link'
import { visitSource, withoutRef } from './lib/source'
import Deck from './Deck'
import { KIND_WORDS, otherKinds } from './lib/kinds'
import MapPanel from './MapPanel'
import NetWorth from './NetWorth'
import Explore from './Explore'
import { CostsFields, LoanFields, InvestTaxFields } from './Assumptions'
import ShareQuote from './ShareQuote'
import ProjectPicker from './ProjectPicker'
import { Field, Num, Segmented, Disclosure, ConfBadge, SourceLink, Arrow } from './ui'
import { sharingEnabled, fetchStats, count } from './lib/quotes'

// the "advanced" slice of a scenario — everything held in the adv state object
const advFrom = (scenario) => Object.fromEntries(Object.keys(DEFAULTS).map((k) => [k, scenario[k]]))

// price tiers within an area, picked from the low / mid / high of its range
const TIERS = [['low', 'Lower end'], ['mid', 'Typical'], ['high', 'Premium']]
const tierRent = (area, bhk, tier) => Math.round(defaultRent(area, bhk) * area.pricePerSqft[tier] / area.pricePerSqft.mid / 500) * 500

const capital = (t) => t[0].toUpperCase() + t.slice(1)
const median = (list) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)]
const byKind = (kind) => (a, b) => (a[kind].breakEven ?? 99) - (b[kind].breakEven ?? 99) || (a.fd.breakEven ?? 99) - (b.fd.breakEven ?? 99)

// The city answer, worked out from every area so it follows each data refresh.
function cityAnswer(rows, kind) {
  const reached = rows.map((r) => r[kind].breakEven).filter((b) => b !== null)
  const headline = reached.length
    ? <>Buying pulls ahead of renting in about <span className="text-teal-800">{aboutYears(median(reached))}</span> in a typical Bangalore area.</>
    : <>In no Bangalore area does buying pull ahead of renting within {LIMIT} years.</>
  const spread = (k) => {
    const got = rows.map((r) => r[k].breakEven).filter((b) => b !== null).sort((a, b) => a - b)
    if (!got.length) return null
    const lo = halfYears(got[0])
    const hi = halfYears(got[got.length - 1])
    return lo === hi ? `about ${aboutYears(got[0])}` : `${lo} to ${aboutYears(got[got.length - 1])}`
  }
  const range = spread(kind)
  const lead = `That's ${KIND_WORDS[kind].if}${range && range.includes(' to ') ? `: ${range}, depending on the area` : ''}.`
  const others = otherKinds(kind).map((k) => {
    const r = spread(k)
    if (k === 'spend') return r ? `If the saving gets spent instead, buying is ahead in ${r}.` : `If the saving gets spent, buying still doesn't pull ahead within ${LIMIT} years.`
    if (k === 'equity') return r ? `In equity funds it takes ${r}.` : 'In equity funds, renting stays ahead.'
    return r ? `In an FD it takes ${r}.` : `In an FD, renting stays ahead.`
  })
  return { headline, sub: [lead, ...others].join(' ') }
}

export default function App() {
  const [initial] = useState(() => {
    try { return readLink(window.location.hash) } catch { return readLink('') }
  })
  const s0 = initial.scenario
  const [open, setOpen] = useState(initial.open)
  const [areaName, setAreaName] = useState(s0.area)
  const [deckArea, setDeckArea] = useState(initial.open ? s0.area : null) // null: start at the fastest area
  const [bhk, setBhk] = useState(s0.bhk)
  const [sqft, setSqftRaw] = useState(s0.sqft)
  const area = AREAS.find((a) => a.name === areaName)
  const [pricePerSqft, setPricePerSqft] = useState(s0.pricePerSqft)
  const [rentMonthly, setRentMonthly] = useState(s0.rentMonthly)
  const [securityDeposit, setSecurityDeposit] = useState(s0.securityDeposit)
  const [downPaymentPct, setDownPaymentPct] = useState(s0.downPaymentPct)
  const [adv, setAdv] = useState(() => advFrom(s0))
  const [prevInvestFraction, setPrevInvestFraction] = useState(100)
  const [project, setProject] = useState(null)
  const [quoteStats, setQuoteStats] = useState(null)
  const [mapOpen, setMapOpen] = useState(false)
  const [flatOpen, setFlatOpen] = useState(false)
  const [whatOpen, setWhatOpen] = useState(false)
  const [panel, setPanel] = useState(null) // level 3 panel for the open area
  const [explore, setExplore] = useState(null) // level 3 panel at the page end
  const [showApprNote, setShowApprNote] = useState(false)
  const [undo, setUndo] = useState(null)
  const [shared, setShared] = useState(false)
  const [focusPrice, setFocusPrice] = useState(false)
  const areaRef = useRef(null)
  const areaHeading = useRef(null)
  const answerRef = useRef(null)
  const priceInput = useRef(null)
  const [answerVisible, setAnswerVisible] = useState(true)

  useEffect(() => { if (sharingEnabled) fetchStats().then(setQuoteStats).catch(() => {}) }, [])
  useEffect(() => {
    count('view')
    count(`from:${visitSource({ search: window.location.search, referrer: document.referrer, host: window.location.host })}`)
    // drop the ?ref= tag so a copied or shared address doesn't carry it along
    const clean = withoutRef(window.location.pathname, window.location.search, window.location.hash)
    if (clean !== window.location.pathname + window.location.search + window.location.hash) {
      try { window.history.replaceState(null, '', clean) } catch { /* harmless if refused */ }
    }
  }, [])
  // a shared link lands on its area's answer, not on the city view above it
  useEffect(() => {
    if (!initial.open) return
    const t = setTimeout(() => areaRef.current?.scrollIntoView({ block: 'start' }), 50)
    return () => clearTimeout(t)
  }, [initial.open])

  const price = dealPrice({ pricePerSqft, sqft, priceDiscountPct: adv.priceDiscountPct })
  const downPayment = price * downPaymentPct / 100
  const kind = investKind(adv)

  function setSqft(v) {
    setSqftRaw(v)
    setAdv((prev) => ({ ...prev, ...sizeCosts(v), interiorsBudget: defaultInteriors(pricePerSqft, v) }))
  }

  function applyScenario(d) {
    setAreaName(d.area)
    setDeckArea(d.area)
    setBhk(d.bhk)
    setSqftRaw(d.sqft)
    setPricePerSqft(d.pricePerSqft)
    setRentMonthly(d.rentMonthly)
    setSecurityDeposit(d.securityDeposit)
    setDownPaymentPct(d.downPaymentPct)
    setAdv(advFrom(d))
  }

  // a shared link pasted into an open tab only changes the fragment
  useEffect(() => {
    const onHashChange = () => {
      const link = readLink(window.location.hash)
      if (!link.open) return
      applyScenario(link.scenario)
      setOpen(true)
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  // switch the open area: its own price, rent and growth; personal settings stay
  function pickArea(name) {
    const a = AREAS.find((x) => x.name === name)
    const rent = defaultRent(a, bhk)
    setAreaName(name)
    setPricePerSqft(a.pricePerSqft.mid)
    setRentMonthly(rent)
    setSecurityDeposit(MARKET.renting.securityDepositMonths * rent)
    setAdv((prev) => ({ ...prev, appreciationPct: a.appreciationPct, interiorsBudget: defaultInteriors(a.pricePerSqft.mid, sqft) }))
  }

  function openArea(name, { quote = false } = {}) {
    if (!open || name !== areaName) pickArea(name)
    setDeckArea(name)
    setOpen(true)
    setMapOpen(false)
    if (quote) { setFlatOpen(true); setFocusPrice(true) }
    requestAnimationFrame(() => {
      const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      areaRef.current?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
      if (!quote) areaHeading.current?.focus({ preventScroll: true })
    })
  }

  useEffect(() => {
    if (focusPrice && flatOpen && priceInput.current) {
      priceInput.current.focus({ preventScroll: true })
      setFocusPrice(false)
    }
  }, [focusPrice, flatOpen])

  function closeArea() {
    setOpen(false)
    requestAnimationFrame(() => document.getElementById('top')?.scrollIntoView({ block: 'start' }))
  }

  function pickInvest(next) {
    if (next === 'spend') {
      if (adv.investFraction > 0) setPrevInvestFraction(adv.investFraction)
      setAdv({ ...adv, ...investOption('spend', adv) })
    } else {
      setAdv({ ...adv, ...investOption(next, { ...adv, investFraction: adv.investFraction || prevInvestFraction }) })
    }
  }

  function pickBhk(label) {
    const preset = BHK_PRESETS.find((b) => b.label === label)
    const rent = defaultRent(area, label)
    setBhk(label)
    setSqft(preset.sqft)
    setRentMonthly(rent)
    setSecurityDeposit(MARKET.renting.securityDepositMonths * rent)
  }

  function pickTier(tier) {
    const ppsf = area.pricePerSqft[tier]
    const rent = tierRent(area, bhk, tier)
    setPricePerSqft(ppsf)
    setRentMonthly(rent)
    setSecurityDeposit(MARKET.renting.securityDepositMonths * rent)
    setAdv((prev) => ({ ...prev, interiorsBudget: defaultInteriors(ppsf, sqft) }))
  }

  function setSlab(v) {
    setAdv({ ...adv, marginalTaxPct: v, investTaxPct: adv.investTaxPct === adv.marginalTaxPct ? v : adv.investTaxPct })
  }

  const scenario = useMemo(
    () => ({ ...adv, area: areaName, bhk, sqft, pricePerSqft, rentMonthly, securityDeposit, downPaymentPct }),
    [adv, areaName, bhk, sqft, pricePerSqft, rentMonthly, securityDeposit, downPaymentPct],
  )
  const simInputs = useMemo(() => toSimInputs(scenario), [scenario])

  // the address bar is always a link to what's on screen (the fragment never
  // reaches a server); the city view has no fragment at all
  useEffect(() => {
    const frag = writeLink(scenario, open)
    const url = window.location.pathname + window.location.search + (frag ? `#${frag}` : '')
    try { window.history.replaceState(null, '', url) } catch { /* Safari rate-limits this; the next change writes it */ }
  }, [scenario, open])

  function resetAll() {
    setUndo(scenario)
    const d = defaultsFor(area.name, bhk)
    applyScenario({ ...d, ...investOption(kind, { ...d, investFraction: adv.investFraction || 100 }) })
  }
  function undoReset() {
    if (undo) applyScenario(undo)
    setUndo(null)
  }

  const result = useMemo(() => simulate(simInputs), [simInputs])
  const breakEven = useMemo(() => findBreakEven(simInputs), [simInputs])
  const breakEvenYear = breakEven === null ? null : new Date().getFullYear() + Math.round(breakEven)

  const byInvestment = useMemo(() => INVEST_KINDS.map((k) => {
    const inputs = toSimInputs({ ...scenario, ...investOption(k, scenario) })
    return { kind: k, breakEven: findBreakEven(inputs) }
  }), [scenario])
  const equityLimit = useMemo(() => equityThreshold(scenario, findBreakEven), [scenario])

  const compareRows = useMemo(() => compareAreas(scenario, simulate, findBreakEven), [scenario])
  const deckRows = [...compareRows].sort(byKind(kind))
  // per area: the house-price growth at which its answer would flip, over the
  // chosen horizon (a short search; the cards show it to one decimal)
  const flipAt = useMemo(() => Object.fromEntries(compareRows.map((r) => [
    r.name, appreciationTippingPoint(toSimInputs(areaScenario(scenario, r.name)), 0, 30, 14),
  ])), [compareRows, scenario])
  const city = cityAnswer(compareRows, kind)

  const verdictAt = (pct) => simulate({ ...simInputs, appreciationPct: pct }).verdict
  const rangeLow = verdictAt(area.appreciationPct)
  const rangeHigh = verdictAt(area.appreciationListingPct)
  const tipping = useMemo(() => appreciationTippingPoint(simInputs), [simInputs])

  const priceChanged = !TIERS.some(([t]) => area.pricePerSqft[t] === pricePerSqft)
  const rentChanged = rentMonthly !== defaultRent(area, bhk) && !TIERS.some(([t]) => rentMonthly === tierRent(area, bhk, t))
  const yourQuote = priceChanged || rentChanged

  const headline = breakEven === null
    ? `Renting stays ahead for at least ${LIMIT} years`
    : breakEven < 0.5
    ? 'Buying is ahead almost at once'
    : `Buying pulls ahead after about ${aboutYears(breakEven)}`

  async function shareResult() {
    const slug = areaName.toLowerCase().replace(/ /g, '-')
    const url = `${window.location.origin}/a/${slug}/${window.location.hash}`
    const text = breakEven === null
      ? `In ${areaName}, renting a ${bhk} stays ahead of buying for ${LIMIT}+ years on my numbers. Check your own:`
      : `In ${areaName}, buying a ${bhk} pulls ahead of renting after about ${aboutYears(breakEven)} on my numbers. Check your own:`
    count('share')
    try {
      if (navigator.share) await navigator.share({ title: 'Buy vs Rent Bangalore', text, url })
      else {
        await navigator.clipboard.writeText(`${text} ${url}`)
        setShared(true)
        setTimeout(() => setShared(false), 2500)
      }
    } catch { /* share sheet closed, or clipboard blocked */ }
  }

  // the pinned answer bar on a phone shows while the answer card is off screen
  useEffect(() => {
    const el = answerRef.current
    if (!el || !open) return
    const io = new IntersectionObserver(([e]) => setAnswerVisible(e.isIntersecting || e.boundingClientRect.top > 0))
    io.observe(el)
    return () => io.disconnect()
  }, [open])

  const onCentre = useCallback((name) => setDeckArea(name), [])
  const hpi = hpiStatus()
  const mapSelected = open ? areaName : deckArea ?? deckRows[0].name

  return (
    <div id="top" className={`mx-auto max-w-6xl px-4 pt-6 sm:pt-10 ${open && !answerVisible ? 'pb-28 lg:pb-12' : 'pb-12'}`}>
      <header>
        <h1 className="text-xl font-bold tracking-tight text-stone-900 sm:text-2xl">
          Buy vs Rent <span className="text-teal-800">Bangalore</span>
          <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 align-middle text-xs font-semibold uppercase tracking-wide text-amber-900">beta</span>
        </h1>
        <p className="mt-1 text-sm text-stone-700">See whether buying or renting leaves you richer. No broker, no agenda.</p>
        {hpi.stale && (
          <p className="mt-2 inline-block rounded bg-amber-100 px-2 py-1 text-xs font-medium text-amber-900">Newer official price data is out; an update is pending.</p>
        )}
      </header>

      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_26rem] lg:gap-10">
        <div className="min-w-0">
          <section aria-labelledby="city-answer" className="mt-6 sm:mt-8">
            <h2 id="city-answer" className="max-w-[22ch] text-[1.75rem] font-bold leading-[1.12] tracking-tight text-stone-900 sm:text-4xl" style={{ textWrap: 'balance' }}>
              {city.headline}
            </h2>
            <p className="mt-3 max-w-prose text-base leading-relaxed text-stone-700">{city.sub}</p>
          </section>

          <Deck
            rows={deckRows}
            kind={kind}
            bhk={bhk}
            sqft={sqft}
            current={open ? areaName : (deckArea ?? deckRows[0].name)}
            flipAt={flipAt}
            highlight={open ? areaName : null}
            horizonYears={adv.horizonYears}
            onCentre={onCentre}
            onOpen={(name) => openArea(name)}
            onMap={() => setMapOpen(!mapOpen)}
            onQuote={() => openArea(deckArea ?? deckRows[0].name, { quote: true })}
            mapOpen={mapOpen}
          />
          {mapOpen && (
            <div className="mt-4 lg:hidden">
              <MapPanel rows={compareRows} kind={kind} selected={mapSelected} onPick={(name) => openArea(name)} />
            </div>
          )}
        </div>
        <aside className="hidden lg:block">
          <div className="sticky top-6 mt-8">
            <MapPanel rows={compareRows} kind={kind} selected={mapSelected} onPick={(name) => openArea(name)} />
          </div>
        </aside>
      </div>

      {open && (
        <section ref={areaRef} aria-labelledby="area-title" className="mt-12 scroll-mt-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="area-title" ref={areaHeading} tabIndex={-1} className="text-2xl font-bold tracking-tight text-stone-900 outline-none">
              {areaName}, {bhk}
              {yourQuote && <span className="ml-2 rounded-full bg-stone-200 px-2.5 py-1 align-middle text-xs font-semibold text-stone-800">Your quote</span>}
            </h2>
            <button type="button" onClick={closeArea} className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-teal-800">
              <Arrow dir="left" className="h-4 w-4" /> All areas
            </button>
          </div>

          <div className="mt-4 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <div className="min-w-0 space-y-4">
              <div
                ref={answerRef}
                className={`rounded-2xl p-6 text-white shadow-sm ${breakEven === null ? 'bg-indigo-800' : 'bg-teal-800'}`}
              >
                <p aria-live="polite" className="text-[1.75rem] font-bold leading-tight sm:text-3xl" style={{ textWrap: 'balance' }}>
                  {headline}
                </p>
                <p className={`mt-2 text-base ${breakEven === null ? 'text-indigo-50' : 'text-teal-50'}`}>
                  {breakEven === null
                    ? `${capital(KIND_WORDS[kind].if)}. We don't project past ${LIMIT} years.`
                    : `That's around ${breakEvenYear}, ${KIND_WORDS[kind].if}. Leave before then and renting would have left you richer.`}
                </p>
                <ul className={`mt-3 space-y-0.5 text-sm ${breakEven === null ? 'text-indigo-50' : 'text-teal-50'}`}>
                  {byInvestment.filter((o) => o.kind !== kind).map((o) => (
                    <li key={o.kind}>
                      {KIND_WORDS[o.kind].short}: <strong className="text-white">{o.breakEven === null ? 'renting stays ahead' : `about ${aboutYears(o.breakEven)}`}</strong>.
                    </li>
                  ))}
                </ul>
                <p className={`mt-1 text-sm ${breakEven === null ? 'text-indigo-50' : 'text-teal-50'}`}>
                  {rangeLow === rangeHigh
                    ? `Over ${adv.horizonYears} years the answer holds across the likely house-price growth for ${areaName} (${area.appreciationPct}–${area.appreciationListingPct}% a year).`
                    : `Close call: over ${adv.horizonYears} years renting wins at the official growth rate (${area.appreciationPct}%), buying at the asking-price trend (${area.appreciationListingPct}%).`}
                </p>
                <button
                  type="button"
                  onClick={shareResult}
                  className={`mt-4 min-h-11 rounded-full bg-white px-5 text-sm font-semibold transition hover:bg-stone-100 ${breakEven === null ? 'text-indigo-900' : 'text-teal-900'}`}
                >
                  {shared ? 'Copied. Paste it anywhere' : 'Share this answer'}
                </button>
              </div>

              <dl className="grid grid-cols-3 gap-2">
                {[
                  ['Price', inr(price)],
                  ['EMI', `${inrShort(result.emi)}/mo`],
                  ['Cash upfront', inr(downPayment + result.upfrontCosts)],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-xl bg-white p-3 shadow-sm">
                    <dt className="text-xs font-medium text-stone-600">{label}</dt>
                    <dd className="mt-1 text-base font-semibold tabular-nums text-stone-900">{value}</dd>
                  </div>
                ))}
              </dl>

              <div className="rounded-2xl bg-white px-5 shadow-sm">
                <Disclosure
                  title="Change the numbers"
                  summary="Size, price, rent and down payment, or a real quote"
                  open={flatOpen}
                  onToggle={() => setFlatOpen(!flatOpen)}
                  headingLevel={3}
                >
                  <div className="space-y-5">
                    <Field as="fieldset" label="Size">
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="min-w-[13rem] flex-1">
                          <Segmented label="Flat size" value={bhk} onChange={pickBhk} options={BHK_PRESETS.map((b) => ({ value: b.label, label: b.label }))} />
                        </div>
                        <div className="w-32">
                          <Num label="Size in square feet" value={sqft} onChange={setSqft} step={50} min={200} max={10000} suffix="sqft" />
                        </div>
                      </div>
                    </Field>

                    <Field
                      label="Price per sqft"
                      hint={<span className="inline-flex flex-wrap items-center gap-1.5">usual range {inrFull(area.pricePerSqft.low)}–{inrFull(area.pricePerSqft.high)} <ConfBadge level={area.confidence} /></span>}
                      dirty={priceChanged}
                      onReset={() => pickTier('mid')}
                      note="Lower end is an older or resale flat; premium is a top-tier builder or a new launch. Rent moves with it. Have a quote? Type its price here."
                    >
                      <Num inputRef={priceInput} value={pricePerSqft} onChange={setPricePerSqft} step={100} min={1000} max={100000} suffix="₹/sqft" />
                      <div className="mt-2">
                        <Segmented
                          size="sm"
                          label="Price tier"
                          value={TIERS.find(([t]) => area.pricePerSqft[t] === pricePerSqft)?.[0] ?? null}
                          onChange={pickTier}
                          options={TIERS.map(([t, l]) => ({ value: t, label: <><span className="block">{l}</span><span className="block tabular-nums">{inr(area.pricePerSqft[t])}</span></> }))}
                        />
                      </div>
                      <p className="mt-2 text-sm text-stone-800">Flat price: <strong className="tabular-nums">{inr(price)}</strong> <span className="text-stone-600">({inrFull(price)})</span></p>
                    </Field>

                    <Field
                      label="Monthly rent for the same flat"
                      hint={`our estimate ${inr(defaultRent(area, bhk))}`}
                      dirty={rentMonthly !== defaultRent(area, bhk)}
                      onReset={() => setRentMonthly(defaultRent(area, bhk))}
                    >
                      <Num value={rentMonthly} onChange={setRentMonthly} step={1000} min={1000} max={1000000} suffix="₹/mo" />
                    </Field>

                    <Field label="Down payment" hint={inr(downPayment)}>
                      <div className="flex items-center gap-3">
                        <input
                          type="range" min={10} max={100} step={5} value={downPaymentPct}
                          aria-label="Down payment" aria-valuetext={`${downPaymentPct}%`}
                          onChange={(e) => setDownPaymentPct(Number(e.target.value))}
                          className="h-11 flex-1 accent-teal-700"
                        />
                        <span className="w-12 text-right text-sm font-semibold tabular-nums">{downPaymentPct}%</span>
                      </div>
                    </Field>

                    {sharingEnabled && (
                      <div className="space-y-3">
                        {yourQuote && (
                          <Field label="Project or building" hint="optional, only if you contribute the quote">
                            <ProjectPicker value={project} onChange={setProject} />
                          </Field>
                        )}
                        <ShareQuote
                          key={areaName}
                          area={areaName}
                          bhk={bhk}
                          sqft={sqft}
                          pricePerSqft={pricePerSqft}
                          rentMonthly={rentMonthly}
                          project={project}
                          priceChanged={priceChanged}
                          rentChanged={rentChanged}
                          tierFromPrice={TIERS.map(([t]) => t).find((t) => area.pricePerSqft[t] === pricePerSqft) || null}
                          areaStats={quoteStats?.areas?.[areaName] || null}
                          minimumToShow={quoteStats?.minimumToShow ?? 5}
                          onShared={(res) => {
                            if (res?.area) setQuoteStats((prev) => ({ ...(prev || {}), areas: { ...(prev?.areas || {}), [areaName]: res.area } }))
                          }}
                        />
                      </div>
                    )}
                  </div>
                </Disclosure>

                <Disclosure
                  title="What would change this?"
                  summary="Where the rent you save goes, and how fast prices grow"
                  open={whatOpen}
                  onToggle={() => setWhatOpen(!whatOpen)}
                  headingLevel={3}
                >
                  <div className="space-y-6">
                    <Field as="fieldset" label="Each month, the rent you save would be…">
                      <Segmented
                        label="Where the rent you save goes"
                        value={kind}
                        onChange={pickInvest}
                        options={[
                          { value: 'spend', label: 'Spent' },
                          { value: 'fd', label: `FD ${FD_RETURN}%` },
                          { value: 'equity', label: `Equity ${EQUITY_RETURN}%` },
                        ]}
                      />
                      <dl className="mt-3 divide-y divide-stone-200 border-y border-stone-200 text-sm">
                        {byInvestment.map((o) => (
                          <div key={o.kind} className={`flex justify-between gap-3 py-2.5 ${o.kind === kind ? 'font-semibold text-teal-900' : ''}`}>
                            <dt>{KIND_WORDS[o.kind].short}</dt>
                            <dd className="tabular-nums">{o.breakEven === null ? `not within ${LIMIT} years` : aboutYears(o.breakEven)}</dd>
                          </div>
                        ))}
                      </dl>
                      <p className="mt-2 text-sm leading-relaxed text-stone-700">
                        An EMI forces you to save; renting leaves it up to you. The FD and equity cases assume every rupee of the saving is invested, every month, for years. Many people don't; “spent” shows that case, though it counts the renter's extra spending as worth nothing.
                        {equityLimit !== null && <> With equity funds, buying pulls ahead only if they earn under <strong>{equityLimit}% a year</strong>.</>}
                      </p>
                    </Field>

                    {kind !== 'spend' && (
                      <Field label="How much of the saving you'd actually invest" hint={`${adv.investFraction}%`}>
                        <input
                          type="range" min={0} max={100} step={5} value={adv.investFraction}
                          aria-label="Share of the saving you'd invest" aria-valuetext={`${adv.investFraction}%`}
                          onChange={(e) => setAdv({ ...adv, investFraction: Number(e.target.value) })}
                          className="h-11 w-full accent-teal-700"
                        />
                      </Field>
                    )}

                    <Field
                      as="fieldset"
                      label="House prices grow at…"
                      hint={<span className="inline-flex flex-wrap items-center gap-1.5">{areaName}: likely {area.appreciationPct}–{area.appreciationListingPct}% a year <ConfBadge level={area.appConfidence} /></span>}
                      dirty={adv.appreciationPct !== area.appreciationPct}
                      onReset={() => setAdv({ ...adv, appreciationPct: area.appreciationPct })}
                    >
                      <Segmented
                        size="sm"
                        label="House-price growth"
                        value={adv.appreciationPct === area.appreciationPct ? 'low' : adv.appreciationPct === area.appreciationListingPct ? 'high' : null}
                        onChange={(v) => setAdv({ ...adv, appreciationPct: v === 'low' ? area.appreciationPct : area.appreciationListingPct })}
                        options={[
                          { value: 'low', label: `Official ${area.appreciationPct}%` },
                          { value: 'high', label: `Asking prices ${area.appreciationListingPct}%` },
                        ]}
                      />
                      <div className="mt-2 w-40">
                        <Num label="Your own growth rate, % a year" value={adv.appreciationPct} step={0.5} max={30} onChange={(v) => setAdv({ ...adv, appreciationPct: v })} suffix="%/yr" />
                      </div>
                      <button
                        type="button"
                        aria-expanded={showApprNote}
                        aria-controls="appr-note"
                        onClick={() => setShowApprNote(!showApprNote)}
                        className="mt-2 min-h-11 text-sm font-semibold text-teal-800 underline decoration-dotted underline-offset-2"
                      >
                        Why this range?
                      </button>
                      <div id="appr-note" hidden={!showApprNote} className="mt-1 max-w-prose space-y-2 rounded-xl bg-stone-100 px-4 py-3 text-sm leading-relaxed text-stone-700">
                        <p><strong className="text-stone-900">Official records say {CITY_APPRECIATION.officialPct}%.</strong> The RBI House Price Index, built from registered sale values, puts Bangalore at {CITY_APPRECIATION.officialPct}% a year over the last {CITY_APPRECIATION.years} years (to {CITY_APPRECIATION.asOf}). <SourceLink href={HPI_SOURCE_URL}>RBI release</SourceLink></p>
                        <p><strong className="text-stone-900">Asking prices say closer to {CITY_APPRECIATION.listingPct}%.</strong> Listing-site trends, trimmed for the shift toward pricier new launches, average {CITY_APPRECIATION.listingPct}% across our areas.</p>
                        <p>Registered values often understate what was paid and asking prices overstate it, so the truth is likely between. We start at the official end. RBI publishes one figure for the whole city; how {areaName} differs still comes from listings.</p>
                        <p><strong className="text-stone-900">{areaName}:</strong> {area.notes}</p>
                      </div>
                    </Field>

                    <p className="text-sm leading-relaxed text-stone-800">
                      {tipping === null
                        ? `Even at 30% a year growth, renting still comes out ahead here over ${adv.horizonYears} years.`
                        : tipping <= 0
                        ? `Over ${adv.horizonYears} years, buying wins at any positive growth rate.`
                        : <>Over {adv.horizonYears} years, buying wins if prices grow faster than <strong>{tipping.toFixed(1)}% a year</strong>. You've assumed {adv.appreciationPct}%.</>}
                    </p>
                  </div>
                </Disclosure>
                <div className="border-t border-stone-200" />
              </div>
            </div>

            <div className="min-w-0 space-y-4">
              <NetWorth result={result} breakEven={breakEven} horizonYears={adv.horizonYears} onHorizon={(v) => setAdv({ ...adv, horizonYears: v })} />

              <div>
                <Disclosure title="Costs, deposit and taxes" summary="Discount, deposit, GST, interiors, exit tax, tax regime" open={panel === 'costs'} onToggle={() => setPanel(panel === 'costs' ? null : 'costs')}>
                  <CostsFields adv={adv} setAdv={setAdv} price={price} sqft={sqft} rentMonthly={rentMonthly} securityDeposit={securityDeposit} setSecurityDeposit={setSecurityDeposit} setSlab={setSlab} />
                </Disclosure>
                <Disclosure title="Loan and other assumptions" summary="Loan rate and tenure, rent and upkeep rises, stamp duty, selling cost" open={panel === 'loan'} onToggle={() => setPanel(panel === 'loan' ? null : 'loan')}>
                  <LoanFields adv={adv} setAdv={setAdv} />
                </Disclosure>
                <Disclosure title="Investment return and tax" summary="For the FD and equity cases" open={panel === 'invest'} onToggle={() => setPanel(panel === 'invest' ? null : 'invest')}>
                  <InvestTaxFields adv={adv} setAdv={setAdv} />
                </Disclosure>
                <div className="flex flex-wrap items-center gap-3 border-t border-stone-200 py-3">
                  {undo ? (
                    <p role="status" className="text-sm text-stone-800">
                      Back to our estimates for {areaName}.{' '}
                      <button type="button" onClick={undoReset} className="min-h-11 font-semibold text-teal-800 underline decoration-dotted underline-offset-2">Undo</button>
                    </p>
                  ) : (
                    <button type="button" onClick={resetAll} className="min-h-11 text-sm font-semibold text-stone-800 underline decoration-dotted underline-offset-2">
                      Reset {areaName} to our estimates
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      <Explore rows={compareRows} kind={kind} onPick={(name) => openArea(name)} open={explore} setOpen={setExplore} />

      <footer className="mt-10 text-sm text-stone-700">
        Arithmetic, not advice. Built by Coder Kuttappan; the code and the quotes dataset are open.
      </footer>

      {open && !answerVisible && (
        <button
          type="button"
          onClick={() => answerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })}
          className={`fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-3 px-4 pt-3 text-left text-white shadow-[0_-4px_16px_rgba(28,25,23,0.18)] lg:hidden ${breakEven === null ? 'bg-indigo-800' : 'bg-teal-800'}`}
          style={{ paddingBottom: 'calc(0.75rem + env(safe-area-inset-bottom))' }}
        >
          <span className="min-w-0">
            <span className="block truncate text-xs text-white/90">{areaName}, {bhk}{yourQuote ? ', your quote' : ''}</span>
            <span className="block truncate text-base font-semibold">{headline}</span>
          </span>
          <span className="shrink-0 text-sm font-semibold underline underline-offset-2">See answer</span>
        </button>
      )}
    </div>
  )
}
