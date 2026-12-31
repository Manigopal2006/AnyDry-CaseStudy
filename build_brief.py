from reportlab.pdfgen import canvas
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib.styles import ParagraphStyle
from reportlab.platypus import Paragraph
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from xml.sax.saxutils import escape
import re

FONT='/System/Library/Fonts/Supplemental/Arial.ttf'
BOLD='/System/Library/Fonts/Supplemental/Arial Bold.ttf'
pdfmetrics.registerFont(TTFont('Arial',FONT))
pdfmetrics.registerFont(TTFont('ArialB',BOLD))
pdfmetrics.registerFontFamily('Arial',normal='Arial',bold='ArialB')
INK='#18372F'; GREEN='#17614F'; MUT='#52665F'; LIGHT='#E8F2EB'; PAPER='#F6F8F4'; LINE='#CCD9D0'; GOLD='#A66422'; WHITE='#FFFFFF'
def col(s): return colors.HexColor(s)
class Page:
    def __init__(self,c,w,h): self.c=c;self.w=w;self.h=h
    def box(self,x,y,w,h,fill=WHITE,stroke=LINE,r=0):
        c=self.c;c.setFillColor(col(fill));c.setStrokeColor(col(stroke))
        if r:c.roundRect(x,self.h-y-h,w,h,r,fill=1,stroke=1)
        else:c.rect(x,self.h-y-h,w,h,fill=1,stroke=1)
    def text(self,x,y,s,size=11,font='Arial',color=INK):
        s=s.replace('₹','INR ')
        c=self.c;c.setFont(font,size);c.setFillColor(col(color));c.drawString(x,self.h-y-size,s)
    def para(self,x,y,w,s,size=11,leading=16,color=INK):
        s=s.replace('₹','INR ')
        s=re.sub(r';\s+([a-z])',lambda m:'. '+m.group(1).upper(),s)
        st=ParagraphStyle('p',fontName='Arial',fontSize=size,leading=leading,textColor=col(color),spaceAfter=0)
        p=Paragraph(s,st);_,h=p.wrap(w,1000);p.drawOn(self.c,x,self.h-y-h);return y+h
    def rule(self,x,y,w): self.box(x,y,w,1,LINE,LINE)
    def section(self,y,title,body): 
        self.text(42,y,title,14,'ArialB',GREEN)
        return self.para(42,y+23,self.w-84,body)+17
    def base(self,n,title,kicker):
        self.box(0,0,self.w,7,GREEN,GREEN)
        self.text(42,23,'ANYDRY  /  FOUNDER’S OFFICE CASE',9,'ArialB',GREEN)
        self.text(42,45,kicker.upper(),9,'ArialB',MUT)
        self.text(42,61,title,25,'ArialB')
        self.rule(42,102,self.w-84)
        self.rule(42,self.h-39,self.w-84)
        self.text(42,self.h-30,'MANIGOPAL  /  31 DEC 2026',8,'ArialB',MUT)
        self.text(self.w-83,self.h-30,f'{n:02d}',9,'ArialB',GREEN)

W,H=A4
c=canvas.Canvas('output/pdf/AnyDry_Proposal.pdf',pagesize=A4)
c.setTitle('AnyDry Store Desk | Operating proposal')
def start(n,t,k):
    p=Page(c,W,H);p.base(n,t,k);return p
def end(): c.showPage()
p=start(1,'Store Desk','Decision brief')
p.box(42,121,W-84,102,LIGHT,LIGHT,12)
p.text(57,134,'THE DECISION',9,'ArialB',GREEN)
p.para(57,153,W-114,'Build a simple franchise portal on top of a support platform. Give every request a store ID, an owner and a visible next step.',17,22)
y=244
y=p.section(y,'Why this shape','At five stores, a call can close the loop. At 1,000, the company needs a shared record of what came in, who owns it and what happened. Owners should get answers without waiting for a person when the data already exists.')
y=p.section(y,'What I would launch','A mobile friendly web portal for sales and royalty visibility, consumable orders, breakdown reports, training, SOPs, marketing files and notices. A company desk handles exceptions and publishes content. Start with the five existing stores, then expand in waves.')
y=p.section(y,'The operating rule','Every action ends with a receipt: an order number, request ID or a dated source figure. WhatsApp can alert a person to a new item, but the portal remains the record of work.')
y=p.section(y,'A capacity check for 1,000 stores','Assume 3 daily needs per store: 3,000 interactions. If 80% finish without an agent, 600 need help. At 35 cases per agent per day, that implies about 18 agents before peak cover. Measure actual demand and handling time in the pilot; the cost model uses 10 seats initially.')
y=p.section(y,'What success looks like','Pilot targets: at least 80% of eligible requests logged in the portal; 95% of P1 requests acknowledged within 15 minutes; fewer than 5% of requests unassigned after one business day. Baseline these in week one and review weekly.')
p.para(42,y,W-84,'Scope: a proposed design. Store counts and the business model come from the case; all other figures are assumptions to validate.',10,14,MUT)
end()
p=start(2,'Launch scope','Feature plan')
y=121
for title,body in [
('Owner · daily work','Store home with last sync time and open requests. Sales by date with gross, refunds and net; provisional monthly royalty and break-even status. Order approved consumables from a catalog with quantity and delivery store; track confirmation, dispatch and delivery.'),
('Owner · support and knowledge','Report a breakdown with machine ID, impact, description and optional photo. See status, owner and updates; confirm or reopen a resolution. Search current SOPs and training videos, download approved marketing files and read notices.'),
('Company · control desk','Queue by priority, age, region and service deadline; assign a named owner, add internal notes or a store facing update, escalate and close. Supply desk confirms stock and dispatch. Content editor publishes versioned files and notices. Accounts can flag disputed figures.'),
('Launch foundations','Invite only login and enforce store roles on the server. Require photo evidence for key tasks, with offline drafts and sync receipts. Add central catalog approval, usage alerts, royalty review and maintenance scheduling. Launch basic customer records, capacity aware prebooking and an opt in waitlist. Retry failed integrations and show stale data. Audit changes and exports.'),
('Later · after pilot','Add reorder suggestions, bulk orders, multilingual training and regional capacity planning. Add AI search over approved SOPs and ticket summaries with source links. A person approves priority and actions. Measure errors before expanding.')] :
    y=p.section(y,title,body)
