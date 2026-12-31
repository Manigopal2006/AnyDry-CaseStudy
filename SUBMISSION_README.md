# How to explore Store Desk

The prototype lets you try the proposed workflows with fictional records. It keeps changes in your browser, so you can switch roles and see how the same request looks to the store and the company.

## Open it

Open [the portable prototype](output/AnyDry_Prototype.html) in your browser. You can also open [the modular version](prototype.html) from the extracted submission folder. Keep its JavaScript files beside it. For offline caching, serve the modular version over HTTPS or localhost. Some browsers limit storage when you open a local file directly.

## Try a store morning

1. Start as Owner and open Sales & royalty. Check the sales figures and the recovery status.
2. Open Supplies, choose an approved item and submit the order. The order reference lets you follow its status.
3. Open Requests and report a broken machine. Choose the impact that matches what has stopped working. Switch to HQ team and open Control desk to assign the request and record an update.
4. Open Tasks and submit photo evidence. Switch to HQ team to review it in Quality audit.

## Try a busy store

1. Switch to Customer and choose Asha. Join the full morning window’s waitlist and allow nearby offers.
2. Open My bookings to review the nearby offer. The customer can accept it or keep waiting.
3. In HQ team, open Capacity & waitlist to see how a change in intake capacity affects an existing booking. The original booking stays active until the customer accepts a replacement.

## Try an error and a royalty review

1. As Owner, open App help and simulate an order response timeout. Run safe recovery to check the original order reference.
2. Simulate a screen failure and create a ticket. You can choose whether to share the diagnostic details. HQ can review the ticket in Control desk.
3. In HQ team, open Accounts and simulate reconciled entries. Watch the recovery percentage and review the royalty draft after the threshold is crossed.

## What is simulated

Role switching, orders, booking offers, notifications and account entries are local demonstrations. The prototype does not authenticate users, contact customers, issue tax invoices or connect to Zoho. Production would need server-side permissions, transactional reservations, secure storage and the integrations described in the [proposal](README.md).
