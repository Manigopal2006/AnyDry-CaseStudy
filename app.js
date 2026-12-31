'use strict';
const $ = id => document.getElementById(id);
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money = n => '₹' + Number(n).toLocaleString('en-IN');
const now = () => Date.now() + clockOffset;
const date = n => new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}).format(n);
const uid = () => (globalThis.crypto && crypto.randomUUID ? crypto.randomUUID() : Date.now() + '-' + Math.random().toString(36).slice(2));
const catalog = [
  {sku:'HG-100',name:'Hangers · pack of 100',price:240,cost:180},
  {sku:'PB-100',name:'Polybags · pack of 100',price:180,cost:135},
  {sku:'TG-100',name:'Garment tags · pack of 100',price:95,cost:70},
  {sku:'SV-5',name:'Approved solvent · 5 L',price:1450,cost:1150}
];
const taskTypes = ['Opening readiness','Luxury stain treatment','Machine filter cleaning'];
const sla = {
  P1:{label:'Store stopped or critical quality risk',response:15,resolution:240,continuous:true},
  P2:{label:'Capacity reduced or recurring quality issue',response:240,resolution:540},
  P3:{label:'Individual complaint or normal breakdown',response:540,resolution:1620},
  P4:{label:'Routine question or request',response:1080,resolution:2700}
};
let role = 'owner', page = 'Today', simulatedOffline = false, clockOffset = 0;
let state, db, writeChain = Promise.resolve(), storageWarning = '', notice = '', selected = '', draftPhotos = [];
const online = () => navigator.onLine && !simulatedOffline;
const businessAdd = (start, minutes) => {
  let t = start, left = minutes;
  const offset = 330 * 60000, day = 86400000;
  while(left > 0){
    const local = new Date(t + offset), dayStart = Math.floor((t + offset)/day)*day-offset;
    const weekday = local.getUTCDay(), minute = local.getUTCHours()*60+local.getUTCMinutes();
    if(weekday === 0 || minute >= 1080){t=dayStart+day+540*60000;continue;}
    if(minute < 540){t=dayStart+540*60000;continue;}
    const available = (dayStart+1080*60000-t)/60000;
    const take = Math.min(left, available); t+=take*60000;left-=take;
  }
  return t;
};
function deadline(t,minutes){return sla[t.priority].continuous ? t.received+minutes*60000 : businessAdd(t.received,minutes);}
function score(m){
  if(m.garments < 30 || m.openingDays < 10 || m.skuDays < 10) return null;
  return Math.round((35*m.onTime/m.garments + 30*(1-Math.min(m.complaints/m.garments/0.1,1)) +
    20*m.openingDone/m.openingDays + 15*(1-Math.min(m.stockoutDays/m.skuDays/0.1,1)))*10)/10;
}
function sampleStores(week){
  let seed = 2166136261;
  for(const c of week) seed = Math.imul(seed ^ c.charCodeAt(0),16777619)>>>0;
  const ids = Array.from({length:1000},(_,i)=>i+1);
  for(let i=ids.length-1;i>0;i--){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const j=Math.floor(seed/4294967296*(i+1));[ids[i],ids[j]]=[ids[j],ids[i]];
  }
  return ids.slice(0,50);
}
function storeMetrics(id){
  if(id===5) return {garments:1000,onTime:900,complaints:20,openingDays:20,openingDone:19,skuDays:300,stockoutDays:3};
  const g=500+(id*37%900), late=15+(id*19%120), complaints=2+(id*11%65);
  return {garments:g,onTime:g-late,complaints,openingDays:20,openingDone:14+id%7,skuDays:300,stockoutDays:id*7%32};
}
function initial(){
  return {version:2,next:1041,demoOffset:0,ticketDraft:{},tasks:taskTypes.map((type,i)=>({id:'TASK-'+(101+i),type,
    reference:['Daily opening','Job JOB-2082','Machine WM-02'][i],status:'Open',photos:[],draftPhotos:[]})),
    tickets:[],orders:[],audits:{},services:[{id:'WM-02',name:'Washing machine',last:Date.now()-85*86400000,usage:940,threshold:1000,status:'Scheduled'}],
    finance:{breakEven:false,revenue:120000,operatingCosts:70000,investment:60000,eligibleBase:120000,
      overdue:0,invoice:'No invoice due',hold:false},usageReview:'Not reviewed',events:[]};
}
function openDB(){
  return new Promise((resolve,reject)=>{
    if(!globalThis.indexedDB){reject(new Error('IndexedDB unavailable'));return;}
    const request=indexedDB.open('anydry-store-desk',1);
    request.onupgradeneeded=()=>request.result.createObjectStore('workspace');
    request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
  });
}
function readState(){
  return new Promise((resolve,reject)=>{
    const r=db.transaction('workspace','readonly').objectStore('workspace').get('demo');
    r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);
  });
}
function save(){
  const snapshot=structuredClone(state);
  writeChain=writeChain.then(()=>new Promise((resolve,reject)=>{
    if(!db){reject(new Error('Storage unavailable'));return;}
    const tx=db.transaction('workspace','readwrite');tx.objectStore('workspace').put(snapshot,'demo');
    tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);
  })).catch(()=>{storageWarning='Local storage is unavailable. Keep this page open until changes are synced.';});
}
function log(action){state.events.unshift({at:now(),action});state.events=state.events.slice(0,100);}
function changed(message){notice=message;save();render();}
function permitted(...roles){return roles.includes(role);}
function go(p){if(!rolePages[role].includes(p))return;page=p;selected='';notice='';draftPhotos=[];render();}
function switchRole(r){role=r;go(r==='hq'?'Control desk':r==='customer'?'Book a visit':'Today');}
function toggleNetwork(){simulatedOffline=!simulatedOffline;if(online())sync();else render();}
function sync(){
  if(!online())return;
  let count=0;
  for(const t of state.tasks) if(t.status==='Pending sync'){
    if(t.photos.length>=2 && t.photos.length<=3){t.status='Complete';t.received=now();count++;log('Task receipt '+t.id);}
    else {t.status='Needs review';}
  }
  for(const t of state.tickets) if(t.status==='Pending sync'){
    t.status='New';t.received=now();count++;log('Request received '+t.id);
  }
  if(count){notice=count+' queued item(s) synced. Server receipts recorded.';save();}
  render();
}
function evaluate(){
  let changed=false;
  for(const t of state.tickets){
    if(t.status==='Resolved'&&t.resolvedAt){
      if(now()>=businessAdd(t.resolvedAt,1080)){
        t.status='Closed';t.closedAt=now();log('Closed after confirmation window '+t.id);changed=true;
      }else if(now()>=businessAdd(t.resolvedAt,540)&&!t.confirmationReminder){
        t.confirmationReminder=true;log('Confirmation reminder '+t.id);changed=true;
      }
      continue;
    }
    if(!t.received || t.status==='Closed')continue;
    const policy=sla[t.priority], halfway=deadline(t,policy.response/2);
    if(!t.firstTouch && now()>=halfway && !t.escalated){
      t.escalated=true;t.escalatedAt=now();log('Regional manager alerted for '+t.id);changed=true;
    }
    if(now()>=deadline(t,policy.response) && !t.responseBreach && !t.firstTouch){
      t.responseBreach=true;log('Response breach '+t.id);changed=true;
    }
    if(now()>=deadline(t,policy.resolution/2) && !t.resolutionEscalated){
      t.resolutionEscalated=true;log('Resolution review '+t.id);changed=true;
    }
    if(now()>=deadline(t,policy.resolution) && !t.resolutionBreach){
      t.resolutionBreach=true;log('Resolution breach '+t.id);changed=true;
    }
    if(t.nextUpdate && now()>=t.nextUpdate && !t.updateOverdue){
      t.updateOverdue=true;log('Next update overdue, regional manager alerted for '+t.id);changed=true;
    }
  }
  if(changed)save();
}
function head(k,t,d){return '<div class="eyebrow">'+esc(k)+'</div><h1>'+esc(t)+'</h1><div class="muted">'+esc(d)+'</div>';}
function card(s){return '<section class="card">'+s+'</section>';}
function pill(s,kind=''){return '<span class="pill '+kind+'">'+esc(s)+'</span>';}
function btn(label,action,primary=false){return '<button '+(primary?'class="primary" ':'')+'onclick="'+action+'">'+esc(label)+'</button>';}
function navButton(p){return btn(p,"go('"+p+"')");}
function metric(label,value,sub){return '<div class="card"><small>'+esc(label)+'</small><div class="metric">'+esc(value)+'</div><small>'+esc(sub)+'</small></div>';}
const grid = s => '<div class="grid">'+s+'</div>';
const actions = s => '<div class="actions">'+s+'</div>';
const line = s => '<div class="line">'+s+'</div>';
const rolePages={owner:['Today','Sales & royalty','Tasks','Supplies','Requests','App help','Scorecard','Maintenance','Bookings','Garment tracking','Customer CRM','Library'],
  staff:['Today','Tasks','Requests','App help'],hq:['Control desk','Quality audit','Store reviews','Procurement','Accounts','Maintenance','Capacity & waitlist','Garment tracking','Customer CRM'],
  customer:['Book a visit','My bookings','App help']};