end()
p=start(3,'Main screens','Wireframes · illustrative data')
def wire(x,y,w,h,title,rows):
    p.box(x,y,w,h,WHITE,LINE,9);p.box(x+1,y+1,w-2,27,LIGHT,LIGHT,6)
    p.text(x+9,y+7,title,10,'ArialB',GREEN)
    yy=y+36
    for label,val in rows:
        p.text(x+10,yy,label,8,'ArialB',MUT)
        yy=p.para(x+10,yy+11,w-20,val,10,13)+7
        if yy<y+h-9:p.rule(x+10,yy-3,w-20)
gap=12; ww=(W-84-gap)/2
wire(42,121,ww,160,'01  OWNER HOME',[('STORE','G05 · Gurugram'),('YESTERDAY','₹18,400 net · synced 06:10'),('ROYALTY','₹0 provisional · below break-even'),('QUICK ACTIONS','[Order supplies] [Report issue]')])
wire(42+ww+gap,121,ww,160,'02  SUPPLY ORDER',[('ITEM','Hangers · pack of 100'),('QUANTITY','2 packs · store G05'),('DELIVERY','Confirm address and availability'),('ACTION','[Submit] → PO ID and status')])
wire(42,293,ww,160,'03  BREAKDOWN',[('MACHINE','WM-02 · washing machine'),('IMPACT','Store cannot operate'),('DETAIL','Stopped mid-cycle; photo optional'),('ACTION','[Submit] → REQ ID and next update')])
wire(42+ww+gap,293,ww,160,'04  COMPANY QUEUE',[('FILTER','P1 · due soon · all regions'),('REQUEST','REQ-1043 · G05 · 12 min left'),('OWNER','Equipment support · assign'),('ACTION','[Open] [Update] [Escalate]')])
wire(42,465,W-84,130,'05  COMPANY REQUEST DETAIL',[('CONTEXT','Store G05 · WM-02 · impact: store stopped · submitted 09:18'),('WORK','Assignee: equipment support  |  received → assigned → in progress'),('ACTIONS','[Internal note]  [Update owner]  [Resolve with evidence]  [Escalate]')])
wire(42,607,ww,130,'06  SALES & ROYALTY',[('DAILY','29 Dec · gross INR 19,200 · refunds 800'),('MONTHLY','Royalty INR 0 · provisional'),('ACTION','[View statement] [Dispute]')])
wire(42+ww+gap,607,ww,130,'07  RESOURCE LIBRARY',[('SEARCH','SOPs · training · marketing · notices'),('RESULT','Machine shutdown checklist · v2'),('ACTION','[Open] [Download approved file]')])
p.para(42,749,W-84,'Prototype: open prototype.html and switch between Store owner and Company team.',9,13,MUT)
end()
p=start(4,'Requests to closure','Service design')
y=121
y=p.section(y,'1 · Capture and route','Generate a unique ID and timestamp; attach store, category, impact and evidence. Route supplies to the supply desk, finance to accounts and breakdowns to equipment support. Rules suggest priority; the desk can change it with a reason. A named owner accepts the item.')
y=p.section(y,'2 · Work and communicate','New → Assigned → In progress → Resolved → Closed. Waiting on vendor or store is visible with a next update time. Record each status change, actor and timestamp. Notify the owner on assignment and the store on meaningful updates. An order has its own fulfilment status; create a linked ticket only for exceptions.')
p.text(42,y,'3 · Service targets',14,'ArialB',GREEN);y+=23
for i,(a,b,d) in enumerate([('P1 · Store stopped','15 min response','4 h workaround target'),('P2 · Capacity reduced','4 business h response','1 business day target'),('P3 · Customer complaint','1 business day response','3 business days target'),('P4 · Routine request','2 business days response','5 business days target')]):
    p.box(42,y,W-84,39,LIGHT if i%2==0 else WHITE,LINE)
    p.text(51,y+5,a,10,'ArialB');p.text(51,y+20,b,9,'Arial',MUT);p.text(300,y+13,d,9,'ArialB',GREEN);y+=39
