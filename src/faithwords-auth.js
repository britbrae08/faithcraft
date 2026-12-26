// FaithWords Google OAuth code flow. Refresh credentials are encrypted in a
// Secure, HttpOnly, first-party cookie, never exposed to game JavaScript.
const ORIGIN = 'https://faithcraft.agency';
const ROOT = '/sling/auth/';
const CALLBACK = ORIGIN + ROOT + 'callback';
const CLIENT_ID = '999791744914-ceuciqlqc638itlu16h3q4bc3btqkcch.apps.googleusercontent.com';
const SCOPE = 'openid email profile https://www.googleapis.com/auth/drive.appdata';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const DRIVE = 'https://www.googleapis.com/drive/v3/files';
const UPLOAD = 'https://www.googleapis.com/upload/drive/v3/files';
const FILE_NAME = 'faithwords-progress.json';
const SESSION = '__Secure-fw-session-v50', STATE = '__Secure-fw-state-v50';
const MAX_AGE = 180*86400, MAX_BYTES = 256*1024;
const enc = new TextEncoder(), dec = new TextDecoder();
const accessCache = new Map();
const configured = env => typeof env?.FAITHWORDS_GOOGLE_CLIENT_SECRET === 'string' &&
  !!env.FAITHWORDS_GOOGLE_CLIENT_SECRET && typeof env?.FAITHWORDS_SESSION_KEY === 'string' &&
  env.FAITHWORDS_SESSION_KEY.length>=32;
const b64 = bytes => btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const unb64 = s => Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-s.length%4)%4)),c=>c.charCodeAt(0));
const random = n => b64(crypto.getRandomValues(new Uint8Array(n)));
const keyFor = async env => crypto.subtle.importKey('raw',
  await crypto.subtle.digest('SHA-256',enc.encode('faithwords-cookie-v50:'+env.FAITHWORDS_SESSION_KEY)),
  'AES-GCM',false,['encrypt','decrypt']);
async function seal(data,env,purpose) {
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const bytes=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode(purpose)},await keyFor(env),enc.encode(JSON.stringify(data))));
  return b64(iv)+'.'+b64(bytes);
}
async function unseal(raw,env,purpose) {
  try {
    if(!raw||raw.length>3800)return null;
    const [iv,body]=raw.split('.');
    const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(iv),additionalData:enc.encode(purpose)},await keyFor(env),unb64(body));
    const value=JSON.parse(dec.decode(plain));
    return value.until>Date.now()?value:null;
  }catch{return null;}
}
function readCookie(request,name) {
  const match=(request.headers.get('Cookie')||'').split(';').map(s=>s.trim()).find(s=>s.startsWith(name+'='));
  return match?.slice(name.length+1)||'';
}
function cookie(name,value,age) {
  return name+'='+value+'; Path='+ROOT+'; Secure; HttpOnly; SameSite=Lax; Max-Age='+age;
}
function headers(extra={}) {
  return new Headers({'Cache-Control':'no-store, private','Pragma':'no-cache','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff',...extra});
}
function json(data,status=200,cookies=[]) {
  const h=headers({'Content-Type':'application/json; charset=utf-8'});
  for(const value of cookies)h.append('Set-Cookie',value);
  return new Response(JSON.stringify(data),{status,headers:h});
}
function redirect(location,cookies=[]) {
  const h=headers({Location:location});
  for(const value of cookies)h.append('Set-Cookie',value);
  return new Response(null,{status:303,headers:h});
}
function failAuth() {return redirect(ORIGIN+'/sling/?google_auth=failed',[cookie(STATE,'',0)]);}
async function tokenRequest(params,env) {
  const body=new URLSearchParams({client_id:CLIENT_ID,client_secret:env.FAITHWORDS_GOOGLE_CLIENT_SECRET,...params});
  const response=await fetch(TOKEN_URL,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body,signal:AbortSignal.timeout(15000)});
  const result=await response.json();
  if(!response.ok||!result.access_token){
    const error=new Error('Google authorization failed');
    error.reauth=result.error==='invalid_grant';throw error;
  }
  return result;
}
function rememberAccess(refresh,result) {
  if(accessCache.size>=128)accessCache.delete(accessCache.keys().next().value);
  accessCache.set(refresh,{token:result.access_token,until:Date.now()+(Number(result.expires_in)||3600)*1000});
}
async function accessFor(session,env) {
  const existing=accessCache.get(session.refresh);
  if(existing?.until>Date.now()+30000)return existing.token;
  const result=await tokenRequest({grant_type:'refresh_token',refresh_token:session.refresh},env);
  rememberAccess(session.refresh,result);
  return result.access_token;
}
async function google(url,token,options={}) {
  const response=await fetch(url,{...options,headers:{...(options.headers||{}),Authorization:'Bearer '+token},signal:AbortSignal.timeout(20000)});
  if(!response.ok){const error=new Error('Google request failed');error.reauth=response.status===401;throw error;}
  return response;
}
async function loadCloud(token) {
  const query=new URLSearchParams({spaces:'appDataFolder',q:"name='"+FILE_NAME+"' and trashed=false",fields:'files(id,modifiedTime)',orderBy:'modifiedTime desc',pageSize:'1'});
  const data=await (await google(DRIVE+'?'+query,token)).json();
  const id=data.files?.[0]?.id;
  if(!id)return {id:null,snapshot:null};
  const snapshot=await (await google(DRIVE+'/'+encodeURIComponent(id)+'?alt=media',token)).json();
  return {id,snapshot};
}
async function saveCloud(token,id,snapshot) {
  if(id) {
    await google(UPLOAD+'/'+encodeURIComponent(id)+'?uploadType=media',token,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify(snapshot)});
    return;
  }
  const boundary='faithwords_'+random(12);
  const body=['--'+boundary,'Content-Type: application/json; charset=UTF-8','',JSON.stringify({name:FILE_NAME,parents:['appDataFolder']}),'--'+boundary,'Content-Type: application/json','',JSON.stringify(snapshot),'--'+boundary+'--',''].join('\r\n');
  await google(UPLOAD+'?uploadType=multipart&fields=id',token,{method:'POST',headers:{'Content-Type':'multipart/related; boundary='+boundary},body});
}
const initial = () => ({unlocked:1,lastLevel:0,hintPoints:0,completed:{},bonusWords:{},foundWords:{},hintedByLevel:{},hardRewards:{}});
const obj = value => value && typeof value==='object'&&!Array.isArray(value);
const score = p => (Number(p?.unlocked)||1)*100000+Object.values(p?.completed||{}).filter(Boolean).length*1000+
  Object.values(p?.foundWords||{}).reduce((n,a)=>n+(Array.isArray(a)?a.length:0),0);
