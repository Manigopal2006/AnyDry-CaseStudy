# AnyDry Store Desk

**Founder’s Office case study · Manigopal**

I would give franchise owners one place to run their store and give the AnyDry team one place to see where a store needs help. If an owner can check a sale, order supplies or find an SOP themselves, they should be able to finish that work without calling HQ. When they do need help, both sides should see who is handling it and what happens next.

The case starts with five stores and a goal of around 1,000. I would build for that scale, then use the current stores to check the assumptions before rolling it out.

## Submission files

The [operating proposal](output/pdf/AnyDry_Proposal.pdf) contains the full plan and screen sketches. The [decision summary](output/pdf/AnyDry_Decision.pdf) gives the recommendation in one page. You can open the [portable prototype](output/AnyDry_Prototype.html) or follow the [walkthrough](SUBMISSION_README.md).

## My recommendation

Build a mobile-friendly web portal for store operations and use Zoho Desk for the support team’s ticket workflow. Keep orders, stock and accounts in their existing systems wherever possible. The portal should show the source and last sync time of each figure so an owner knows whether it is ready to use.

I would judge the pilot by how much work owners finish themselves, whether customers get their garments on time and whether HQ can spot a problem early. The targets below are starting points for the pilot. AnyDry can revise them once it has a reliable baseline.

| Measure | Proposed pilot target | How I would use it |
|---|---|---|
| Eligible requests finished without an agent | At least 80% | If the rate is lower, I would find the steps that still need a call. |
| P1 requests acknowledged within the response target | At least 95% | Review every missed P1 and check whether the on-call rota worked. |
| Garments ready by the promised date | At least 95% | Check delays by store and service before offering more booking slots. |
| Open requests without an assigned owner | Below 5% | Review the queue daily and assign anything that has been missed. |
| HQ effort per active store | Reduce it from the pilot baseline | Compare agent time per active store as the network grows. |

## How the portal would work

### 1. Give each person the right view

An owner opens the store home page and sees yesterday’s sales, the royalty status, open requests and work due today. Staff can complete checklists, upload evidence and raise requests. They cannot see sales or approve purchases. HQ sees the stores and functions assigned to its role. The server must check access on every request, including file downloads.

### 2. Show sales that can be checked

The sales page pulls completed orders and refunds from order management. It shows gross sales, refunds and net sales for the same period. If the sync is late, the page shows the last successful sync and lets the owner raise a query against the date or order. Accounts can trace the figure back to the source.

For growth, I would compare net sales with the previous comparable period. The portal can show the percentage change once both periods are complete. I would compare like-for-like stores separately from new openings so expansion does not hide a drop at an existing store.

### 3. Order approved supplies

Owners choose core consumables from the central catalog and approve the quantity and price before placing an order. Inventory confirms availability and returns a purchase order reference. The owner can follow confirmation, dispatch and delivery. If stock is short, the supply desk gets an exception linked to the order.

To spot leakage, compare actual consumption with expected consumption for the garments and service mix processed. Use opening stock, receipts, transfers, waste and closing stock to calculate usage. A sustained gap should prompt a stock check. I would also track supply gross margin as the difference between the catalog selling price and landed cost, divided by the selling price. This helps accounts check whether bulk purchasing is improving margin while keeping prices fair for owners. It can come from counting errors, waste or local purchases, so the app should not treat it as proof of misconduct.

### 4. Keep quality visible

For opening readiness, luxury stain treatment and machine filter cleaning, the operator submits two or three timestamped photos with the task. The app checks that evidence is attached before marking the task complete. HQ reviews a random 5% of stores each week and can also review flagged tasks. Photos support an audit, but a reviewer still needs to check what they show.

Each garment gets a tracking reference at intake. Staff record processing, quality checks and handover against it. A failed check sends the garment back for rework. Handover requires a passed check and a matching item count.

