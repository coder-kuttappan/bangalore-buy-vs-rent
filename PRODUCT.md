# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Salaried Bangalore professionals, roughly late 20s to 40s, currently renting. They usually arrive on a phone, from a shared link or a LinkedIn post, half-seriously asking "should I stop renting and buy?" Most are curious rather than mid-purchase; a smaller group has a real quote in hand and will dig into every input. The page must answer the curious visitor fast and still give the serious one full depth.

## Product Purpose
Show, per Bangalore area, whether buying a flat leaves you richer than renting, and after how many years buying pulls ahead (break-even, capped at 25 years). Three questions: should I buy at all; I'm buying, but where; I have a quote, what does it say. Success, in order: it genuinely helps someone decide; it earns credibility as a thoughtful, honest open-source tool; visitors contribute real quotes to the open dataset; visitors share their area's answer.

## Positioning
Most buy-vs-rent calculators hardcode one appreciation number and ignore tax, transaction costs and behaviour. This one models them, and is honest about the messy parts: it admits most people don't invest the difference, states the price-growth rate at which its answer flips, labels its confidence per area, anchors city growth on the RBI House Price Index, and lists what it still leaves out. No broker, no agenda.

## Operating Context
Mostly phones, one-handed, often from a link preview. Shared links carry the full scenario in the URL fragment; 20 per-area pages (`/a/<area>/`) serve link previews and search: opened from a shared link they forward to the calculator with the scenario intact; opened on their own they are indexable pages that land on that area's answer. Data refreshes twice a year (area estimates) and quarterly (RBI index), with reminder issues.

## Capabilities and Constraints
- 20 areas with price, rent and growth estimates and confidence ratings; RBI-anchored growth range (official low end, asking-price high end).
- Month-by-month net-worth simulation; break-even capped at 25 years; spare money can go to a fixed deposit, equity funds, or not be saved (default: not saved).
- Exit taxes, stamp duty, registration, GST, interiors, rising maintenance; old vs new tax regime (Section 24b, HRA).
- City map of wards shaded by break-even, plus a list view; shareable links; per-area share pages.
- Shared quotes: Cloudflare Worker + D1, 5 per visitor per day, review queue, area median shown from 5 quotes, open CSV.
- React 19 + Vite + Tailwind v4 + Recharts + Leaflet; static site on GitHub Pages; tests gate every deploy.
- Never name or link property-listing sites anywhere in the site or repo.

## Brand Commitments
Published under the Coder Kuttappan name. Voice: plain, direct, unsalesy, lakh/crore native, "No broker, no agenda." The honesty layer (the "not saved" truth, the flip-point growth rate, confidence labels, "What this leaves out", the disclaimer) must stay prominent; losing it makes this just another calculator.

## Evidence on Hand
Researched area data (`src/data/areas.js`, `data-research-2026-06.md`), RBI index series (`src/data/hpi.js`), OpenStreetMap project list, DataMeet ward boundaries, the open quotes dataset. No testimonials, user counts or press exist; do not invent any.

## Product Principles
1. Answer first, then explain: the visitor sees a usable answer before any input.
2. Honest over flattering: show the case that cuts against the headline beside it, never hidden.
3. Every number shows how sure we are and where it came from.
4. Depth on demand: every input and caveat stays available, one deliberate step away.
5. A shared link always lands on an answer.

## Accessibility & Inclusion
WCAG 2.2 AA: text contrast at least 4.5:1, 44px touch targets on phones, full keyboard path including area choice, headings to navigate by, state changes announced.
