'use strict';
const crypto=require('node:crypto');
const origin='https://www.mastergamer.com.au', redirect=origin+'/api/casthatch-auth', home=origin+'/casthatch/';
const stateCookie='__Host-casthatch_state', sessionCookie='__Host-casthatch_session';
const rnd=()=>crypto.randomBytes(32).toString('base64url');
function config(){try{const c=JSON.parse(process.env.CASTHATCH_AUTH_CONFIG||'{}');if(typeof c.client_id==='string'&&typeof c.client_secret==='string'&&typeof c.session_key==='string'&&Buffer.from(c.session_key,'base64').length===32&&Array.isArray(c.pilot_emails)&&c.pilot_emails.length)return c}catch{}return null}
function seal(c,obj){const iv=crypto.randomBytes(12),a=crypto.createCipheriv('aes-256-gcm',Buffer.from(c.session_key,'base64'),iv);const data=Buffer.concat([a.update(JSON.stringify(obj)),a.final()]);return Buffer.concat([iv,a.getAuthTag(),data]).toString('base64url')}
function unseal(c,s,kind){try{if(!s||s.length>4096)return null;const raw=Buffer.from(s,'base64url'),d=crypto.createDecipheriv('aes-256-gcm',Buffer.from(c.session_key,'base64'),raw.subarray(0,12));d.setAuthTag(raw.subarray(12,28));const v=JSON.parse(Buffer.concat([d.update(raw.subarray(28)),d.final()]));return v.kind===kind&&v.exp>Date.now()?v:null}catch{return null}}
function cookie(n,v,age){return n+'='+v+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age='+age}
function cookies(req){return Object.fromEntries((req.headers.cookie||'').split(';').map(x=>x.trim().split('=')).filter(x=>x.length===2))}
function json(res,code,v){res.statusCode=code;res.setHeader('Content-Type','application/json; charset=utf-8');res.end(JSON.stringify(v))}
function go(res,url){res.statusCode=303;res.setHeader('Location',url);res.end()}
async function verify(c,id,nonce){const parts=id.split('.');if(parts.length!==3)throw Error('token');
const [h,p,s]=parts;const header=JSON.parse(Buffer.from(h,'base64url')),v=JSON.parse(Buffer.from(p,'base64url'));if(header.alg!=='RS256'||!header.kid)throw Error('algorithm');
const resp=await fetch('https://www.googleapis.com/oauth2/v3/certs',{signal:AbortSignal.timeout(10000)});if(!resp.ok)throw Error('keys');const {keys}=await resp.json();const jwk=keys.find(k=>k.kid===header.kid&&k.kty==='RSA');if(!jwk||!crypto.verify('RSA-SHA256',Buffer.from(h+'.'+p),crypto.createPublicKey({key:jwk,format:'jwk'}),Buffer.from(s,'base64url')))throw Error('signature');
const t=Math.floor(Date.now()/1000);if(!['accounts.google.com','https://accounts.google.com'].includes(v.iss)||v.aud!==c.client_id||(v.azp&&v.azp!==c.client_id)||!Number.isFinite(v.exp)||!Number.isFinite(v.iat)||v.exp<=t||v.iat>t+60||v.nonce!==nonce||v.email_verified!==true||typeof v.sub!=='string'||typeof v.email!=='string'||!c.pilot_emails.includes(v.email.toLowerCase()))throw Error('claims');return v}
module.exports=async function(req,res){res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('X-Robots-Tag','noindex, nofollow');
const q=new URL(req.url,origin).searchParams,action=q.get('action'),c=config();
if(req.method==='GET'&&action==='status'){const s=c&&unseal(c,cookies(req)[sessionCookie],'session');return json(res,200,{configured:!!c,user:s?{name:s.name}:null,pilot:true,connectionsEnabled:false})}
if(!c)return json(res,503,{error:'Sign-in is not configured yet'});
if(req.method==='POST'&&action==='logout'){if(req.headers.origin!==origin)return json(res,403,{error:'Origin not allowed'});res.setHeader('Set-Cookie',cookie(sessionCookie,'',0));return json(res,200,{ok:true})}
if(req.method!=='GET')return json(res,405,{error:'Method not allowed'});
if(action==='start'){const state=rnd(),nonce=rnd(),verifier=rnd();res.setHeader('Set-Cookie',cookie(stateCookie,seal(c,{kind:'state',state,nonce,verifier,exp:Date.now()+600000}),600));const u=new URL('https://accounts.google.com/o/oauth2/v2/auth');u.search=new URLSearchParams({client_id:c.client_id,redirect_uri:redirect,response_type:'code',scope:'openid email profile',state,nonce,code_challenge_method:'S256',code_challenge:crypto.createHash('sha256').update(verifier).digest('base64url'),prompt:'select_account'});return go(res,u.toString())}
if(q.has('code')||q.has('error')){const s=unseal(c,cookies(req)[stateCookie],'state');res.setHeader('Set-Cookie',cookie(stateCookie,'',0));if(!s||s.state!==q.get('state')||q.has('error'))return go(res,home+'?error=signin');
try{const r=await fetch('https://oauth2.googleapis.com/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({code:q.get('code'),client_id:c.client_id,client_secret:c.client_secret,redirect_uri:redirect,grant_type:'authorization_code',code_verifier:s.verifier}),signal:AbortSignal.timeout(10000)});if(!r.ok)throw Error('exchange');const {id_token}=await r.json();const v=await verify(c,id_token,s.nonce);res.setHeader('Set-Cookie',[cookie(stateCookie,'',0),cookie(sessionCookie,seal(c,{kind:'session',sub:v.sub,name:String(v.name||'CastHatch user').slice(0,100),exp:Date.now()+3600000}),3600)]);return go(res,home)}catch{return go(res,home+'?error=signin')}}
return json(res,404,{error:'Not found'})};
