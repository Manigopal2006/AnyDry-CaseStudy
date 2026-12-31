'use strict';
function ensureCustodyState(){
  if(state.custody)return;
  state.custody={orders:[{id:'ORD-204',store:'G05',customer:'C02',readyBy:bkDay(2),code:'4821',items:[
    {id:'G05-204-01',stage:'Ready',condition:'Recorded at intake',events:[{at:now()-86400000,stage:'Ready'}]},
    {id:'G05-204-02',stage:'Quality check',condition:'Recorded at intake',events:[{at:now()-86400000,stage:'Quality check'}]}
  ]}]};
  save();
}
function garmentDesk(){
  if(!online())return head('Garment custody','Garment tracking','Connect to update the custody record.');
  const orders=state.custody.orders.filter(o=>role==='hq'||o.store==='G05');
  return head('Quality control','Garment tracking','Scan each garment at each handover. Quality checks control release.')+
    orders.map(o=>card('<div class="row"><h2>'+esc(o.id)+' · '+esc(o.store)+'</h2>'+pill('Ready by '+o.readyBy)+'</div>'+
      o.items.map(i=>line('<div class="row"><b>'+esc(i.id)+'</b>'+pill(i.stage,i.blocked?'red':'')+'</div>'+
        '<small>'+esc(i.condition)+' · '+esc(date(i.events[i.events.length-1].at))+'</small>')).join('')+
      (role==='owner'&&o.store==='G05'?actions(btn('Scan or update','showGarmentAction(\''+o.id+'\')')+
        (o.items.every(i=>i.stage==='Ready'&&!i.blocked)?btn('Verify handover',"showHandover('"+o.id+"')",true):'')):'')+
      '<div id="garmentAction-'+o.id+'"></div>')).join('')+
    (role==='hq'?card('<h2>Custody exceptions</h2>'+custodyExceptions()):'');
}
function custodyExceptions(){
  const items=state.custody.orders.flatMap(o=>o.items.filter(i=>i.blocked).map(i=>o.id+' · '+i.id));
  return items.map(i=>line(esc(i)+' · reconciliation required')).join('')||'<p class="muted">No open custody discrepancies.</p>';
}
function showGarmentAction(id){
  if(!permitted('owner')||!online())return;
  const o=state.custody.orders.find(x=>x.id===id&&x.store==='G05');if(!o)return;
  $('garmentAction-'+id).innerHTML='<form class="form" onsubmit="custodyUpdate(event,\''+id+'\')">'+
    '<label>Scan garment ID</label><input id="scanId" required placeholder="G05-204-02">'+
    '<label>Action</label><select id="scanAction"><option>Advance stage</option><option>Quality fail</option><option>Report discrepancy</option><option>Reconcile found item</option></select>'+
    '<label class="check"><input id="qcPass" type="checkbox"> Quality check passed for release</label>'+
    '<label>Evidence or reason</label><textarea id="scanReason" maxlength="200" required></textarea>'+
    '<div class="actions"><button class="primary">Record scan</button></div></form>';
}
function custodyUpdate(e,id){
  e.preventDefault();if(!permitted('owner')||!online())return;
  const o=state.custody.orders.find(x=>x.id===id&&x.store==='G05');if(!o)return;
  const i=o.items.find(x=>x.id===$('scanId').value.trim().toUpperCase());
  if(!i){notice='Scanned ID does not belong to this order.';render();return;}
  if(i.stage==='Handed over'){notice='This garment has already been handed over.';render();return;}
  const action=$('scanAction').value,reason=$('scanReason').value.trim();if(!reason)return;
  let next=i.stage;
  if(action==='Report discrepancy'){
    if(!i.blocked){
      i.blocked=true;const ticket='REQ-'+(++state.next);
      state.tickets.unshift({id:ticket,store:'G05',category:'Custody discrepancy',priority:'P2',
        detail:o.id+' · '+i.id+' · '+reason,status:'New',received:now(),captured:now(),update:'Custody review required'});
      log('Custody discrepancy '+ticket);
    }
  }else if(action==='Reconcile found item'){
    if(!i.blocked){notice='This item has no open discrepancy.';render();return;}
    i.blocked=false;
  }else{
    if(i.blocked){notice='Reconcile the discrepancy before advancing.';render();return;}
    if(action==='Quality fail'){
      if(i.stage!=='Quality check'&&i.stage!=='Ready'){notice='Quality failure applies at the quality check.';render();return;}
      next='Rework';
    }else{
      if(i.stage==='Intake'||i.stage==='Rework')next='Processing';
      else if(i.stage==='Processing')next='Quality check';
      else if(i.stage==='Quality check'&&$('qcPass').checked)next='Ready';
      else{notice='Release requires a passed quality check. Ready items use verified handover.';render();return;}
    }
  }
  i.stage=next;i.events.push({at:now(),stage:next,action,reason,by:'Store G05'});
  log('Custody scan '+i.id+' · '+action);changed('Garment scan recorded.');
}
function showHandover(id){
  if(!permitted('owner')||!online())return;
  const o=state.custody.orders.find(x=>x.id===id&&x.store==='G05');if(!o)return;
  $('garmentAction-'+id).innerHTML='<form class="form" onsubmit="handoverOrder(event,\''+id+'\')">'+
    '<label>Customer collection code</label><input id="handoverCode" inputmode="numeric" required>'+
    '<label class="check"><input id="handoverCount" type="checkbox" required> All garment IDs and counts match</label>'+
    '<div class="actions"><button class="primary">Verify handover</button></div></form>';
}
function handoverOrder(e,id){
  e.preventDefault();if(!permitted('owner')||!online())return;
  const o=state.custody.orders.find(x=>x.id===id&&x.store==='G05');if(!o)return;
  if($('handoverCode').value.trim()!==o.code||!o.items.every(i=>i.stage==='Ready'&&!i.blocked)){
    notice='Code or garment readiness does not match. Handover was blocked.';render();return;
  }
  for(const i of o.items){i.stage='Handed over';i.events.push({at:now(),stage:'Handed over',by:'Store G05'});}
  bkHistory(o.customer,o.store,'Order '+o.id+' handed over');log('Handover verified '+o.id);
  changed('All garments handed over.');
}
function customerGarments(){
  const rows=state.custody.orders.filter(o=>o.customer===bkCustomer);
  return card('<h2>Garment status</h2>'+(rows.map(o=>line('<b>'+esc(o.id+' · '+o.store)+'</b>'+
    o.items.map((i,n)=>'<p>Garment '+(n+1)+' · '+esc(i.stage)+(i.blocked?' · Store reviewing':'')+'</p>').join('')+
    '<small>Ready by '+esc(o.readyBy)+'</small>'+
    (o.items.every(i=>i.stage==='Ready'&&!i.blocked)?'<p>Demo collection code '+esc(o.code)+'</p>':''))).join('')||
    '<p class="muted">No garments have been checked in.</p>'));
}
function checkInBooking(id){
  if(!permitted('owner')||!online())return;
  const b=state.booking.holds.find(x=>x.id===id&&x.store==='G05'&&x.status==='Confirmed');
  if(!b)return;
  if(b.day!==bkDay()){notice='Check in on the scheduled day.';render();return;}
  const target=$('checkin-'+id);
  target.innerHTML='<form class="form" onsubmit="completeCheckIn(event,\''+id+'\')">'+
    '<label>Garments received</label><input id="intakeCount" type="number" min="1" max="10" required>'+
    '<label>Condition record</label><textarea id="intakeCondition" maxlength="200" required></textarea>'+
    '<label class="check"><input type="checkbox" required> IDs attached and count verified</label>'+
    '<div class="actions"><button class="primary">Record intake</button></div></form>';
}
function completeCheckIn(e,id){
  e.preventDefault();if(!permitted('owner')||!online())return;
  const b=state.booking.holds.find(x=>x.id===id&&x.store==='G05'&&x.status==='Confirmed'&&x.day===bkDay());
  if(!b)return;
  const count=Number($('intakeCount').value),condition=$('intakeCondition').value.trim();
  if(count!==b.qty||!condition){notice='Count differs from booking. Reconcile the intake before proceeding.';render();return;}
  const orderId='ORD-'+(++state.next);
  const code=String(1000+Math.floor(Math.random()*9000));
  state.custody.orders.push({id:orderId,store:b.store,customer:b.customer,bookingId:b.id,readyBy:b.promise,code,
    items:Array.from({length:count},(_,i)=>({id:'G05-'+orderId+'-'+String(i+1).padStart(2,'0'),stage:'Intake',condition,
      events:[{at:now(),stage:'Intake',by:'Store G05'}]}))});
  b.status='Checked in';
  for(const w of state.booking.wait.filter(x=>x.replaces===b.id&&['Waiting','Offered','Review needed'].includes(x.status))){
    w.status='Cancelled';const offer=state.booking.holds.find(x=>x.id===w.offerId);
    if(offer&&offer.status==='Offered')offer.status='Cancelled';
  }
  bkHistory(b.customer,b.store,'Order '+orderId+' checked in');bkEvent('Garment intake recorded',b.customer,b.store);
  changed('Order '+orderId+' created with individual garment IDs.');
}
