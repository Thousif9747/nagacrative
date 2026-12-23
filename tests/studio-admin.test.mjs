import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createHash,generateKeyPairSync,sign,randomBytes} from 'node:crypto';
import {readFile} from 'node:fs/promises';
const require=createRequire(import.meta.url);require('tsx/cjs');
const oidc=require('../lib/studio-oidc.ts');
const {createStudioData}=require('../lib/studio-data.ts');

const envKeys=['STUDIO_OIDC_ISSUER','STUDIO_OIDC_CLIENT_ID','STUDIO_OIDC_CLIENT_SECRET','STUDIO_OIDC_REDIRECT_URI','STUDIO_SESSION_SECRET','PG_CONNECTION_STRING','PG_LOCAL_SOCKET'];
function withEnv(values,fn){
 const saved=Object.fromEntries(envKeys.map(k=>[k,process.env[k]]));
 try{for(const k of envKeys)delete process.env[k];Object.assign(process.env,values);return fn()}
 finally{for(const k of envKeys){if(saved[k]===undefined)delete process.env[k];else process.env[k]=saved[k]}}
}
const secret='x'.repeat(40);
const validEnv={STUDIO_OIDC_ISSUER:'https://id.example.invalid',STUDIO_OIDC_CLIENT_ID:'nck-admin',STUDIO_OIDC_CLIENT_SECRET:'secret-value',STUDIO_OIDC_REDIRECT_URI:'https://studio.example.invalid/api/admin/auth/callback',STUDIO_SESSION_SECRET:secret,PG_CONNECTION_STRING:'postgresql://user@host/nck'};

test('OIDC config fails closed when any setting is missing or insecure',()=>{
 withEnv({},()=>assert.equal(oidc.oidcConfig(),null));
 for(const key of Object.keys(validEnv).filter(k=>k.startsWith('STUDIO_'))){
  withEnv({...validEnv,[key]:''},()=>assert.equal(oidc.oidcConfig(),null,`expected ${key} to be required`));
 }
 withEnv({...validEnv,STUDIO_SESSION_SECRET:'short'},()=>assert.equal(oidc.oidcConfig(),null));
 withEnv({...validEnv,STUDIO_OIDC_ISSUER:'http://evil.invalid'},()=>assert.equal(oidc.oidcConfig(),null));
 withEnv({...validEnv,STUDIO_OIDC_REDIRECT_URI:'http://studio.example.invalid/cb'},()=>assert.equal(oidc.oidcConfig(),null));
 withEnv(validEnv,()=>assert.ok(oidc.oidcConfig()));
});

test('session and state cookies are purpose-separated, signed, expiring, and reject tampering',()=>{
 const token=oidc.issueSession('Owner@Example.invalid',secret);
 const session=oidc.readSession(token,secret);
 assert.equal(session.email,'owner@example.invalid');
 assert.equal(session.email_verified,true);
 assert.ok(session.exp>Math.floor(Date.now()/1000));
 assert.equal(oidc.readSession(token,'y'.repeat(40)),null);
 assert.equal(oidc.readSession(token.slice(0,-2)+'xx',secret),null);
 assert.equal(oidc.readSession(oidc.signPayload('oidc-state',{email:'owner@example.invalid',email_verified:true,exp:session.exp},secret),secret),null);
 assert.equal(oidc.readSession(oidc.signPayload('admin-session',{email:'owner@example.invalid',email_verified:true,exp:1},secret),secret),null);
 assert.equal(oidc.readSession(oidc.signPayload('admin-session',{email:'owner@example.invalid',email_verified:false,exp:session.exp},secret),secret),null);
 const state=oidc.signPayload('oidc-state',{state:'abc',nonce:'n1',verifier:'v1',exp:session.exp},secret);
 assert.equal(oidc.readPayload('oidc-state',state,secret).state,'abc');
 assert.equal(oidc.readPayload('admin-session',state,secret),null);
});

test('CSRF tokens bind to the current session and expiry',()=>{
 const session=oidc.readSession(oidc.issueSession('owner@example.invalid',secret),secret);
 const token=oidc.csrfToken(session,secret);
 assert.equal(oidc.verifyCsrf(session,token,secret),true);
 assert.equal(oidc.verifyCsrf(session,undefined,secret),false);
 assert.equal(oidc.verifyCsrf(session,token.slice(0,-3)+'abc',secret),false);
 assert.equal(oidc.verifyCsrf({...session,email:'other@example.invalid'},token,secret),false);
 assert.equal(oidc.verifyCsrf({...session,exp:1},token,secret),false);
});