function render(){
  if(!state)return;
  evaluate();
  $('switch').innerHTML=[['owner','Owner'],['staff','Store staff'],['hq','HQ team'],['customer','Customer']].map(([r,l])=>
    '<button class="'+(role===r?'active':'')+'" onclick="switchRole(\''+r+'\')">'+l+'</button>').join('');
  const pending=state.tasks.filter(t=>t.status==='Pending sync').length+state.tickets.filter(t=>t.status==='Pending sync').length;
  $('connection').textContent=(online()?'Online':'Offline')+' · '+pending+' item(s) waiting to sync';
  $('network').textContent=simulatedOffline?'Reconnect demo':'Simulate offline';
  $('nav').innerHTML=rolePages[role].map(p=>'<button class="'+(page===p?'active':'')+'" onclick="go(\''+p+'\')">'+esc(p)+'</button>').join('');
  let h=notice?'<div class="notice" role="status">'+esc(notice)+'</div>':'';
  if(storageWarning)h+='<div class="notice">'+esc(storageWarning)+'</div>';
  if(page==='Today')h+=today();
  if(page==='Sales & royalty')h+=sales();
  if(page==='Tasks')h+=tasks();
  if(page==='Supplies')h+=supplies();
  if(page==='Requests')h+=requests();
  if(page==='Scorecard')h+=scorecard();
  if(page==='Maintenance')h+=maintenance();
  if(page==='Library')h+=library();
  if(page==='Control desk')h+=control();
  if(page==='Quality audit')h+=audits();
  if(page==='Store reviews')h+=storeReviews();
  if(page==='Procurement')h+=procurement();
  if(page==='Accounts')h+=accounts();
  if(page==='App help')h+=clientHelp();
  if(page==='Book a visit')h+=bookingForm();
  if(page==='My bookings')h+=myBookings();
  if(page==='Bookings')h+=storeBookings();
  if(page==='Customer CRM')h+=customerCRM();
  if(page==='Capacity & waitlist')h+=capacityDesk();
  if(page==='Garment tracking')h+=garmentDesk();
  $('main').innerHTML=h;
  if(page==='Requests')restoreTicketDraft();
  if(page==='Tasks')restorePhotoDrafts();
  if(page==='Quality audit')showAudit();
  if(page==='Store reviews')showStoreReview();
  if(page==='Book a visit')updateBookingPreview();
  if(page==='Customer CRM')showCRMRecord();
  if(page==='Capacity & waitlist')showCapacityImpact();
}
function today(){
  const open=state.tasks.filter(t=>t.status!=='Complete').length;
  if(role==='staff')return head('Store G05','Today at the store','Capture task evidence and report issues.')+
    grid(metric('Tasks open',open,'Includes items waiting for sync')+metric('Requests',state.tickets.filter(t=>t.status!=='Closed').length,'Store G05'))+
    card('<h2>Store actions</h2>'+actions(navButton('Tasks')+navButton('Requests')));
  return head('Gurugram · Store G05','Good morning, Manish','Your store at a glance. Sales and accounts data are illustrative.')+
    grid(metric('Yesterday’s net sales',online()?money(18400):'Offline',online()?'Synced 06:10':'Connect to view')+
    metric('Monthly royalty',online()?money(royalty()):'Offline',!online()?'Connect to view':state.finance.breakEven?'Provisional · threshold reached':'Provisional · below break-even')+
    metric('Tasks to complete',open,'Photo evidence required'))+
    (online()&&(state.finance.legacyReview||state.finance.breakEven||financeSnapshot().ratio>=state.finance.warningRatio)?
      card('<h2>Investment alert</h2><p>'+esc(state.finance.legacyReview?'Reconciliation required':state.finance.breakEven?'Royalty rule activated.':'Investment recovery is approaching the threshold.')+'</p>'+actions(navButton('Sales & royalty'))):'')+
    card('<h2>Store actions</h2>'+actions(navButton('Tasks')+navButton('Supplies')+navButton('Requests')+navButton('Scorecard')));
}
function sales(){
  if(!online())return head('Store G05','Sales & royalty','Connect to view financial information.');
  return head('Store G05','Sales & royalty','Source is order management and accounts. Last sync 06:10.')+
    grid(metric('29 Dec net sales',money(18400),'Gross '+money(19200)+' less refunds '+money(800))+
    metric('Monthly royalty',money(royalty()),state.finance.breakEven?'Provisional · threshold reached':'Provisional · threshold not reached'))+
    financeProgress()+
    card('<h2>Statement</h2><p>Eligible sales this month '+money(state.finance.eligibleBase)+' × '+Math.round(state.finance.rate*100)+'% contract rate. Accounts confirms the final statement.</p>'+
    actions(btn('Dispute a figure',"go('Requests')")));
}
function tasks(){
  const rows=state.tasks.map(t=>{
    const photos=t.photos.map(p=>'<div><img src="'+esc(p.url)+'" alt="Task evidence"><small>'+esc(date(p.at))+'</small></div>').join('');
    return line('<div class="row"><h3>'+esc(t.type)+'</h3>'+pill(t.status,t.status==='Pending sync'?'warn':'')+'</div>'+
      '<small>'+esc(t.id)+' · '+esc(t.reference||'Assigned task')+' · '+t.photos.length+' photo(s)</small><div class="photos">'+photos+'</div>'+
      (t.status==='Open'||t.status==='Needs review'?
      '<form class="form" onsubmit="submitTask(event,\''+t.id+'\')"><label for="photo-'+t.id+'">Add 2–3 photos</label>'+
      '<input id="photo-'+t.id+'" type="file" accept="image/*" capture="environment" multiple onchange="previewPhotos(this,\''+t.id+'\')">'+
      '<div id="preview-'+t.id+'" class="photos"></div><label class="check"><input type="checkbox" required> I completed the approved task procedure</label>'+
      '<div class="actions"><button class="primary">Submit evidence</button></div></form>':'')+
      (t.received?'<small> · Receipt '+esc(date(t.received))+'</small>':''));
  }).join('');
  return head('Quality tasks','Tasks & photos','Evidence is checked on sync. Avoid faces, names and garment labels.')+
    card('<h2>Assigned tasks</h2>'+rows);
}
let pendingPhotos = {};
async function previewPhotos(input,id){
  const files=Array.from(input.files);
  const task=state.tasks.find(t=>t.id===id),previous=task.draftPhotos||[];
  if(!files.length)return;
  if(files.length+previous.length>3){notice='Remove the draft photos before adding more than three.';input.value='';return;}
  input.disabled=true;
  try{
    const photos=await Promise.all(files.map(readPhoto));
    task.draftPhotos=previous.concat(photos);pendingPhotos[id]=task.draftPhotos;save();showPhotoDraft(id);
  }catch(e){$('preview-'+id).textContent='Could not read the image. Choose another file.';}
  finally{input.disabled=false;input.value='';}
}
function readPhoto(file){
  return new Promise((resolve,reject)=>{
    const image=new Image(), url=URL.createObjectURL(file), captured=now();
    image.onload=()=>{
      const scale=Math.min(1,1000/Math.max(image.width,image.height));
      const c=document.createElement('canvas');c.width=Math.round(image.width*scale);c.height=Math.round(image.height*scale);
      c.getContext('2d').drawImage(image,0,0,c.width,c.height);URL.revokeObjectURL(url);
      resolve({url:c.toDataURL('image/jpeg',0.72),at:captured});
    };
    image.onerror=()=>{URL.revokeObjectURL(url);reject(new Error('Invalid image'));};image.src=url;
  });
}
function submitTask(e,id){
  e.preventDefault();if(!permitted('owner','staff'))return;
  const t=state.tasks.find(x=>x.id===id),photos=pendingPhotos[id]||t?.draftPhotos||[];
  if(!t||!['Open','Needs review'].includes(t.status))return;
  if(photos.length<2||photos.length>3){$('preview-'+id).textContent='Add two or three photos before submitting.';return;}
  if(new Set(photos.map(p=>p.url)).size!==photos.length){$('preview-'+id).textContent='Use distinct photos for each view. Clear the draft and capture again.';return;}
  t.photos=photos;t.draftPhotos=[];t.status='Pending sync';t.clientId=uid();delete pendingPhotos[id];
  log('Evidence captured '+id);changed('Evidence saved locally. '+(online()?'Syncing for validation.':'Waiting for connectivity.'));
  if(online())sync();
}
function supplies(){
  if(!online())return head('Supply desk','Central catalog','Connect to approve an order.');
  const hold=state.finance.hold,exception=state.finance.exceptionUntil>now();
  return head('Store G05','Central catalog','Core consumables use approved SKUs and prices.')+
    (hold?card(pill('Order hold','red')+'<p>'+(exception?'One essential solvent pack is approved until '+date(state.finance.exceptionUntil)+'.':'Accounts has placed a reviewed hold. Request an essential supply exception.')+'</p>'+
      btn('Request exception',"go('Requests')")):'')+
    card('<h2>Approve an order</h2><form class="form" onsubmit="placeOrder(event)"><label>Approved item</label><select id="sku">'+
      catalog.map(x=>'<option value="'+x.sku+'">'+esc(x.name)+' · '+money(x.price)+'</option>').join('')+
      '</select><label>Number of packs</label><input id="quantity" type="number" min="1" max="50" value="2" required>'+
      '<label class="check"><input type="checkbox" required> I approve this purchase for G05</label>'+
      '<div class="actions"><button class="primary" '+(hold&&!exception?'disabled':'')+'>Approve and submit</button></div></form>')+
    card('<h2>Order history</h2>'+(state.orders.length?state.orders.map(o=>line('<b>'+esc(o.id)+' · '+esc(o.item)+'</b><div>'+o.qty+' packs · '+money(o.total)+' · '+esc(o.status)+'</div>')).join(''):'<p class="muted">No orders yet.</p>'));
}
function placeOrder(e){
  e.preventDefault();if(!permitted('owner')||!online())return;
  const item=catalog.find(x=>x.sku===$('sku').value),qty=Number($('quantity').value);
  if(!item||!Number.isInteger(qty)||qty<1||qty>50)return;
  if(state.finance.hold&&!(state.finance.exceptionUntil>now()&&item.sku==='SV-5'&&qty===1)){
    changed('Hold applies. Only one approved essential solvent pack can be ordered.');return;
  }
  if(state.finance.hold)state.finance.exceptionUntil=0;
  const id='PO-'+(++state.next);state.orders.unshift({id,item:item.name,sku:item.sku,qty,total:qty*item.price,status:'Pending confirmation',clientId:uid()});
  log('Owner approved '+id);changed('Order '+id+' submitted for stock confirmation.');
}
function requests(){
  const rows=state.tickets.filter(t=>(t.store||'G05')==='G05').map(t=>line('<div class="row"><b>'+esc(t.id)+' · '+esc(t.category)+'</b>'+pill(t.status,t.status==='Pending sync'?'warn':'')+'</div>'+
    '<small>'+esc(t.priority)+' · '+esc(t.detail)+'</small><p>'+esc(t.update||'Awaiting assignment')+'</p>'+
    (t.status==='Resolved'&&role==='owner'?btn('Confirm and close',"closeTicket('"+t.id+"')"):'')+
    ticketFollowupActions(t) )).join('');
  return head('Support desk','Requests','Capture a ticket offline. The response clock starts when HQ receives it.')+
    card('<h2>Report an issue</h2><form class="form" onsubmit="submitTicket(event)"><label>Category</label><select id="category" onchange="toggleMachine()"><option>Machine breakdown</option><option>Customer complaint</option><option>Supply exception</option><option>Finance query</option><option>Routine request</option></select>'+
    '<label id="machineLabel">Machine ID</label><input id="machine" required placeholder="WM-02">'+
    '<label>Impact</label><select id="impact"><option>Store stopped</option><option>Capacity reduced</option><option>Individual issue</option><option>Routine</option></select>'+
    '<label>Details</label><textarea id="detail" required placeholder="Describe the issue and its impact"></textarea>'+
    '<div class="actions"><button class="primary">Submit request</button></div></form>')+
    card('<h2>Store requests</h2>'+(rows||'<p class="muted">No requests yet.</p>'));
}
function toggleMachine(){
  const required=$('category').value==='Machine breakdown';
  $('machine').required=required;$('machine').disabled=!required;$('machineLabel').style.display=required?'block':'none';
  $('machine').style.display=required?'block':'none';
}
function submitTicket(e){
  e.preventDefault();if(!permitted('owner','staff'))return;
  const category=$('category').value,impact=$('impact').value;
  const priority=impact==='Store stopped'?'P1':impact==='Capacity reduced'?'P2':impact==='Individual issue'?'P3':'P4';
  const id='REQ-'+(++state.next);
  state.tickets.unshift({id,store:'G05',category,priority,detail:($('machine').disabled?'':$('machine').value.trim()+' · ')+$('detail').value.trim(),
    status:'Pending sync',clientId:uid(),captured:now(),update:'Saved locally'});
  state.ticketDrafts=state.ticketDrafts||{};state.ticketDrafts[role]={};log('Request captured '+id);changed('Request '+id+' saved locally.');if(online())sync();
}
function closeTicket(id){
  if(!permitted('owner')||!online())return;
  const t=state.tickets.find(x=>x.id===id&&x.store==='G05');if(t&&t.status==='Resolved'){t.status='Closed';t.closedAt=now();log('Store confirmed '+id);changed('Request closed.');}
}
function ticketFollowupActions(t){
  if(!['Resolved','Closed'].includes(t.status))return '';
  if(t.followupId)return '<small>Follow-up '+esc(t.followupId)+'</small>';
  return canFollowup(t)?actions(btn('Reopen as linked request',"reopenTicket('"+t.id+"')")):'';
}
function canFollowup(t){
  const access=(role==='owner'&&t.store==='G05')||(role==='customer'&&t.customer===bkCustomer);
  return access&&!!t.resolvedAt&&now()-t.resolvedAt<=7*86400000&&!t.followupId;
}
function reopenTicket(id){
  if(!online())return;
  const t=state.tickets.find(x=>x.id===id);if(!t||!canFollowup(t))return;
  const next='REQ-'+(++state.next);
  state.tickets.unshift({id:next,parentId:id,store:t.store,customer:t.customer,category:t.category,priority:t.priority,
    detail:'Issue persists after '+id+' · '+t.detail,status:'New',received:now(),captured:now(),clientId:uid(),
    diagnostic:t.diagnostic,update:'Linked follow-up received'});
  t.followupId=next;log('Follow-up '+next+' for '+id);changed('Linked follow-up '+next+' created.');
}
function weekKey(){
  const offset=330*60000,day=86400000,t=now()+offset,d=new Date(t);
  const start=Math.floor(t/day)*day-((d.getUTCDay()+6)%7)*day;
  return new Date(start).toISOString().slice(0,10);
}
function rankedStores(){
  return Array.from({length:1000},(_,i)=>({id:i+1,score:score(storeMetrics(i+1))}))
    .filter(x=>x.score!==null).sort((a,b)=>a.score-b.score||a.id-b.id);
}
function storeCode(id){return 'G'+String(id).padStart(2,'0');}
function monthKey(){return new Date(now()+330*60000).toISOString().slice(0,7);}
function storeReviews(){
  const flagged=rankedStores().slice(0,100),saved=state.storeReviews||{};
  return head('HQ quality','Monthly store reviews','The lowest scoring tenth of comparable stores needs regional review.')+
    grid(metric('Flagged stores',flagged.length,'100 of 1,000 comparable stores')+
      metric('Review plans',flagged.filter(x=>saved[monthKey()+'-'+x.id]).length,'Current month'))+
    card('<h2>Assign a review</h2><form class="form" onsubmit="saveStoreReview(event)"><label>Flagged store</label>'+
      '<select id="reviewStore" onchange="showStoreReview()">'+flagged.map(x=>'<option value="'+x.id+'">'+storeCode(x.id)+' · '+x.score+'/100</option>').join('')+
      '</select><div id="reviewContext"></div><label>Action</label><select id="reviewAction"><option>Regional visit</option><option>Retraining</option><option>Review data quality</option></select>'+
      '<label>Due date</label><input id="reviewDue" type="date" required><label>Reason</label><textarea id="reviewReason" required></textarea>'+
      '<div class="actions"><button class="primary">Assign to regional manager</button></div></form>');
}
function showStoreReview(){
  const id=Number($('reviewStore').value),m=storeMetrics(id),prior=state.storeReviews?.[monthKey()+'-'+id];
  $('reviewContext').innerHTML='<p class="muted">On time '+(100*m.onTime/m.garments).toFixed(1)+'% · complaints '+
    (100*m.complaints/m.garments).toFixed(1)+'% · opening '+(100*m.openingDone/m.openingDays).toFixed(1)+'%</p>'+
    (prior?'<p>'+pill(prior.action)+' Due '+esc(prior.due)+'</p>':'');
}
function saveStoreReview(e){
  e.preventDefault();if(!permitted('hq'))return;
  const id=Number($('reviewStore').value);if(!rankedStores().slice(0,100).some(x=>x.id===id))return;
  state.storeReviews=state.storeReviews||{};state.storeReviews[monthKey()+'-'+id]={action:$('reviewAction').value,
    due:$('reviewDue').value,reason:$('reviewReason').value.trim(),owner:'Regional manager'};
  log('Review assigned '+storeCode(id));changed('Regional review plan saved.');
}
function scorecard(){
  const m=storeMetrics(5),s=score(m),rank=rankedStores(),pos=rank.findIndex(x=>x.id===5)+1;
  const rows=[['On time returns',m.onTime/m.garments,35],['Complaint or rewash',m.complaints/m.garments,30],
    ['Opening completion',m.openingDone/m.openingDays,20],['Stockout SKU days',m.stockoutDays/m.skuDays,15]];
  return head('Monthly quality','Store scorecard','Illustrative monthly data for G05. Lower complaint and stockout rates earn more points.')+
    grid(metric('Store score',s===null?'Provisional':s+'/100','Monthly review')+metric('Regional review',pos<=100?'Flagged':'Standard','Rank '+pos+' of '+rank.length+' comparable stores'))+
    card('<h2>Score breakdown</h2>'+rows.map(([label,rate,weight],i)=>{
      const pts=i===1||i===3?weight*(1-Math.min(rate/0.1,1)):weight*rate;
      return line('<div class="row"><b>'+label+'</b><span>'+(rate*100).toFixed(1)+'% · '+pts.toFixed(1)+'/'+weight+'</span></div>'+
        '<div class="barline"><span style="width:'+Math.max(0,pts/weight*100)+'%"></span></div>');
    }).join('')+'<p class="muted">At least 30 garments, 10 opening days and 10 monitored SKU days are required. Regional review checks context and data quality.</p>');
}
function audits(){
  const week=weekKey(),sample=sampleStores(week),done=sample.filter(id=>state.audits[week+'-'+id]).length;
  const options=sample.map(id=>'<option value="'+id+'">'+storeCode(id)+(state.audits[week+'-'+id]?' · reviewed':'')+'</option>').join('');
  const actual=state.tasks.filter(t=>t.status==='Complete');
  return head('HQ quality','Weekly audit','Week of '+week+' · 50 randomly selected stores from 1,000 active stores.')+
    grid(metric('Sample size','50 / 1,000','One task per selected store')+metric('Reviewed',done+'/50','Random sample only'))+
    card('<h2>Review evidence</h2><form class="form" onsubmit="reviewAudit(event)"><label>Sampled store</label><select id="auditStore" onchange="showAudit()">'+options+'</select>'+
      '<div id="auditEvidence"></div><label>Finding</label><select id="finding"><option>Accept</option><option>Request fresh evidence</option></select>'+
      '<label>Review note</label><textarea id="auditNote" required placeholder="Record what you checked"></textarea>'+
      '<div class="actions"><button class="primary">Save audit</button></div></form>')+
    card('<h2>Targeted follow up</h2><p>Risk alerts and rejected evidence are reviewed separately from the random sample.</p>'+
      (actual.length?actual.map(t=>line('<b>'+esc(t.id)+' · '+esc(t.type)+'</b> '+pill('Evidence received')+
        '<div class="photos">'+t.photos.map(p=>'<div><img src="'+esc(p.url)+'" alt="Submitted evidence"><small>'+esc(date(p.at))+'</small></div>').join('')+'</div>'+
        actions(btn('Request fresh evidence','rejectTaskIndex('+state.tasks.indexOf(t)+')')))).join(''):'<p class="muted">No G05 evidence has been submitted yet.</p>'));
}
function showAudit(){
  const id=Number($('auditStore').value),week=weekKey();
  const prior=state.audits[week+'-'+id],task=id===5?state.tasks.find(t=>t.status==='Complete'):null;
  const evidence=task?task.photos.map(p=>'<div><img src="'+esc(p.url)+'" alt="Submitted evidence"><small>'+esc(date(p.at))+'</small></div>').join(''):
    '<div class="sample">Sample opening photo 1</div><div class="sample">Sample opening photo 2</div>';
  $('auditEvidence').innerHTML='<div class="photos">'+evidence+'</div>'+
    '<small>'+(task?esc(task.type)+' · received '+esc(date(task.received)):'Fictional evidence for '+storeCode(id))+'</small>'+
    (prior?'<p>'+pill(prior.finding)+' '+esc(prior.note)+'</p>':'');
}
function reviewAudit(e){
  e.preventDefault();if(!permitted('hq'))return;
  const id=Number($('auditStore').value),key=weekKey()+'-'+id;
  if(!sampleStores(weekKey()).includes(id))return;
  state.audits[key]={finding:$('finding').value,note:$('auditNote').value.trim(),at:now()};
  if(id===5&&$('finding').value==='Request fresh evidence'){
    const t=state.tasks.find(x=>x.status==='Complete');if(t)t.status='Needs review';
  }
  log('Audit reviewed '+storeCode(id));changed('Audit finding saved.');
  if($('auditStore'))showAudit();
}
function rejectTask(id){
  if(!permitted('hq'))return;
  const t=state.tasks.find(x=>x.id===id);
  if(t&&t.status==='Complete'){t.status='Needs review';log('Evidence rejected '+id);changed('Store must submit fresh evidence.');}
}
function rejectTaskIndex(i){if(state.tasks[i])rejectTask(state.tasks[i].id);}
function usageExample(){
  return '<p>Estimated use = opening stock + receipts + transfers in − closing stock − transfers out − waste.</p>'+
    '<div class="scroll"><table><tr><th>Measure</th><th>Polybag units</th></tr><tr><td>Garments processed</td><td>1,000</td></tr>'+
    '<tr><td>Opening + received</td><td>600 + 400</td></tr><tr><td>Closing / waste / transfers</td><td>0 / 0 / 0</td></tr>'+
    '<tr><td>Estimated use / expected</td><td>1,000 / 1,000</td></tr></table></div>';
}
function procurement(){
  return head('HQ supply desk','Procurement & usage','Approved catalog and stock reconciliation for G05.')+
    card('<h2>Core catalog</h2>'+catalog.map(x=>line('<div class="row"><b>'+esc(x.name)+'</b>'+pill(x.sku)+'</div><small>'+money(x.price)+' per pack · landed '+money(x.cost)+' · gross margin '+((x.price-x.cost)/x.price*100).toFixed(1)+'%</small>')).join(''))+
    card('<h2>Usage check</h2>'+usageExample()+
      '<p class="muted">An order of 400 alone does not indicate leakage. Review variance above 20% for two periods after reconciling stock and service mix.</p>'+
      '<form onsubmit="checkUsage(event)"><label>Period</label><select id="period"><option value="A">Period A</option><option value="B">Period B</option></select>'+
      '<label>Closing stock</label><input id="closing" type="number" min="0" max="2000" value="0" required>'+
      '<div class="actions"><button class="primary">Calculate variance</button></div></form>'+
      '<p>'+pill(state.usageReview,state.usageReview==='Review required'?'warn':'')+'</p>')+
    card('<h2>Supply orders</h2>'+(state.orders.length?state.orders.map(o=>line('<b>'+esc(o.id)+' · '+esc(o.item)+'</b>'+
      '<p>'+o.qty+' packs · '+money(o.total)+' · '+esc(o.status)+'</p>'+
      (o.status==='Pending confirmation'?btn('Confirm stock',"confirmOrder('"+o.id+"')"):'') )).join(''):'<p class="muted">No orders yet.</p>'));
}
function checkUsage(e){
  e.preventDefault();if(!permitted('hq'))return;
  const closing=Number($('closing').value),used=1000-closing,variance=(used-1000)/1000*100;
  if(used<0){changed('Stock count exceeds available stock. Reconcile receipts and transfers.');return;}
  state.usagePeriods=state.usagePeriods||{};state.usagePeriods[$('period').value]=variance;
  const values=Object.values(state.usagePeriods),high=values.filter(v=>Math.abs(v)>20).length;
  state.usageReview=high>=2?'Review required':high===1?'Watch · one period':'Within threshold';
  log('Usage checked');changed('Estimated use '+used+' units. Variance '+variance.toFixed(1)+'%. '+state.usageReview+'.');
}
function confirmOrder(id){
  if(!permitted('hq'))return;
  const o=state.orders.find(x=>x.id===id);if(o&&o.status==='Pending confirmation'){o.status='Confirmed';log('Stock confirmed '+id);changed('Order confirmed.');}
}
function accounts(){
  if(!online())return head('HQ accounts','Royalty & receivables','Connect to view financial information.');
  const f=state.finance;
  return head('HQ accounts','Royalty & receivables','Accounts reviews the contract rule and tax treatment before issuing an invoice.')+
    financeProgress()+
    card('<h2>Monthly royalty</h2><p>Eligible sales '+money(f.eligibleBase)+' · rate '+Math.round(f.rate*100)+'%</p>'+
      '<div class="metric">'+money(royalty())+'</div><p>Invoice status '+pill(f.invoice)+'</p>'+
      (f.legacyReview?'<p>Reconcile the imported baseline before issuing.</p>':'')+
      (f.invoice==='Draft for tax review'?actions(f.closedPeriods[f.period]?
        btn('Confirm tax review and issue sample','issueInvoice()',true):btn('Close sample month','closeFinancePeriod()',true)):'')+
      (!f.legacyReview?f.pendingAdjustments.map(a=>'<p>'+esc(a.period)+' adjustment '+money(a.amount)+' requires review.</p>'+
        actions(btn('Approve sample adjustment',"approveFinanceAdjustment('"+a.period+"')",true))).join(''):'')+
      Object.entries(f.invoices).map(([period,i])=>line('<b>'+esc(i.id)+' · '+esc(period)+'</b><p>Original '+money(i.amount)+
        ' · accounted '+money(i.accounted)+'</p>'+i.adjustments.map(a=>'<small>'+esc(a.id)+' · '+money(a.amount)+'</small>').join('<br>'))).join(''))+
    financeLedger()+
    card('<h2>Overdue policy</h2><form class="form" onsubmit="setOverdue(event)"><label>Days overdue</label>'+
      '<input id="days" type="number" min="0" max="365" value="'+f.overdue+'" required>'+
      '<div class="actions"><button class="primary">Evaluate policy</button></div></form>'+
      '<p>'+pill(f.hold?'Reviewed order hold':'No order hold',f.hold?'red':'')+'</p>'+
      '<p>'+(f.overdue>=7?'Reminder due at day 7.':'Reminder begins at day 7.')+' '+(f.overdue>=30?'Hold review required.':'Hold review begins at day 30.')+'</p>'+
      (f.overdue>=30&&!f.hold?btn('Approve hold after notice','approveHold()',true):'')+
      (f.hold?actions(btn('Release after payment','releaseHold()')+btn('Approve essential supply exception','essentialException()')):'')+
      (f.exceptionUntil>now()?'<p>'+pill('One essential order exception approved','warn')+'</p>':''));
}
function setOverdue(e){e.preventDefault();if(!permitted('hq'))return;state.finance.overdue=Number($('days').value);
  if(state.finance.overdue>=7&&!state.finance.reminded){state.finance.reminded=true;log('Day 7 reminder queued');}
  if(state.finance.overdue<7)state.finance.reminded=false;
  if(state.finance.overdue<30){state.finance.hold=false;state.finance.exceptionUntil=0;}log('Overdue policy evaluated');changed('Policy evaluated.');}