The monthly score uses the share of garments ready on time, the complaint or rewash rate, opening completion and stockout days. I would give these measures 35%, 30%, 20% and 15% of the score respectively. I would score the complaint and stockout rates against agreed thresholds, with lower rates earning more points. The prototype uses a 10% rate as the point where each of those components reaches zero. The bottom 10% of comparable stores get a regional review. Low-volume stores and ties need a human review before a visit or retraining is assigned.

The portal also gives owners a library for current SOPs, training videos, approved marketing files and company notices. HQ publishes a version and effective date so stores can see when guidance changes.

### 5. Plan maintenance before a breakdown

Register each machine with its service history and AMC terms. Schedule the next service using the vendor’s interval or usage threshold, whichever comes first. When service is due, create a maintenance request and notify the owner. If usage data is missing, use the vendor’s calendar schedule until the record is updated.

### 6. Track investment recovery and royalties

Accounts maintains the approved investment and reconciled operating cash entries for each store. Divide cumulative net operating cash by approved investment to show recovery as a percentage. The proposed policy sends a warning at 90% and activates the royalty when recovery exceeds 100%. The signed franchise agreement must confirm the threshold, eligible costs, royalty rate and effective date.

Under this example rule, eligible sales from the crossing entry enter the royalty base. The draft multiplies eligible sales by the contracted royalty rate. Accounts reviews the monthly invoice draft and GST treatment before issue. A later correction goes through a linked adjustment and review. The system keeps the original invoice and the reason for the change. I would send a reminder after the payment due date and flag balances that remain overdue after 30 days. Any supply hold requires an accounts review and a way to protect essential service.

### 7. Book work against real capacity

A booking needs both an intake window and enough processing capacity to meet the promised date. When a window is full, offer a waitlist and ask whether the customer wants nearby alternatives. Match by service capability, available capacity and the customer’s travel preference. Show the estimated price and ready date before the customer accepts.

Hold the offered slot briefly while the customer decides. If there is an existing booking, keep it until the replacement is accepted. If the offer expires or is declined, release the slot and offer it to the next eligible customer. The CRM keeps booking history, complaints and consent together so the team can follow up without asking the customer to repeat everything.

### 8. Give the support desk a clear policy

A request from the portal, phone or approved messaging channel gets one tracking ID. The desk records when it first arrived, assigns a store and category, and names an owner. The requester can see the status and next update. A reassignment never resets the original service clock. A scheduled job checks deadlines and retries failed alerts, so a missed notification stays visible to the desk.

| Priority | When to use it | Human response target | Resolution or workaround target |
|---|---|---|---|
| P1 | The store has stopped or there is a critical quality risk. | 15 minutes | 4 hours |
| P2 | Capacity is reduced or a quality problem keeps recurring. | 4 business hours | 1 business day |
| P3 | An individual complaint or a normal breakdown needs help. | 1 business day | 3 business days |
| P4 | A routine question or request needs a response. | 2 business days | 5 business days |

P1 runs around the clock and needs an on-call person. For the other priorities, I would start with the agreed local business calendar. If nobody has acknowledged the request by half the response window, alert the regional manager and desk lead. The desk records why a priority changed and tells the requester when to expect another update.

The agent records the fix and evidence, then asks the requester to confirm it. If there is no reply, remind them after one business day and close after two. A recurrence within seven days gets a linked follow-up with its own clock. For P1, the desk lead verifies restoration before closure. Review missed targets, repeat incidents and reopened requests each week.

### 9. Help the user recover from an app error

If the connection drops, keep the task or ticket draft on the device and show that it is waiting to sync. After reconnection, retry and check the server receipt. For a failed photo upload, resume the saved evidence. For an expired session, ask the user to sign in again before syncing.

An order timeout needs a status check using the original request ID. If the order already exists, show it. If the status is still unknown, send the case to the desk for reconciliation before another order is placed. Use the same request ID to prevent duplicate writes. For field errors, show what needs correcting. For access denial, check the role. For conflicting edits, show the latest record and let the owner review the difference.