function mergeMaps(a,b) {
  return Object.fromEntries([...new Set([...Object.keys(obj(a)?a:{}),...Object.keys(obj(b)?b:{})])].filter(k=>/^\d{1,5}$/.test(k)&&(a?.[k]||b?.[k])).map(k=>[k,true]));
}
function mergeLists(a,b) {
  return Object.fromEntries([...new Set([...Object.keys(obj(a)?a:{}),...Object.keys(obj(b)?b:{})])].filter(k=>/^\d{1,5}$/.test(k)).map(k=>[k,[...new Set([...(Array.isArray(a?.[k])?a[k]:[]),...(Array.isArray(b?.[k])?b[k]:[])])]]));
}
function mergeProgress(local,remote,preferLocal) {
  if(!obj(remote))remote=null;
  const preferred=!remote||preferLocal?local:remote;
  const result={...initial(),...preferred};
  for(const k of ['completed','hardRewards'])result[k]=mergeMaps(local[k],remote?.[k]);
  for(const k of ['bonusWords','foundWords','hintedByLevel'])result[k]=mergeLists(local[k],remote?.[k]);
  for(const k of Object.keys(result.completed)){delete result.foundWords[k];delete result.hintedByLevel[k];}
  result.unlocked=Math.max(Number(local.unlocked)||1,Number(remote?.unlocked)||1);
  result.hintPoints=Math.max(0,Math.min(200,Number(preferred.hintPoints)||0));
  return result;
}
async function syncProgress(session,payload,env) {
  const token=await accessFor(session,env);
  let cloud;
  try {cloud=await loadCloud(token);}
  catch(error){
    // Access-token expiry may occur slightly before Google's reported expiry.
    if(!error.reauth)throw error;
    accessCache.delete(session.refresh);
    const renewed=await accessFor(session,env);
    return syncWithToken(session,payload,renewed);
  }
  return syncWithToken(session,payload,token,cloud);
}
async function syncWithToken(session,payload,token,cloud=null) {
  const {id,snapshot}=cloud||await loadCloud(token);
  const local=payload.progress, remote=snapshot?.progress;
  const remoteAt=Number(snapshot?.editedAt||snapshot?.savedAt)||0;
  const localAt=Math.max(0,Math.min(Date.now()+300000,Number(payload.editedAt)||0));
  const preferLocal=localAt?localAt>=remoteAt:score(local)>score(remote);
  const progress=mergeProgress(local,remote,preferLocal);
  const editedAt=Math.max(localAt,remoteAt)||Date.now();
  if(!remote||JSON.stringify(progress)!==JSON.stringify(remote)){
    await saveCloud(token,id,{version:1,savedAt:Date.now(),editedAt,progress});
  }
  return {account:session.account,progress,editedAt};
}
async function readPayload(request) {
  const text=await request.text();
  if(enc.encode(text).length>MAX_BYTES)throw Error('Payload too large');
  return JSON.parse(text);
}
export async function handleFaithwordsAuth(request,env,ctx) {
  const url=new URL(request.url), action=url.pathname.slice(ROOT.length);
  if(url.origin!==ORIGIN)return json({error:'Not found'},404);
  const active=configured(env);
  if(action==='session'&&request.method==='GET') {
    const session=active?await unseal(readCookie(request,SESSION),env,SESSION):null;
    return json({configured:active,account:session?.account||null});
  }
  // Same-site, JSON-only mutations. No cross-origin credentials or CORS grants.
  if(action==='logout'||action==='sync'){
    if(request.method!=='POST'||request.headers.get('Origin')!==ORIGIN||
      !request.headers.get('Content-Type')?.startsWith('application/json'))return json({error:'Forbidden'},403);
    if(action==='logout'){
      if(active){const s=await unseal(readCookie(request,SESSION),env,SESSION);if(s)accessCache.delete(s.refresh);}
      return json({ok:true},200,[cookie(SESSION,'',0),cookie(STATE,'',0)]);
    }
    if(!active)return json({error:'Automatic sync is not configured'},503);
    const session=await unseal(readCookie(request,SESSION),env,SESSION);
    if(!session)return json({error:'Authorization required'},401,[cookie(SESSION,'',0)]);
    let payload;
    try{payload=await readPayload(request);}catch{return json({error:'Invalid progress'},400);}
    if(!obj(payload?.progress)||payload.account!==session.account)return json({error:'Account mismatch or invalid progress'},400);
    // Once a valid exit save arrives, continue the request if the page disconnects.
    const task=syncProgress(session,payload,env);
    ctx?.waitUntil?.(task.catch(()=>{}));
    try{return json(await task);}
    catch(error){
      if(error.reauth){accessCache.delete(session.refresh);return json({error:'Authorization required'},401,[cookie(SESSION,'',0)]);}
      return json({error:'Cloud temporarily unavailable'},502);
    }
  }
  if(!active)return json({error:'Automatic sync is not configured'},503);
  if(request.method!=='GET')return json({error:'Method not allowed'},405);
  if(action==='login'){
    const hint=url.searchParams.get('account')||'';
    const account=/^\d{1,40}$/.test(hint)?hint:'';
    const state=random(24), verifier=random(48);
    const challenge=b64(new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(verifier))));
    const value=await seal({state,verifier,account,until:Date.now()+600000},env,STATE);
    const params=new URLSearchParams({client_id:CLIENT_ID,redirect_uri:CALLBACK,response_type:'code',scope:SCOPE,
      access_type:'offline',prompt:account?'consent':'consent select_account',state,code_challenge:challenge,code_challenge_method:'S256'});
    if(account)params.set('login_hint',account);
    return redirect('https://accounts.google.com/o/oauth2/v2/auth?'+params,[cookie(STATE,value,600)]);
  }
  if(action==='callback'){
    const state=await unseal(readCookie(request,STATE),env,STATE);
    const code=url.searchParams.get('code');
    if(!state||state.state!==url.searchParams.get('state')||!code||url.searchParams.has('error'))return failAuth();
    try{
      const result=await tokenRequest({grant_type:'authorization_code',code,redirect_uri:CALLBACK,code_verifier:state.verifier},env);
      if(!result.refresh_token)return failAuth();
      const profile=await(await google('https://openidconnect.googleapis.com/v1/userinfo',result.access_token)).json();
      const account=String(profile.sub||'');
      if(!/^\d{1,40}$/.test(account)||(state.account&&account!==state.account))return failAuth();
      if(result.scope&&!result.scope.split(' ').includes('https://www.googleapis.com/auth/drive.appdata'))return failAuth();
      const value=await seal({account,refresh:result.refresh_token,until:Date.now()+MAX_AGE*1000},env,SESSION);
      if(value.length>3500)return failAuth();
      rememberAccess(result.refresh_token,result);
      return redirect(ORIGIN+'/sling/',[cookie(SESSION,value,MAX_AGE),cookie(STATE,'',0)]);
    }catch{return failAuth();}
  }
  return json({error:'Not found'},404);
}
