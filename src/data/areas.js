// Area pricing data — researched June 2026, refreshed December 2026, from public property listings,
// crowdsourced rent data and published market reports, cross-checked against
// each other. Method and caveats in data-research-2026-06.md.
//
// Caveat: listing prices run 10-30% above registered transaction values
// (starkest in HSR Layout). Mids lean toward realistic deal prices but still
// carry upward listing bias. 3BHK rent mids are the weakest numbers (partly
// derived from 2BHK ratios).

import { MARKET } from '../markets/india.js'
import { officialAppreciation } from './hpi.js'

export const DATA_ASOF = 'December 2026'

// rentNew = rent for a NEW gated-community flat — the same segment the price
// mid describes. The all-stock median rents (rent2bhk/rent3bhk.mid) describe
// older stock and were biasing the tool toward renting; rentNew is the
// segment-matched default the UI uses (yield-derived off the price mid,
// calibrated to confirmed new-gated listings). appreciationPct is the per-area
// long-run (~10yr) capital-value CAGR — listing-platform 10yr indices haircut
// ~3pp toward the ~8% citywide real blend, weighted by supply pressure and how
// peaked each market is. appConfidence rates that CAGR specifically.
// These listing-based figures are the HIGH end of the range the calculator
// shows; see the RBI anchoring further down for the default it starts from.
// (An earlier note here said most of the decade's gain came in 2021–2025. The
// RBI series shows the opposite — faster growth before 2020 than after — so
// that claim was a listing-mix artefact and has been dropped.)
export const AREAS = [
  { name: 'Whitefield', at: [12.9698, 77.7500],        pricePerSqft: { low: 9500, mid: 12500, high: 16000 }, rent2bhk: { low: 28000, mid: 36000 }, rent3bhk: { low: 40000, mid: 55000 }, rentNew: { '2 BHK': 48000, '3 BHK': 70000 }, appreciationPct: 8, appConfidence: 'med-high', confidence: 'high', notes: 'Mature, deep new gated supply; resale 9.5–11k, new launches 13–17k; registry close to the mid (~8% below)' },
  { name: 'HSR Layout', at: [12.9116, 77.6474],        pricePerSqft: { low: 9000, mid: 12750, high: 16000 }, rent2bhk: { low: 30000, mid: 37000 }, rent3bhk: { low: 48000, mid: 65000 }, rentNew: { '2 BHK': 50000, '3 BHK': 72000 }, appreciationPct: 9, appConfidence: 'med', confidence: 'med', notes: 'Land-constrained, little new apartment supply; very few registered flat sales, listings roughly double registry' },
  { name: 'Koramangala', at: [12.9352, 77.6245],       pricePerSqft: { low: 14000, mid: 17000, high: 22000 }, rent2bhk: { low: 28000, mid: 37000 }, rent3bhk: { low: 52000, mid: 72000 }, rentNew: { '2 BHK': 58000, '3 BHK': 85000 }, appreciationPct: 7, appConfidence: 'med-high', confidence: 'med', notes: 'Premium and peaked; few new gated projects; quarterly listing jumps are launch mix, mid held' },
  { name: 'Sarjapur Road', at: [12.9010, 77.6860],     pricePerSqft: { low: 9700, mid: 12250, high: 15300 }, rent2bhk: { low: 30000, mid: 40000 }, rent3bhk: { low: 46000, mid: 63000 }, rentNew: { '2 BHK': 47000, '3 BHK': 67000 }, appreciationPct: 9, appConfidence: 'med', confidence: 'high', notes: 'Growth corridor with approved metro; deep new gated stock; prices edged up ~3% since mid-2026' },
  { name: 'Indiranagar', at: [12.9719, 77.6412],       pricePerSqft: { low: 15400, mid: 18750, high: 26000 }, rent2bhk: { low: 32000, mid: 40000 }, rent3bhk: { low: 52000, mid: 70000 }, rentNew: { '2 BHK': 58000, '3 BHK': 88000 }, appreciationPct: 7, appConfidence: 'med', confidence: 'med', notes: 'Premium and peaked, listings eased ~4% since mid-2026; few true new gated communities, segment match soft' },
  { name: 'Hebbal', at: [13.0358, 77.5970],            pricePerSqft: { low: 10000, mid: 14000, high: 19000 }, rent2bhk: { low: 22000, mid: 30000 }, rent3bhk: { low: 38000, mid: 50000 }, rentNew: { '2 BHK': 50000, '3 BHK': 72000 }, appreciationPct: 8, appConfidence: 'low', confidence: 'low', notes: 'Two markets: older stock rents far below airport-corridor luxury; among the widest rent uncertainty in the set' },
  { name: 'Yelahanka', at: [13.1007, 77.5963],         pricePerSqft: { low: 7500, mid: 9500, high: 13000 }, rent2bhk: { low: 20000, mid: 27000 }, rent3bhk: { low: 36000, mid: 42000 }, rentNew: { '2 BHK': 35000, '3 BHK': 50000 }, appreciationPct: 8, appConfidence: 'med', confidence: 'med', notes: 'Emerging north/airport belt; flat prices; new-town gated 2BHK ~33–37k' },
  { name: 'Electronic City', at: [12.8452, 77.6602],   pricePerSqft: { low: 5500, mid: 7500, high: 11500 }, rent2bhk: { low: 20000, mid: 27000 }, rent3bhk: { low: 30000, mid: 40000 }, rentNew: { '2 BHK': 32000, '3 BHK': 45000 }, appreciationPct: 6.5, appConfidence: 'med-high', confidence: 'high', notes: 'Heavy continuous supply caps appreciation; among the highest yields (~4.5%); all-stock rents firmed since mid-2026' },
  { name: 'Horamavu', at: [13.0270, 77.6600],          pricePerSqft: { low: 5500, mid: 6200, high: 8800 }, rent2bhk: { low: 17000, mid: 24000 }, rent3bhk: { low: 25000, mid: 34000 }, rentNew: { '2 BHK': 27000, '3 BHK': 39000 }, appreciationPct: 6.5, appConfidence: 'med', confidence: 'high', notes: 'Affordable NE belt; listings ~15–20% above registry; high yields (~4.5%); gated 2BHK rents ~25–33k' },
  { name: 'Thanisandra', at: [13.0580, 77.6330],       pricePerSqft: { low: 9400, mid: 11000, high: 15100 }, rent2bhk: { low: 22000, mid: 28000 }, rent3bhk: { low: 33000, mid: 42000 }, rentNew: { '2 BHK': 38000, '3 BHK': 54000 }, appreciationPct: 8, appConfidence: 'med', confidence: 'high', notes: 'Manyata Tech Park + metro; very heavy new-tower supply caps appreciation; gated 2BHK rents ~33–45k' },
  { name: 'Kalyan Nagar', at: [13.0240, 77.6400],      pricePerSqft: { low: 6500, mid: 8500, high: 11300 }, rent2bhk: { low: 20000, mid: 26000 }, rent3bhk: { low: 30000, mid: 38000 }, rentNew: { '2 BHK': 32000, '3 BHK': 46000 }, appreciationPct: 7, appConfidence: 'med', confidence: 'med', notes: 'Established low-supply NE; thin new gated market, listing averages volatile quarter to quarter' },
  { name: 'Hennur', at: [13.0410, 77.6430],            pricePerSqft: { low: 8400, mid: 9250, high: 12600 }, rent2bhk: { low: 20000, mid: 26000 }, rent3bhk: { low: 30000, mid: 39000 }, rentNew: { '2 BHK': 32000, '3 BHK': 46000 }, appreciationPct: 8, appConfidence: 'med', confidence: 'high', notes: 'Hebbal/Manyata-adjacent corridor; deep new-launch supply, prices flat to slightly down since mid-2026' },
  { name: 'Banaswadi', at: [13.0104, 77.6480],         pricePerSqft: { low: 6300, mid: 8000, high: 10300 }, rent2bhk: { low: 20000, mid: 25000 }, rent3bhk: { low: 30000, mid: 36000 }, rentNew: { '2 BHK': 31000, '3 BHK': 44000 }, appreciationPct: 7, appConfidence: 'med', confidence: 'med', notes: 'Established NE; mostly villa/builder-floor, thin pure-apartment market' },
  { name: 'Kadugodi', at: [12.9950, 77.7610],          pricePerSqft: { low: 6800, mid: 8500, high: 13550 }, rent2bhk: { low: 20000, mid: 27000 }, rent3bhk: { low: 29000, mid: 39000 }, rentNew: { '2 BHK': 33000, '3 BHK': 47000 }, appreciationPct: 8.5, appConfidence: 'med', confidence: 'med', notes: 'Whitefield/ITPL-adjacent, metro terminus; listing averages swing with launch mix; apartment rents firm' },
  { name: 'Varthur', at: [12.9390, 77.7470],           pricePerSqft: { low: 9800, mid: 10750, high: 15300 }, rent2bhk: { low: 22000, mid: 30000 }, rent3bhk: { low: 33000, mid: 44000 }, rentNew: { '2 BHK': 42000, '3 BHK': 60000 }, appreciationPct: 8.5, appConfidence: 'low', confidence: 'med', notes: 'Whitefield-adjacent; large new townships set new gated rents well above older stock; 10yr listing gain heavily haircut' },
  { name: 'Bannerghatta Road', at: [12.8880, 77.5970], pricePerSqft: { low: 6850, mid: 10000, high: 14900 }, rent2bhk: { low: 20000, mid: 27000 }, rent3bhk: { low: 30000, mid: 39000 }, rentNew: { '2 BHK': 36000, '3 BHK': 50000 }, appreciationPct: 8.5, appConfidence: 'med', confidence: 'med', notes: 'Long south corridor; listings rising ahead of the metro line; big gap between older stock and new launches' },
  { name: 'JP Nagar', at: [12.9063, 77.5857],          pricePerSqft: { low: 7550, mid: 11000, high: 15150 }, rent2bhk: { low: 23000, mid: 30000 }, rent3bhk: { low: 35000, mid: 46000 }, rentNew: { '2 BHK': 38000, '3 BHK': 54000 }, appreciationPct: 7.5, appConfidence: 'med', confidence: 'med', notes: 'Established premium south; huge phase spread (older phases ~7.5k vs newer ~12.5k); mid blends phases' },
  { name: 'Devanahalli', at: [13.2437, 77.7172],       pricePerSqft: { low: 5600, mid: 6750, high: 9550 }, rent2bhk: { low: 13000, mid: 18000 }, rent3bhk: { low: 20000, mid: 27000 }, rentNew: { '2 BHK': 23000, '3 BHK': 33000 }, appreciationPct: 7, appConfidence: 'low', confidence: 'low', notes: 'Airport plotted-land play, mostly under construction; registry now near the old mid, so mid raised; thin rentals' },
  { name: 'Tumkur Road', at: [13.0300, 77.5200],       pricePerSqft: { low: 7000, mid: 9000, high: 16000 }, rent2bhk: { low: 17000, mid: 23000 }, rent3bhk: { low: 25000, mid: 33000 }, rentNew: { '2 BHK': 30000, '3 BHK': 44000 }, appreciationPct: 8, appConfidence: 'low', confidence: 'low', notes: 'NW industrial/metro corridor; averages distorted by inner luxury pockets, mid set to realistic gated end' },
  { name: 'KR Puram', at: [13.0050, 77.6950],          pricePerSqft: { low: 6400, mid: 8250, high: 11800 }, rent2bhk: { low: 23000, mid: 30000 }, rent3bhk: { low: 34000, mid: 46000 }, rentNew: { '2 BHK': 35000, '3 BHK': 50000 }, appreciationPct: 8, appConfidence: 'med', confidence: 'med', notes: 'Best-connected east hub (metro + railway), strong rental demand; all-stock rents ~30k, mixed build quality' },
  // Added in the December 2026 expansion (43 areas, so every ward on the map has an estimate)
  // North
  { name: 'Vidyaranyapura', at: [13.0749, 77.5547], pricePerSqft: { low: 6000, mid: 7500, high: 10500 }, rent2bhk: { low: 14000, mid: 18000 }, rent3bhk: { low: 22000, mid: 27000 }, rentNew: { '2 BHK': 27000, '3 BHK': 39000 }, appreciationPct: 7.5, appConfidence: 'low', growthByType: true, confidence: 'low', notes: 'Mostly independent houses and small apartments; few gated projects; listing averages swing quarter to quarter' },
  { name: 'Jakkur', at: [13.0635, 77.6112], pricePerSqft: { low: 8500, mid: 10750, high: 15000 }, rent2bhk: { low: 21000, mid: 27000 }, rent3bhk: { low: 30000, mid: 40000 }, rentNew: { '2 BHK': 38000, '3 BHK': 55000 }, appreciationPct: 8, appConfidence: 'low', growthByType: true, confidence: 'med', notes: 'Airport-corridor growth area with premium launches beside older village stock; listings well above registry' },
  { name: 'Kogilu', at: [13.1093, 77.5942], pricePerSqft: { low: 8000, mid: 9500, high: 13000 }, rent2bhk: { low: 18000, mid: 24000 }, rent3bhk: { low: 27000, mid: 36000 }, rentNew: { '2 BHK': 36000, '3 BHK': 51000 }, appreciationPct: 8, appConfidence: 'low', growthByType: true, confidence: 'med', notes: 'Yelahanka-adjacent; steady new gated supply; registry close to listings, so the mid sits near deal levels' },
  { name: 'Sahakar Nagar', at: [13.0672, 77.5777], pricePerSqft: { low: 8000, mid: 10000, high: 13500 }, rent2bhk: { low: 20000, mid: 26000 }, rent3bhk: { low: 30000, mid: 40000 }, rentNew: { '2 BHK': 35000, '3 BHK': 51000 }, appreciationPct: 7.5, appConfidence: 'low', growthByType: true, confidence: 'med', notes: 'Established north layout near Hebbal; listings sit near registry because stock is older; new gated flats cost more' },
  { name: 'Sanjay Nagar', at: [13.0361, 77.5761], pricePerSqft: { low: 8000, mid: 9750, high: 13000 }, rent2bhk: { low: 17000, mid: 22000 }, rent3bhk: { low: 25000, mid: 33000 }, rentNew: { '2 BHK': 36000, '3 BHK': 52000 }, appreciationPct: 7, appConfidence: 'low', growthByType: true, confidence: 'low', notes: 'Mature, mostly independent houses; very few new gated projects; thin price data' },
  { name: 'RT Nagar', at: [13.0183, 77.5869], pricePerSqft: { low: 7000, mid: 9500, high: 13000 }, rent2bhk: { low: 16000, mid: 21000 }, rent3bhk: { low: 24000, mid: 31000 }, rentNew: { '2 BHK': 36000, '3 BHK': 51000 }, appreciationPct: 7, appConfidence: 'low', growthByType: true, confidence: 'low', notes: 'Mostly independent houses; listing averages swing wildly with a few launches; mid is a judgement' },
  { name: 'Nagavara', at: [13.0261, 77.6144], pricePerSqft: { low: 8000, mid: 10250, high: 14000 }, rent2bhk: { low: 20000, mid: 27000 }, rent3bhk: { low: 30000, mid: 39000 }, rentNew: { '2 BHK': 36000, '3 BHK': 52000 }, appreciationPct: 8, appConfidence: 'low', growthByType: true, confidence: 'med', notes: 'Manyata Tech Park next door; new gated towers alongside older lake-side stock' },
  { name: 'Mattikere', at: [13.0373, 77.5532], pricePerSqft: { low: 8500, mid: 10500, high: 14000 }, rent2bhk: { low: 20000, mid: 26000 }, rent3bhk: { low: 30000, mid: 39000 }, rentNew: { '2 BHK': 37000, '3 BHK': 53000 }, appreciationPct: 7, appConfidence: 'low', growthByType: true, confidence: 'low', notes: 'Older apartments near IISc and Yeshwanthpur; few new gated projects; recent listing jump is launch mix' },
  { name: 'Dasarahalli', at: [13.0509, 77.5087], pricePerSqft: { low: 6000, mid: 7750, high: 11000 }, rent2bhk: { low: 14000, mid: 19000 }, rent3bhk: { low: 20000, mid: 27000 }, rentNew: { '2 BHK': 27000, '3 BHK': 39000 }, appreciationPct: 7.5, appConfidence: 'low', growthByType: true, confidence: 'low', notes: 'Peenya and Tumkur Road industrial belt; small builders and older stock; launch averages overstate typical flats' },
  // West
  { name: 'Yeshwanthpur', at: [13.0301, 77.5445], pricePerSqft: { low: 9500, mid: 12000, high: 17000 }, rent2bhk: { low: 23000, mid: 30000 }, rent3bhk: { low: 35000, mid: 46000 }, rentNew: { '2 BHK': 41000, '3 BHK': 59000 }, appreciationPct: 7.5, appConfidence: 'low', growthByType: true, confidence: 'med', notes: 'Metro and railway hub; inner luxury pockets lift averages, mid set to the realistic gated end' },
  { name: 'Malleshwaram', at: [13.0063, 77.5622], pricePerSqft: { low: 12500, mid: 15500, high: 22000 }, rent2bhk: { low: 25000, mid: 32000 }, rent3bhk: { low: 40000, mid: 52000 }, rentNew: { '2 BHK': 49000, '3 BHK': 70000 }, appreciationPct: 7, appConfidence: 'low', growthByType: true, confidence: 'med', notes: 'Premium old core, mostly older houses and small buildings; new gated flats rare and expensive; registry close behind listings' },
  { name: 'Rajajinagar', at: [12.9912, 77.5554], pricePerSqft: { low: 11000, mid: 14500, high: 24000 }, rent2bhk: { low: 21000, mid: 28000 }, rent3bhk: { low: 32000, mid: 42000 }, rentNew: { '2 BHK': 50000, '3 BHK': 72000 }, appreciationPct: 7, appConfidence: 'low', growthByType: true, confidence: 'low', notes: 'Established west core; averages pulled up by a few luxury towers, mid set to the realistic gated end' },
  { name: 'Basaveshwara Nagar', at: [12.9895, 77.5373], pricePerSqft: { low: 8000, mid: 10000, high: 14000 }, rent2bhk: { low: 18000, mid: 23000 }, rent3bhk: { low: 26000, mid: 34000 }, rentNew: { '2 BHK': 35000, '3 BHK': 51000 }, appreciationPct: 7, appConfidence: 'low', growthByType: true, confidence: 'low', notes: 'Mature, mostly independent houses; thin apartment market' },
  { name: 'Nandini Layout', at: [13.0125, 77.5391], pricePerSqft: { low: 6500, mid: 8250, high: 10500 }, rent2bhk: { low: 15000, mid: 19000 }, rent3bhk: { low: 22000, mid: 29000 }, rentNew: { '2 BHK': 29000, '3 BHK': 42000 }, appreciationPct: 7, appConfidence: 'low', growthByType: true, confidence: 'low', notes: 'Mostly independent houses and small apartments; very few gated projects' },
  { name: 'Vijayanagar', at: [12.9697, 77.5369], pricePerSqft: { low: 7500, mid: 9500, high: 13500 }, rent2bhk: { low: 17000, mid: 22000 }, rent3bhk: { low: 26000, mid: 34000 }, rentNew: { '2 BHK': 36000, '3 BHK': 51000 }, appreciationPct: 7.5, appConfidence: 'low', growthByType: true, confidence: 'med', notes: 'Established west hub on the metro; mostly older stock, gated flats at a premium' },
  { name: 'Nagarbhavi', at: [12.9575, 77.5192], pricePerSqft: { low: 6500, mid: 8500, high: 11000 }, rent2bhk: { low: 16000, mid: 21000 }, rent3bhk: { low: 24000, mid: 31000 }, rentNew: { '2 BHK': 32000, '3 BHK': 46000 }, appreciationPct: 7.5, appConfidence: 'low', growthByType: true, confidence: 'low', notes: 'Ring road west; mix of layouts and mid-size apartment projects; price pages conflict' },
  { name: 'Magadi Road', at: [13.0001, 77.5031], pricePerSqft: { low: 6000, mid: 7750, high: 12000 }, rent2bhk: { low: 15000, mid: 19000 }, rent3bhk: { low: 22000, mid: 28000 }, rentNew: { '2 BHK': 28000, '3 BHK': 41000 }, appreciationPct: 7.5, appConfidence: 'low', growthByType: true, confidence: 'low', notes: 'Long outer west corridor; averages pulled up by luxury towers at the city end, mid set for the outer wards' },
  { name: 'Mysore Road', at: [12.9459, 77.5303], pricePerSqft: { low: 6000, mid: 7500, high: 11000 }, rent2bhk: { low: 17000, mid: 22000 }, rent3bhk: { low: 24000, mid: 31000 }, rentNew: { '2 BHK': 30000, '3 BHK': 43000 }, appreciationPct: 8, appConfidence: 'low', growthByType: true, confidence: 'med', notes: 'Metro corridor to the south-west; older stock plus a few large gated projects' },
  { name: 'Rajarajeshwari Nagar', at: [12.8962, 77.5143], pricePerSqft: { low: 7000, mid: 9000, high: 13000 }, rent2bhk: { low: 19000, mid: 25000 }, rent3bhk: { low: 28000, mid: 37000 }, rentNew: { '2 BHK': 34000, '3 BHK': 48000 }, appreciationPct: 8, appConfidence: 'low', growthByType: true, confidence: 'med', notes: 'Large south-west suburb on the metro; listings about double registry; steady gated supply' },
  { name: 'Kengeri', at: [12.9263, 77.488], pricePerSqft: { low: 5500, mid: 6750, high: 9500 }, rent2bhk: { low: 15000, mid: 19000 }, rent3bhk: { low: 20000, mid: 26000 }, rentNew: { '2 BHK': 26000, '3 BHK': 38000 }, appreciationPct: 8, appConfidence: 'low', growthByType: true, confidence: 'med', notes: 'Metro terminus on the outer south-west; affordable new gated stock; listings well above registry' },
  // Central
  { name: 'Vasanth Nagar', at: [12.9867, 77.5954], pricePerSqft: { low: 17000, mid: 22000, high: 32000 }, rent2bhk: { low: 35000, mid: 45000 }, rent3bhk: { low: 58000, mid: 75000 }, rentNew: { '2 BHK': 65000, '3 BHK': 94000 }, appreciationPct: 7, appConfidence: 'low', growthByType: true, confidence: 'low', notes: 'Central luxury core; almost no mid-size gated flats, so the mid describes a premium buy' },
  { name: 'Frazer Town', at: [13.0083, 77.6089], pricePerSqft: { low: 10000, mid: 13500, high: 20000 }, rent2bhk: { low: 27000, mid: 35000 }, rent3bhk: { low: 45000, mid: 60000 }, rentNew: { '2 BHK': 47000, '3 BHK': 67000 }, appreciationPct: 7, appConfidence: 'low', growthByType: true, confidence: 'low', notes: 'Mature central-east area; older stock trades far below new projects; registry less than half of listings' },
  { name: 'Ulsoor', at: [12.9868, 77.6211], pricePerSqft: { low: 13000, mid: 16500, high: 25000 }, rent2bhk: { low: 30000, mid: 38000 }, rent3bhk: { low: 50000, mid: 65000 }, rentNew: { '2 BHK': 52000, '3 BHK': 75000 }, appreciationPct: 7, appConfidence: 'low', growthByType: true, confidence: 'low', notes: 'Central lakeside core; luxury launches lift averages; few mid-size gated flats' },
  { name: 'Richmond Town', at: [12.9602, 77.609], pricePerSqft: { low: 14500, mid: 18000, high: 28000 }, rent2bhk: { low: 32000, mid: 42000 }, rent3bhk: { low: 58000, mid: 75000 }, rentNew: { '2 BHK': 53000, '3 BHK': 77000 }, appreciationPct: 7, appConfidence: 'low', growthByType: true, confidence: 'low', notes: 'Next to the central business district; premium stock; registry about half of listings' },
  // South
  { name: 'Basavanagudi', at: [12.9436, 77.5703], pricePerSqft: { low: 11500, mid: 14500, high: 22000 }, rent2bhk: { low: 22000, mid: 28000 }, rent3bhk: { low: 42000, mid: 55000 }, rentNew: { '2 BHK': 50000, '3 BHK': 72000 }, appreciationPct: 7, appConfidence: 'low', growthByType: true, confidence: 'med', notes: 'Premium old south core; new gated flats rare; recent listing rise is launch mix' },
  { name: 'Jayanagar', at: [12.9343, 77.5886], pricePerSqft: { low: 12500, mid: 15500, high: 22000 }, rent2bhk: { low: 23000, mid: 30000 }, rent3bhk: { low: 45000, mid: 60000 }, rentNew: { '2 BHK': 49000, '3 BHK': 70000 }, appreciationPct: 7, appConfidence: 'low', growthByType: true, confidence: 'med', notes: 'Premium planned south core; mostly independent houses; gated flats scarce and priced high' },
  { name: 'Wilson Garden', at: [12.9501, 77.5961], pricePerSqft: { low: 8500, mid: 10500, high: 13500 }, rent2bhk: { low: 19000, mid: 25000 }, rent3bhk: { low: 30000, mid: 40000 }, rentNew: { '2 BHK': 37000, '3 BHK': 53000 }, appreciationPct: 7, appConfidence: 'low', growthByType: true, confidence: 'low', notes: 'Central-south, mostly older small apartments and houses; few new gated projects' },
  { name: 'Banashankari', at: [12.9152, 77.5604], pricePerSqft: { low: 8000, mid: 10500, high: 15000 }, rent2bhk: { low: 18000, mid: 24000 }, rent3bhk: { low: 27000, mid: 36000 }, rentNew: { '2 BHK': 37000, '3 BHK': 53000 }, appreciationPct: 7.5, appConfidence: 'low', growthByType: true, confidence: 'med', notes: 'Established south on the metro; registry close behind listings; phases vary widely' },
  { name: 'Girinagar', at: [12.9357, 77.5464], pricePerSqft: { low: 7000, mid: 8500, high: 11500 }, rent2bhk: { low: 16000, mid: 21000 }, rent3bhk: { low: 24000, mid: 31000 }, rentNew: { '2 BHK': 32000, '3 BHK': 46000 }, appreciationPct: 7, appConfidence: 'low', growthByType: true, confidence: 'low', notes: 'Mostly independent houses and older small apartments; one luxury tower nearby skews averages' },
  { name: 'Uttarahalli', at: [12.9004, 77.5445], pricePerSqft: { low: 6500, mid: 8500, high: 12000 }, rent2bhk: { low: 17000, mid: 22000 }, rent3bhk: { low: 25000, mid: 33000 }, rentNew: { '2 BHK': 32000, '3 BHK': 46000 }, appreciationPct: 7.5, appConfidence: 'low', growthByType: true, confidence: 'med', notes: 'Affordable outer south; mid-size gated projects beside older layouts' },
  { name: 'Kanakapura Road', at: [12.8777, 77.571], pricePerSqft: { low: 7500, mid: 9750, high: 14500 }, rent2bhk: { low: 19000, mid: 25000 }, rent3bhk: { low: 28000, mid: 37000 }, rentNew: { '2 BHK': 36000, '3 BHK': 52000 }, appreciationPct: 8, appConfidence: 'low', growthByType: true, confidence: 'med', notes: 'Long south corridor on the metro; deep new gated supply; listing averages rising with launches' },
  { name: 'BTM Layout', at: [12.9235, 77.6101], pricePerSqft: { low: 9000, mid: 11500, high: 15500 }, rent2bhk: { low: 23000, mid: 30000 }, rent3bhk: { low: 40000, mid: 52500 }, rentNew: { '2 BHK': 41000, '3 BHK': 59000 }, appreciationPct: 8, appConfidence: 'low', growthByType: true, confidence: 'med', notes: 'Dense, well-connected and next to HSR; older apartments dominate; recent listing jump is launch mix' },
  { name: 'Bommanahalli', at: [12.9031, 77.6169], pricePerSqft: { low: 6000, mid: 7500, high: 10500 }, rent2bhk: { low: 18000, mid: 23000 }, rent3bhk: { low: 27000, mid: 35000 }, rentNew: { '2 BHK': 30000, '3 BHK': 43000 }, appreciationPct: 7.5, appConfidence: 'low', growthByType: true, confidence: 'med', notes: 'Dense Hosur Road belt beside HSR; older apartments and builder floors; affordable entry' },
  { name: 'Begur', at: [12.8679, 77.6366], pricePerSqft: { low: 6000, mid: 7750, high: 11000 }, rent2bhk: { low: 18000, mid: 24000 }, rent3bhk: { low: 27000, mid: 35000 }, rentNew: { '2 BHK': 31000, '3 BHK': 45000 }, appreciationPct: 7.5, appConfidence: 'low', growthByType: true, confidence: 'med', notes: 'Outer south between Bannerghatta Road and Electronic City; large new townships lift listing averages' },
  { name: 'Kudlu', at: [12.8905, 77.6478], pricePerSqft: { low: 6000, mid: 7500, high: 11000 }, rent2bhk: { low: 19000, mid: 25000 }, rent3bhk: { low: 30000, mid: 40000 }, rentNew: { '2 BHK': 30000, '3 BHK': 43000 }, appreciationPct: 7.5, appConfidence: 'low', growthByType: true, confidence: 'med', notes: 'HSR spillover off Hosur Road; mid-size gated projects; listings well above registry' },
  // East
  { name: 'Domlur', at: [12.9577, 77.6596], pricePerSqft: { low: 12000, mid: 15500, high: 21000 }, rent2bhk: { low: 31000, mid: 40000 }, rent3bhk: { low: 54000, mid: 70000 }, rentNew: { '2 BHK': 49000, '3 BHK': 70000 }, appreciationPct: 7, appConfidence: 'low', growthByType: true, confidence: 'med', notes: 'Inner east between Indiranagar and Koramangala; strong rental demand; little new supply' },
  { name: 'CV Raman Nagar', at: [12.9861, 77.6575], pricePerSqft: { low: 7500, mid: 9750, high: 14000 }, rent2bhk: { low: 24000, mid: 30500 }, rent3bhk: { low: 38000, mid: 50000 }, rentNew: { '2 BHK': 36000, '3 BHK': 52000 }, appreciationPct: 7.5, appConfidence: 'low', growthByType: true, confidence: 'med', notes: 'Established east near the defence campuses; mostly older stock; luxury launches skew averages' },
  { name: 'Ramamurthy Nagar', at: [13.0032, 77.6709], pricePerSqft: { low: 5500, mid: 6750, high: 9500 }, rent2bhk: { low: 16000, mid: 21000 }, rent3bhk: { low: 24000, mid: 31000 }, rentNew: { '2 BHK': 26000, '3 BHK': 38000 }, appreciationPct: 7, appConfidence: 'low', growthByType: true, confidence: 'med', notes: 'Affordable north-east next to KR Puram; listings well above registry; high yields' },
  { name: 'Mahadevapura', at: [12.983, 77.6946], pricePerSqft: { low: 10000, mid: 12500, high: 17500 }, rent2bhk: { low: 24000, mid: 32000 }, rent3bhk: { low: 38000, mid: 50000 }, rentNew: { '2 BHK': 43000, '3 BHK': 62000 }, appreciationPct: 8, appConfidence: 'low', growthByType: true, confidence: 'low', notes: 'Outer ring road tech belt; independent houses beside premium gated towers; listing averages pulled up by luxury, so the mid is held level with Brookefield' },
  { name: 'Hoodi', at: [13.0065, 77.721], pricePerSqft: { low: 9000, mid: 11500, high: 16000 }, rent2bhk: { low: 23000, mid: 30000 }, rent3bhk: { low: 34000, mid: 44000 }, rentNew: { '2 BHK': 41000, '3 BHK': 59000 }, appreciationPct: 8, appConfidence: 'low', growthByType: true, confidence: 'low', notes: 'Between KR Puram and Whitefield on the metro; new gated towers; listing averages overstate typical deals' },
  { name: 'Brookefield', at: [12.9711, 77.6867], pricePerSqft: { low: 10000, mid: 12500, high: 17000 }, rent2bhk: { low: 26000, mid: 33000 }, rent3bhk: { low: 38000, mid: 50000 }, rentNew: { '2 BHK': 43000, '3 BHK': 62000 }, appreciationPct: 8, appConfidence: 'low', growthByType: true, confidence: 'med', notes: 'Mature ITPL-side area; established gated societies; registry about 40% below listings' },
  { name: 'Marathahalli', at: [12.9366, 77.7006], pricePerSqft: { low: 9500, mid: 12000, high: 16500 }, rent2bhk: { low: 25000, mid: 33000 }, rent3bhk: { low: 42000, mid: 55000 }, rentNew: { '2 BHK': 41000, '3 BHK': 59000 }, appreciationPct: 7.5, appConfidence: 'low', growthByType: true, confidence: 'med', notes: 'Mature outer ring road hub; dense older apartments; launch mix lifts listing averages' },
  { name: 'Bellandur', at: [12.9379, 77.6688], pricePerSqft: { low: 11000, mid: 13500, high: 18500 }, rent2bhk: { low: 33000, mid: 42000 }, rent3bhk: { low: 54000, mid: 70000 }, rentNew: { '2 BHK': 47000, '3 BHK': 67000 }, appreciationPct: 8, appConfidence: 'low', growthByType: true, confidence: 'med', notes: 'Outer ring road tech belt; large gated societies; registry close behind listings' },
]

