from reportlab.pdfgen import canvas
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib.styles import ParagraphStyle
from reportlab.platypus import Paragraph
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from xml.sax.saxutils import escape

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
('Launch foundations','Invite only login, store scoped access and company roles; audit changes and exports. Retry failed integrations, show stale data and allow a manual reconciliation queue. Send status notifications with a link back to the record.'),
('Later · after pilot','Add reorder suggestions from usage, bulk orders, multilingual training, offline draft capture and regional capacity planning. Add AI search over approved SOPs and ticket summaries with source links; a person approves priority and actions. Measure errors before expanding.')]:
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
for i,(a,b,d) in enumerate([('P1 · Store stopped','15 min response','4 h workaround target'),('P2 · Capacity reduced','4 business h response','1 business day target'),('P3 · Routine question','1 business day response','3 business days target')]):
    p.box(42,y,W-84,39,LIGHT if i%2==0 else WHITE,LINE)
    p.text(51,y+5,a,10,'ArialB');p.text(51,y+20,b,9,'Arial',MUT);p.text(300,y+13,d,9,'ArialB',GREEN);y+=39
y+=12
y=p.para(42,y,W-84,'P1 runs 24×7 with an on-call rota; P2/P3 use 09:00–18:00 IST, Mon–Sat, excluding published holidays. Response means a human acknowledgement. Resolution targets are provisional; parts may take longer. Escalate at 50% of the response window and at breach to the desk lead; update P1 hourly. Do not pause response clocks. Log approved vendor waits and report both elapsed and active resolution time.',10.5,15)+15
y=p.section(y,'4 · Verify and close','Record the fix and evidence, then ask the store to confirm. If silent, remind after one business day and auto-close after two; reopen within seven days if the issue recurs. For P1, desk lead verifies restoration before closure. Review breaches and repeat failures weekly.')
end()
p=start(5,'System boundaries','Integration and controls')
y=121
y=p.section(y,'Store Desk','Use a Next.js web portal with Supabase Auth, Postgres and private file storage. Store membership controls row-level access; the server checks roles on every action. Keep order drafts and content links here; map request IDs to Zoho Desk tickets. Company roles work across stores; franchise users cannot edit accounts data.')
y=p.section(y,'Order management → sales view','Read completed orders, refunds and store IDs from the order system. Sync nightly for yesterday’s view; show the source timestamp and reconciliation status. Use the store’s local business date. Net sales = gross less refunds in this example; confirm taxes, discounts and cancellations with accounts.')
y=p.section(y,'Inventory ↔ supply orders','Fetch SKU, pack size, price and available quantity. On submit, create a pending purchase order with an idempotency key. Inventory confirms reservation or returns a shortage; the supply desk offers a partial shipment or backorder. Store the external order ID and sync dispatch and delivery events.')
y=p.section(y,'Accounts → royalty statement','Accounts owns the contract, break-even definition and final statement. Display the applicable rule version and provisional status. Illustrative rule: if the accounts break-even flag is false, royalty is zero; if true, apply the contract’s rate and eligible base. Do not infer break-even from one day’s sales. Show monthly adjustments and a dispute link.')
y=p.section(y,'Failure handling','Use an integration worker with retries, a dead-letter queue and alerts. Deduplicate events by source ID; reconcile daily totals to accounts. If a feed is stale, label the last successful sync and block final statements until reconciled. Log access and changes; encrypt data and retain attachments only as needed.')
end()
p=start(6,'Build or buy','Cost and recommendation')
y=121
y=p.section(y,'Recommend · custom portal + Zoho Desk','Use a small responsive portal and integration service for sales and supply workflows; use Zoho Desk for ticket assignment, escalation and the company queue. Validate API access, tenant isolation and whether franchise portal access incurs extra licensing before contracting. Keep a vendor ID mapping so the ticket system can be replaced.')
y=p.section(y,'Indicative costs · INR, excluding GST','Planning estimates, not vendor quotes. Assume 1,000 stores eventually, 10 company agents, existing order/inventory/accounts APIs and no historical migration. Build costs include design, integration and rollout; run costs include hosting and maintenance, excluding support salaries and messaging fees.')
for a,b in [('Hybrid · recommended','₹6–10L build; ₹45–90k/month run + ₹14k/month Desk'),('Custom end to end','₹10–16L build; ₹95k–1.9L/month run'),('Buy first · Desk + connectors','₹4–7L setup; ₹45–90k/month run + ₹14k/month Desk; limited bespoke workflows')]:
    p.box(42,y,W-84,54,LIGHT,LINE,5);p.text(52,y+5,a,11,'ArialB',GREEN);p.para(52,y+21,W-104,b,10,13);y+=60