test('PKCE challenge is SHA-256 base64url and authorization URL carries state, nonce and S256',()=>{
 const verifier=randomBytes(32).toString('base64url');
 assert.equal(oidc.pkceChallenge(verifier),createHash('sha256').update(verifier).digest('base64url'));
 withEnv(validEnv,()=>{
  const url=new URL(oidc.buildAuthorizationUrl('https://id.example.invalid/authorize',oidc.oidcConfig(),'state-1','nonce-1',oidc.pkceChallenge(verifier)));
  assert.equal(url.searchParams.get('state'),'state-1');
  assert.equal(url.searchParams.get('nonce'),'nonce-1');
  assert.equal(url.searchParams.get('code_challenge_method'),'S256');
  assert.equal(url.searchParams.get('code_challenge'),oidc.pkceChallenge(verifier));
  assert.equal(url.searchParams.get('response_type'),'code');
  assert.throws(()=>oidc.buildAuthorizationUrl('http://evil.invalid/authorize',oidc.oidcConfig(),'s','n','c'));
 });
});

test('OIDC ID token verification (jose) checks key selection, algorithm, issuer, audience, nonce, expiry and verified email',async()=>{
 const {publicKey,privateKey}=generateKeyPairSync('rsa',{modulusLength:2048});
 const jwk={...publicKey.export({format:'jwk'}),kid:'sig-key',alg:'RS256',use:'sig'};
 const encKey={...publicKey.export({format:'jwk'}),kid:'enc-key',alg:'RS256',use:'enc'};
 const wrongKey=generateKeyPairSync('rsa',{modulusLength:2048});
 const wrongJwk={...wrongKey.publicKey.export({format:'jwk'}),kid:'sig-key',alg:'RS256',use:'sig'};
 await withEnv(validEnv,async()=>{
  const cfg=oidc.oidcConfig();
  const make=(claims,key=privateKey,header={alg:'RS256',kid:'sig-key'})=>{
   const h=Buffer.from(JSON.stringify(header)).toString('base64url');
   const b=Buffer.from(JSON.stringify(claims)).toString('base64url');
   const s=sign('RSA-SHA256',Buffer.from(h+'.'+b),key).toString('base64url');
   return h+'.'+b+'.'+s;
  };
  const base={iss:cfg.issuer,aud:cfg.clientId,exp:Math.floor(Date.now()/1000)+600,iat:Math.floor(Date.now()/1000),nonce:'nonce-1',email:'owner@example.invalid',email_verified:true};
  const jwks={keys:[jwk,encKey]};
  assert.equal((await oidc.verifyIdTokenWithJwks(make(base),jwks,cfg,'nonce-1')).email,'owner@example.invalid');
  await assert.rejects(()=>oidc.verifyIdTokenWithJwks(make({...base,nonce:'other'}),jwks,cfg,'nonce-1'),/nonce/);
  await assert.rejects(()=>oidc.verifyIdTokenWithJwks(make({...base,email_verified:false}),jwks,cfg,'nonce-1'),/verified email/);
  await assert.rejects(()=>oidc.verifyIdTokenWithJwks(make({...base,iss:'https://other.invalid'}),jwks,cfg,'nonce-1'),/"iss"/);
  await assert.rejects(()=>oidc.verifyIdTokenWithJwks(make({...base,aud:'other'}),jwks,cfg,'nonce-1'),/"aud"/);
  await assert.rejects(()=>oidc.verifyIdTokenWithJwks(make({...base,exp:1}),jwks,cfg,'nonce-1'),/"exp"/);
  await assert.rejects(()=>oidc.verifyIdTokenWithJwks(make(base,wrongKey.privateKey),jwks,cfg,'nonce-1'));
  await assert.rejects(()=>oidc.verifyIdTokenWithJwks(make(base,privateKey,{alg:'RS256',kid:'enc-key'}),jwks,cfg,'nonce-1'));
  await assert.rejects(()=>oidc.verifyIdTokenWithJwks(make(base,privateKey,{alg:'none',kid:'sig-key'}),jwks,cfg,'nonce-1'),/algorithm/);
  await assert.rejects(()=>oidc.verifyIdTokenWithJwks(make(base),{keys:[wrongJwk]},cfg,'nonce-1'));
 });
});

test('discovery rejects non-HTTPS endpoints',async()=>{
 const server=(await import('node:http')).createServer((_req,res)=>{res.writeHead(200,{'content-type':'application/json'});res.end(JSON.stringify({authorization_endpoint:'http://evil.invalid/authorize',token_endpoint:'https://id.example.invalid/token',jwks_uri:'https://id.example.invalid/jwks'}))});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 try{
  await assert.rejects(()=>oidc.discoverOidc('http://localhost:'+server.address().port),/HTTPS/);
 }finally{await new Promise(r=>server.close(r))}
});