y+=12
y=p.para(42,y,W-84,'P1 runs 24×7 with an on-call rota. P2–P4 use 09:00–18:00 IST, Mon–Sat, excluding published holidays. Response means a human acknowledgement. A server worker checks deadlines every minute. At half the response window without human action, notify the regional manager and desk lead automatically. Retry failed alerts. Escalate breaches and unresolved cases at half the resolution target. Update P1 hourly. Response clocks never pause. Log vendor waits and report elapsed and active resolution time.',10.5,15)+15
y=p.section(y,'4 · Verify and close','Record the fix and evidence, then ask the store to confirm. If silent, remind after one business day and auto-close after two; reopen within seven days if the issue recurs. For P1, desk lead verifies restoration before closure. Review breaches and repeat failures weekly.')
end()
p=start(5,'System boundaries','Integration and controls')
y=121
y=p.section(y,'Store Desk','Use a Next.js web portal with Supabase Auth, Postgres and private file storage. Store membership controls row-level access; the server checks roles on every action. Keep order drafts and content links here; map request IDs to Zoho Desk tickets. Company roles work across stores; franchise users cannot edit accounts data.')
y=p.section(y,'Order management → sales view','Read completed orders, refunds and store IDs from the order system. Sync nightly for yesterday’s view; show the source timestamp and reconciliation status. Use the store’s local business date. Net sales = gross less refunds in this example; confirm taxes, discounts and cancellations with accounts.')
y=p.section(y,'Inventory ↔ supply orders','Fetch SKU, pack size, price and available quantity. On submit, create a pending purchase order with an idempotency key. Inventory confirms reservation or returns a shortage; the supply desk offers a partial shipment or backorder. Store the external order ID and sync dispatch and delivery events.')
y=p.section(y,'Accounts → royalty statement','Accounts owns the approved investment, eligible cash costs, royalty contract and final statement. Calculate cumulative net operating cash from reconciled entries. Trigger the royalty when recovery exceeds investment under the example rule. Display the rule version, crossing date and provisional status. Show adjustments and a dispute link.')
y=p.section(y,'Failure handling','Use an integration worker with retries, a dead-letter queue and alerts. Deduplicate events by source ID; reconcile daily totals to accounts. If a feed is stale, label the last successful sync and block final statements until reconciled. Log access and changes; encrypt data and retain attachments only as needed.')
end()
p=start(6,'Build or buy','Cost and recommendation')
y=121
y=p.section(y,'Recommend · custom portal + Zoho Desk','Use a responsive portal and integration service for store workflows. Use Zoho Desk for tickets and the company queue. Validate API access, tenant isolation and franchise access fees before contracting. Keep a vendor ID mapping so the ticket system can be replaced.')
y=p.section(y,'Indicative costs · INR, excluding GST','Planning estimates. Assume existing APIs, 10 company agents and no migration. Controls add INR 3–6L build and INR 20–45k/month. Booking and basic CRM add INR 2–4L and INR 15–35k/month. Run costs exclude staff, visits, AMC and messaging.')
for a,b in [('Hybrid · recommended','₹11–20L build; ₹80–170k/month run + ₹14k/month Desk'),('Custom end to end','₹15–26L build; ₹1.30–2.70L/month run'),('Buy first · Desk + connectors','₹9–17L setup; ₹80–170k/month run + ₹14k/month Desk. Limited bespoke workflows.')]:
    p.box(42,y,W-84,54,LIGHT,LINE,5);p.text(52,y+5,a,11,'ArialB',GREEN);p.para(52,y+21,W-104,b,10,13);y+=60
