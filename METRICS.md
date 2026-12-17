# Metrics

People run a cost check a few times a year (when the bill jumps, or after a price change), so active users would measure noise. These metrics measure whether the tool finds real savings for the right people, and whether that becomes Meterline conversations.

## North Star: qualified reports per week

**A qualified report is one that shows at least $1,000 a month in savings and that the visitor keeps: they share it, email it to themselves, or book a call.**

Why this metric:

- **The $1,000 threshold means the visitor is a team Meterline can sell to**, not a hobbyist with a $20 bill.
- **"Keeps it" means they believed the result.** Nobody saves a report they don't trust.
- **It sits one step before revenue** (a booked call), but happens often enough to steer by every week.

## Three input metrics that drive it

1. **Start rate: the share of visitors who start a workload**, by editing a card or using the AI box. It measures whether the landing page explains the tool fast enough. Target: 35%+.
2. **Completion rate: the share of starters who reach the savings plan.** It measures form friction and how often the AI helper actually fills the cards. Target: 60%+. Track AI helper success separately: the share of descriptions that pass the schema on the first try (target: 85%+).
3. **Keep rate: the share of high-savings reports that get saved, shared or emailed.** It measures trust in the result. Target: 12%+. A sub-metric is the loop: new reports started from someone else's share link. Target: one new report for every five shares.

## What to instrument first

Seven events, privacy-friendly (no personal data, no cookies beyond what the form already stores):

| Event | Properties |
| --- | --- |
| `landing_view` | referrer, UTM source |
| `workload_started` | method: `ai` or `manual` |
| `intake_result` | outcome code (`ok`, `invalid_output`, `timeout`, `cap_reached`, …) |
| `results_shown` | monthly saving band, verdict, number of workloads |
| `report_shared` | report id |
| `lead_submitted` | intent (`report` or `price_alert`), wants a call |
| `shared_link_viewed` | report id, whether the viewer then started their own |

The outcome codes show exactly which failure costs completions.

## Numbers that would make me change direction

- **Under 20% start rate after 1,000 visitors.** The promise is not landing. Rework the hero and lead with the worked example before any other change.
- **Under 5% keep rate on high-savings reports after 300 reports.** People see a big number but don't believe it. Invest in trust (per-task evidence, "test it on your traffic" guides) before more traffic.
- **Under 10% of reports show $1,000+ in savings.** We are attracting the wrong audience (hobbyists), so move distribution toward funded startups and engineering leads.
- **Under 1% of high-savings reports book a call after 3 months.** The tool works as a free utility but not as a lead source for Meterline. Then a direct gateway trial would beat calls as the next step.
