// Authorized NIV display. No scraped text, private data, or persistent passage cache.
import levels from './faithwords-leaderboard-levels.js';
const references=new Set(levels.map(l=>l.verse));
const books={"Genesis":"GEN","Exodus":"EXO","Deuteronomy":"DEU","Judges":"JDG","Joshua":"JOS","1 Samuel":"1SA","Psalm":"PSA","Proverbs":"PRO","Isaiah":"ISA","Lamentations":"LAM","Numbers":"NUM","Matthew":"MAT","Mark":"MRK","Luke":"LUK","John":"JHN","Acts":"ACT","Romans":"ROM","1 Corinthians":"1CO","Galatians":"GAL","Ephesians":"EPH","Philippians":"PHP","Colossians":"COL","1 Thessalonians":"1TH","2 Timothy":"2TI","Hebrews":"HEB","James":"JAS","1 Peter":"1PE","1 John":"1JN","Revelation":"REV"};
export function passageId(ref){
 const m=/^(.+?) (\d+)(?::(\d+)(?:[-–](\d+))?)?$/.exec(ref);
 if(!m||!books[m[1]])return '';
 return books[m[1]]+'.'+m[2]+(m[3]?'.'+m[3]+(m[4]?'-'+m[4]:''):'');
}
export async function serveFaithWordsScripture(request,env){
 const reply=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=UTF-8','Cache-Control':'no-store, private','X-Robots-Tag':'noindex','X-Content-Type-Options':'nosniff'}});
 if(request.method!=='GET')return reply({error:'Method not allowed'},405);
 const ref=new URL(request.url).searchParams.get('ref')||'';
 if(!references.has(ref)||!passageId(ref))return reply({error:'Unknown reference'},404);
 // Configure only after accepting the NIV publisher licence in YouVersion Platform.
 const key=env.FAITHWORDS_YVP_APP_KEY;
 if(!key)return reply({error:'Licensed NIV access not configured'},503);
 const root='https://api.youversion.com/v1/bibles/111';
 const options={headers:{'X-YVP-App-Key':key,'Accept':'application/json'},signal:AbortSignal.timeout(8000)};
 try{
  const meta=await fetch(root,options);
  if(!meta.ok)return reply({error:'NIV unavailable'},503);
  const version=await meta.json();
  if(version.abbreviation!=='NIV'||typeof version.copyright!=='string'||!version.copyright.trim())return reply({error:'NIV unavailable'},503);
  const passage=await fetch(root+'/passages/'+encodeURIComponent(passageId(ref))+'?format=text',options);
  if(!passage.ok)return reply({error:'NIV unavailable'},503);
  const data=await passage.json();
  if(typeof data.content!=='string'||!data.content.trim())return reply({error:'NIV unavailable'},503);
  return reply({reference:ref,translation:'NIV',text:data.content,copyright:version.copyright});
 }catch{return reply({error:'NIV unavailable'},503);}
}
