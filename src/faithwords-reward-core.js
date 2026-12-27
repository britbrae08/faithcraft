const rewardScope={};
/* FaithWords reward model. This same merge code is used on the cloud server. */
(function(root){
'use strict';
const obj=x=>x&&typeof x==='object'&&!Array.isArray(x)?x:{};
const num=x=>Math.max(0,Math.floor(Number(x)||0));
const keys=(a,b)=>[...new Set([...Object.keys(obj(a)),...Object.keys(obj(b))])].sort();
const union=(a,b,cap=Infinity)=>[...new Set([...(Array.isArray(a)?a:[]),...(Array.isArray(b)?b:[])])].sort().slice(0,cap);
const maxmap=(a,b)=>Object.fromEntries(keys(a,b).filter(k=>/^\d{1,4}$/.test(k)).map(k=>[k,Math.max(num(a?.[k]),num(b?.[k]))]));
const grandCount=p=>Array.from({length:300},(_,i)=>p?.completed?.[i]===true).filter(Boolean).length;
function prizeDate(value){
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}T/.test(value))return '';
 const t=Date.parse(value);return Number.isFinite(t)&&t>0&&t<=Date.now()+300000?new Date(t).toISOString():'';
}
function mergePrize(a,b){
 const dates=[prizeDate(a?.at),prizeDate(b?.at)].filter(Boolean).sort();
 return dates.length?{at:dates[0],seen:!!(a?.seen||b?.seen)}:null;
}
function awardGrandPrize(p,now=new Date()){
 if(grandCount(p)!==300)return null;
 const r=ensure(p);
 const existing=mergePrize(r.grandPrize,null);
 if(existing){r.grandPrize=existing;return existing;}
 return r.grandPrize={at:now.toISOString(),seen:false};
}
const reviewFields=['hintsUsed','invalidGuesses','longestCombo','attemptBonusWords','stars','bestStars','xpEarned','hardBonus','sectionBonus','bonusWordsFound'];
function cleanReview(value){
 if(!value||!Number.isFinite(value.at)||value.at<=0)return null;
 const out={at:value.at,sectionDone:!!value.sectionDone};
 for(const k of reviewFields)out[k]=Math.min(k==='stars'||k==='bestStars'?3:1000000,num(value[k]));
 return out;
}
function mergeReviews(a,b){
 const result={};
 for(const k of keys(a,b).filter(k=>/^\d{1,3}$/.test(k)&&Number(k)<300)){
  const x=cleanReview(a?.[k]),y=cleanReview(b?.[k]);
  if(x||y)result[k]=!y||x&&x.at>=y.at?x:y;
 }
 return result;
}
function recordReview(p,index,detail){
 const r=ensure(p);r.latestCompletion ||= {};
 const previous=r.latestCompletion[index];
 r.latestCompletion[index]=cleanReview({...detail,at:Math.max(Date.now(),(previous?.at||0)+1)});
}
function merge(a,b,preferA=true){
 a=obj(a);b=obj(b);
 const days={};
 for(const k of keys(a.days,b.days).filter(k=>/^\d{4}-\d{2}-\d{2}$/.test(k))){
  const x=obj(a.days?.[k]),y=obj(b.days?.[k]);
  days[k]={l:union(x.l,y.l,10),w:union(x.w,y.w,25),b:union(x.b,y.b,10),d:Math.max(num(x.d),num(y.d)),m:Math.max(num(x.m),num(y.m))};
 }
 const solved={};
 for(const k of keys(a.solved,b.solved).filter(k=>/^\d{1,4}$/.test(k)))solved[k]=(num(a.solved?.[k])|num(b.solved?.[k]))>>>0;
 const attempts={};
 for(const k of keys(a.attempts,b.attempts).filter(k=>/^\d{1,4}$/.test(k))){
  const x=obj(a.attempts?.[k]),y=obj(b.attempts?.[k]);const p=num(x.t)>=num(y.t)?x:y;
  attempts[k]={t:num(p.t),h:num(p.h),e:num(p.e),c:num(p.c),best:num(p.best),b:num(p.b)};
 }
 const rush={};
 for(const k of ['3','5','survival'])rush[k]=Math.max(num(a.rush?.[k]),num(b.rush?.[k]));
 const preferred=preferA?a:b,other=preferA?b:a;
 const cosmetics={...obj(other.cosmetics),...obj(preferred.cosmetics)};
 return {v:1,solved,stars:maxmap(a.stars,b.stars),combos:maxmap(a.combos,b.combos),attempts,days,rush,cosmetics,grandPrize:mergePrize(a.grandPrize,b.grandPrize),latestCompletion:mergeReviews(a.latestCompletion,b.latestCompletion)};
}
const ranks=[['Seedling',0],['Seeker',250],['Pilgrim',750],['Explorer',1500],['Word Scholar',3000],['Word Master',6000],['Champion',12000],['Legend',25000],['Master of the Journey',40000]];
const dayKey=(d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
function shiftDay(key,n){const [y,m,d]=key.split('-').map(Number);return dayKey(new Date(y,m-1,d+n,12));}
function weekKey(key){const [y,m,d]=key.split('-').map(Number);const date=new Date(y,m-1,d,12);return shiftDay(key,-date.getDay());}
const frequency=new Map();let lastLevels=null;
function classify(word,levels){
 if(lastLevels!==levels){lastLevels=levels;frequency.clear();for(const l of levels||[])for(const w of l.words||[])frequency.set(w,(frequency.get(w)||0)+1);}
 const n=word.length,rare=n>=8&&(frequency.get(word)||0)<=1;
 return rare?'Brilliant':n>=8?'Magnificent':n>=6?'Amazing':n>=5?'Excellent':'Good Word';
}
function wordXP(word,levels){return word.length+(classify(word,levels)==='Brilliant'?6:0)}
function todayRow(r,key=dayKey()){return r.days[key]||{l:[],w:[],b:[],d:0,m:0}}
function challenges(r,key=dayKey(),weekly=false){
 let rows=[todayRow(r,key)];
 if(weekly){const start=weekKey(key);rows=Array.from({length:7},(_,i)=>todayRow(r,shiftDay(start,i)));}
 return [
  {name:weekly?'Complete 10 levels':'Complete 3 levels',value:rows.reduce((n,v)=>n+v.l.length,0),goal:weekly?10:3,xp:weekly?100:30},
  {name:weekly?'Discover 25 long words':'Discover 5 long words',value:rows.reduce((n,v)=>n+v.w.length,0),goal:weekly?25:5,xp:weekly?100:25},
  {name:weekly?'Discover 10 bonus words':'Discover 3 bonus words',value:rows.reduce((n,v)=>n+v.b.length,0),goal:weekly?10:3,xp:weekly?75:20}
 ];
}
function streak(r,key=dayKey()){
 let count=0,grace=false,k=key;
 if(!r.days[k])k=shiftDay(k,-1);
 for(let i=0;i<4000;i++,k=shiftDay(k,-1)){
  if(r.days[k]){count++;continue;}
  if(!grace&&r.days[shiftDay(k,-1)]){grace=true;continue;}
  break;
 }
 return {count,grace};
}
function ensure(p){
 if(!p.rewards||p.rewards.v!==1)p.rewards=merge(p.rewards,null);
 return p.rewards;
}
function stats(p,levels){
 const r=ensure(p),completed=Object.keys(obj(p.completed)).filter(k=>p.completed[k]).map(Number).filter(i=>levels[i]);
 let xp=0,words=0,brilliant=0,bonus=0,long=0,stars=0,perfect=0,combo=0,sections=0;
 const solved=new Set([...Object.keys(r.solved),...Object.keys(obj(p.foundWords)),...completed.map(String)]);
 for(const k of solved){const l=levels[Number(k)];if(!l)continue;const mask=num(r.solved[k]);const done=!!p.completed?.[k];const existing=new Set(p.foundWords?.[k]||[]);
  l.words.forEach((w,i)=>{if(done||((mask>>>i)&1)||existing.has(i)){words++;xp+=wordXP(w,levels);if(w.length>=5)long++;if(classify(w,levels)==='Brilliant')brilliant++;}});
 }
 for(const list of Object.values(obj(p.bonusWords)))for(const word of new Set(Array.isArray(list)?list:[])){if(typeof word!=='string'||!/^[A-Z]{3,30}$/.test(word))continue;bonus++;words++;xp+=wordXP(word,levels);if(word.length>=5)long++;if(classify(word,levels)==='Brilliant')brilliant++;}
 for(const i of completed){const s=Math.max(1,Math.min(3,num(r.stars[i])));stars+=s;if(s===3)perfect++;xp+=30+(s-1)*10;}
 for(const v of Object.values(r.combos)){combo=Math.max(combo,num(v));for(const n of [3,5,10,20])if(v>=n)xp+=n;}
 for(let i=0;i+9<levels.length;i+=10)if(Array.from({length:10},(_,n)=>p.completed?.[i+n]).every(Boolean)){sections++;xp+=50;if((i+10)%50===0)xp+=100;}
 // Preserve the historical Monday-based weekly XP floor at the Sunday cutover.
 // The same deterministic calculation is used on all devices and on the server.
 const cutover='2026-12-27',historicDays={},newDays={};
 for(const key of Object.keys(r.days)){
  (key<cutover?historicDays:newDays)[key]=r.days[key];
  for(const c of challenges(r,key))if(c.value>=c.goal)xp+=c.xp;
  if(r.days[key].d)xp+=25;if(r.days[key].m)xp+=15;
 }
 function weeklyXP(days,monday=false){
  const groups=new Map();
  for(const key of Object.keys(days)){
   const start=monday?weekKey(shiftDay(key,-1)):weekKey(key);
   const row=groups.get(start)||{l:0,w:0,b:0};
   row.l+=days[key].l.length;row.w+=days[key].w.length;row.b+=days[key].b.length;groups.set(start,row);
  }
  let total=0;for(const row of groups.values())total+=(row.l>=10?100:0)+(row.w>=25?100:0)+(row.b>=10?75:0);
  return total;
 }
 xp+=Math.max(weeklyXP(historicDays,true),weeklyXP(historicDays))+weeklyXP(newDays);
 const rank=ranks.reduce((n,v,i)=>xp>=v[1]?i:n,0);
 return {xp,rank,words,brilliant,bonus,long,stars,perfect,combo,sections,completed:completed.length,days:Object.keys(r.days).length,streak:streak(r).count,rush:r.rush};
}
function attempt(r,index,partial=false){
 let a=r.attempts[index];
 if(!a){a={t:Date.now(),h:partial?1:0,e:partial?1:0,c:0,best:0,b:0};r.attempts[index]=a;}
 return a;
}
function start(p,index,partial=false,replay=false){
 const r=ensure(p);if(replay)delete r.attempts[index];attempt(r,index,partial);
}
function note(p,index,event,levels){
 const r=ensure(p),a=attempt(r,index),date=dayKey(),mode=event.mode||'normal';
 const day=r.days[date]||{l:[],w:[],b:[],d:0,m:0};
 const isNormal=mode==='normal',word=event.word||'';
 if(event.type==='word'||event.type==='bonus'){
  a.c++;a.best=Math.max(a.best,a.c);a.t=Date.now();
  if(event.type==='bonus')a.b++;
  if(isNormal){r.combos[index]=Math.max(num(r.combos[index]),a.best);if(event.type==='word'){const j=levels[index]?.words.indexOf(word);if(j>=0&&j<32)r.solved[index]=((num(r.solved[index]))|(1<<j))>>>0;}}
  if(word.length>=5)day.w=union(day.w,[word],25);
  if(event.type==='bonus')day.b=union(day.b,[word],10);
 }else if(event.type==='invalid'){a.e++;a.c=0;a.t=Date.now();}
 else if(event.type==='hint'){a.h++;a.t=Date.now();}
 else if(event.type==='complete'){
  if(isNormal){
   const stars=a.h?1:a.e?2:3;
   r.stars[index]=Math.max(num(r.stars[index]),stars);
   day.l=union(day.l,[index],10);
  }else if(mode==='daily')day.d=1;else if(mode==='mini')day.m=1;
  delete r.attempts[index];
 }
 if(['word','bonus','complete'].includes(event.type))r.days[date]=day;
 return {...a};
}
const trophies=[];
function milestones(metric,thresholds,label,icon){for(const n of thresholds)trophies.push({id:metric+n,metric,n,name:label+' '+n,icon});}
milestones('completed',[1,5,10,25,50,75,100,125,150,175,200,225,250,275,300],'Journey','✦');
milestones('words',[10,50,100,250,500,1000,2000,3000,5000],'Word Hunter','⌕');
milestones('bonus',[5,10,25,50,100,250,500],'Hidden Treasure','◆');
milestones('brilliant',[1,5,10,25,50,100],'Brilliant Mind','✧');
milestones('perfect',[1,5,10,25,50,100,200,300],'Perfect Puzzle','★');
milestones('combo',[3,5,10,20],'On a Roll','♨');
milestones('days',[3,7,14,30,60,100,365],'Faithful Journey','☀');
milestones('sections',[1,5,10,20,30],'Trailblazer','⛰');
trophies.push({id:'secret',metric:'long',n:777,name:'Hidden Light',icon:'✺',secret:true});
const cosmetics=[
 {type:'wheel',id:'classic',label:'Classic',rank:0},{type:'wheel',id:'olive',label:'Olive wood',rank:1},{type:'wheel',id:'marble',label:'Ivory marble',rank:3},{type:'wheel',id:'gold',label:'Golden mosaic',rank:5},
 {type:'landscape',id:'classic',label:'Natural',rank:0},{type:'landscape',id:'dawn',label:'Golden dawn',rank:2},{type:'landscape',id:'blue',label:'Mountain twilight',rank:4},{type:'landscape',id:'rose',label:'Rose valley',rank:6},
 {type:'sound',id:'classic',label:'Concert harp',rank:0},{type:'sound',id:'celtic',label:'Celtic harp',rank:2},{type:'sound',id:'piano',label:'Soft piano',rank:4},
 {type:'verse',id:'classic',label:'Classic',rank:0},{type:'verse',id:'parchment',label:'Parchment',rank:1},{type:'verse',id:'illuminated',label:'Illuminated gold',rank:5}
];
root.FaithWordsRewardsCore=Object.freeze({recordReview,cleanReview,mergeReviews,grandCount,awardGrandPrize,mergePrize,merge,ensure,start,note,stats,classify,wordXP,challenges,streak,dayKey,weekKey,shiftDay,ranks,trophies,cosmetics});
})(rewardScope);
export const FaithWordsRewardsCore=rewardScope.FaithWordsRewardsCore;