y+=4
y=p.para(42,y,W-84,'12-month indicative totals: hybrid ₹13.1–22.5L; custom ₹21.4–38.8L; buy first ₹11.1–19.5L. Totals = setup + 12 × monthly run and listed license. Buy first may need additional portal licenses; obtain a quote. Hybrid assumes no extra external seat fees. At 18 agents, Desk rises to ₹25,200/month; add about ₹1.34L/year versus 10 seats.',10,14)+12
y=p.para(42,y,W-84,'Price anchors: Zoho Desk Professional ₹1,400/user/month billed annually; 10 agents = ₹14,000/month. Supabase Pro starts at US$25/month for one micro project; production compute, storage and extra environments can increase cost. Retool Business lists US$50/builder and US$15/internal user per month billed annually, plus metered external use; external pricing needs validation. These are alternatives, not additive to the estimates.',10,14)+10
p.para(42,y,W-84,'Sources (checked 31 Dec 2026): <link href="https://www.zoho.com/desk/pricing.html" color="#17614F">Zoho Desk pricing</link> · <link href="https://supabase.com/pricing" color="#17614F">Supabase pricing</link> · <link href="https://retool.com/pricing" color="#17614F">Retool pricing</link>. Budget ranges are my assumptions; get written quotes before approval.',9,13,MUT)
end()
p=start(7,'One morning at G05','Worked example and rollout')
y=121
y=p.section(y,'09:00 · Check yesterday','Manish opens G05. The home card links to 29 Dec: ₹19,200 gross minus ₹800 refunds = ₹18,400 net. December royalty is ₹0 provisional because accounts has not marked break-even. He can dispute a figure with its date and order reference.')
y=p.section(y,'09:05 · Order hangers','He selects hangers, two packs of 100, and confirms G05. The portal returns PO-1042 as pending. The supply desk checks stock and confirms; the owner sees the expected dispatch and delivery once inventory reports them. A shortage triggers a choice of backorder or partial shipment.')
y=p.section(y,'09:18 · Report a stopped washer','He selects WM-02, “store cannot operate”, and describes the stoppage. REQ-1043 is created as suggested P1. Equipment support receives the alert, accepts ownership and sends a next update. The store sees the timeline. After restoration, the lead verifies the fix and Manish confirms closure.')
y=p.section(y,'Rollout · 10–12 weeks assumed','Weeks 1–2: map data and contracts, baseline request volume, agree service coverage. Weeks 3–6: build owner flows and desk integration. Weeks 7–8: pilot with five stores, reconcile sales and exercise P1 escalation. Weeks 9–12: fix issues, expand to 25 then 100 stores; expand further only after the pilot targets hold for two weeks.')
y=p.section(y,'Assumptions to confirm','One primary owner per store at launch; staff roles can follow. Existing systems expose stable IDs and APIs or exports. Accounts supplies break-even flags and royalty rules. A staffed P1 rota exists. Costs exclude hiring and tax. If APIs or rota are missing, delay expansion and revise the budget.')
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
('0:45–1:45  /  A morning at G05','At nine, Manish opens his store. Yesterday’s gross sales were INR 19,200 and refunds were INR 800. The net card shows INR 18,400 and the time it last synced. His December royalty is provisional: accounts has not marked break-even, so the example shows zero. If the figure looks wrong, he can raise a finance query against the date. Next he orders two packs of hangers. He gets PO-1042 immediately; the supply desk confirms availability and the store can follow dispatch.'),
('1:45–2:35  /  The broken washer','At 9:18, the washer stops and the store cannot operate. Manish selects the machine and impact, adds a description and gets REQ-1043. The desk sees a suggested P1 with a 15 minute response target. Equipment support accepts it, posts the next update and escalates if the response is late. The store sees the same timeline. Once service is restored, the lead verifies the fix and the store confirms closure.')]:
    y=p.section(y,title,body)
p.box(42,y+5,W-84,65,LIGHT,LINE,8)
p.para(55,y+17,W-110,'Demo cue: open prototype.html. Submit an order and a breakdown as the store owner, then switch to Company team to see both records.',11,16,GREEN)
c.showPage()
p=Page(c,W,H);p.base(2,'The 4:30 briefing','Speaking document · 2 of 2')
y=125
for title,body in [
('2:35–3:20  /  How it scales','The company works exceptions by impact and deadline. P1 gets an on-call response; routine questions use business hours. We track acknowledgement, resolution and breaches separately. Orders keep their own fulfilment status. If stock fails, the linked exception goes to the supply desk. Sales come from order management, stock from inventory and the royalty rule from accounts. Stale feeds are visibly marked.'),
('3:20–4:00  /  The investment','I recommend a custom portal with Zoho Desk for tickets. The planning range is INR 6–10 lakh to build, then INR 45–90 thousand a month for hosting and maintenance plus Desk seats. Ten Professional seats are listed at INR 14 thousand a month. At 1,000 stores, my rough demand model suggests 18 agents, so the seat budget rises. We need to confirm API access and external user licensing before committing.'),
('4:00–4:30  /  The next decision','Pilot with the five stores for two weeks. Measure portal adoption, response times and the share of work completed without an agent. Reconcile sales daily and run a breakdown drill. Expand to 25 and then 100 stores only when the desk can meet its targets. The first decision is to validate the integrations and on-call coverage with the operations and accounts leads.')]:
    y=p.section(y,title,body)
p.para(42,y+8,W-84,'Timing is approximate. The proposal contains the full feature split, wireframes, service targets, assumptions and cost comparison.',10,14,MUT)
c.showPage();c.save()
