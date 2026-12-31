'use strict';
// Illustrative contract rule. Production uses reconciled accounting entries and a versioned contract.
const financePeriod=t=>new Date(t+330*60000).toISOString().slice(0,7);
const financeDate=t=>new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'}).format(t);
function ensureFinanceState(){
  const f=state.finance;
  if(!f.ledger){
    const period=financePeriod(now()),start=Date.parse(period+'-01T00:00:00+05:30');
    const previousInvoice=f.invoice;
    f.legacyReview=!!f.breakEven;
    f.ruleVersion='Recovery v1';
    f.rate=0.05;f.warningRatio=0.9;f.investment=f.investment||60000;
    f.ledger=[{id:'BASE',at:start,revenue:f.revenue,costs:f.operatingCosts,eligible:f.eligibleBase}];
    f.corrections=[];f.invoices={};f.alerts=[];f.alertKeys=[];
    if(previousInvoice==='Sample invoice INV-001'){
      const amount=Math.round(f.eligibleBase*f.rate);
      f.invoices[period]={id:'INV-001',amount,accounted:amount,base:f.eligibleBase,ruleVersion:f.ruleVersion,issuedAt:start,adjustments:[]};
      f.legacyReview=true;
    }
  }
  f.closedPeriods=f.closedPeriods||{};
  financeRefresh();
}
function financeSnapshot(period=financePeriod(now())){
  const f=state.finance,reversed=new Set(f.corrections.map(c=>c.target));
  const entries=f.ledger.filter(e=>!reversed.has(e.id)).slice().sort((a,b)=>a.at-b.at||a.order-b.order||0);
  let recovery=0,cross=null,revenue=0,costs=0;
  for(const e of entries){
    recovery+=e.revenue-e.costs;revenue+=e.revenue;costs+=e.costs;
    if(!cross&&recovery>f.investment)cross=e;
  }
  const base=cross?Math.max(0,entries.slice(entries.indexOf(cross)).filter(e=>financePeriod(e.at)===period).reduce((n,e)=>n+e.eligible,0)):0;
  return {period,entries,recovery,revenue,costs,cross,base,royalty:Math.round(base*f.rate),
    ratio:f.investment>0?recovery/f.investment:0};
}
function financeAlert(key,message){
  const f=state.finance;if(f.alertKeys.includes(key))return;
  f.alertKeys.push(key);f.alerts.unshift({at:now(),message});log(message);
}
function financeRefresh(){
  const f=state.finance,s=financeSnapshot(),before=JSON.stringify([f.breakEven,f.eligibleBase,f.invoice,f.period,f.recovery,f.pendingAdjustments]);
  f.breakEven=!!s.cross;f.revenue=s.revenue;f.operatingCosts=s.costs;f.recovery=s.recovery;
  f.crossAt=s.cross?s.cross.at:null;f.eligibleBase=s.base;f.period=s.period;
  if(!f.legacyReview&&!s.cross&&s.ratio>=f.warningRatio)financeAlert('near:'+f.ruleVersion,'Investment recovery reached '+Math.round(s.ratio*100)+'%. Accounts and owner alerted.');
  if(!f.legacyReview&&s.cross)financeAlert('cross:'+s.cross.id,'Investment recovered. Royalty rule activated at the crossing entry.');
  const inv=f.invoices[s.period];
  f.adjustment=inv?s.royalty-inv.accounted:0;
  f.pendingAdjustments=Object.entries(f.invoices).map(([period,i])=>({period,amount:financeSnapshot(period).royalty-i.accounted}))
    .filter(a=>a.amount!==0);
  f.invoice=f.legacyReview?'Reconciliation required':inv?
    (f.adjustment?'Adjustment review required':'Sample invoice '+inv.id):
    s.royalty>0?'Draft for tax review':'No invoice due';
  const after=JSON.stringify([f.breakEven,f.eligibleBase,f.invoice,f.period,f.recovery,f.pendingAdjustments]);
  if(before!==after)save();
  return before!==after;
}
function royalty(){return financeSnapshot().royalty;}
function financeProgress(){
  const f=state.finance,s=financeSnapshot(),pct=Math.round(s.ratio*100);
  const status=f.legacyReview?'Reconciliation required':s.cross?'Royalty active':s.ratio>=f.warningRatio?'Approaching recovery':'Recovering investment';
  return card('<div class="row"><h2>Investment recovery</h2>'+pill(status,s.cross?'':s.ratio>=f.warningRatio?'warn':'')+'</div>'+
    '<div class="metric">'+pct+'%</div><div class="barline"><span style="width:'+Math.max(0,Math.min(100,pct))+'%"></span></div>'+
    '<p>'+money(s.recovery)+' net operating cash recovered against '+money(f.investment)+' approved investment.</p>'+
    '<small>Rule '+esc(f.ruleVersion)+' · alert at '+Math.round(f.warningRatio*100)+'% · trigger above 100%</small>'+
    (s.cross?'<p>Threshold crossed '+esc(financeDate(s.cross.at))+'. Royalty applies to eligible sales from the crossing entry.</p>':
      '<p>Remaining to recover '+money(Math.max(0,f.investment-s.recovery))+'. Equality does not activate the example rule.</p>')+
    (f.alerts.length?'<h3>Recovery alerts</h3>'+f.alerts.slice(0,4).map(a=>line('<small>'+esc(financeDate(a.at))+'</small><div>'+esc(a.message)+'</div>')).join(''):''));
}
function financeLedger(){
  const f=state.finance,reversed=new Set(f.corrections.map(c=>c.target));
  return card('<h2>Reconciled recovery ledger</h2><div class="scroll"><table><tr><th>Entry</th><th>Net receipts</th><th>Operating cash costs</th><th>Status</th></tr>'+
    f.ledger.map(e=>'<tr><td>'+esc(e.id)+'<br><small>'+esc(financeDate(e.at))+'</small></td><td>'+money(e.revenue)+'</td><td>'+money(e.costs)+'</td><td>'+
      (reversed.has(e.id)?'Reversed':'Reconciled')+'</td></tr>').join('')+'</table></div>'+
    (f.corrections.length?'<h3>Corrections</h3>'+f.corrections.map(c=>line(esc(c.target)+' · '+esc(c.reason))).join(''):'')+
    actions(btn('Simulate next reconciled entry','simulateSales()')+
      (f.ledger.some(e=>e.id!=='BASE'&&!reversed.has(e.id))?btn('Reverse latest sample entry','reverseSale()'):'')+
      (f.legacyReview?btn('Confirm reconciled sample baseline','confirmFinanceBaseline()',true):'')));
}
function simulateSales(){
  if(!permitted('hq')||!online())return;
  const f=state.finance,active=financeSnapshot(),near=active.ratio<0.9;
  const e={id:'CASH-'+(++state.next),at:Math.max(now(),...f.ledger.map(x=>x.at+1)),
    revenue:near?12000:25000,costs:near?5000:10000,eligible:near?12000:25000,order:state.next};
  f.ledger.push(e);log('Reconciled cash entry '+e.id);financeRefresh();
  changed('Reconciled entry recorded. Recovery and royalty recalculated.');
}
function reverseSale(){
  if(!permitted('hq')||!online())return;
  const f=state.finance,entry=financeSnapshot().entries.filter(e=>e.id!=='BASE').at(-1);if(!entry)return;
  const wasCrossed=f.breakEven;
  f.corrections.push({target:entry.id,at:now(),reason:'Sample reconciliation reversal'});
  log('Reversed '+entry.id);financeRefresh();
  if(wasCrossed&&!f.breakEven)financeAlert('reversal:'+entry.id,'Recovery trigger reversed. Accounts must review any issued invoice.');
  changed('Entry reversed in the sample ledger. Existing invoices remain in the audit trail.');
}
function confirmFinanceBaseline(){
  if(!permitted('hq'))return;
  state.finance.legacyReview=false;log('Sample opening balance reconciled');financeRefresh();changed('Sample baseline confirmed.');
}
function closeFinancePeriod(){
  if(!permitted('hq')||!online())return;
  const f=state.finance,s=financeSnapshot();if(f.legacyReview||!s.cross||s.royalty<=0)return;
  f.closedPeriods[s.period]=true;log('Sample month closed '+s.period);changed('Sample month closed for tax review.');
}
function issueInvoice(){
  if(!permitted('hq')||!online())return;
  financeRefresh();const f=state.finance,s=financeSnapshot();
  if(f.legacyReview||!f.closedPeriods[s.period]||!s.cross||s.royalty<=0||f.invoices[s.period])return;
  f.invoices[s.period]={id:'INV-'+(++state.next),amount:s.royalty,accounted:s.royalty,base:s.base,
    ruleVersion:f.ruleVersion,issuedAt:now(),adjustments:[]};
  log('Sample monthly invoice issued after tax review');financeRefresh();changed('Sample invoice issued. No tax document was sent.');
}
function approveFinanceAdjustment(period){
  if(!permitted('hq')||!online())return;
  financeRefresh();const f=state.finance,inv=f.invoices[period],amount=f.pendingAdjustments.find(a=>a.period===period)?.amount;
  if(!inv||!amount||f.legacyReview)return;
  inv.adjustments.push({id:'ADJ-'+(++state.next),amount,at:now()});
  inv.accounted+=amount;log('Sample adjustment approved');financeRefresh();changed('Sample adjustment recorded after review.');
}
