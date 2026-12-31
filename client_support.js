'use strict';
// Guided recovery is simulated locally. Production recovery uses authenticated service APIs.
const clientCodes={
  OFFLINE_SYNC:{label:'Pending sync',guide:'Reconnect and retry the saved queue. Keep the page open until a receipt appears.'},
  PHOTO_UPLOAD:{label:'Photo upload failed',guide:'Return to Tasks, retain the draft and submit two or three distinct photos. Check the receipt.'},
  SESSION_EXPIRED:{label:'Session expired',guide:'Sign in again and recheck store access. Keep drafts until the server confirms sync.'},
  ORDER_TIMEOUT:{label:'Order response timed out',guide:'Check the order status using its request ID before any retry. Do not place a second order.'},
  FORM_VALIDATION:{label:'Form validation failed',guide:'Review the highlighted fields. Keep the draft and correct the input before submitting.'},
  ACCESS_DENIED:{label:'Access denied',guide:'Check the signed in store and role. Ask the store owner or HQ for access review.'},
  VERSION_CONFLICT:{label:'Saved record changed',guide:'Keep your draft. Compare the latest record and review the changes before saving.'},
  RATE_LIMIT:{label:'Too many requests',guide:'Wait for the retry window. Retry a safe read after the limit resets.'},
  READ_UNAVAILABLE:{label:'Data temporarily unavailable',guide:'Retry the read with a short delay. Show the last sync time while data is unavailable.'},
  APP_ERROR:{label:'Screen could not load',guide:'Return to a safe screen and reopen the page. Preserve drafts and check whether the issue recurs.'}
};
let selectedClient='';
function ensureClientSupport(){
  state.clientSupport=state.clientSupport||[];
  if(!globalThis.window||window.clientSupportListeners)return;
  window.clientSupportListeners=true;
  window.addEventListener('error',()=>handleClientFailure());
  window.addEventListener('unhandledrejection',()=>handleClientFailure());
}
function handleClientFailure(){
  const banner=document.getElementById('clientFallback');
  if(banner)banner.hidden=false;
  try{captureClientError('APP_ERROR',true);}catch(_){/* Keep the fallback available. */}
}
function openClientHelpFromFallback(){
  try{
    go('App help');
    const banner=document.getElementById('clientFallback');
    if(banner)banner.hidden=true;
  }catch(_){/* Leave the fallback visible. */}
}
function clientScope(d){
  if(role==='customer')return d.role==='customer'&&d.customer===bkCustomer;
  if(role==='owner')return ['owner','staff'].includes(d.role);
  return d.role===role;
}
function browserFamily(){
  const a=navigator.userAgent||'';
  return /Edg\//.test(a)?'Edge':/Firefox\//.test(a)?'Firefox':/Chrome\//.test(a)?'Chrome':/Safari\//.test(a)?'Safari':'Other';
}
function captureClientError(code,automatic=false){
  if(!state?.clientSupport||!clientCodes[code]||!permitted('owner','staff','hq','customer'))return null;
  if(automatic&&code!=='APP_ERROR')return null;
  const customer=role==='customer'?bkCustomer:null,screen=Object.values(rolePages).flat().includes(page)?page:'Unknown';
  const prior=state.clientSupport.find(d=>d.code===code&&d.role===role&&d.customer===customer&&d.screen===screen&&
    !['Recovered','Ticketed'].includes(d.status)&&now()-d.at<15*60000);
  if(prior){prior.count++;save();return prior.id;}
  const d={id:'DIAG-'+uid(),code,role,customer,screen,at:now(),count:1,status:'Detected',attempts:[],
    release:'Store Desk demo v1',browser:browserFamily(),network:online()?'Online':'Offline',trace:uid()};
  state.clientSupport.unshift(d);
  // Retain ticket references. Drop older unlinked diagnostics after seven days.
  state.clientSupport=state.clientSupport.filter(x=>x.status==='Ticketed'||now()-x.at<7*86400000).slice(0,100);
  save();return d.id;
}
function clientHelp(){
  const rows=state.clientSupport.filter(clientScope),d=rows.find(x=>x.id===selectedClient)||rows[0];
  const codes=Object.entries(clientCodes).filter(([code])=>
    (code!=='ORDER_TIMEOUT'||role==='owner')&&(code!=='PHOTO_UPLOAD'||permitted('owner','staff'))&&
    (code!=='OFFLINE_SYNC'||permitted('owner','staff')));
  return head('Application support','App help','Recover safely, then send a ticket if the problem remains.')+
    card('<h2>Try a sample error</h2><p class="muted">This demonstration creates a local diagnostic record.</p>'+
      '<form class="form" onsubmit="simulateClientError(event)"><label>Error type</label><select id="clientCode">'+
      codes.map(([code,c])=>'<option value="'+code+'">'+esc(c.label)+'</option>').join('')+
      '</select><div class="actions"><button class="primary">Simulate error</button></div></form>')+
    (rows.length?card('<h2>Local diagnostics</h2><label>Issue</label><select id="clientIssue" onchange="selectClient(this.value)">'+
      rows.map(x=>'<option value="'+esc(x.id)+'" '+(x.id===d.id?'selected':'')+'>'+esc(clientCodes[x.code].label+' · '+date(x.at))+'</option>').join('')+
      '</select>'+clientDetail(d)):'<div class="notice">No local issues recorded.</div>');
}
function selectClient(id){selectedClient=id;render();}
function simulateClientError(e){
  e.preventDefault();const code=$('clientCode').value;
  if(!clientCodes[code]||(code==='ORDER_TIMEOUT'&&role!=='owner'))return;
  if(code==='OFFLINE_SYNC')simulatedOffline=true;
  const id=captureClientError(code);if(!id)return;
  const d=state.clientSupport.find(x=>x.id===id);
  if(code==='PHOTO_UPLOAD'&&!d.taskId)d.taskId=state.tasks.find(t=>t.status!=='Complete')?.id||null;
  if(code==='ORDER_TIMEOUT'&&!d.operationId){
    d.operationId=uid();d.sampleOrder='PO-'+(++state.next);
    state.orders.unshift({id:d.sampleOrder,item:catalog[0].name,sku:catalog[0].sku,qty:2,total:480,
      status:'Pending confirmation',clientId:d.operationId});
  }
  selectedClient=id;changed('Sample error captured. Follow the recovery steps below.');
}
function clientDetail(d){
  if(!d)return '';
  const code=clientCodes[d.code];
  return '<div class="line"><div class="row"><h3>'+esc(code.label)+'</h3>'+pill(d.status,d.status==='Ticketed'?'warn':'')+'</div>'+
    '<small>'+esc(d.code)+' · '+esc(date(d.at))+' · '+d.count+' occurrence(s)</small><p>'+esc(code.guide)+'</p>'+
    (d.result?'<p>'+esc(d.result)+'</p>':'')+
    (d.attempts.length?'<h3>Recovery attempts</h3>'+d.attempts.map(a=>'<p><small>'+esc(date(a.at))+'</small> '+esc(a.result)+'</p>').join(''):'')+
    (!['Recovered','Ticketed'].includes(d.status)?actions(
      btn('Run safe recovery',"runClientRecovery('"+d.id+"')",true)+
      (d.code==='PHOTO_UPLOAD'&&permitted('owner','staff')?btn('Open Tasks',"go('Tasks')"):'')+
      (['APP_ERROR','FORM_VALIDATION','ACCESS_DENIED','VERSION_CONFLICT'].includes(d.code)&&d.attempts.length?
        btn('Confirm issue resolved',"confirmClientRecovery('"+d.id+"')"):'')
    ):'')+
    (d.status==='Ticketed'?'<p>Linked ticket '+esc(d.ticketId)+'</p>':
      d.status!=='Recovered'?clientEscalationForm(d):'')+'</div>';
}
function clientEscalationForm(d){
  return '<form class="form" onsubmit="escalateClient(event,\''+d.id+'\')"><h3>Send to support</h3>'+
    '<label>Impact</label><select id="clientImpact"><option>Routine</option><option>Individual issue</option><option>Capacity reduced</option><option>Store stopped</option></select>'+
    '<label>What were you trying to do?</label><textarea id="clientDescription" maxlength="500" required placeholder="Avoid passwords, payment details and customer names"></textarea>'+
    '<label class="check"><input id="shareDiagnostics" type="checkbox"> Share error code, app version, browser family, network state and recovery attempts</label>'+
    '<div class="actions"><button class="primary">Create support ticket</button></div></form>';
}
function clientRecord(id){return state.clientSupport.find(d=>d.id===id&&clientScope(d));}
function clientAttempt(d,result,recovered=false){
  d.attempts.push({at:now(),result});d.attempts=d.attempts.slice(-10);d.result=result;
  d.status=recovered?'Recovered':'Guided';save();render();
}
function runClientRecovery(id){
  const d=clientRecord(id);if(!d||['Recovered','Ticketed'].includes(d.status))return;
  if(d.code==='OFFLINE_SYNC'){
    if(simulatedOffline&&navigator.onLine)simulatedOffline=false;
    if(!online()){clientAttempt(d,'Still offline. Saved work remains queued.');return;}
    sync();
    const pending=state.tasks.some(t=>t.status==='Pending sync')||state.tickets.some(t=>t.status==='Pending sync');
    clientAttempt(d,pending?'Some items still need a receipt.':'Queue checked. No items remain pending.',!pending);return;
  }
  if(d.code==='PHOTO_UPLOAD'){
    const receipt=state.tasks.find(t=>t.id===d.taskId&&t.status==='Complete'&&t.received>=d.at);
    clientAttempt(d,receipt?'A new task receipt was found.':'No new receipt yet. Reopen Tasks and submit the saved evidence.',!!receipt);return;
  }
  if(d.code==='SESSION_EXPIRED'){
    if(!online()){clientAttempt(d,'Reconnect before signing in.');return;}
    clientAttempt(d,'Demo sign in completed. Production requires a fresh authenticated session and permission check.',true);return;
  }
  if(d.code==='ORDER_TIMEOUT'){
    if(!online()){clientAttempt(d,'Reconnect to check the existing order.');return;}
    const order=state.orders.find(o=>o.clientId===d.operationId);
    clientAttempt(d,order?'Existing '+order.id+' found. No duplicate order was submitted.':
      'Order status is unknown. Escalate for reconciliation before retrying.',!!order);return;
  }
  if(d.code==='RATE_LIMIT'){
    if(!online()||now()<d.at+30000){clientAttempt(d,'Wait for the retry window before retrying the read.');return;}
    clientAttempt(d,'Demo read succeeded after the retry window.',true);return;
  }
  if(d.code==='READ_UNAVAILABLE'){
    if(!online()){clientAttempt(d,'Reconnect before retrying the read.');return;}
    clientAttempt(d,'Demo read recovered. The last sync time has been refreshed.',true);return;
  }
  if(d.code==='FORM_VALIDATION'||d.code==='ACCESS_DENIED'||d.code==='VERSION_CONFLICT'){
    clientAttempt(d,clientCodes[d.code].guide+' Confirm only after the issue is resolved.');return;
  }
  clientAttempt(d,online()?'Connection is available. Reopen the affected screen and confirm it works.':'Reconnect before reopening the screen.');
}
function confirmClientRecovery(id){
  const d=clientRecord(id);if(!d||!['APP_ERROR','FORM_VALIDATION','ACCESS_DENIED','VERSION_CONFLICT'].includes(d.code)||!d.attempts.length||!online())return;
  clientAttempt(d,'User confirmed the issue was resolved after review.',true);
}
function escalateClient(e,id){
  e.preventDefault();const d=clientRecord(id);if(!d||['Recovered','Ticketed'].includes(d.status))return;
  const detail=$('clientDescription').value.trim();if(!detail)return;
  const impact=$('clientImpact').value,priority=impact==='Store stopped'?'P1':impact==='Capacity reduced'?'P2':impact==='Individual issue'?'P3':'P4';
  const share=$('shareDiagnostics').checked,ticket='REQ-'+(++state.next);
  const diagnostic=share?{code:d.code,release:d.release,browser:d.browser,network:d.network,screen:d.screen,
    trace:d.trace,at:d.at,attempts:d.attempts.map(a=>({at:a.at,result:a.result}))}:null;
  state.tickets.unshift({id:ticket,store:role==='customer'?'Customer portal':role==='hq'?'HQ':'G05',
    customer:role==='customer'?bkCustomer:null,category:'Portal error',priority,detail,status:online()?'New':'Pending sync',
    received:online()?now():null,captured:now(),clientId:uid(),diagnostic,update:online()?'Ticket received':'Saved locally'});
  d.status='Ticketed';d.ticketId=ticket;log('Client support ticket '+ticket);
  changed('Ticket '+ticket+' created'+(online()?'.': ' and queued for sync.'));
}
function clientTicketDetails(t){
  if(t.category!=='Portal error')return '';
  const d=t.diagnostic;
  return '<div class="notice"><b>Client recovery context</b><p>'+(d?
    esc(d.code+' · '+d.release+' · '+d.browser+' · '+d.network+' · '+d.screen):
    'The requester did not share diagnostics.')+'</p>'+
    (d?'<small>Trace '+esc(d.trace)+' · '+esc(date(d.at))+'</small>'+
      d.attempts.map(a=>'<p>'+esc(a.result)+'</p>').join('')+
      '<p>Suggested guidance · '+esc(clientCodes[d.code]?.guide||'Review the approved support runbook.')+'</p>':'')+'</div>';
}
