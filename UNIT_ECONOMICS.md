# Unit economics

Rough numbers, every assumption stated. Change an assumption and the maths below still shows the shape.

## What a converted customer is worth to Meterline

| Assumption | Value | Why |
| --- | --- | --- |
| Customer's LLM spend at list price, **after** the tool's own savings | $8,000 a month | Teams with $1,000+ a month in savings usually spend $5k to $30k; the tool shrinks their bill first. |
| Meterline sells committed capacity at | 20% below list | The brief's flat 20%. |
| Meterline buys that capacity at | 30% below list | Assumed volume discount from providers. |
| Contract | 12 months, 70% renew | Committed-use deals are annual. |

- **Meterline revenue per customer:** 80% × $8,000 = $6,400 a month, which is **$76,800 a year**.
- **Gross profit:** the 10-point spread × $8,000 = $800 a month, which is **$9,600 a year**.
- **Expected lifetime:** about 2 years (12 months, then 70% renew).
- **Lifetime value, in gross profit:** about **$19,200**.

## Customer acquisition cost by channel

No paid ads. Time is costed at $60 an hour. A sales call costs about $100 (30 minutes plus preparation). "Close" means a signed committed-use contract, assumed at 25% of booked calls.

| Channel (from GTM.md) | Monthly cost | High-savings reports | Calls booked | Customers | CAC |
| --- | --- | --- | --- | --- | --- |
| Show HN launch (one-off) | 20 h = $1,200 | 47 | 4 | 1.0 | ~$1,600 |
| Personal outreach | 10 h = $600 | 8 | 2 | 0.5 | ~$1,600 |
| Replies on Reddit, HN and X | 20 h = $1,200 | 15 | 1.5 | 0.4 | ~$3,400 |
| Price-change posts | 16 h = $960 | 12 | 1 | 0.25 | ~$4,200 |
| Meterline gateway pre-filled reports | 4 h = $240 (automated) | 20 | 4 | 1.0 | ~$640 |

Every channel is below a third of LTV ($6,400). The gateway channel is the cheapest by far, because the report uses real traffic and lands with people already trialling Meterline.

## Conversion rates needed to be profitable

Funnel: **report → high-savings report (15%) → call booked → paying customer (25% of calls)**.

Target: **CAC ≤ LTV ÷ 3 = $6,400**.

With about $4,000 a month of total channel effort and 1,000 reports a month:

- Customers needed to keep CAC at $6,400: $4,000 ÷ $6,400 = **0.63 a month**.
- Calls needed at a 25% close rate: 0.63 ÷ 0.25 = **2.5 a month**.
- High-savings reports in a month: 1,000 × 15% = 150.
- **Call booking rate needed:** 2.5 ÷ 150 = **1.7% of high-savings reports**.

So the tool pays for itself if roughly **1 in 60 people with a big saving books a call, and 1 in 4 calls closes**. If closes drop to 10%, booking has to reach 4.2%.

## What has to be true for $1M ARR in 18 months

ARR here means what customers pay Meterline.

| Customer size (list spend after savings) | ARR per customer | Customers for $1M | Calls at 25% close | High-savings reports at 3% booking | Reports a month (15% are high-savings) |
| --- | --- | --- | --- | --- | --- |
| $8,000 a month | $76,800 | 13 | 52 | 1,730 | ~640 |
| $3,000 a month | $28,800 | 35 | 140 | 4,670 | ~1,730 |

Things that must hold:

1. **Reach about 1,000 to 1,700 reports a month by month 6.** At a 30% visitor-to-report rate, that is 3,500 to 6,000 visitors a month: one launch plus steady price-change content and shared links.
2. **Book calls from at least 3% of high-savings reports**, not the 1.7% break-even rate. Calls must close at 25% or better.
3. **Keep the average customer at or above about $3,000 a month in list spend.** Below that, the number of customers needed outgrows a two-person sales effort.
4. **Hold renewals at 70%+.** Otherwise the 18-month target needs about 20% more new customers.

The weakest assumption is the 30% buy-side discount. If Meterline's spread is 5 points instead of 10, LTV halves to about $9,600, and the conversion needed doubles to about 3.4% booking at a 25% close rate.
