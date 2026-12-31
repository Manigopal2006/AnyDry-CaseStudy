# AnyDry Store Desk

**Founder’s Office case study · TECH-3 · Manigopal**

I would give each franchise owner a mobile web portal and give AnyDry a shared operations desk. Owners can finish routine work themselves. Every exception has a store ID, an accountable owner, a deadline and a visible resolution.

The case describes five stores today and a goal of about 1,000 franchise stores. My design assumes the existing order, inventory and accounts systems can expose stable IDs and reconciled data.

## Submission files

- [Operating proposal and wireframes](output/pdf/AnyDry_Proposal.pdf)
- [4 minute 30 second presentation document](output/pdf/AnyDry_Briefing.pdf)
- [Interactive prototype](prototype.html)
- [Portable prototype HTML](output/AnyDry_Prototype.html)
- [Prototype walkthrough and setup](SUBMISSION_README.md)

The prototype uses fictional data. Open the HTML with the JavaScript files in the same folder. The [submission landing page](index.html) links all deliverables. The prototype link is a relative file link, so it works in the extracted submission folder. A public hosting URL has not been published.

## 1. Solution, step by step

1. **Sign in and see the store.** Owners see their own sales, provisional royalties, open requests and upcoming work. Store staff can submit task evidence, mark checklists and raise tickets. Company roles have access by region or function. Enforce these rules in the API and database.
2. **Handle daily work.** Sync yesterday’s completed orders and refunds from order management. Show the last sync time. Owners approve catalog items at published prices. Inventory confirms stock and returns a purchase order ID. Shortages create a linked exception.
3. **Resolve requests.** Route each request to supply, finance or equipment support. Track New, Assigned, In progress, Resolved and Closed. Record human updates and evidence. Notify the store when the status changes. Ask the store to confirm the fix. Reopen recurring issues.
4. **Escalate on time.** A P1 store stoppage gets a 15 minute human response target and a 4 hour workaround target. P2 gets 4 business hours to respond and 1 business day to resolve. P3 gets 1 and 3 business days. P4 gets 2 and 5 business days. An untouched request escalates to the regional manager and desk lead at half the response window. A scheduled worker checks deadlines and retries failed alerts.
5. **Protect garment quality.** Require two or three timestamped photos for opening readiness, luxury treatment and machine filter cleaning. Audit one task at each of a random 5% of stores weekly. Scan garments at intake, processing, quality check and handover. Block release until checks and counts match. Track rework and missing items.
6. **Review store performance.** Score stores monthly using turnaround attainment out of 35, complaints and rewashes out of 30, opening completion out of 20 and stock availability out of 15. Flag the bottom 10% of comparable stores for regional review. Review low volume data and ties before assigning a visit or retraining.
7. **Control supply and maintenance.** Lock core consumables to the central catalog. Compare stock movement with garment output and service mix. Investigate sustained variance after reconciling opening stock, receipts, transfers and waste. Schedule AMC work at the earlier of the service interval or usage threshold.
8. **Recover investment and bill royalties.** Compare cumulative reconciled net operating cash with approved investment. Alert the owner and accounts at 90% recovery. Under the example contract, activate royalties when recovery exceeds 100%. Accrue eligible sales from the crossing entry, then create a monthly invoice draft for tax review. Preserve issued invoices and review adjustments after reversals.
9. **Manage bookings and customers.** Reserve both intake windows and processing capacity before confirming a visit. When a window is full, offer an opt-in waitlist. Match the oldest eligible request to a suitable time or nearby store within the customer’s chosen radius. Hold an offer for ten minutes. Keep an existing booking until the customer accepts its replacement. Link bookings, complaints and consent in the CRM.
10. **Resolve application errors.** Offer a safe next step for connectivity loss, failed uploads, expired sessions and uncertain order status. Keep drafts and request IDs intact. If recovery fails, create a ticket with optional, sanitized diagnostics and the actions already tried.

### Ticketing and assisted resolution

