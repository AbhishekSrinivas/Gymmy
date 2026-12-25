/* ===== Set counter, effort ratings, weight suggestions, deload, widget ===== */
const ctDefault=(b)=>({mode:isTimed(b)?'sec':'rep',on:false,used:0,at:0,last:-1});
const CT_LEAD=3000;
const ctState=()=>{const P=UI.play;return P.ct||(P.ct=ctDefault(P.w.blocks[P.steps[P.i].bi]))};
const ctElapsed=c=>c.used+(c.on?NOW()-c.at:0);
/* target is reps or seconds; a timed move counted in reps gets 10, a rep move timed gets 40 s */
function ctTarget(c){const P=UI.play,timed=isTimed(P.w.blocks[P.steps[P.i].bi]);return c.mode==='sec'?(timed?P.cur.r:(S.set.ctSecs||40)):(timed?10:P.cur.r)}
const ctTempo=()=>+S.set.tempo||3;
function ctRead(){
  const c=ctState(),t=Math.max(1,ctTarget(c)),e=ctElapsed(c)-CT_LEAD,per=c.mode==='sec'?1000:ctTempo()*1000;
  if(e<0)return {lead:Math.ceil(-e/1000),n:0,t,done:false,left:t};
  const n=Math.min(t,Math.floor(e/per));return {lead:0,n,t,done:n>=t,left:t-n};
}
function ctFace(){const c=ctState(),r=ctRead();if(!c.on&&!c.used)return c.mode==='sec'?String(r.t):'0';if(r.lead)return String(r.lead);return String(c.mode==='sec'?r.left:r.n)}
function ctSub(){const c=ctState(),r=ctRead();if(!c.on&&!c.used)return c.mode==='sec'?'seconds':'of '+r.t+' reps';if(r.lead)return 'Get ready';return (c.mode==='sec'?'seconds left':'of '+r.t+' reps')+(c.on?'':', paused')}
function ctCard(P,st,b,ex,lp,wv,lbm,timed){
  const c=ctState(),started=c.on||c.used>0,sg=sugFor(st.id);
  const step=(label,a,id,val,k,sub)=>`<div><div class="sub">${label}</div><div class="stepper"><button data-a="${a}" data-v="-1" aria-label="Less">-</button><input id="${id}" inputmode="decimal" value="${val}" data-in="${k}"><button data-a="${a}" data-v="1" aria-label="More">+</button></div><div class="sub" ${id==='winp'?'id="wsub"':''}>${sub}</div></div>`;
  return `<div class="card stack">
   <div class="row" style="flex-wrap:wrap"><b class="sp1">Set ${st.s+1} of ${b.sets}</b><span class="sub">${lp?'Last time: '+fmtW(lp.w,true)+' x '+lp.r:(EXB[b.ex[0]]&&!EXB[b.ex[0]].r.some(x=>/barbell|dumbbell|cable|machine|smith|kettlebell|legpress|pulldown/.test(x))?'First time, go for the reps':'First time, set your starting weight')}</span></div>
   ${sg?`<div class="note g">${esc(sg.text)}</div>`:''}
   <div class="seg sm">${[['rep','Count reps'],['sec','Count seconds']].map(([k,l])=>`<button class="${c.mode===k?'on':''}" data-a="ctmode" data-v="${k}">${l}</button>`).join('')}</div>
   <div class="ctbox ${c.on?'run':''}"><div id="ctn">${ctFace()}</div><div id="cts">${ctSub()}</div></div>
   ${c.mode==='rep'?`<div class="row" style="flex-wrap:wrap;justify-content:center"><span class="sub">Seconds per rep</span>${[2,3,4].map(v=>chip(String(v),ctTempo()===v,'cttempo',v)).join('')}</div>`:!timed?`<div class="row" style="flex-wrap:wrap;justify-content:center"><span class="sub">Set length</span>${[30,40,60].map(v=>chip(v+' s',(S.set.ctSecs||40)===v,'ctsecs',v)).join('')}</div>`:''}
   <button class="btn lime" data-a="ctgo">${c.on?'Pause':started?'Resume':'Start set '+(st.s+1)}</button>
   <div class="g2">
    ${step((ex.eq==='bw'?'Added weight':'Weight')+' ('+(lbm?'lb':'kg')+')','wd','winp',wv,'w',(lbm?kgr(P.cur.w)+' kg':lb(P.cur.w)+' lb')+(ex.eq==='bw'&&!P.cur.w?' (bodyweight)':''))}
    ${step(timed?'Seconds':'Reps','rd','rinp',P.cur.r,'r','target '+esc(b.reps))}
   </div>
   <div class="row"><button class="btn out sm" style="flex:1" data-a="logset">Done, skip counter</button>${started?'<button class="btn out sm" style="flex:1" data-a="ctreset">Restart set</button>':''}</div></div>`;
}
function ctPaint(){const n=$('#ctn'),s=$('#cts');if(n)n.textContent=ctFace();if(s)s.textContent=ctSub()}
function ctTick(){
  const P=UI.play;if(!P||!P.ct||!P.ct.on)return;
  const c=P.ct,r=ctRead(),mark=r.lead?-r.lead:r.n;
  if(r.done){c.on=false;hap([200,80,200]);beep();logSet();return}
  if(mark!==c.last){c.last=mark;if(c.mode==='rep'||r.lead||r.left<=3){hap(r.lead?[30]:[45]);beep()}}
  if(UI.screen==='player')ctPaint();
}
function ctPause(){const c=UI.play&&UI.play.ct;if(c&&c.on){c.used=ctElapsed(c);c.on=false}}
setInterval(ctTick,100);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&UI.play){ctPause();if(UI.screen==='player')render()}});