y+=4
y=p.para(42,y,W-84,'12-month totals: hybrid ₹22.3–42.1L, custom ₹30.6–58.4L, buy first ₹20.3–39.1L. Totals include setup and 12 months of run and listed licenses. Confirm external seat fees. At 18 agents, Desk rises to ₹25,200/month. Add about ₹1.34L/year. Budget regional coverage and audit staff separately.',10,14)+12
y=p.para(42,y,W-84,'Zoho Desk Professional lists ₹1,400/user/month billed annually. Supabase Pro starts at US$25/month for one micro project. Retool Business lists US$50/builder and US$15/internal user per month, plus metered external use. These are alternative price anchors. Optional Bigin Premier lists US$12/user/month annually. Five seats add US$60/month before integration. Zoho CRM needs a feature and seat quote.',10,14)+10
p.para(42,y,W-84,'Sources (checked 31 Dec 2026): <link href="https://www.zoho.com/desk/pricing.html" color="#17614F">Desk</link> · <link href="https://supabase.com/pricing" color="#17614F">Supabase</link> · <link href="https://retool.com/pricing" color="#17614F">Retool</link> · <link href="https://www.bigin.com/pricing.html" color="#17614F">Bigin</link> · <link href="https://www.zoho.com/crm/zohocrm-pricing.html" color="#17614F">Zoho CRM</link>. Budget ranges are estimates. Get written quotes before approval.',9,13,MUT)
end()
p=start(7,'One morning at G05','Worked example and rollout')
y=121
y=p.section(y,'09:00 · Check yesterday','Manish opens G05. The home card links to 29 Dec: ₹19,200 gross minus ₹800 refunds = ₹18,400 net. Royalty is INR 0 provisional because verified investment recovery has not crossed the contract threshold. He can dispute a figure with its date and order reference.')
y=p.section(y,'09:05 · Order hangers','He selects hangers, two packs of 100, and confirms G05. The portal returns a pending order ID. The supply desk checks stock and confirms. The owner sees dispatch and delivery once inventory reports them. A shortage triggers a choice of backorder or partial shipment.')
y=p.section(y,'09:18 · Report a stopped washer','He selects WM-02, “store cannot operate”, and describes the stoppage. The portal creates a request with suggested P1. Equipment support receives the alert, accepts ownership and sends a next update. The store sees the timeline. After restoration, the lead verifies the fix and Manish confirms closure.')
y=p.section(y,'Rollout · 14–18 weeks assumed','Weeks 1–2 cover data, contracts and capacity baselines. Weeks 3–10 build workflows, controls and booking integrations. Weeks 11–12 pilot with five stores and exercise offline sync, P1 escalation and waitlist offers. Weeks 13–18 expand to 25 then 100 stores after targets hold for two weeks.')
y=p.section(y,'Assumptions to confirm','Each store has an owner and staff roles at launch. Existing systems expose stable IDs and APIs or exports. Accounts supplies break-even rules and contract terms. A staffed P1 rota exists. Costs exclude hiring and tax. If APIs or rota are missing, delay expansion and revise the budget.')
end()
p=start(8,'Quality controls','Evidence and monthly scorecard')
y=121
y=p.section(y,'Photo gates','Create opening tasks daily, luxury tasks per eligible garment job and filter tasks on the approved maintenance schedule. Require 2–3 photos per task. Record store, job or machine ID, operator, capture time and server receipt time. Close after upload validation. Show pending sync on the device. Avoid faces, names and labels. Use approved safety procedures.')
y=p.section(y,'Weekly audit of 5% of stores','Each week, randomly select 5% of active stores across regions using a server generated seed. Review one completed task per selected store, rotating task types. At 1,000 stores this means 50 reviews. At 3 minutes each, allow 2.5 HQ hours per week. Review risk alerts separately and record why they were selected.')
y=p.section(y,'Monthly score out of 100','Turnaround earns up to 35 points, based on the share of garments returned within the promised window. Complaints or rewashes earn up to 30 points using 30 × [1 − min(rate / 10%, 1)]. Opening completion earns up to 20 points. Stock availability earns up to 15 using 15 × [1 − min(stockout SKU-days / monitored SKU-days / 10%, 1)].')
y=p.section(y,'Example and safeguards','At 90% on time, 2% complaint or rewash rate, 95% opening completion and 1% stockout days, the score is 31.5 + 24 + 19 + 13.5 = 88. Count a garment once in the complaint or rewash numerator. Define the promise by service type and order acceptance time. Missing or low volume data gives a provisional score for review.')
y=p.section(y,'Action on the bottom 10%','Rank comparable stores with sufficient data each month. Flag the bottom decile for regional review, coaching or an in person mystery audit. Review ties, new stores and seasonality. Record findings and follow up dates. A photo proves submission, not quality. Reject unclear evidence and request a fresh capture.')
end()
p=start(9,'Margin controls','Procurement and royalties')
y=121
y=p.section(y,'Central catalog','Publish approved core SKUs, pack sizes, landed prices, availability and delivery estimates. Only an owner can approve an order. Server validation rejects unapproved SKUs. Track supply gross margin as (net selling price − landed cost) / net selling price. A pack sold at INR 240 with INR 180 landed cost gives 25%. Review store affordability and price history. Log approved supply exceptions with an expiry and receipt.')
y=p.section(y,'Compare consumption with output','Use opening stock + receipts + transfers in − closing stock − transfers out − recorded waste to estimate consumption. Compare with POS garment count and service mix using SKU specific standards. Flag variance above 20% for two periods after a minimum volume check. The threshold is a pilot assumption. Request a stock count and investigate before drawing conclusions.')
y=p.section(y,'Example · 1,000 garments','If the standard is one polybag per garment, 1,000 bags are expected. An order for 400 alone proves little. If opening stock is 600, receipts are 400 and closing stock is zero, estimated use is 1,000. If opening stock was zero, investigate the 600 bag gap, transfers, waste and data quality. Solvent standards must reflect machine and service mix.')
y=p.section(y,'Break-even and billing','Accounts defines capital recovery and the eligible royalty base in the contract. Evaluate reconciled cash entries daily. Alert at 90% recovery and activate the royalty when cumulative net operating cash exceeds approved investment. Apply the contract effective date and rate. Create a monthly draft GST invoice. Accounts validates tax treatment before issue.')
y=p.section(y,'Overdue payments','Send a reminder at 7 days overdue. At 30 days, flag for a contractual order hold after notice and review. Record disputes and payment reconciliation. A regional lead can approve a time limited essential supply exception. Release the hold when accounts confirms payment. Track arrears and exceptions in the company queue.')
y=p.section(y,'Margin review','Track supply gross profit after freight and returns, royalty collection and overdue balance, stockout days and maintenance cost per garment. Compare store contribution after consumables and service costs. Review price changes with franchise owners and watch for falling order fulfilment or rising complaints.')
end()
p=start(10,'Store and HQ controls','Access, offline work and maintenance')
y=121
y=p.section(y,'Role permissions','Store staff can submit task photos, mark checklists and raise tickets. Owners can view their store sales and royalties and approve catalog orders. Regional managers see assigned stores and escalations. Accounts controls invoices. Enforce permissions in the API and database on every action. Log approvals and access changes.')
y=p.section(y,'Offline capture','Cache the app shell and assigned checklists after first sign in. Save ticket and photo drafts in a local queue with a unique client ID. Show pending sync and retry when connectivity returns. The server deduplicates IDs, checks permissions and returns a receipt. Keep tasks pending until the server validates all photos. Surface conflicts for review.')
y=p.section(y,'Protect local data','Keep financial data and order approval online. Limit cached data to the signed in store, expire it after seven days and clear it on sign out. Use device security and encrypted storage where supported. If credentials expire, require sign in before sync. A lost device needs session revocation and a managed wipe where available. Show the regional contact for urgent offline incidents.')
y=p.section(y,'Preventive maintenance','Register each machine with its service interval, last service and usage counter where available. Create an assigned service task at the earlier of the usage threshold or quarterly due date. The regional team confirms the AMC booking and records completion evidence. Escalate overdue service and keep breakdowns on the priority queue.')
y=p.section(y,'Rollout checks','Pilot photo capture on low bandwidth devices and test offline replay and duplicate submissions. Review audit agreement, stock variance false positives, overdue holds and service completion weekly. Validate the claimed repair cost multiplier with actual invoices before using it in savings forecasts.')
end()
p=start(11,'Control screens','Additional wireframes · illustrative data')
wire(42,121,ww,170,'08  TASK EVIDENCE',[('TASK','Opening readiness · G05'),('EVIDENCE','[Photo 1] [Photo 2] [+ Photo]'),('STATUS','Pending sync · 2 of 3 photos'),('ACTION','[Submit evidence]')])
wire(42+ww+gap,121,ww,170,'09  WEEKLY AUDIT',[('SAMPLE','50 of 1,000 stores · week of 28 Dec'),('EVIDENCE','G05 · capture and receipt times'),('FINDING','Accept / request fresh evidence'),('ACTION','[Save review]')])
wire(42,303,ww,170,'10  STORE SCORECARD',[('SCORE','88 / 100 · monthly'),('DRIVERS','Turnaround 31.5 / 35 · complaints 24 / 30'),('CONTINUED','Opening 19 / 20 · stock 13.5 / 15'),('ACTION','[View regional review]')])
wire(42+ww+gap,303,ww,170,'11  PROCUREMENT DESK',[('CATALOG','Approved SKU · price · stock'),('VARIANCE','Usage vs POS output · 2 periods'),('EXCEPTION','Request stock count and explanation'),('ACTION','[Review] [Record decision]')])
wire(42,485,ww,170,'12  ACCOUNTS',[('MONTH','Break-even flag · contract version'),('BILLING','Draft invoice → tax review → issue'),('ARREARS','Day 7 reminder · day 30 review'),('ACTION','[Approve hold] [Essential exception]')])
wire(42+ww+gap,485,ww,170,'13  MACHINE REGISTER',[('MACHINE','WM-02 · G05'),('DUE','90 days or 1,000 cycles'),('WORK','AMC task assigned to regional team'),('ACTION','[Book service] [Record completion]')])
p.para(42,684,W-84,'Offline flow · Save drafts on the device → queue evidence and tickets → sync with a unique ID → show the server receipt. Sales and purchase approval require a connection.',11,16,MUT)
end()
p=start(12,'Quality gaps to close','Additional priorities')
y=121
y=p.section(y,'Garment custody','Give each garment a scannable ID linked to its order and condition record. Scan at intake, processing, quality check and handover. Block release until quality passes and counts match. Verify a one time customer collection code. Reconcile missing scans daily and route damage or compensation decisions to an authorised lead.')
y=p.section(y,'Rework and complaints','Record defect type, service, responsible stage and repeat rework. Require a final quality check before dispatch. Give the customer a revised promise and a named contact when a job slips. Track first pass acceptance and time to resolve complaints alongside the monthly score.')
y=p.section(y,'Promise accuracy','Measure the promised date against actual ready and handover times. Track missed promises and the age of work in progress. Estimate completion from service mix, machine availability and delivery time. Notify customers early when the promise is at risk.')
y=p.section(y,'Customer communication','Send booking, ready for collection and delay updates through the customer’s chosen service channel. Keep marketing consent separate. Record delivery failures and offer a manual follow up path. Give customers a clear cancellation and complaint route.')
y=p.section(y,'Fair access and control','Review wait times and offer acceptance by region and service. Let customers decline a nearby store without losing their place. Review photo audit disagreement, missing data and scorecard appeals. Avoid automatic penalties based on a single alert.')
end()
p=start(13,'Customer records','CRM and integration')
y=121
y=p.section(y,'Recommended starting point','Keep a small customer record in the portal or reuse the existing CRM if one is already deployed. Link a stable customer ID to bookings, orders, service preferences, complaints and consent history. The order system owns garment status. Accounts owns payments. The CRM owns contact preferences and service history.')
y=p.section(y,'Store and HQ access','A store owner sees customers with an active or past authorised relationship to that store. Show only the data needed for service. HQ access follows regional roles. A proposed nearby store sees service requirements and capacity needs. Share contact details only after the customer accepts the transfer.')
y=p.section(y,'CRM choices','Zoho CRM can support contacts, custom modules and workflows. Check edition limits, API quotas and portal access before choosing it. Bigin suits a small HQ pipeline pilot. Its Premier plan lists US$12 per user per month billed annually. A customer booking engine still needs capacity logic and integration.')
y=p.section(y,'Consent and reliability','Record purpose, channel, source, time and withdrawal for each permission. Service messages follow the booking preference. Marketing needs a separate opt in and an easy withdrawal path. Deduplicate verified contacts, restrict exports and define retention. Sync changes through an outbox with retries and reconciliation.')
y=p.section(y,'Measure value','Track repeat bookings, complaint recurrence, service message delivery, waitlist conversion and opt outs. Compare customer retention by cohort. Limit CRM fields to what improves service. Avoid storing garment photos or payment credentials in contact notes.')
end()
p=start(14,'Booking and waitlists','Capacity and nearby offers')
y=121
y=p.section(y,'Publish a schedule','Each store publishes intake windows, supported services, staffing and machine capacity. Reserve weighted garment units in the intake window and processing days before the promised ready date. Include walk in workload, maintenance blocks and delivery buffers. Start with a rolling seven day schedule.')
y=p.section(y,'Reserve and confirm','Show available windows, estimated price and ready date for the selected service and quantity. Create a ten minute hold on intake and processing capacity in one database transaction. Lock the affected capacity rows and confirm once with an idempotency key. Release expired holds and cancellations. Recheck after schedule changes.')
y=p.section(y,'When the store is full','Offer a waitlist and ask whether the customer accepts nearby stores or flexible times. Match by service capability, available workload, distance and promised date. Offer the preferred store first, then eligible nearby options within the chosen radius. Reserve a slot for ten minutes and notify the customer.')
y=p.section(y,'Accept, decline or reroute','Use oldest eligible waitlist entry first. On acceptance, confirm the held slot and notify both stores. On expiry or decline, release capacity and preserve the customer’s place if they wish. For an existing booking, retain the original until the customer accepts the replacement. Escalate unaccepted disruptions to a person. Exclude checked in garments from automatic transfers.')
y=p.section(y,'Example · heavy load at G05','A customer wants four dry cleaned garments in a full morning window. G06 is 1.4 km away and can meet the promise. With permission, hold G06 and show its location, time and ready date. If the customer declines, keep the G05 waitlist entry. Never move garments already in custody without an approved handover.')
end()
p=start(15,'Booking screens','Wireframes · illustrative data')
wire(42,121,ww,170,'14  CUSTOMER BOOKING',[('SERVICE','Dry clean · 4 garments'),('PREFERENCE','G05 · tomorrow 09:00–11:00'),('AVAILABILITY','Full · join waitlist'),('CONSENT','[ ] Nearby within 3 km')])
wire(42+ww+gap,121,ww,170,'15  NEARBY OFFER',[('OFFER','G06 · 1.4 km · 09:00–11:00'),('PROMISE','Ready in 2–3 days'),('HOLD','Expires in 10 minutes'),('ACTION','[Accept] [Decline]')])
wire(42,303,ww,170,'16  STORE SCHEDULE',[('WINDOW','G05 · 09:00–11:00'),('LOAD','Intake 10 / 10 units'),('PROCESSING','Next day 30 / 40 units'),('ACTION','[View bookings]')])
wire(42+ww+gap,303,ww,170,'17  HQ WAITLIST',[('QUEUE','Oldest eligible request first'),('MATCH','G06 · capacity available'),('STATUS','Offer held · awaiting customer'),('ACTION','[Review capacity]')])
wire(42,485,ww,170,'18  CUSTOMER CRM',[('CONTACT','Customer ID · verified channel'),('HISTORY','Orders, bookings, complaints'),('CONSENT','Service yes · marketing no'),('ACTION','[Add service note]')])
wire(42+ww+gap,485,ww,170,'19  CAPACITY CONTROL',[('STORE','G05 · service and window'),('CHANGE','Block machine capacity'),('IMPACT','Review affected bookings'),('ACTION','[Offer alternative]')])
p.para(42,684,W-84,'Monitor fill rate, missed promises, waitlist conversion and customer travel distance. Review excess transfers and capacity forecast errors each week.',11,16,MUT)
end()
p=start(16,'Booking implementation','Reliability and rollout')
y=121
y=p.section(y,'Data and ownership','Store windows, service capabilities, daily processing limits and workload allocations belong to the scheduling service. A booking links customer, store, window, promised date and allocation IDs. A waitlist entry stores preferences, consent time, queue position and offer history. The CRM links IDs and service events. The order system owns physical garment custody.')
y=p.section(y,'Concurrent requests','Lock intake and processing capacity rows in a consistent order. Check remaining capacity and create the hold in the same transaction. Use a request key to return the same result on retry. A server job expires holds and releases capacity. A transfer reserves the destination before acceptance and releases the original only after confirmation.')
y=p.section(y,'Customer choice','Display store address, travel estimate, window, price estimate and ready date on each offer. Keep a declined customer in the original queue if they choose. Require fresh consent for a destination outside their preferences. Route unaccepted disruptions to the regional team. Use actual travel estimates and service capabilities in production.')
y=p.section(y,'Integration and recovery','Write booking and CRM events to an outbox in the same transaction. Deliver notifications and CRM updates with retries and deduplication. Reconcile missed events. Show a pending state when a message fails. Store staff can capture an intake draft offline. Live booking and transfer confirmation require a connection.')
y=p.section(y,'Pilot measures','Track utilisation by window and processing day, promise attainment, wait time, offer acceptance, added travel and cancellations. Compare outcomes by store and service. Start with nearby stores that can meet the same promise. Review forecast error weekly before widening the routing radius.')
end()
p=start(17,'Investment recovery','Break-even alarms and royalty activation')
y=121
y=p.section(y,'Define the trigger','For this example, break-even means recovery of approved initial investment. Accounts records the eligible fit out, equipment and opening costs in a signed investment register. Cumulative net operating cash is reconciled receipts less refunds and agreed operating cash costs. Exclude tax pass through, financing and capital costs already in the investment register.')
y=p.section(y,'Watch and activate','Recalculate after each reconciled entry. At 90% of investment, alert the owner and accounts. When cumulative recovery exceeds 100%, record the crossing entry, timestamp and contract version. Activate the royalty from that entry under the example contract. Equality alone does not trigger this rule. Later operating losses do not reset it.')
y=p.section(y,'Worked example','Approved investment is INR 60,000. Net receipts of INR 120,000 less INR 70,000 costs give INR 50,000 recovered, or 83.3%. A further INR 7,000 net contribution brings recovery to 95% and sends the warning. The next INR 15,000 brings recovery to INR 72,000, or 120%. Eligible sales on that crossing entry are INR 25,000. At 5%, the royalty is INR 1,250.')
y=p.section(y,'Invoice and corrections','Accrue eligible sales for the contract period and create a monthly invoice draft. Accounts validates the tax treatment and issues once per store and period. Reconcile returns and corrected entries before close. If a reversal invalidates the crossing, recompute the trigger and show a credit or debit adjustment for review. Preserve issued invoices and deduplicate alerts.')
y=p.section(y,'Contract and control checks','Confirm the investment definition, cash cost allocation, rate, effective date and treatment of refunds with each franchise contract. A contract may use a different threshold or monthly base. Flag missing or disputed inputs for accounts review. Record the approver and source references before billing.')
end()
p=start(18,'Recovery screens','Wireframes · illustrative data')
wire(42,121,ww,170,'20  OWNER RECOVERY',[('INVESTMENT','INR 60,000 approved'),('RECOVERED','INR 57,000 · 95%'),('ALERT','Approaching royalty threshold'),('ACTION','[View ledger] [Dispute]')])
wire(42+ww+gap,121,ww,170,'21  ROYALTY ACTIVATED',[('RECOVERY','INR 72,000 · 120%'),('CROSSING','Reconciled entry CASH-103'),('ROYALTY','5% × INR 25,000 = INR 1,250'),('STATUS','Draft for accounts review')])
wire(42,303,ww,170,'22  ACCOUNTS REVIEW',[('RULE','Recovery v1 · above 100%'),('INVOICE','Store + month · unique key'),('CHECK','Reconcile sales and tax treatment'),('ACTION','[Issue after review]')])
wire(42+ww+gap,303,ww,170,'23  CORRECTION',[('EVENT','Crossing entry reversed'),('IMPACT','Royalty recalculated'),('ISSUED','Original invoice retained'),('ACTION','[Review credit or debit]')])
p.para(42,505,W-84,'The owner sees recovery progress and the calculation. Accounts sees the reconciled entries, alerts and invoice history. The prototype can simulate a warning, a crossing and a reversal.',11,16,MUT)
end()
p=start(19,'Ticketing policy','Intake, ownership and closure')
y=121
y=p.section(y,'One record per request','Accept requests from the portal, phone and approved messaging channels. A desk agent logs phone and message requests with the original received time. Assign a store, category, impact, priority and unique ID. Return a receipt and a link to the requester. Link related incidents while preserving each requester’s updates.')
y=p.section(y,'Triage by impact','P1 covers a stopped store or critical quality risk. P2 covers reduced capacity or recurring quality failures. P3 covers an individual complaint or normal breakdown. P4 covers routine questions. The desk validates priority and records the reason for any change. Escalate suspected security incidents to the restricted security lead.')
y=p.section(y,'Ownership and deadlines','A named desk accepts the ticket. At half the response target without a human acknowledgement, alert the regional manager and desk lead. Track the resolution target and next update time separately. Escalate missed updates and breaches. Reassignment never resets the original response clock.')
y=p.section(y,'Work, verify and close','Record actions, owner, timestamps, workaround and the next update. For portal errors, select a resolution type and record evidence. A duplicate can close after the linked incident is resolved. Ask the requester to confirm. Remind after one business day and close after two if silent. Allow a linked follow-up within seven days.')
y=p.section(y,'Review the system','Track volume by category, first response and resolution attainment, reopen rate, repeat incidents and self-service recovery. Review P1 breaches daily and recurring defects weekly. Record root cause and a product owner for systemic fixes. Keep an audit trail of priority changes and closure decisions.')
end()
p=start(20,'Client error recovery','Guided resolution and escalation')
y=121
y=p.section(y,'Detect and explain','Classify connectivity loss, failed photo uploads, expired sessions, order timeouts and unexpected screen errors. Show a plain language message, saved work status and a safe next step. Capture a bounded error code, app version, screen, browser family, network state and random trace ID.')
y=p.section(y,'Recover safely','Retry read requests with bounded backoff. Queue drafts until connectivity returns. Check operation status by idempotency key before retrying an order or payment. Resume photo uploads from saved evidence. Require fresh sign in for expired sessions. Never clear unsynced work as a first step.')
y=p.section(y,'Handle browser and API responses','Show field errors next to the input. For access denial, verify the role and request approval. For a version conflict, compare changes before saving. Respect retry instructions for rate limits. Use a safe fallback screen after a crash and flag repeated failures to the product team.')
y=p.section(y,'Augment the desk','Show a versioned runbook matched to the error code and the actions already tried. If guidance fails, create a ticket with the requester’s chosen diagnostics. The desk sees the trace and suggested next step. Optional AI can retrieve approved runbooks and draft a reply. A human verifies the source and approves actions.')
y=p.section(y,'Protect diagnostics','Exclude passwords, tokens, customer names, raw form contents and full URLs. Ask before attaching optional diagnostics. Restrict access by role and store. Deduplicate repeated errors by code, release and screen within 15 minutes. Start with seven days for unlinked local diagnostics and 30 days for server diagnostics. Review retention with the privacy owner.')
y=p.section(y,'Example · order response lost','The owner checks the existing order by its request ID. If inventory already received it, show the same purchase order. If status remains unknown, keep the draft and escalate. The desk reconciles the original request before authorising a retry. Close only after the owner verifies the result.')
end()
p=start(21,'Support screens','Wireframes · illustrative data')
wire(42,121,ww,170,'24  APP HELP',[('ERROR','ORDER_TIMEOUT · response lost'),('STATUS','Order status unknown'),('ACTION','[Check original request]'),('FALLBACK','[Create support ticket]')])
wire(42+ww+gap,121,ww,170,'25  GUIDED RECOVERY',[('RESULT','PO-1044 already received'),('RETRY','No second order created'),('TRACE','Random reference ID'),('ACTION','[Confirm recovered]')])
wire(42,303,ww,170,'26  SUPPORT TICKET',[('IMPACT','P2 · capacity reduced'),('DIAGNOSTICS','[ ] Share safe error context'),('DETAIL','Describe the action attempted'),('ACTION','[Submit request]')])
wire(42+ww+gap,303,ww,170,'27  HQ RESOLUTION',[('CONTEXT','Code, release, browser, attempts'),('GUIDE','Approved runbook and source'),('OUTCOME','Verify restored service'),('ACTION','[Resolve] [Link incident]')])
p.para(42,501,W-84,'The prototype simulates error codes and recovery. Production requires authenticated status checks, an error collector and a versioned runbook library. Diagnostic sharing is optional.',11,16,MUT)
end()
c.save()