function approveHold(){if(!permitted('hq')||state.finance.overdue<30)return;state.finance.hold=true;log('Reviewed hold approved');changed('Hold recorded after notice and review.');}
function releaseHold(){if(!permitted('hq'))return;state.finance.hold=false;state.finance.overdue=0;state.finance.exceptionUntil=0;state.finance.reminded=false;log('Payment reconciled');changed('Payment reconciled and hold released.');}
function essentialException(){if(!permitted('hq')||!state.finance.hold)return;state.finance.exceptionUntil=now()+86400000;log('Essential exception approved');changed('One essential solvent pack approved for 24 hours.');}
function control(){
  const rows=state.tickets.filter(t=>t.status!=='Pending sync').slice().sort((a,b)=>a.priority.localeCompare(b.priority)||a.received-b.received);
  const open=rows.filter(t=>!['Closed','Resolved'].includes(t.status));
  return head('HQ operations','Control desk','Prioritise by impact and the time remaining to the next service target.')+
    grid(metric('Open requests',open.length,'All received requests')+
    metric('Regional alerts',open.filter(t=>t.escalated).length,'Untouched at half response window')+
    metric('Response breaches',open.filter(t=>t.responseBreach).length,'Human acknowledgement'))+
    card('<div class="row"><h2>Request queue</h2>'+btn('Advance demo clock 8 min','advanceClock()')+'</div>'+
      (rows.length?rows.map(t=>line('<div class="row"><b>'+esc(t.id)+' · '+esc(t.category)+'</b>'+pill(t.priority,t.priority==='P1'?'red':'warn')+'</div>'+
      '<p>'+esc(t.detail)+'</p><small>'+esc(t.store||'G05')+' · '+esc(t.status)+' · Response due '+esc(date(deadline(t,sla[t.priority].response)))+'</small>'+
      (t.escalated?'<p>'+pill('Regional manager alerted','red')+'</p>':'')+
      (t.resolutionEscalated?'<p>'+pill(t.resolutionBreach?'Resolution overdue':'Resolution review due','warn')+'</p>':'')+
      (t.updateOverdue?'<p>'+pill('Next update overdue','red')+'</p>':'')+
      (!['Closed','Resolved'].includes(t.status)?actions(btn('Acknowledge and update',"selectTicket('"+t.id+"')")):'')
      )).join(''):'<p class="muted">Submit a request from the store view to see it here.</p>'))+
    (selected?ticketEditor():'')+
    card('<h2>Activity log</h2>'+(state.events.slice(0,8).map(e=>line('<small>'+esc(date(e.at))+'</small><div>'+esc(e.action)+'</div>')).join('')||'<p class="muted">No activity yet.</p>'));
}
function selectTicket(id){if(!permitted('hq'))return;selected=id;notice='';render();$('editor')?.scrollIntoView({behavior:'smooth'});}
function ticketEditor(){
  const t=state.tickets.find(x=>x.id===selected);if(!t)return '';
  const desk=t.assignee||(t.category==='Portal error'?'Application support':t.category==='Finance query'?'Finance desk':
    t.category==='Supply exception'?'Supply desk':'Equipment support');
  return '<section class="card form" id="editor"><h2>'+esc(t.id)+' · Update request</h2>'+
    clientTicketDetails(t)+
    '<form onsubmit="updateTicket(event,\''+t.id+'\')"><label>Assigned desk</label><select id="assignee">'+
      ['Equipment support','Regional operations','Finance desk','Supply desk','Application support'].map(x=>'<option '+(x===desk?'selected':'')+'>'+x+'</option>').join('')+'</select>'+
    '<label>Priority</label><select id="ticketPriority" onchange="togglePriorityReason(\''+t.id+'\')">'+
      Object.keys(sla).map(p=>'<option '+(p===t.priority?'selected':'')+'>'+p+'</option>').join('')+'</select>'+
    '<div id="priorityReasonBox" hidden><label>Reason for priority change</label><input id="priorityReason">'+
      '<label class="check" id="priorityApprovalBox" hidden><input id="priorityApproval" type="checkbox"> Desk lead approved P1 downgrade</label></div>'+
    '<label>Status</label><select id="nextStatus"><option>Assigned</option><option>In progress</option><option>Waiting on vendor</option><option>Resolved</option></select>'+
    '<label class="check"><input id="verified" type="checkbox"> Restoration verified for a resolved request</label>'+
    '<label>Next update in hours</label><input id="nextHours" type="number" min="1" max="'+(t.priority==='P1'?1:48)+'" value="1" required>'+
    (t.category==='Portal error'?'<label>Resolution type</label><select id="resolutionType"><option value="">Select when resolving</option><option>Service restored</option><option>Configuration corrected</option><option>Verified workaround</option><option>Duplicate incident</option></select>'+
      '<label>Linked incident ID for duplicates</label><input id="duplicateId" placeholder="REQ-…">':'')+
    '<label>Store update</label><textarea id="ticketUpdate" required placeholder="Record the action and next update"></textarea>'+
    '<div class="actions"><button class="primary">Save update</button></div></form></section>';
}
function togglePriorityReason(id){
  const t=state.tickets.find(x=>x.id===id);if(!t)return;
  const changedPriority=$('ticketPriority').value!==t.priority;
  $('priorityReasonBox').hidden=!changedPriority;$('priorityReason').required=changedPriority;
  $('priorityApprovalBox').hidden=!(t.priority==='P1'&&$('ticketPriority').value!=='P1');
}
function updateTicket(e,id){
  e.preventDefault();if(!permitted('hq'))return;
  const t=state.tickets.find(x=>x.id===id);if(!t)return;
  if($('nextStatus').value==='Resolved'&&!$('verified').checked){notice='Verify restoration before resolving the request.';$('verified').focus();return;}
  const priority=$('ticketPriority').value;
  const priorityReason=priority!==t.priority?$('priorityReason').value.trim():'';
  if(priority!==t.priority&&!priorityReason){$('priorityReason').focus();return;}
  if(t.priority==='P1'&&priority!=='P1'&&!$('priorityApproval').checked){$('priorityApproval').focus();return;}
  if(priority==='P1'&&Number($('nextHours').value)>1){$('nextHours').focus();return;}
  if(t.category==='Portal error'&&$('nextStatus').value==='Resolved'){
    const type=$('resolutionType').value,dup=$('duplicateId').value.trim();
    if(!type){$('resolutionType').focus();return;}
    if(type==='Duplicate incident'&&!state.tickets.some(x=>x.id===dup&&x.id!==id&&['Resolved','Closed'].includes(x.status))){
      $('duplicateId').focus();return;
    }
    t.resolutionType=type;if(type==='Duplicate incident')t.duplicateOf=dup;
  }
  if(priority!==t.priority){
    t.priorityHistory=t.priorityHistory||[];t.priorityHistory.push({from:t.priority,to:priority,reason:priorityReason,at:now()});
    t.priority=priority;log('Priority changed '+id);
  }
  if(t.waitStarted && $('nextStatus').value!=='Waiting on vendor'){
    t.waitMs=(t.waitMs||0)+now()-t.waitStarted;t.waitStarted=null;
  }
  if($('nextStatus').value==='Waiting on vendor'&&!t.waitStarted)t.waitStarted=now();
  t.firstTouch=t.firstTouch||now();t.assignee=$('assignee').value;t.status=$('nextStatus').value;
  if(t.status==='Resolved')t.resolvedAt=now();
  t.nextUpdate=t.status==='Resolved'?null:now()+Number($('nextHours').value)*3600000;t.updateOverdue=false;
  t.update=t.assignee+' · '+$('ticketUpdate').value.trim();log('Human update '+id);
  if(t.customer&&t.status==='Resolved')bkHistory(t.customer,t.store,'Complaint '+id+' resolved');
  selected='';changed('Update posted to the store.');
}
function advanceClock(){
  if(!permitted('hq'))return;
  clockOffset+=8*60000;state.demoOffset=clockOffset;save();changed('Demo clock advanced eight minutes. Service targets recalculated.');
}
function maintenance(){
  const m=state.services[0],due=m.last+90*86400000,usage=m.usage>=m.threshold;
  return head('Machine register','Preventive maintenance','Service is due at 90 days or 1,000 cycles, whichever comes first in this example.')+
    card('<div class="row"><h2>'+esc(m.name)+'</h2>'+pill(m.status,m.status==='Due'?'warn':'')+'</div>'+
      '<p>'+esc(m.id)+' · G05</p><div class="scroll"><table><tr><th>Last service</th><td>'+esc(date(m.last))+'</td></tr>'+
      '<tr><th>Calendar due</th><td>'+esc(date(due))+'</td></tr><tr><th>Usage</th><td>'+m.usage+' / '+m.threshold+' cycles</td></tr></table></div>'+
      (m.workId?'<p>Service task '+esc(m.workId)+' · Regional operations</p>':'')+
      (role==='hq'?actions(btn('Simulate 60 cycles','addCycles()')+
        (m.status==='Due'?btn('Confirm AMC booking','bookService()',true):'')+
        (m.status==='Booked'?btn('Record service completion','completeService()',true):'')):''));
}
function scheduleService(){
  const m=state.services[0];
  if(m.status==='Scheduled'&&(now()>=m.last+90*86400000||m.usage>=m.threshold)){
    m.status='Due';m.workId='AMC-'+(++state.next);log('Service task assigned '+m.workId);save();return true;
  }
  return false;
}
function addCycles(){if(!permitted('hq'))return;state.services[0].usage+=60;scheduleService();changed('Usage updated. Service due rule evaluated.');}
function bookService(){if(!permitted('hq')||state.services[0].status!=='Due')return;state.services[0].status='Booked';log('AMC booking confirmed');changed('AMC booking recorded.');}
function completeService(){
  if(!permitted('hq')||state.services[0].status!=='Booked')return;
  const m=state.services[0];m.last=now();m.usage=0;m.status='Scheduled';m.workId='';
  log('Service completion recorded');changed('Service completed. Next interval scheduled.');
}
function library(){
  const items=[['SOP','Machine shutdown checklist','Follow the approved store safety procedure. Contact equipment support for repairs.'],
    ['Training','Garment intake','Record garment condition, attach the store tag and issue the collection receipt.'],
    ['Notice','Supply cutoff','Check the current delivery calendar before ordering routine supplies.'],
    ['Marketing','Store poster guide','Use the approved logo and current brand palette.']];
  return head('Published resources','Training & notices','Current resources for the store.')+
    grid(items.map(([type,title,body],i)=>card(pill(type)+'<h3>'+title+'</h3>'+
      '<details><summary>Open resource</summary><p>'+body+'</p>'+(i===3?btn('Download sample guide','downloadGuide()'):'')+'</details>')).join(''));
}
function downloadGuide(){
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['AnyDry sample poster guide\nUse the approved logo and current brand palette.'],{type:'text/plain'}));
  a.download='AnyDry_sample_poster_guide.txt';a.click();URL.revokeObjectURL(a.href);
}
function showPhotoDraft(id){
  const t=state.tasks.find(x=>x.id===id),el=$('preview-'+id);if(!el||!t)return;
  const photos=t.draftPhotos||[];
  el.innerHTML=photos.map(p=>'<div><img src="'+esc(p.url)+'" alt="Draft evidence"><small>'+esc(date(p.at))+'</small></div>').join('')+
    (photos.length?'<div><button type="button" onclick="clearPhotos(\''+id+'\')">Clear draft</button></div>':'');
}
function restorePhotoDrafts(){for(const t of state.tasks)showPhotoDraft(t.id);}
function clearPhotos(id){
  const t=state.tasks.find(x=>x.id===id);if(!t)return;t.draftPhotos=[];delete pendingPhotos[id];save();showPhotoDraft(id);
}
function restoreTicketDraft(){
  const d=state.ticketDrafts?.[role]||{};
  if(!d.category)return;
  $('category').value=d.category;$('impact').value=d.impact||'Routine';$('machine').value=d.machine||'';$('detail').value=d.detail||'';toggleMachine();
}
let draftTimer;
document.addEventListener('input',e=>{
  if(page!=='Requests'||!permitted('owner','staff')||!$('category'))return;
  state.ticketDrafts=state.ticketDrafts||{};
  state.ticketDrafts[role]={category:$('category').value,impact:$('impact').value,machine:$('machine').value,detail:$('detail').value};
  clearTimeout(draftTimer);draftTimer=setTimeout(save,250);
});
function start(){
  ensureBookingState();
  ensureCustodyState();
  ensureFinanceState();
  ensureClientSupport();
  render();
  if(online()){scheduleService();sync();}
  window.addEventListener('online',()=>{if(online()){scheduleService();sync();}});
  window.addEventListener('offline',render);
  setInterval(()=>{
    if(!online())return;
    const before=state.events.length;
    evaluate();const scheduled=scheduleService(),bookingChanged=bookingSweep(),financeChanged=financeRefresh();
    if((scheduled||bookingChanged||financeChanged||state.events.length!==before)&&!document.activeElement?.closest('form'))render();
  },30000);
}
(async()=>{
  try{db=await openDB();state=(await readState())||initial();clockOffset=state.demoOffset||0;}
  catch(e){state=initial();storageWarning='Local storage is unavailable. Drafts will be lost when this page closes.';}
  start();
  if('serviceWorker' in navigator && (location.protocol==='https:'||location.hostname==='localhost')){
    navigator.serviceWorker.register('./sw.js').catch(()=>{});
  }
})();