If recovery fails, the user can create a ticket with the error code and steps already tried. Ask before sharing diagnostics. Keep passwords, tokens, customer names and raw form contents out of the diagnostic record. A versioned runbook can suggest the next step to the agent. Later, AI could find an approved runbook and draft a reply for the agent to verify. It should never approve a purchase, change a royalty or close a ticket on its own.

## What I would launch

| At launch | After the pilot |
|---|---|
| I would launch the store home, sales view, catalog approvals, request queue and service levels first. | Once the records are reliable, I would add reorder suggestions and regional demand forecasting. |
| I would include photo evidence, garment tracking, scorecards and maintenance reminders. | I would expand training languages and add deeper quality and maintenance trends. |
| I would include investment alerts, royalty drafts and accounts review. | I would automate more reconciliation only after accounts has reviewed the exceptions. |
| I would include customer records, prebooking, waitlists and nearby-store offers. | I would add consent-based CRM campaigns and more delivery routing. |
| I would include store roles, offline drafts and guided error recovery. | I would add source-linked SOP search and agent reply suggestions after reviewing their accuracy. |

## How the systems connect

| System | What the portal needs |
|---|---|
| Order management | The portal reads completed orders, refunds, garment stages and store IDs. Stable references help explain sales and delays. |
| Inventory | The portal reads stock and receipts, submits approved purchase orders with a unique request key and receives fulfilment updates. |
| Accounts | Accounts supplies reconciled entries and approved investment. The portal sends royalty drafts for review and records invoice or adjustment references. |
| CRM | The CRM matches customers using an approved identifier and syncs consent, bookings and complaints. The portal keeps capacity reservations in a transactional store. |
| Support desk | The support desk creates and updates tickets with a shared reference. It sends status and escalation events back to the portal. |

I would verify API access and data ownership before committing to the integration plan. If a system only supports exports, start with a dated import and show the delay. Log failed syncs, retry safe reads and send unresolved mismatches to the relevant desk.

## A morning at the store

Manish opens the portal to check yesterday’s sales. He sees net sales after refunds and compares them with the previous comparable day. The card shows the percentage change alongside the sync time, so he can see whether sales grew or fell. I would calculate growth as the change in net sales divided by the previous comparable period’s net sales. If the earlier period has no sales, the card should show that growth is unavailable. His royalty card shows whether the store has crossed the agreed recovery threshold. If the figure looks wrong, he can raise a query from that card.

Next, he orders hangers from the approved catalog. He checks the quantity and price, approves the order and gets a reference. If the response times out, he checks the original reference before retrying. Once supply confirms the order, he can follow its delivery status.

When reconciled cash recovery reaches 90%, the owner and accounts receive a warning. Once recovery exceeds 100%, the proposed contract rule starts the royalty on eligible sales from the crossing entry. Accounts reviews the draft before issuing an invoice.

Then the washer stops. Manish selects the machine, describes the problem and marks the store as stopped. The desk receives a suggested P1 and the response clock starts. If nobody acknowledges it halfway through the response window, the regional manager and desk lead get an alert. Equipment support records the workaround or repair, verifies that the machine is running and asks Manish to confirm closure.

If a customer tries to book into the same store while its capacity is reduced, the portal can offer a waitlist or a nearby store with suitable capacity. The customer sees the price and ready date before accepting.

## Build versus buy and indicative cost

I would build the store portal because the quality checks, capacity rules and royalty contract are specific to AnyDry. I would buy the ticket workflow and reuse an existing CRM if it already holds customer records. A full custom desk gives more control but adds maintenance work. A desk-first setup gets support running sooner but still needs custom work for stock, bookings and royalties.