# A timed speaking document: approximately 500 words, designed for a 4:30 slot.
c=canvas.Canvas('output/pdf/AnyDry_Briefing.pdf',pagesize=A4)
c.setTitle('AnyDry Store Desk | 4 minute 30 second briefing')
p=Page(c,W,H)
p.base(1,'The 4:30 briefing','Speaking document · 1 of 2')
y=125
for title,body in [
('0:00–0:45  /  The decision','I would start with one question: when a store calls, can anyone else see what happened? Today a founder or operator can remember the answer. At 1,000 stores that memory becomes the bottleneck. My proposal is Store Desk: a mobile web portal for the owner, backed by a company queue. Every request gets a store ID, a named owner and a next update. Routine work should finish without a conversation.'),
('0:45–1:40  /  A morning at G05','At nine, Manish opens his store. Yesterday’s gross sales were INR 19,200 and refunds were INR 800. The net card shows INR 18,400 and the time it last synced. His royalty stays zero until verified net operating cash exceeds the investment. The app warns at 90% recovery and activates the royalty when recovery exceeds the investment. If the figure looks wrong, he can raise a finance query against the date. Next he orders two packs of hangers. He gets an order ID. The supply desk confirms availability and the store can follow dispatch.'),
('1:40–2:20  /  The broken washer','At 9:18, the washer stops and the store cannot operate. Manish selects the machine and impact, adds a description and gets a request ID. The desk sees a suggested P1 with a 15 minute response target. Equipment support accepts it, posts the next update and escalates if the response is late. The store sees the same timeline. Once service is restored, the lead verifies the fix and the store confirms closure.')]:
    y=p.section(y,title,body)