// ── Appreciation: an official low end and a listing-based high end ─────────
// The per-area figures above come from asking-price trends on listing sites
// (already trimmed for launch-mix distortion). The RBI House Price Index —
// built from registered sale values — puts the whole city lower. Registered
// values tend to understate what was actually paid, and asking prices tend to
// overstate it, so we treat the two as the ends of a range:
//   appreciationListingPct = the listing-based estimate (high end)
//   appreciationPct        = the same figure shifted down so that the average
//                            across all areas equals the RBI city rate (low
//                            end, and the default the calculator starts from)
// RBI publishes nothing below city level, so the spread between areas still
// comes from listings; only the city average is official.
const round1 = (n) => Math.round(n * 10) / 10
const official = officialAppreciation(10)
// Anchor on the areas whose growth was read from 10-year data. The December
// expansion areas had none: their growth was set by market type
// (growthByType), so they take the same shift but don't move it.
const measured = AREAS.filter((a) => !a.growthByType)
const listingAverage = measured.reduce((sum, a) => sum + a.appreciationPct, 0) / measured.length
AREAS.forEach((a) => {
  a.appreciationListingPct = a.appreciationPct
  a.appreciationPct = round1(a.appreciationPct - (listingAverage - official.pct))
})
export const CITY_APPRECIATION = {
  officialPct: round1(official.pct),   // RBI, registered sale values
  listingPct: round1(listingAverage),  // average of the measured listing-based area estimates
  years: official.years,
  asOf: official.asOf.replace('.', ' '), // e.g. 'Q1 2026-27'
}