Log portal, phone and approved messaging requests in the same queue. Preserve the original received time and give the requester a tracking ID. Assign by category and impact. The desk records reasons for priority changes, maintains the next update time and links duplicate incidents. A duplicate closes after the linked incident is resolved.

For portal errors, use the following recovery rules.

| Error | Safe first action | Escalation |
|---|---|---|
| Offline sync | Retry the durable queue after reconnection and check receipts | Keep unsynced work and create a ticket if retries fail |
| Photo upload | Resume the saved evidence and check the task receipt | Send the task ID and error code with permission |
| Expired session | Sign in again and recheck store access | Route repeated failures to application support |
| Order timeout | Look up the original request ID before retrying | Reconcile unknown status before authorising another order |
| Validation or access denial | Correct highlighted fields or request a role review | Escalate repeated failures without bypassing permissions |
| Version conflict | Compare the saved draft with the latest record | Ask the owner to resolve conflicting changes |
| Rate limit or unavailable read | Respect the retry window and show stale data | Escalate sustained failures with the trace reference |
| Screen failure | Preserve drafts, reopen the safe screen and ask the user to confirm | Link repeated failures to a known incident |

Production retries use bounded backoff. Mutations use idempotency keys. A support agent sees the error code, release, browser family and attempted steps when the requester shares them. Exclude credentials, raw form contents and full URLs. Match the code to a versioned runbook. Optional AI can retrieve approved guidance and draft a reply for human review.

Resolve with evidence and a resolution type. Ask the requester to confirm. Remind after one business day and close after two if silent. A recurrence within seven days creates a linked follow-up with its own service clock. Track recovery rate, repeat errors, reopened tickets and service target breaches.

### Launch and later phases

| Launch | After the pilot |
|---|---|
| Store dashboard, sales, catalog approvals, request queue and service levels | Reorder suggestions and regional capacity forecasting |
| Photo gates, audits, garment scans, scorecards and maintenance reminders | AI search over approved SOPs with source links |
| Investment alerts, royalty drafts and accounts review | Wider CRM automation and retention campaigns with consent |
| Customer records, prebooking, waitlist offers and capacity limits | More delivery routing and service mix forecasting |
| Store roles, offline task drafts and sync receipts | Additional languages and advanced reporting |

## 2. Worked example

**09:00 · Check yesterday’s sales.** Manish opens G05. Gross sales of INR 19,200 less INR 800 refunds give INR 18,400 net. The card shows the last sync time. The royalty is provisionally zero while approved investment recovery remains below the trigger. Manish can dispute a figure using its date and order reference.

**09:05 · Order hangers.** He selects two packs of 100 from the approved catalog and confirms G05. At the example price of INR 240 per pack, the order totals INR 480. The portal returns a pending order ID. The supply desk confirms availability and the owner can follow fulfilment.

**09:18 · Report a broken washer.** He enters machine WM-02, selects Store stopped and describes the issue. The desk receives a suggested P1. If no person acknowledges it within 7.5 minutes, the regional manager and desk lead are alerted. Human response is due at 09:33. Equipment support posts updates, verifies restoration and asks Manish to confirm closure.

**Another customer · Full morning window.** Asha requests four dry cleaned garments at G05. With her permission, the waitlist offers G06, 1.4 km away, after checking intake and processing capacity. She sees the price estimate and ready date before accepting. If she declines, she can keep her place for G05.

**New store · Investment recovery.** Approved investment is INR 60,000. Net receipts of INR 120,000 less INR 70,000 operating cash costs give INR 50,000 recovered. A further INR 7,000 net contribution raises recovery to 95% and triggers the warning. The next INR 15,000 raises it to INR 72,000. Eligible sales on that crossing entry are INR 25,000. At the assumed 5% rate, the royalty is INR 1,250.

## 3. Recommended tools and indicative cost

I recommend a responsive Next.js portal with Supabase Auth, Postgres and private storage. Use Zoho Desk for ticket assignment and escalation. Keep capacity reservations and the basic customer record in the portal database. Reuse an existing CRM if available. Consider Zoho CRM for a broader customer workflow or Bigin for a small HQ pipeline pilot. Check API quotas, permissions and external user licensing before contracting.

