# AnyDry Store Desk

Case study submission by Manigopal.

## Files

- `output/pdf/AnyDry_Proposal.pdf` contains the operating proposal, quality controls, CRM choices, scheduling, service levels, costs and wireframes.
- `output/pdf/AnyDry_Briefing.pdf` is a timed speaking document for a 4 minute 30 second presentation.
- `index.html` opens the submission landing page.
- `prototype.html`, `app.js`, `booking.js`, `custody.js`, `finance.js`, `client_support.js` and `sw.js` form the interactive prototype. Keep them together.
- `output/AnyDry_Prototype.html` is the portable version for sharing as an attachment.

## Open the prototype

Extract the ZIP and open `index.html` or `prototype.html` in a modern browser. The main screens work from the extracted folder. Offline caching and persistent browser storage work best over HTTPS or localhost. The service worker caches the app shell after the first visit. Browser restrictions on local files may limit storage.

## Suggested walkthrough

1. As Owner, check Sales & royalty, approve a central catalog order in Supplies and report a breakdown in Requests.
2. Open Tasks and add two or three photos. Submit the evidence and switch to HQ team to review it in Quality audit.
3. Use Simulate offline to capture a ticket or task, then reconnect. The local queue syncs and records a receipt.
4. As Customer, choose Asha, keep the default G05 morning window, enable nearby offers and join the waitlist. Review the G06 offer in My bookings and accept or decline it.
5. In HQ team, open Capacity & waitlist. For G05 tomorrow, select the 16:00–18:00 window and reduce the intake limit to 3. Switch to Customer, choose Ravi and open My bookings to review the replacement offer. The original stays active until acceptance.
6. As Owner, open Garment tracking. Scan G05-204-02, choose Advance stage, mark the quality check as passed and record the reason. Verify handover using the demo code shown in Ravi's customer view.
7. Explore Customer CRM, Store reviews, Procurement, Accounts and Maintenance. Accounts can simulate reconciled entries to see the 90% warning and the royalty trigger. Close the sample month, review the invoice, then reverse the latest entry to see the adjustment. Accounts can also review an order hold. Maintenance can simulate a usage threshold.
8. Open App help as Owner. Simulate an order response timeout and run safe recovery to find the original order. Simulate a screen failure, create a ticket and optionally share diagnostics. In HQ Control desk, open the ticket, record the resolution and verify it before closing.

## Scope

All store records, prices, schedules and actions are illustrative. Role and customer switching are for demonstration. The prototype stores data in the current browser and simulates server receipts, capacity allocation, CRM, notifications and accounts. It does not authenticate users, contact customers, issue tax invoices or connect to Zoho. Production requires server authorization, transactional capacity locks, scheduled workers, secure storage and integration with the systems described in the proposal.