test('owner password auth is portable to AWS Postgres, scrypt-verified and fails closed without config',async()=>{
 const localAuth=require('../lib/local-admin-auth.ts');
 const {scryptSync,randomBytes}=require('node:crypto');
 const salt=randomBytes(16),stored=salt.toString('hex')+':'+scryptSync('naga@123456789',salt,64).toString('hex');
 const values={...validEnv,STUDIO_LOCAL_ADMIN_EMAIL:'nagacreatingking123@gmail.com',STUDIO_LOCAL_ADMIN_PASSWORD_HASH:stored,STUDIO_LOCAL_ADMIN_SECRET:'s'.repeat(48)};
 withEnv({...values,PG_CONNECTION_STRING:''},()=>assert.equal(localAuth.localAdminConfig(),null,'must fail closed without AWS/local DB'));
 withEnv(values,()=>{
  const config=localAuth.localAdminConfig();
  assert.equal(config.email,'nagacreatingking123@gmail.com');
  assert.equal(localAuth.verifyLocalPassword('naga@123456789',stored),true);
  assert.equal(localAuth.verifyLocalPassword('wrong',stored),false);
 });
});

test('studio_* data adapter uses only project schema tables and fails closed without Postgres',async()=>{
 withEnv({},()=>assert.equal(require('../lib/studio-data.ts').studioDataConfigured(),false));
 await assert.rejects(()=>require('../lib/studio-data.ts').requireStudioSql(),/not configured/);
 const queries=[];
 const sql=async(strings,...values)=>{queries.push(strings.join('?')+' :: '+JSON.stringify(values));return [{email:'owner@example.invalid'}]};
 const data=createStudioData(async()=>sql);
 assert.deepEqual(await data.ownerByEmail('owner@example.invalid'),{email:'owner@example.invalid'});
 await data.rows('product','mug',2);
 await data.count('product','mug');
 await data.stats();
 await data.activity();
 await data.upsertRecord({id:'a',kind:'product',slug:'a',title:'A',description:'',image:'',price:29900,position:0,published:true,data:{}});
 await data.togglePublication('a');
 await data.advanceOrder('11111111-1111-4111-8111-111111111111','processing');
 const joined=queries.join('\n');
 for(const table of ['studio_owners','studio_catalog','studio_audit','studio_orders'])assert.ok(joined.includes(table),table+' not used');
 assert.equal(/catalog_product|orders_order|accounts_user/.test(joined),false,'must not use Django tables');
});

test('every admin read and mutation is authorization-gated and no preview bypass remains',async()=>{
 const files=['app/admin/page.tsx','app/admin/orders/page.tsx','app/admin/studio-actions.ts','app/api/admin/auth/callback/route.ts','app/api/admin/auth/logout/route.ts'];
 for(const file of files){
  const source=await readFile(new URL('../'+file,import.meta.url),'utf8');
  assert.equal(/localAdminPreview|NAGA_ADMIN_PREVIEW/.test(source),false,`preview bypass in ${file}`);
  if(file!=='app/api/admin/auth/logout/route.ts')assert.ok(/studioOwner|requireStudioOwner|studioAuthConfigured/.test(source),`missing auth gate in ${file}`);
 }
 const actions=await readFile(new URL('../app/admin/studio-actions.ts',import.meta.url),'utf8');
 for(const mutation of ['saveStudioRecord','setStudioPublication','advanceStudioOrder']){
  const start=actions.indexOf('export async function '+mutation);
  const next=actions.indexOf('export async function ',start+1);
  const body=actions.slice(start,next===-1?actions.length:next);
  assert.ok(body.includes('requireStudioOwner()'),`${mutation} lacks owner authorization`);
 }
 const logout=await readFile(new URL('../app/api/admin/auth/logout/route.ts',import.meta.url),'utf8');
 assert.ok(logout.includes('requireAdminCsrf')&&logout.includes('Method not allowed'),'logout CSRF/POST enforcement missing');
 const auth=await readFile(new URL('../lib/studio-auth.ts',import.meta.url),'utf8');
 assert.equal(/@neon\/auth|createNeonAuth|DATABASE_URL/.test(auth),false,'admin auth imports Neon');
 const data=await readFile(new URL('../lib/studio-data.ts',import.meta.url),'utf8');
 assert.equal(/@neondatabase\/serverless/.test(data),false,'admin data adapter imports Neon driver');
});