| Approach | Planning estimate | What changes |
|---|---|---|
| Custom portal with Zoho Desk | About INR 11–24 lakh to build | This assumes 12–20 person-months at a blended INR 0.9–1.2 lakh per person-month. I would validate the effort after reviewing the APIs. |
| Fully custom portal and desk | About INR 14–34 lakh to build. I assume another 4–8 person-months for ticket routing, service clocks and reporting, on top of the portal work. | I would estimate this separately once the support workflow is agreed. |
| Desk first with connectors | About INR 5–12 lakh for a limited first release. I assume 6–10 person-months for the desk and the highest-use integrations. | The later store workflows still need a separate budget. I would compare the cost of the full rollout once that scope is clear. |

For ongoing costs, I would budget for hosting and storage, maintenance time, support seats and messaging. As a planning allowance, hosting and monitoring could be INR 30,000–60,000 a month, and maintenance could take half to one person-month a month at the same blended rate. I would add paid support seats at the vendor’s per-agent rate. The monthly total will depend on the number of seats and the measured storage and traffic. These figures are planning estimates. They exclude GST, support salaries, site visits, AMC and paid messaging.

[Zoho Desk](https://www.zoho.com/desk/pricing.html) lists Professional at INR 1,400 per agent per month when billed annually. I would count the agents who actually need a paid seat and confirm how franchise users can access the portal. [Supabase](https://supabase.com/pricing) lists Pro from US$25 per month before additional usage. I would use Next.js for the web interface and Supabase for Postgres, authentication and private file storage. Hosting, database usage and file storage can grow with activity.

If AnyDry needs a separate CRM, [Zoho CRM](https://www.zoho.com/crm/zohocrm-pricing.html) is worth quoting for the required workflows. [Bigin](https://www.bigin.com/articles/bigin-india-pricing-clarification.html) lists its India Express plan from INR 400 per user per month billed annually. I would check that its features fit before choosing it. Vendor prices and API limits can change, so confirm them before buying.

## How I would plan for growth

Measure requests per active store, the share that finish without an agent, and average handling time during the pilot. As stores join, I would multiply requests per store by active stores and the share needing an agent. Multiplying that result by average handling time gives the expected agent hours. I would compare those hours with available staffed hours and allow for peak demand. My pilot goal would be to cut HQ handling time per active store by at least 50% from the measured baseline as self-service improves. I would test this target against actual handling time each month. If self-service improves, the workload per store should fall. If it does not, I would fix the most common failed journeys before adding seats.

For sales planning, I would apply each store’s observed comparable-period growth to its latest net sales. I would show a range based on the pilot’s slower and faster stores, then compare it with actual sales. I would keep new-store ramp-up separate and review the forecast against actual results each month. I would expand only when service levels, sync reliability and on-time completion hold up as more stores join.

## What the main screens look like

The owner’s home page brings the most useful information together. Each card opens the underlying record, so the owner can check a figure or act on a request.

```text
OWNER HOME
Store and last successful sync
Sales and growth       Royalty and recovery
Open requests          Tasks due today
[Check sales]          [Order supplies]
[Report a problem]     [Open training and notices]
```

The company desk puts urgent and unassigned work first. An agent opens a request to see its history, the service deadline and the next update.

```text
COMPANY DESK
Filter by region, priority and status
Request       Store       Owner       Response due
[Open request]
Issue and impact        Previous updates
[Assign] [Escalate] [Record fix] [Request confirmation]
```

The booking screen shows available intake windows and the promised ready date. If the store is full, the customer can join the waitlist or review a nearby offer. The accounts screen shows the recovery calculation, the contract rule and any invoice awaiting review.

## Prototype and assumptions

[Open the portable prototype](output/AnyDry_Prototype.html) or use the [walkthrough](SUBMISSION_README.md) to explore the store and HQ views. The prototype uses fictional records and simulates integrations. It does not authenticate real users, send customer messages or issue invoices. The file is shareable as an attachment. A public hosting link has not been published.

I assumed the existing systems can provide stable store and order IDs, accounts can reconcile cash entries, and each region has someone available for urgent escalations. The signed contract must settle royalty rules. The pilot must confirm service calendars, quality thresholds, booking capacity and the cost of integrations. I would change the rollout plan if those assumptions do not hold.