/* ---- effort rating, asked once per exercise ---- */
const EFFORT={easy:'Easy',right:'Right',hard:'Hard'};
const efStep=()=>S.set.units==='lb'?5/KG:2.5;
function sugFor(id){
  const e=S.effort&&S.effort[id];if(!e||dlOn())return null;
  if(e.e==='easy')return e.w>0?{w:e.w+efStep(),text:'Suggested: '+fmtW(e.w+efStep(),true)+'. Last time felt easy.'}:{w:0,r:e.r+2,text:'Suggested: '+(e.r+2)+' reps. Last time felt easy.'};
  if(e.e==='right'&&e.streak>=2&&e.w>0)return {w:e.w+efStep(),text:'Suggested: '+fmtW(e.w+efStep(),true)+'. Two good sessions in a row.'};
  if(e.e==='hard')return {w:e.w,text:'Stay at '+(e.w>0?fmtW(e.w,true):'bodyweight')+'. Last time felt hard.'};
  return {w:e.w,text:'Stay at '+(e.w>0?fmtW(e.w,true):'bodyweight')+' and aim for one more clean rep.'};
}
/* prefill the first set of an exercise with the suggestion, or the lighter deload weight */
function ctPrefill(){
  const P=UI.play,st=P.steps[P.i];if(!st)return;P.ct=null;
  if(P.rec[st.bi+':'+st.id])return;
  const b=P.w.blocks[st.bi];
  if(dlOn()){if(P.cur.w>0)P.cur.w=Math.round(P.cur.w*0.9*4)/4;return}
  const g=sugFor(st.id);if(!g)return;P.cur.w=g.w;if(g.r&&!isTimed(b))P.cur.r=g.r;
}
function rateCard(q){
  if(!q||dlOn())return '';
  return `<div class="card stack rate" style="gap:8px"><b>How did ${esc(exName(q.id))} feel?</b>
   <div class="row">${Object.keys(EFFORT).map(k=>`<button class="btn out sm" style="flex:1" data-a="rate" data-v="${k}">${EFFORT[k]}</button>`).join('')}</div>
   <div class="row" style="flex-wrap:wrap"><span class="sub sp1">Weight used: <b>${q.w>0?fmtW(q.w,true):EXB[q.id].eq==='bw'?'bodyweight':'not set'}</b></span><button class="chip sm" data-a="ratew" data-v="-1">Lighter</button><button class="chip sm" data-a="ratew" data-v="1">Heavier</button><button class="chip sm" data-a="rateskip">Skip</button></div></div>`;
}
const rateHolder=()=>UI.play||UI.fin;
function rateSets(q){
  if(UI.play)return UI.play.rec[q.key]||[];
  const e=UI.fin.log.ex.find(x=>x.id===q.id);return e?e.sets:[];
}
function rateSave(v){
  const h=rateHolder(),q=h&&h.rate;if(!q)return;
  S.effort=S.effort||{};const prev=S.effort[q.id];
  S.effort[q.id]={e:v,w:q.w,r:q.r,t:NOW(),streak:v==='right'&&prev&&prev.e==='right'&&prev.w===q.w?(prev.streak||1)+1:1};
  h.rate=null;save();render();toast('Noted. Next time gets a suggestion.');
}
function rateWeight(dir){
  const h=rateHolder(),q=h&&h.rate;if(!q)return;
  q.w=Math.max(0,Math.round((q.w+dir*efStep())*4)/4);
  rateSets(q).forEach(s=>s.w=q.w);
  if(!UI.play){const best=Math.max(0,...rateSets(q).map(s=>s.w>0?e1rm(s.w,s.r):0));if(best>(S.prs[q.id]||0))S.prs[q.id]=best;save()}
  render();
}