p.box(42,y+5,W-84,65,LIGHT,LINE,8)
p.para(55,y+17,W-110,'Demo cue · Open prototype.html. Try a supply order, a breakdown and a customer waitlist offer. Switch to HQ team to review the records.',11,16,GREEN)
c.showPage()
p=Page(c,W,H);p.base(2,'The 4:30 briefing','Speaking document · 2 of 2')
y=125
for title,body in [
('2:20–3:15  /  Booking and customer service','A customer wants four garments cleaned at G05. The morning window is full. If the customer opts in, we hold a suitable G06 window for ten minutes. The customer sees the price and ready date before accepting. We reserve processing capacity too. Existing bookings stay in place until a replacement is accepted. The CRM links bookings, complaints and consent to one customer record.'),
('3:15–3:55  /  Quality and margin','Scan garments at each stage and require a passed quality check before handover. Photo gates cover opening, luxury treatment and filter cleaning. HQ samples 5% of stores weekly. The monthly score flags the bottom tenth for review. Central orders and stock reconciliation protect supply margins. Untouched tickets escalate at half the response window. Check the original order ID before retrying a lost response.'),
('3:55–4:30  /  The investment and pilot','I recommend a custom portal with Zoho Desk. Plan INR 11–20 lakh to build and INR 80–170 thousand monthly plus Desk seats. Pilot with five stores. Check booking promises, offline sync and P1 response before expanding. Confirm licensing, staffing and API access first.')]:
    y=p.section(y,title,body)
p.para(42,y+8,W-84,'Timing is approximate. The proposal contains the full feature split, wireframes, service targets, assumptions and cost comparison.',10,14,MUT)
c.showPage();c.save()