export const BHK_PRESETS = [
  { label: '1 BHK', sqft: 650 },
  { label: '2 BHK', sqft: 1150 },
  { label: '3 BHK', sqft: 1650 },
]

// The form's starting state. Market policy (costs, tax, norms) comes from the
// market profile; only the universal user assumptions (appreciation seed,
// investment return, horizon, etc.) live inline here. appreciationPct is just a
// seed — it's overwritten by the selected area's per-area rate on first render.
const DEFAULT_SQFT = 1150
export const DEFAULTS = {
  // universal user assumptions
  appreciationPct: 7,
  investReturnPct: 7,    // FD — the realistic floor most people park cash at
  investFraction: 100,   // % of the monthly EMI-vs-rent gap actually invested
  horizonYears: 10,
  // financing (from market)
  loanRatePct: MARKET.financing.loanRatePct,
  tenureYears: MARKET.financing.tenureYears,
  // transaction costs (from market)
  stampDutyPct: MARKET.cost.stampDutyPct,
  registrationPct: MARKET.cost.registrationPct,
  sellingCostPct: MARKET.cost.sellingCostPct,
  priceDiscountPct: 0,   // % the buyer expects to pay below the asking price
  propertyType: 'ready', // 'ready' (0% GST) | 'under-construction'
  interiorsBudget: 0, // total ₹ — set per area and size by defaultsFor() in lib/scenario.js
  // recurring (from market) — maintenance & tax scale with size, recomputed live
  maintenanceMonthly: Math.round(DEFAULT_SQFT * MARKET.recurring.maintenancePerSqftMonthly),
  propertyTaxAnnual: Math.round(DEFAULT_SQFT * MARKET.recurring.propertyTaxPerSqftAnnual),
  maintenancePerSqftMonthly: MARKET.recurring.maintenancePerSqftMonthly,
  propertyTaxPerSqftAnnual: MARKET.recurring.propertyTaxPerSqftAnnual,
  costInflationPct: MARKET.recurring.costInflationPct,
  // renting (from market) — deposit is top-level state (₹), defaulted from months
  rentInflationPct: MARKET.renting.rentInflationPct,
  // income tax (from market)
  claimTaxBenefit: MARKET.tax.defaultRegime === 'old', // old regime: 24b for the buyer, HRA for the renter
  marginalTaxPct: MARKET.tax.defaultMarginalPct,
  basicSalaryAnnual: MARKET.tax.defaultBasicSalaryAnnual, // only used under the old regime (HRA)
  // FD interest is taxed at slab each year, so the default 7% FD nets ~4.9%.
  // Equity gains are taxed at sale instead — not modelled yet, so that preset sets 0.
  investTaxPct: MARKET.tax.defaultMarginalPct,
  investExitTaxPct: 0,     // tax on investment gains at sale; the equity preset sets this
  countExitTax: true,      // tax the home sale (and equity gains) when comparing net worth
  reinvestInHome: false,   // buying another home with the proceeds exempts the home-sale gain
}

// What kind of stock the price (and matched rent) defaults describe. Most areas
// default to recently-built gated apartments; established premium pockets have
// little new gated supply, so their numbers reflect resale/standalone stock.
const NON_GATED = {
  'Koramangala': 'Resale / standalone',
  'Indiranagar': 'Resale / boutique',
  'JP Nagar': 'Resale / standalone',
  'Kalyan Nagar': 'Resale / standalone',
  'Banaswadi': 'Resale / builder-floor',
  'Devanahalli': 'New, under construction',
}
AREAS.forEach((a) => { a.segment = NON_GATED[a.name] || 'New gated apartment' })

// Sources are named in plain text in the methodology panel.
