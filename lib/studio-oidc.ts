import {createHash,createHmac,randomBytes,timingSafeEqual} from 'node:crypto';
import {createLocalJWKSet,createRemoteJWKSet,decodeProtectedHeader,jwtVerify} from 'jose';

export type OidcConfig={issuer:string;clientId:string;clientSecret:string;redirectUri:string;sessionSecret:string};
export type AdminSession={email:string;email_verified:true;exp:number};
const ALGORITHMS=['RS256','ES256'];

export function oidcConfig():OidcConfig|null{
 const issuer=(process.env.STUDIO_OIDC_ISSUER||'').trim();
 const clientId=(process.env.STUDIO_OIDC_CLIENT_ID||'').trim();
 const clientSecret=(process.env.STUDIO_OIDC_CLIENT_SECRET||'').trim();
 const redirectUri=(process.env.STUDIO_OIDC_REDIRECT_URI||'').trim();
 const sessionSecret=(process.env.STUDIO_SESSION_SECRET||'').trim();
 if(!issuer||!clientId||!clientSecret||!redirectUri||sessionSecret.length<32)return null;
 if(!/^https:\/\//.test(issuer)&&!/^http:\/\/localhost(:\d+)?$/.test(issuer))return null;
 if(!/^https:\/\//.test(redirectUri)&&!/^http:\/\/localhost(:\d+)?\//.test(redirectUri))return null;
 return {issuer,clientId,clientSecret,redirectUri,sessionSecret};
}
export const randomToken=()=>randomBytes(32).toString('base64url');
export const pkceChallenge=(verifier:string)=>createHash('sha256').update(verifier).digest('base64url');

export function signPayload(purpose:string,payload:Record<string,unknown>,secret:string):string{
 const body=Buffer.from(JSON.stringify({purpose,...payload})).toString('base64url');
 const sig=createHmac('sha256',secret).update(body).digest('base64url');
 return body+'.'+sig;
}
export function readPayload<T>(purpose:string,token:string|undefined,secret:string):T|null{
 if(!token)return null;
 const parts=token.split('.');if(parts.length!==2)return null;
 const [body,sig]=parts;
 const expected=createHmac('sha256',secret).update(body).digest('base64url');
 const a=Buffer.from(sig),b=Buffer.from(expected);
 if(a.length!==b.length||!timingSafeEqual(a,b))return null;
 try{
  const parsed=JSON.parse(Buffer.from(body,'base64url').toString('utf8')) as Record<string,unknown>;
  return parsed.purpose===purpose?parsed as T:null;
 }catch{return null}
}
export function issueSession(email:string,secret:string,ttlSeconds=8*3600):string{
 return signPayload('admin-session',{email:email.toLowerCase(),email_verified:true,exp:Math.floor(Date.now()/1000)+ttlSeconds},secret);
}
export function readSession(token:string|undefined,secret:string):AdminSession|null{
 const data=readPayload<{email?:unknown;email_verified?:unknown;exp?:unknown}>('admin-session',token,secret);
 if(!data||typeof data.email!=='string'||data.email_verified!==true||typeof data.exp!=='number')return null;
 if(data.exp<=Math.floor(Date.now()/1000))return null;
 return {email:data.email.toLowerCase(),email_verified:true,exp:data.exp};
}
export function csrfToken(session:AdminSession,secret:string):string{
 return signPayload('admin-csrf',{email:session.email,exp:session.exp},secret);
}
export function verifyCsrf(session:AdminSession,token:string|undefined,secret:string):boolean{
 const data=readPayload<{email?:unknown;exp?:unknown}>('admin-csrf',token,secret);
 return Boolean(data&&data.email===session.email&&data.exp===session.exp&&session.exp>Math.floor(Date.now()/1000));
}
export async function discoverOidc(issuer:string):Promise<{authorization_endpoint:string;token_endpoint:string;jwks_uri:string}>{
 const url=new URL('/.well-known/openid-configuration',issuer).toString();
 const res=await fetch(url,{headers:{accept:'application/json'}});
 if(!res.ok)throw new Error('Identity provider discovery failed.');
 const doc=await res.json() as Record<string,unknown>;
 const endpoints={authorization_endpoint:doc.authorization_endpoint,token_endpoint:doc.token_endpoint,jwks_uri:doc.jwks_uri};
 for(const value of Object.values(endpoints)){
  if(typeof value!=='string'||(!value.startsWith('https://')&&!/^http:\/\/localhost(:\d+)?\//.test(value)))throw new Error('Identity provider endpoints must use HTTPS.');
 }
 return endpoints as {authorization_endpoint:string;token_endpoint:string;jwks_uri:string};
}
export function buildAuthorizationUrl(endpoint:string,config:OidcConfig,state:string,nonce:string,codeChallenge:string):string{
 const url=new URL(endpoint);
 if(!/^https:\/\//.test(url.toString())&&!/^http:\/\/localhost(:\d+)?\//.test(url.toString()))throw new Error('Authorization endpoint must use HTTPS.');
 url.searchParams.set('response_type','code');
 url.searchParams.set('client_id',config.clientId);
 url.searchParams.set('redirect_uri',config.redirectUri);
 url.searchParams.set('scope','openid email profile');
 url.searchParams.set('state',state);
 url.searchParams.set('nonce',nonce);
 url.searchParams.set('code_challenge',codeChallenge);
 url.searchParams.set('code_challenge_method','S256');
 return url.toString();
}
async function verifyClaims(token:string,jwks:ReturnType<typeof createLocalJWKSet>|ReturnType<typeof createRemoteJWKSet>,config:OidcConfig,nonce:string):Promise<{email:string;email_verified:true}>{
 const header=decodeProtectedHeader(token);
 if(!header.alg||!ALGORITHMS.includes(header.alg))throw new Error('Unsupported identity token algorithm.');
 const {payload}=await jwtVerify(token,jwks,{issuer:config.issuer,audience:config.clientId,algorithms:ALGORITHMS});
 if(payload.nonce!==nonce)throw new Error('Identity token nonce mismatch.');
 if(payload.email_verified!==true||typeof payload.email!=='string'||!payload.email.includes('@'))throw new Error('A verified email is required.');
 return {email:payload.email.toLowerCase(),email_verified:true};
}
export function verifyIdTokenWithJwks(token:string,jwks:{keys:any[]},config:OidcConfig,nonce:string){
 return verifyClaims(token,createLocalJWKSet(jwks),config,nonce);
}
export function verifyIdToken(token:string,jwksUri:string,config:OidcConfig,nonce:string){
 return verifyClaims(token,createRemoteJWKSet(new URL(jwksUri)),config,nonce);
}