/* ---- deload week: offered after five hard weeks, never changes the goal ---- */
const dlOn=()=>!!(S.deload&&S.deload>NOW());
function dlHardWeeks(){
  let n=0;const m=mondayOf(NOW());
  for(let i=1;i<=12;i++){const a=m-i*7*DAY,z=a+7*DAY;if(a<(S.deloadEnd||0))break;if(S.logs.filter(l=>l.kind!=='cardio'&&l.t>=a-HR&&l.t<z-HR).length>=3)n++;else break}
  return n;
}
function dlCard(){
  if(dlOn())return `<div class="card row" style="flex-wrap:wrap"><div class="sp1"><b>Deload week</b><div class="sub">One set less and about 10% lighter until ${fmtDate(S.deload)}.</div></div><button class="chip sm" data-a="dlend">End</button></div>`;
  if((S.deloadSnooze||0)>NOW())return '';
  const n=dlHardWeeks();if(n<5)return '';
  return `<div class="card stack" style="gap:8px"><div><b>Time for a lighter week?</b><div class="sub">You trained hard ${n} weeks in a row. A deload drops one set and about 10% weight for 7 days.</div></div><div class="row"><button class="btn sm" style="flex:1" data-a="dlstart">Start deload</button><button class="btn out sm" style="flex:1" data-a="dlsnooze">Not now</button></div></div>`;
}
const dlApply=w=>dlOn()?Object.assign({},w,{blocks:w.blocks.map(b=>Object.assign({},b,{sets:Math.max(Math.min(2,b.sets),b.sets-1),ex:b.ex.slice()}))}):w;

/* ---- Android home screen widgets ---- */
let WG_SIG='',WG_BUSY=false;
function wgData(){
  const now=NOW(),days={};for(let i=0;i<7;i++){const d=new Date(startOfDay(now));d.setDate(d.getDate()+i);const t=d.getTime()+12*HR;
    const p=activeAway(t)?[]:plannedParts(t);days[dkey(t)]=logsOn(t).length?'Done. Nice work.':activeAway(t)?'Away mode':p.length?p.map(x=>PART_LABEL[x]).join(' + '):'Rest day'}
  const m=mondayOf(now),today=startOfDay(now),week=[];
  for(let i=0;i<7;i++){const d=new Date(m);d.setDate(d.getDate()+i);const t=d.getTime()+12*HR;
    week.push({d:dkey(t),st:logsOn(t).length?'done':activeAway(t)?'away':!plannedParts(t).length?'rest':startOfDay(t)<today?'miss':'plan'})}
  let next='';for(let i=1;i<8;i++){const t=today+i*DAY+12*HR,p=activeAway(t)?[]:plannedParts(t);if(p.length){next='Next: '+DAYFULL[wkIdx(t)]+', '+p.map(x=>PART_LABEL[x]).join(' + ');break}}
  const w=logsOn(now).length?null:todayWorkout(),ex=[];let total=0,mins=0;
  if(w){mins=estMin(w);w.blocks.forEach(b=>b.ex.forEach(id=>{total++;if(ex.length<3)ex.push({n:exName(id),s:b.sets+' x '+b.reps})}))}
  return {days,week,next,done:week.filter(x=>x.st==='done').length,planned:basePlanCount(),xdate:dkey(now),ex,more:total-ex.length,mins,wdate:dkey(now),water:waterToday(),goal:S.waterGoal};
}
/* a minus tap takes water off that day's latest entries */
function wgTap(x){
  if(x.ml>0){S.water.push({t:x.t,ml:x.ml});return}
  let cut=-x.ml;for(let i=S.water.length-1;i>=0&&cut>0;i--){const w=S.water[i];if(dkey(w.t)!==dkey(x.t))continue;const n=Math.min(w.ml,cut);w.ml-=n;cut-=n;if(!w.ml)S.water.splice(i,1)}
}
function wgAct(a){
  if(a==='skip'){notiAction({actionId:'skip',notification:{extra:{}}});return}
  if(UI.play){UI.screen='player';render();return}
  UI.tab='home';UI.screen=null;UI.drawer=false;UI.sheet=null;
  if(a==='stretch'){startMorning();return}
  if(a==='start'){if(todayWorkout()){ACT['preview-today']();ACT.startplay();return}toast('Nothing planned today. Rest up or pick a workout.')}
  render();
}
/* first pick up taps made on the widgets, then send them fresh numbers */
async function wgSync(){
  const C=window.Capacitor;if(!IS_NATIVE||WG_BUSY||!S||!S.onboarded||UI.pad||!C.nativePromise)return;WG_BUSY=true;
  try{
    const r=await C.nativePromise('GymmyWidget','drain',{})||{};
    const taps=JSON.parse(r.pending||'[]');
    if(taps.length){taps.forEach(wgTap);S.water.sort((a,b)=>a.t-b.t);save();WG_SIG='';render()}
    if(r.action)wgAct(r.action);
    const d=wgData(),sig=JSON.stringify(d);
    if(sig!==WG_SIG){await C.nativePromise('GymmyWidget','update',{data:sig});WG_SIG=sig}
  }catch(e){}
  WG_BUSY=false;
}
setTimeout(wgSync,900);setInterval(wgSync,4000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)setTimeout(wgSync,250)});