| Approach | Build or setup | Monthly run | 12 month total |
|---|---:|---:|---:|
| Custom portal with Zoho Desk | INR 11–20 lakh | INR 80–170k + 14k Desk | INR 22.3–42.1 lakh |
| Fully custom | INR 15–26 lakh | INR 1.30–2.70 lakh | INR 30.6–58.4 lakh |
| Desk and connectors first | INR 9–17 lakh | INR 80–170k + 14k Desk | INR 20.3–39.1 lakh |

These are planning estimates excluding GST. The hybrid estimate includes basic CRM, scheduling, evidence storage, rules, monitoring and guided error recovery. It assumes existing APIs and ten Desk agents. It excludes support salaries, site visits, AMC, messaging charges and optional CRM or AI licenses. At 18 Desk agents, add about INR 1.34 lakh per year. Validate external seat fees and production hosting costs with vendors.

Public price anchors checked on 31 December 2026

- [Zoho Desk](https://www.zoho.com/desk/pricing.html) Professional lists INR 1,400 per user per month billed annually.
- [Supabase](https://supabase.com/pricing) Pro starts at US$25 per month for one micro project. Usage and extra environments can increase the bill.
- [Retool](https://retool.com/pricing) Business lists US$50 per builder and US$15 per internal user per month with annual billing, plus metered external use. It is an alternative for internal screens.
- [Bigin](https://www.bigin.com/pricing.html) Premier lists US$12 per user per month billed annually. Five seats would add US$60 per month before integration.
- [Zoho CRM](https://www.zoho.com/crm/zohocrm-pricing.html) needs an edition and seat quote for the required workflows.

## 4. Prototype

Download and open the [portable prototype](output/AnyDry_Prototype.html) in a browser. The [modular version](prototype.html) also supports an offline app shell when hosted over HTTPS. Switch between Owner, Store staff, HQ team and Customer to explore the workflows.

For a quick demo, open Customer, opt into nearby offers and join the full G05 morning window’s waitlist. Review the offer in My bookings. In HQ team, Accounts can simulate reconciled cash entries, show the recovery warning and activate the royalty. The [walkthrough](SUBMISSION_README.md) covers the other screens.

Open App help as an owner or store staff member to simulate a client error. Try the guided recovery, then create a support ticket with or without diagnostics. HQ can review the linked context in Control desk.

The prototype is a local simulation. It does not authenticate users, send messages, issue tax invoices or connect to Zoho. A public prototype URL still needs hosting. The submission ZIP contains the files needed to share and run it.

## 5. Presentation

The [4 minute 30 second briefing](output/pdf/AnyDry_Briefing.pdf) is a timed speaking document. It covers the morning example, booking and customer service, quality controls, investment recovery and the pilot decision.

## 6. Assumptions

- Each store has an owner and defined staff roles. Regional managers cover assigned stores. A staffed P1 on-call rota is available.
- P1 runs around the clock. P2 through P4 use 09:00–18:00 IST, Monday to Saturday, excluding published holidays.
- The investment register excludes recoverable tax and costs already counted in operating cash. The example uses cumulative net operating cash for capital recovery. The contract must define the actual threshold, eligible costs, royalty base and effective date.
- The sample royalty rate is 5%. The crossing entry is fully eligible under the example contract. Equality alone does not trigger it. Later losses do not reset the trigger unless a correction invalidates the crossing.
- Booking workload weights, prices, a ten minute hold and a three kilometre default radius are illustrative. Production routing needs real travel times, store capability and processing capacity.
- The 5% audit sample and score thresholds are starting assumptions. Review false positives, store volume and appeals during the pilot.
- The initial plan takes 14–18 weeks. Pilot the five stores first, then expand to 25 and 100 after service targets hold for two weeks. Revise scope and costs if APIs, staffing or contract data are unavailable.
