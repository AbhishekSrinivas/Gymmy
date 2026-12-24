/* ===== Android notifications (APK only) =====
   Reminders are scheduled ahead on the phone, so they arrive with the app closed.
   The list is rebuilt whenever settings, the plan or today's progress change. */
const nPlug=()=>{try{return IS_NATIVE?window.Capacitor.Plugins.LocalNotifications||null:null}catch(e){return null}};
const NPUN=[['Your dumbbells miss you','They have been sitting there, feeling a bit weighed down.'],['Time to raise the bar','Or at least pick it up.'],['No pain, no champagne','Fine, water. Go earn it.'],['Squat up, buttercup','Your legs called. They want a plot twist.'],['Whey to go','Only if you actually go.'],['Let us get this bread','Then carry it for three sets.'],['Curl up with something good','A barbell counts.'],['You had me at deadlift','Lift today, brag tomorrow.']];
const NLATE=[['Still time for a set','Even a short one beats a perfect one you skip.'],['The rest day is not today','Your future self left a polite note.'],['Plank you very much','Ten minutes is enough to keep the streak warm.']];
const NPLAIN=['Workout time','Your planned session is waiting.'];
const NWATER=[['Water you waiting for?','Take a few sips.'],['Hydrate or die-drate','Small glass, big difference.'],['Sip happens','Make it happen now.'],['Stay current','Water, that is.']];
const nTone=()=>S.set.tone==='funny'&&S.set.nudges;
const nPick=(a,i)=>a[((i%a.length)+a.length)%a.length];
const atTime=(day,mins)=>{const d=new Date(day);d.setHours(Math.floor(mins/60),mins%60,0,0);return d};
function notiList(){
  const out=[],now=NOW(),s=S.set;if(!S.onboarded)return out;
  const today0=startOfDay(now);
  for(let i=0;i<7;i++){
    const d=new Date(today0);d.setDate(d.getDate()+i);const day=d.getTime(),noon=day+12*HR,seed=Math.floor(noon/DAY);
    if(activeAway(noon)||S.notiSkip===day)continue;
    const parts=plannedParts(noon),done=logsOn(noon).length;
    const push=(slot,when,type,title,body)=>{if(when.getTime()>now+30000)out.push({id:1000+i*20+slot,title,body,schedule:{at:when,allowWhileIdle:true},actionTypeId:type,extra:{kind:type}})};
    if(s.remWorkout&&parts.length&&!done){
      const what=parts.map(p=>PART_LABEL[p]).join(' + ');
      const [t,b]=nTone()?nPick(NPUN,seed):NPLAIN;
      push(0,atTime(day,hm(s.remTime)),'workout',t,what+'. '+b);
      if(s.remLate){const [t2,b2]=nTone()?nPick(NLATE,seed):NPLAIN;const late=Math.min(hm(s.remTime)+120,23*60+30);if(late>hm(s.remTime))push(1,atTime(day,late),'workout',t2,b2)}
    }
    if(s.remWater){
      const a=hm(s.wake),b=hm(s.sleep),c=+s.remCount,had=i===0?waterToday():0;
      if(b>a)for(let k=0;k<c;k++){if(had>=S.waterGoal*(k+1)/c)continue;const [t,bd]=nTone()?nPick(NWATER,seed+k):['Water break','Time for a glass.'];push(4+k,atTime(day,a+Math.round((b-a)*(k+0.5)/c)),'water',t,bd)}
    }
  }
  return out;
}
const NOTI={sig:'',perm:'',busy:false};
async function notiSync(force){
  const L=nPlug();if(!L||NOTI.busy||UI.pad)return;NOTI.busy=true;
  try{
    const list=notiList();const sig=JSON.stringify(list.map(n=>[n.id,n.title,n.body,n.schedule.at.getTime()]));
    if(force||sig!==NOTI.sig){
      let p=(await L.checkPermissions()).display;
      if(p!=='granted'&&list.length&&(force||!S.notiAsked)){S.notiAsked=1;save();p=(await L.requestPermissions()).display}
      NOTI.perm=p;
      const old=(await L.getPending()).notifications;if(old.length)await L.cancel({notifications:old.map(n=>({id:n.id}))});
      if(p==='granted'){if(list.length)await L.schedule({notifications:list});NOTI.sig=sig}
    }
  }catch(e){}
  NOTI.busy=false;
}
async function notiTest(){
  const L=nPlug();if(!L)return;
  try{let p=(await L.checkPermissions()).display;if(p!=='granted')p=(await L.requestPermissions()).display;NOTI.perm=p;
    if(p!=='granted'){toast('Allow notifications for Gymmy in Android settings',6000);render();return}
    const [t,b]=nTone()?nPick(NPUN,Math.floor(Math.random()*99)):NPLAIN;
    await L.schedule({notifications:[{id:999,title:t,body:b,schedule:{at:new Date(NOW()+5000),allowWhileIdle:true},actionTypeId:'workout',extra:{kind:'workout'}}]});
    toast('Test notification in 5 seconds. Lock your phone to see it.',5000);
  }catch(e){toast('Could not send a test notification')}
}
function notiAction(ev){
  const id=ev.actionId;const A=window.Capacitor.Plugins.App;
  const away=()=>{notiSync();try{A&&A.minimizeApp()}catch(e){}};
  if(id==='ignore'){away();return}
  if(id==='skip'){S.notiSkip=startOfDay(NOW());save();toast('Reminders skipped for today');away();return}
  if(id==='drank'){if(!UI.pad){addWater(250);render();toast('+250 ml logged')}away();return}
  if(UI.pad)return;
  UI.tab='home';UI.screen=null;UI.drawer=false;UI.sheet=ev.notification.extra&&ev.notification.extra.kind==='water'?'water':null;render();
}
function notiInit(){
  const L=nPlug();if(!L)return;
  const skip={id:'skip',title:'Skip today'},ignore={id:'ignore',title:'Ignore'};
  try{
    L.registerActionTypes({types:[{id:'workout',actions:[{id:'start',title:'Open workout'},skip,ignore]},{id:'water',actions:[{id:'drank',title:'+250 ml'},skip,ignore]}]}).catch(()=>{});
    L.addListener('localNotificationActionPerformed',notiAction);
  }catch(e){}
  setTimeout(notiSync,3000);setInterval(notiSync,5000);
  document.addEventListener('visibilitychange',()=>notiSync());
}
