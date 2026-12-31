'use strict';
// The booking service is simulated in the browser. Production requires transactional server storage.
let bkCustomer='C01';
const bkStores=[
  {id:'G05',name:'Gurugram',distance:0,intake:10,production:36,base:14,services:['Dry clean','Wash & press','Press','Luxury care']},
  {id:'G06',name:'Sector 14',distance:1.4,intake:14,production:42,base:10,services:['Dry clean','Wash & press','Press','Luxury care']},
  {id:'G08',name:'Sector 17',distance:2.6,intake:12,production:38,base:12,services:['Dry clean','Wash & press','Press']},
  {id:'G12',name:'Sector 22',distance:4.8,intake:14,production:40,base:10,services:['Dry clean','Wash & press','Press','Luxury care']}
];
const bkSlots=['09:00–11:00','11:00–13:00','16:00–18:00'];
const bkStartMinutes=[540,660,960];
const bkWeights={'Dry clean':2,'Wash & press':1,'Press':1,'Luxury care':3};
const bkPrices={'Dry clean':180,'Wash & press':90,'Press':45,'Luxury care':350};
const bkDay=(offset=0)=>new Date(now()+330*60000+offset*86400000).toISOString().slice(0,10);
const bkAdd=(day,n)=>new Date(Date.parse(day+'T00:00:00Z')+n*86400000).toISOString().slice(0,10);
const bkStore=id=>bkStores.find(s=>s.id===id);
const bkKey=(store,day,slot)=>store+'|'+day+'|'+slot;
const bkActive=b=>['Confirmed','Checked in'].includes(b.status)||((b.status==='Held'||b.status==='Offered')&&b.expires>now());
function ensureBookingState(){
  if(state.booking)return;
  state.booking={holds:[],wait:[],limits:{},productionLimits:{},customers:{
    C01:{name:'Asha',channel:'Verified mobile',marketing:false,notes:[],history:[]},
    C02:{name:'Ravi',channel:'Verified mobile',marketing:false,notes:[{at:now()-86400000,text:'Prefers fragrance free care.',by:'Store G05'}],
      history:[{at:now()-86400000,store:'G05',text:'Order ORD-204 checked in'},
        {at:now()-7*86400000,store:'G05',text:'Earlier complaint resolved after rewash'}]}
  },events:[]};
  const req={customer:'C02',store:'G05',day:bkDay(1),slot:2,service:'Wash & press',qty:2,nearby:true,flex:false,radius:3};
  const plan=bkPlan(req);
  if(plan)state.booking.holds.push({...req,...plan,id:'BK-'+(++state.next),status:'Confirmed',created:now(),confirmed:now(),consent:true});
  const today={...req,day:bkDay(),slot:1,qty:2};
  const todayPlan=bkPlan(today,true);
  if(todayPlan)state.booking.holds.push({...today,...todayPlan,id:'BK-'+(++state.next),status:'Confirmed',created:now(),confirmed:now(),consent:true});
  save();
}
function bkEvent(action,customer,store){
  state.booking.events.unshift({at:now(),action,customer,store});
  state.booking.events=state.booking.events.slice(0,200);log(action);
}
function bkIntake(store,day,slot){
  const s=bkStore(store),key=bkKey(store,day,slot);
  const limit=state.booking.limits[key]??s.intake;
  const base=store==='G05'&&slot===0?10:store==='G05'?3:store==='G06'?3:4;
  const booked=state.booking.holds.filter(b=>bkActive(b)&&b.store===store&&b.day===day&&b.slot===slot).reduce((n,b)=>n+b.units,0);
  return {limit,used:base+booked};
}
function bkProduction(store,day){
  const s=bkStore(store),limit=state.booking.productionLimits[store+'|'+day]??s.production;
  const booked=state.booking.holds.filter(b=>bkActive(b)&&b.store===store)
    .reduce((n,b)=>n+(b.alloc||[]).filter(a=>a.day===day).reduce((v,a)=>v+a.units,0),0);
  return {limit,used:s.base+booked};
}
function bkSlotOpen(day,slot){
  const local=new Date(now()+330*60000),today=bkDay();
  const minute=local.getUTCHours()*60+local.getUTCMinutes();
  return day>today||(day===today&&minute+30<bkStartMinutes[slot]);
}
function bkPlan(req,seed=false){
  if(!seed&&!bkSlotOpen(req.day,req.slot))return null;
  const s=bkStore(req.store),units=Number(req.qty)*bkWeights[req.service];
  if(!s||!s.services.includes(req.service)||!Number.isInteger(units)||units<1)return null;
  const intake=bkIntake(req.store,req.day,req.slot);
  if(intake.used+units>intake.limit)return null;
  const promiseDays=req.service==='Luxury care'?3:2,alloc=[];
  let remaining=units;
  for(let d=1;d<promiseDays&&remaining>0;d++){
    const day=bkAdd(req.day,d),p=bkProduction(req.store,day),take=Math.min(remaining,Math.max(0,p.limit-p.used));
    if(take){alloc.push({day,units:take});remaining-=take;}
  }
  if(remaining>0)return null;
  return {units,alloc,promise:bkAdd(req.day,promiseDays),quote:Number(req.qty)*bkPrices[req.service]};
}
function bkNewHold(req,plan,status,extra={}){
  const b={...req,...plan,...extra,id:'BK-'+(++state.next),status,created:now(),expires:now()+10*60000,clientId:uid()};
  state.booking.holds.push(b);return b;
}
function bkRequestKey(r){return bkKey(r.store,r.day,r.slot);}
function bkCandidates(w){
  const r=w.request,stores=[bkStore(r.store)];
  if(r.nearby)stores.push(...bkStores.filter(s=>s.id!==r.store&&bkDistance(s.id,r.store)<=r.radius)
    .sort((a,b)=>bkDistance(a.id,r.store)-bkDistance(b.id,r.store)));
  const out=[];
  for(const slot of [r.slot,...(r.flex?[0,1,2].filter(x=>x!==r.slot):[])]){
    for(const s of stores){
      if(w.replaces&&s.id===r.store)continue;
      const candidate={...r,store:s.id,slot};
      const key=bkRequestKey(candidate);
      if((w.attempted||[]).includes(key))continue;
      out.push(candidate);
    }
  }
  return out;
}
function bkDistance(a,b){return Math.abs(bkStore(a).distance-bkStore(b).distance);}
function bookingSweep(){
  if(!state?.booking||!online())return false;
  const bk=state.booking;let changedBooking=false;
  for(const b of bk.holds){
    if((b.status==='Held'||b.status==='Offered')&&b.expires<=now()){
      b.status='Expired';changedBooking=true;
      const w=bk.wait.find(x=>x.id===b.waitId);
      if(w&&w.status==='Offered'){w.status='Waiting';w.offerId=null;}
      bkEvent('Reservation expired',b.customer,b.store);
    }
  }
  for(const w of bk.wait.filter(x=>x.status==='Waiting').sort((a,b)=>a.created-b.created)){
    const lastSlot=w.request.flex?2:w.request.slot;
    if(!bkSlotOpen(w.request.day,lastSlot)){w.status='Expired';changedBooking=true;continue;}
    for(const candidate of bkCandidates(w)){
      const plan=bkPlan(candidate);if(!plan)continue;
      const offer=bkNewHold(candidate,plan,'Offered',{waitId:w.id,replaces:w.replaces||null});
      w.status='Offered';w.offerId=offer.id;w.attempted.push(bkRequestKey(candidate));
      bkEvent('Nearby or waitlist offer created',w.customer,candidate.store);
      changedBooking=true;break;
    }
  }
  if(changedBooking)save();
  return changedBooking;
}
function bkReadForm(){
  return {customer:bkCustomer,store:$('bkStore').value,day:$('bkDay').value,slot:Number($('bkSlot').value),
    service:$('bkService').value,qty:Number($('bkQty').value),nearby:$('bkNearby').checked,
    flex:$('bkFlex').checked,radius:Number($('bkRadius').value),consent:true};
}
function bkValid(r){
  return !!bkStore(r.store)&&bkStore(r.store).services.includes(r.service)&&Number.isInteger(r.qty)&&r.qty>=1&&r.qty<=10&&
    r.day>=bkDay(1)&&r.day<=bkDay(7)&&r.slot>=0&&r.slot<3&&bkSlotOpen(r.day,r.slot);
}
function bkDuplicate(r){
  return state.booking.holds.some(b=>b.customer===r.customer&&bkActive(b)&&b.day===r.day&&b.slot===r.slot&&b.status!=='Offered')||
    state.booking.wait.some(w=>w.customer===r.customer&&w.request.day===r.day&&w.request.slot===r.slot&&['Waiting','Offered'].includes(w.status));
}
function bookingForm(){
  if(!online())return head('Customer booking','Book a visit','Connect to see live availability and reserve a slot.');
  return head('Customer booking','Prebook a drop off','Choose a service and time. Availability includes processing capacity and the ready date.')+
    bkIdentity()+
    card('<form class="form" onsubmit="reserveBooking(event)"><label>Preferred store</label><select id="bkStore" onchange="updateBookingPreview()">'+
      bkStores.map(s=>'<option value="'+s.id+'">'+esc(s.id+' · '+s.name)+'</option>').join('')+'</select>'+
      '<label>Service</label><select id="bkService" onchange="updateBookingPreview()">'+Object.keys(bkWeights).map(s=>'<option>'+esc(s)+'</option>').join('')+'</select>'+
      '<label>Garments</label><input id="bkQty" type="number" min="1" max="10" value="4" required oninput="updateBookingPreview()">'+
      '<label>Drop off date</label><select id="bkDay" onchange="updateBookingPreview()">'+Array.from({length:7},(_,i)=>'<option>'+bkDay(i+1)+'</option>').join('')+'</select>'+
      '<label>Time window</label><select id="bkSlot" onchange="updateBookingPreview()">'+bkSlots.map((s,i)=>'<option value="'+i+'">'+s+'</option>').join('')+'</select>'+
      '<label class="check"><input id="bkNearby" type="checkbox" onchange="updateBookingPreview()"> Offer nearby stores if this window is full</label>'+
      '<label>Maximum distance from preferred store</label><select id="bkRadius"><option value="3">3 km</option><option value="5">5 km</option></select>'+
      '<label class="check"><input id="bkFlex" type="checkbox" onchange="updateBookingPreview()"> Also consider other times on the same day</label>'+
      '<label class="check"><input type="checkbox" required> Send booking updates to my verified contact</label>'+
      '<div id="bkPreview" class="notice"></div><div class="actions"><button id="bkReserve" class="primary">Hold this window</button>'+
      '<button id="bkJoin" type="button" onclick="joinBookingWaitlist()">Join waitlist</button></div></form>')+
    card('<h2>Service preferences</h2><p>Booking updates use your verified contact. Marketing is optional and can be changed in My bookings.</p>');
}
function bkIdentity(){
  return card('<label>Demo customer</label><select onchange="bkChooseCustomer(this.value)">'+
    Object.entries(state.booking.customers).map(([id,c])=>'<option value="'+id+'" '+(id===bkCustomer?'selected':'')+'>'+esc(c.name)+'</option>').join('')+'</select>');
}
function bkChooseCustomer(id){
  if(!permitted('customer')||!state.booking.customers[id])return;
  bkCustomer=id;go('Book a visit');
}
function updateBookingPreview(){
  if(!$('bkPreview'))return;
  const r=bkReadForm(),plan=bkValid(r)?bkPlan(r):null;
  const valid=bkValid(r);
  $('bkPreview').textContent=!valid?'Choose a service supported by this store and a valid garment count.':plan?
    'Available · ready by '+plan.promise+' · estimated '+money(plan.quote)+'. Final price follows garment inspection.':
    'This window cannot meet the requested capacity. Join the waitlist to receive eligible offers.';
  $('bkReserve').disabled=!plan;$('bkJoin').disabled=!!plan||!valid;
}
function reserveBooking(e){
  e.preventDefault();if(!permitted('customer')||!online())return;
  const r=bkReadForm();if(!bkValid(r)){notice='Choose a supported service and valid date.';render();return;}
  if(bkDuplicate(r)){notice='An active booking or waitlist already exists for this day.';render();return;}
  const plan=bkPlan(r);if(!plan){notice='Availability changed. Join the waitlist.';render();return;}
  const b=bkNewHold(r,plan,'Held');bkEvent('Slot held',r.customer,r.store);
  save();go('My bookings');notice='Slot '+b.id+' held for ten minutes. Confirm to complete the booking.';render();
}
function joinBookingWaitlist(){
  if(!permitted('customer')||!online())return;
  const form=$('bkJoin').closest('form');if(!form.reportValidity())return;
  const r=bkReadForm();if(!bkValid(r)||bkDuplicate(r)){notice='A booking or waitlist already exists for this window, or the request is invalid.';render();return;}
  const w={id:'WL-'+(++state.next),customer:r.customer,request:r,status:'Waiting',created:now(),attempted:[]};
  state.booking.wait.push(w);bkEvent('Waitlist joined',r.customer,r.store);save();bookingSweep();
  go('My bookings');notice='Waitlist entry created. Any eligible offer appears here.';render();
}
function bkConfirm(id){
  if(!permitted('customer')||!online())return;
  const b=state.booking.holds.find(x=>x.id===id&&x.customer===bkCustomer);
  if(!b||!['Held','Offered'].includes(b.status)||b.expires<=now()){bookingSweep();changed('This hold has expired.');return;}
  if(b.replaces){
    const old=state.booking.holds.find(x=>x.id===b.replaces&&x.customer===bkCustomer&&x.status==='Confirmed');
    if(!old){b.status='Expired';changed('The original booking changed. Please request a new offer.');return;}
    old.status='Replaced';bkHistory(old.customer,old.store,'Original booking '+old.id+' transferred');
    bkEvent('Original slot released',old.customer,old.store);bkEvent('Transfer accepted',b.customer,b.store);
  }
  b.status='Confirmed';b.confirmed=now();
  const w=state.booking.wait.find(x=>x.id===b.waitId);if(w)w.status='Fulfilled';
  bkHistory(b.customer,b.store,'Booking '+b.id+' confirmed');
  bkEvent('Booking confirmed',b.customer,b.store);changed('Booking confirmed for '+b.store+'.');
}
function bkDecline(id){
  if(!permitted('customer')||!online())return;
  const b=state.booking.holds.find(x=>x.id===id&&x.customer===bkCustomer);
  if(!b||!['Held','Offered'].includes(b.status))return;
  b.status='Declined';const w=state.booking.wait.find(x=>x.id===b.waitId);
  if(w){w.status=w.replaces?'Review needed':'Waiting';w.offerId=null;}
  bkEvent('Offer declined',b.customer,b.store);save();bookingSweep();changed('Offer declined. Your original preference is retained.');
}
function bkCancel(id){
  if(!permitted('customer')||!online())return;
  const b=state.booking.holds.find(x=>x.id===id&&x.customer===bkCustomer);
  if(!b||b.status!=='Confirmed')return;
  b.status='Cancelled';
  bkHistory(b.customer,b.store,'Booking '+b.id+' cancelled');
  for(const o of state.booking.holds.filter(x=>x.replaces===id&&['Held','Offered'].includes(x.status)))o.status='Cancelled';
  for(const w of state.booking.wait.filter(x=>x.replaces===id))w.status='Cancelled';
  bkEvent('Booking cancelled',b.customer,b.store);save();bookingSweep();changed('Booking cancelled and capacity released.');
}
function bkLeave(id){
  if(!permitted('customer')||!online())return;
  const w=state.booking.wait.find(x=>x.id===id&&x.customer===bkCustomer);
  if(!w)return;w.status='Cancelled';const b=state.booking.holds.find(x=>x.id===w.offerId);
  if(b&&b.status==='Offered')b.status='Cancelled';
  bkEvent('Waitlist left',w.customer,w.request.store);save();bookingSweep();changed('Waitlist entry removed.');
}
function bkOfferCard(b){
  const store=bkStore(b.store);
  return line('<div class="row"><b>'+esc(b.id)+' · '+esc(b.status)+'</b>'+pill(b.status,b.status==='Offered'?'warn':'')+'</div>'+
    '<p>'+esc(store.id+' · '+store.name)+' · '+esc(b.day)+' · '+esc(bkSlots[b.slot])+'</p>'+
    '<small>'+esc(b.service)+' · '+b.qty+' garments · ready by '+esc(b.promise)+' · estimated '+money(b.quote||b.qty*bkPrices[b.service])+'</small>'+
    (['Held','Offered'].includes(b.status)?'<p>Hold expires '+esc(date(b.expires))+'. '+(b.replaces?'Your original booking stays until you accept.':'')+'</p>'+
      actions(btn('Confirm '+(b.replaces?'transfer':'booking'),"bkConfirm('"+b.id+"')",true)+
      btn('Decline',"bkDecline('"+b.id+"')")):'')+
    (b.status==='Confirmed'?actions(btn('Cancel booking',"bkCancel('"+b.id+"')")):'')+
    (b.needsReview&&b.status==='Confirmed'?'<p>'+pill('Capacity review needed','warn')+'</p>':''));
}
function myBookings(){
  if(!online())return head('Customer account','My bookings','Connect to view bookings and offers.');
  const rows=state.booking.holds.filter(b=>b.customer===bkCustomer).slice().reverse();
  const waits=state.booking.wait.filter(w=>w.customer===bkCustomer);
  const c=state.booking.customers[bkCustomer];
  return head('Customer account','My bookings','Review offers before changing your preferred store.')+bkIdentity()+
    card('<h2>Bookings and offers</h2>'+(rows.map(bkOfferCard).join('')||'<p class="muted">No bookings yet.</p>'))+
    card('<h2>Waitlist</h2>'+(waits.map(w=>line('<b>'+esc(w.id)+' · '+esc(w.status)+'</b>'+
      '<p>'+esc(w.request.store+' · '+w.request.day+' · '+bkSlots[w.request.slot])+'</p>'+
      (['Waiting','Offered','Review needed'].includes(w.status)?actions(btn('Leave waitlist',"bkLeave('"+w.id+"')")):'')
    )).join('')||'<p class="muted">No waitlist entries.</p>'))+
    card('<h2>Communication preferences</h2><p>Booking updates use your verified contact. Marketing is optional.</p>'+
      '<label class="check"><input type="checkbox" '+(c.marketing?'checked':'')+' onchange="bkMarketing(this.checked)"> Receive marketing messages</label>')+
    card('<h2>Service issues</h2>'+(state.tickets.filter(t=>t.customer===bkCustomer).map(t=>
      line('<b>'+esc(t.id)+'</b> '+pill(t.status)+'<p>'+esc(t.update)+'</p>'+ticketFollowupActions(t))).join('')||'<p class="muted">No service issues linked to this account.</p>'))+
    customerGarments()+bkComplaintForm();
}
function bkComplaintForm(){
  const visits=state.booking.holds.filter(b=>b.customer===bkCustomer&&b.confirmed&&b.status!=='Replaced');
  if(!visits.length)return '';
  return card('<h2>Report a service issue</h2><form class="form" onsubmit="bkCustomerComplaint(event)">'+
    '<label>Booking</label><select id="complaintBooking">'+visits.map(b=>'<option value="'+b.id+'">'+esc(b.id+' · '+b.store)+'</option>').join('')+
    '</select><label>What happened?</label><textarea id="complaintText" maxlength="500" required></textarea>'+
    '<div class="actions"><button class="primary">Submit complaint</button></div></form>');
}
function bkHistory(customer,store,text){
  const c=state.booking.customers[customer];c.history=c.history||[];
  c.history.unshift({at:now(),store,text});c.history=c.history.slice(0,100);
}
function bkCustomerComplaint(e){
  e.preventDefault();if(!permitted('customer')||!online())return;
  const b=state.booking.holds.find(x=>x.id===$('complaintBooking').value&&x.customer===bkCustomer&&x.confirmed);
  const detail=$('complaintText').value.trim();if(!b||!detail)return;
  const id='REQ-'+(++state.next);
  state.tickets.unshift({id,customer:b.customer,store:b.store,category:'Customer complaint',priority:'P3',detail:'Booking '+b.id+' · '+detail,
    status:'New',received:now(),captured:now(),clientId:uid(),update:'Complaint received'});
  bkHistory(b.customer,b.store,'Complaint '+id+' linked to '+b.id);
  bkEvent('Customer complaint '+id,b.customer,b.store);changed('Complaint '+id+' sent to the service desk.');
}
function bkMarketing(value){
  if(!permitted('customer')||!online())return;
  state.booking.customers[bkCustomer].marketing=value;
  bkEvent(value?'Marketing consent granted':'Marketing consent withdrawn',bkCustomer,'');
  changed('Communication preference saved.');
}
function storeBookings(){
  if(!online())return head('Store G05','Bookings','Connect to view the live schedule.');
  const rows=state.booking.holds.filter(b=>b.store==='G05'&&b.status==='Confirmed'&&b.day>=bkDay());
  return head('Store G05','Store bookings','Confirmed visits and the capacity reserved for them.')+
    grid(metric('Confirmed visits',rows.length,'Upcoming at G05')+
      metric('Garments',rows.reduce((n,b)=>n+b.qty,0),'Upcoming bookings'))+
    card('<h2>Upcoming schedule</h2>'+(rows.map(b=>line('<b>'+esc(b.id)+' · '+esc(state.booking.customers[b.customer].name)+'</b>'+
      '<p>'+esc(b.day+' · '+bkSlots[b.slot]+' · '+b.service+' · '+b.qty+' garments')+'</p>'+
      '<small>Ready by '+esc(b.promise)+'</small>'+(b.day===bkDay()?actions(btn('Check in garments',"checkInBooking('"+b.id+"')")):
        '<p class="muted">Check in on the scheduled day.</p>')+'<div id="checkin-'+b.id+'"></div>')).join('')||'<p class="muted">No confirmed visits.</p>'))+
    card('<h2>Intake capacity</h2>'+bkScheduleTable('G05',bkDay(1)));
}
function bkScheduleTable(store,day){
  return '<div class="scroll"><table><tr><th>Window</th><th>Intake units</th><th>Status</th></tr>'+
    bkSlots.map((s,i)=>{
      const c=bkIntake(store,day,i);
      return '<tr><td>'+esc(s)+'</td><td>'+c.used+' / '+c.limit+'</td><td>'+pill(c.used>=c.limit?'Full':'Available',c.used>=c.limit?'warn':'')+'</td></tr>';
    }).join('')+'</table></div>';
}
function bkCRMIds(){
  if(role==='hq')return Object.keys(state.booking.customers);
  if(role!=='owner')return [];
  return [...new Set(state.booking.holds.filter(b=>b.store==='G05'&&b.confirmed&&['Confirmed','Checked in','Replaced','Cancelled'].includes(b.status))
    .map(b=>b.customer))];
}
function customerCRM(){
  if(!online())return head('Customer records','Customer CRM','Connect to view authorised customer records.');
  const ids=bkCRMIds();
  return head(role==='hq'?'HQ customer service':'Store G05','Customer CRM','Service history and consent for authorised customers.')+
    card('<label>Customer record</label><select id="crmId" onchange="showCRMRecord()">'+
      ids.map(id=>'<option value="'+id+'">'+esc(state.booking.customers[id].name)+' · '+id+'</option>').join('')+
      '</select><div id="crmRecord"></div>')+
    card('<h2>Access rules</h2><p>Store owners see their store’s authorised customer relationships. A proposed destination receives no contact details until a transfer is accepted.</p>');
}
function showCRMRecord(){
  const id=$('crmId')?.value;if(!id||!bkCRMIds().includes(id))return;
  const c=state.booking.customers[id],rows=state.booking.holds.filter(b=>b.customer===id&&['Confirmed','Checked in'].includes(b.status)&&(role==='hq'||b.store==='G05'));
  const notes=(c.notes||[]).filter(n=>role==='hq'||n.store==='G05'||n.by==='Store G05');
  const history=(c.history||[]).filter(h=>role==='hq'||h.store==='G05');
  $('crmRecord').innerHTML='<div class="line"><h3>'+esc(c.name)+' · '+esc(id)+'</h3>'+
    '<p>'+esc(c.channel)+' · Marketing '+(c.marketing?'opted in':'off')+'</p>'+
    '<h3>Authorised bookings</h3>'+(rows.map(b=>'<p>'+esc(b.id+' · '+b.store+' · '+b.day+' · '+b.service)+'</p>').join('')||'<p class="muted">No active bookings.</p>')+
    '<h3>Order and complaint history</h3>'+(history.map(h=>'<p>'+esc(h.text)+' <small>'+esc(date(h.at))+'</small></p>').join('')||'<p class="muted">No linked history.</p>')+
    '<h3>Service notes</h3>'+(notes.map(n=>'<p>'+esc(n.text)+' <small>'+esc(date(n.at))+'</small></p>').join('')||'<p class="muted">No notes.</p>')+
    '<form class="form" onsubmit="bkAddNote(event)"><label>Service note</label><textarea id="crmNote" maxlength="200" required placeholder="Add a service preference or follow up"></textarea>'+
    '<div class="actions"><button class="primary">Save note</button></div></form></div>';
}
function bkAddNote(e){
  e.preventDefault();if(!permitted('owner','hq')||!online())return;
  const id=$('crmId').value;if(!bkCRMIds().includes(id))return;
  const text=$('crmNote').value.trim();if(!text)return;
  state.booking.customers[id].notes.push({at:now(),text,by:role==='owner'?'Store G05':'HQ',store:role==='owner'?'G05':''});
  bkEvent('Service note added',id,role==='owner'?'G05':'');changed('Service note saved.');
}
function capacityDesk(){
  if(!online())return head('HQ scheduling','Capacity & waitlist','Connect to manage live capacity.');
  const waits=state.booking.wait.slice().sort((a,b)=>a.created-b.created);
  return head('HQ scheduling','Capacity & waitlist','Manage intake and processing capacity. Changes can trigger consent based offers.')+
    card('<h2>Capacity schedule</h2><form class="form" onsubmit="bkSetCapacity(event)">'+
      '<label>Store</label><select id="capStore" onchange="showCapacityImpact()">'+bkStores.map(s=>'<option value="'+s.id+'">'+esc(s.id+' · '+s.name)+'</option>').join('')+'</select>'+
      '<label>Intake date</label><select id="capDay" onchange="showCapacityImpact()">'+Array.from({length:7},(_,i)=>'<option>'+bkDay(i+1)+'</option>').join('')+'</select>'+
      '<label>Window</label><select id="capSlot" onchange="showCapacityImpact()">'+bkSlots.map((s,i)=>'<option value="'+i+'">'+s+'</option>').join('')+'</select>'+
      '<div id="capacityImpact"></div><label>New intake limit</label><input id="capIntake" type="number" min="0" max="100" required>'+
      '<label>Processing limit on following day</label><input id="capProduction" type="number" min="0" max="200" required>'+
      '<div class="actions"><button class="primary">Save capacity</button></div></form>')+
    card('<h2>Waitlist and transfer queue</h2>'+(waits.map(w=>line('<div class="row"><b>'+esc(w.id)+' · '+esc(w.request.store)+'</b>'+pill(w.status)+'</div>'+
      '<small>'+esc(w.request.day+' · '+bkSlots[w.request.slot])+' · '+w.request.qty+' garments</small>'+
      '<p>'+(w.replaces?'Existing booking transfer':'New waitlist')+' · '+(w.request.nearby?'Nearby offers permitted':'Preferred store only')+'</p>')).join('')||
      '<p class="muted">No waitlist entries.</p>'))+
    card('<h2>Capacity review</h2>'+(state.booking.holds.filter(b=>b.status==='Confirmed'&&b.needsReview).map(b=>
      line('<b>'+esc(b.id+' · '+b.store)+'</b><p>Original booking retained pending customer agreement.</p>')).join('')||'<p class="muted">No bookings need review.</p>'));
}
function showCapacityImpact(){
  const store=$('capStore').value,day=$('capDay').value,slot=Number($('capSlot').value);
  const i=bkIntake(store,day,slot),p=bkProduction(store,bkAdd(day,1));
  $('capacityImpact').innerHTML=bkScheduleTable(store,day)+'<p>Processing '+esc(bkAdd(day,1))+' · '+p.used+' / '+p.limit+' units</p>';
  $('capIntake').value=i.limit;$('capProduction').value=p.limit;
}
function bkSetCapacity(e){
  e.preventDefault();if(!permitted('hq')||!online())return;
  const store=$('capStore').value,day=$('capDay').value,slot=Number($('capSlot').value),
    intake=Number($('capIntake').value),production=Number($('capProduction').value);
  state.booking.limits[bkKey(store,day,slot)]=intake;
  state.booking.productionLimits[store+'|'+bkAdd(day,1)]=production;
  bkEvent('Capacity updated',null,store);bkMarkAffected(store,day,slot);bookingSweep();changed('Capacity saved. Affected bookings were reviewed for eligible offers.');
}
function bkMarkAffected(store,day,slot){
  const prodDay=bkAdd(day,1),bk=state.booking;
  let overIntake=Math.max(0,bkIntake(store,day,slot).used-bkIntake(store,day,slot).limit);
  let overProduction=Math.max(0,bkProduction(store,prodDay).used-bkProduction(store,prodDay).limit);
  const affected=bk.holds.filter(b=>b.store===store&&bkActive(b)&&b.status!=='Checked in'&&
    ((b.day===day&&b.slot===slot)||(b.alloc||[]).some(a=>a.day===prodDay)))
    .sort((a,b)=>b.created-a.created);
  for(const b of affected){
    const intake=b.day===day&&b.slot===slot?b.units:0,production=(b.alloc||[]).filter(a=>a.day===prodDay).reduce((n,a)=>n+a.units,0);
    if((!overIntake||!intake)&&(!overProduction||!production))continue;
    if(['Held','Offered'].includes(b.status)){
      b.status='Cancelled';const w=bk.wait.find(x=>x.id===b.waitId);
      if(w&&w.status==='Offered'){w.status='Waiting';w.offerId=null;}
      bkEvent('Hold released after capacity change',b.customer,store);
    }else if(b.status==='Confirmed'){
      b.needsReview=true;
      const exists=bk.wait.some(w=>w.replaces===b.id&&['Waiting','Offered','Review needed'].includes(w.status));
      if(!exists&&b.nearby){
        const r={customer:b.customer,store:b.store,day:b.day,slot:b.slot,service:b.service,qty:b.qty,
          nearby:b.nearby,flex:b.flex,radius:b.radius,consent:b.consent};
        bk.wait.push({id:'WL-'+(++state.next),customer:b.customer,request:r,status:'Waiting',created:now(),attempted:[],replaces:b.id});
        bkEvent('Transfer review created',b.customer,store);
      }
    }
    overIntake=Math.max(0,overIntake-intake);overProduction=Math.max(0,overProduction-production);
  }
}
