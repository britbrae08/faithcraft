// Private singleton leaderboard, using the existing SQLite Durable Object binding.
// Account IDs are keys only; all public row projections omit them.
import { FaithWordsRewardsCore } from './faithwords-reward-core.js';
import levels from './faithwords-leaderboard-levels.js';

export function cleanName(value){
 if(typeof value!=='string')return '';
 const name=value.normalize('NFKC').trim().replace(/\s+/gu,' ');
 if(!name||[...name].length>30||/[\p{C}@<>]/u.test(name)||/https?:|www\./iu.test(name))return '';
 return name;
}
export function lifetimePoints(progress){
 if(!progress||typeof progress!=='object')return 0;
 const xp=FaithWordsRewardsCore.stats(progress,levels).xp;
 return Number.isFinite(xp)?Math.max(0,Math.min(1000000000,Math.floor(xp))):0;
}
// Only publish awards backed by a complete normal-journey save.
export function grandPrizeDate(progress){
 if(FaithWordsRewardsCore.grandCount(progress)!==300)return null;
 return FaithWordsRewardsCore.awardGrandPrize(progress)?.at||null;
}
export async function leaderboardCall(env,action,account,payload={}){
 const binding=env.FAITHWORDS_PROGRESS;
 if(!binding)throw Error('Leaderboard unavailable');
 const stub=binding.get(binding.idFromName('faithwords:global-leaderboard:v1'));
 return stub.fetch('https://faithwords.internal/leaderboard-'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({account,...payload})});
}
const response=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store, private','X-Content-Type-Options':'nosniff'}});
export async function leaderboardStorage(storage,action,data){
 if(!/^\d{1,40}$/.test(data?.account||''))return response({error:'Invalid account'},400);
 const sql=storage.sql;
 sql.exec('CREATE TABLE IF NOT EXISTS leaderboard (account TEXT PRIMARY KEY, name TEXT NOT NULL, points INTEGER NOT NULL CHECK(points >= 0))');
 // Existing leaderboards are migrated in place; no player rows are dropped.
 if(!sql.exec('PRAGMA table_info(leaderboard)').toArray().some(column=>column.name==='grand_prize_at'))sql.exec('ALTER TABLE leaderboard ADD COLUMN grand_prize_at TEXT');
 sql.exec('CREATE INDEX IF NOT EXISTS leaderboard_points ON leaderboard(points DESC, name COLLATE NOCASE, account)');
 const account=data.account;
 const points=Number.isFinite(data.points)?Math.max(0,Math.min(1000000000,Math.floor(data.points))):0;
 const awarded=FaithWordsRewardsCore.mergePrize({at:data.grandPrizeAwardedAt},null)?.at||null;
 if(action==='leaderboard-update'){
  // Update existing named profiles only; signing in alone never publishes identity.
  sql.exec('UPDATE leaderboard SET points=MAX(points, ?), grand_prize_at=CASE WHEN grand_prize_at IS NULL THEN ? WHEN ? IS NULL THEN grand_prize_at ELSE MIN(grand_prize_at, ?) END WHERE account=?',points,awarded,awarded,awarded,account);
  return response({ok:true});
 }
 if(action==='leaderboard-name'){
  const name=cleanName(data.name);
  if(!name)return response({error:'Choose a display name of 1–30 characters, without email addresses or links.'},400);
  sql.exec('INSERT INTO leaderboard(account,name,points,grand_prize_at) VALUES(?,?,?,?) ON CONFLICT(account) DO UPDATE SET name=excluded.name,points=MAX(leaderboard.points,excluded.points),grand_prize_at=CASE WHEN leaderboard.grand_prize_at IS NULL THEN excluded.grand_prize_at WHEN excluded.grand_prize_at IS NULL THEN leaderboard.grand_prize_at ELSE MIN(leaderboard.grand_prize_at,excluded.grand_prize_at) END',account,name,points,awarded);
 }else if(action==='leaderboard-hide'){
  sql.exec('DELETE FROM leaderboard WHERE account=?',account);
 }else if(action!=='leaderboard-list')return response({error:'Not found'},404);
 const offset=Number.isSafeInteger(data.offset)?Math.max(0,Math.min(10000000,data.offset)):0;
 const own=sql.exec('SELECT name FROM leaderboard WHERE account=?',account).toArray()[0];
 const rows=sql.exec('SELECT rank,name,points,grand_prize_at FROM (SELECT RANK() OVER (ORDER BY points DESC) AS rank, name,points,account,grand_prize_at FROM leaderboard) ORDER BY points DESC,name COLLATE NOCASE,account LIMIT 101 OFFSET ?',offset).toArray();
 return response({name:own?.name||'',offset,more:rows.length>100,rows:rows.slice(0,100).map(({rank,name,points,grand_prize_at})=>({rank,name,points,...(grand_prize_at?{grandPrizeAwardedAt:grand_prize_at}:{})}))});
}
