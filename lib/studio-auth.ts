import {cookies} from 'next/headers';
import {studioData,studioDataConfigured} from './studio-data';
import {buildAuthorizationUrl,csrfToken,discoverOidc,issueSession,oidcConfig,pkceChallenge,randomToken,readPayload,readSession,signPayload,verifyCsrf,verifyIdToken} from './studio-oidc';
import {LOCAL_ADMIN_COOKIE,localAdminConfig,localAdminSession} from './local-admin-auth';

const SESSION_COOKIE='nck_admin_session';
const STATE_COOKIE='nck_admin_oidc_state';

export function studioAuthConfigured():boolean{
 return Boolean(studioDataConfigured()&&(oidcConfig()||localAdminConfig()));
}
export async function studioOwner(){
 const local=await localAdminSession();
 if(local){const owner=await studioData.ownerByEmail(local.email);return owner?{email:owner.email,exp:local.exp}:null;}
 const config=oidcConfig();if(!config||!studioDataConfigured())return null;
 try{
  const jar=await cookies();
  const session=readSession(jar.get(SESSION_COOKIE)?.value,config.sessionSecret);
  if(!session)return null;
  const owner=await studioData.ownerByEmail(session.email);
  return owner?{email:owner.email,exp:session.exp}:null;
 }catch{return null}
}
export async function requireStudioOwner(){
 const owner=await studioOwner();
 if(!owner)throw new Error('Owner access required.');
 return owner;
}
export async function adminCsrfToken():Promise<string>{
 const config=oidcConfig();const secret=(await localAdminSession())?localAdminConfig()?.secret:config?.sessionSecret;
 if(!secret)throw new Error('Studio admin authentication is not configured.');
 const session=await requireStudioOwner();
 return csrfToken({email:session.email,email_verified:true,exp:session.exp},secret);
}
export async function requireAdminCsrf(value:string|undefined):Promise<void>{
 const config=oidcConfig();const secret=(await localAdminSession())?localAdminConfig()?.secret:config?.sessionSecret;
 if(!secret)throw new Error('Studio admin authentication is not configured.');
 const session=await requireStudioOwner();
 if(!verifyCsrf({email:session.email,email_verified:true,exp:session.exp},value,secret))throw new Error('Invalid CSRF token.');
}
export async function oidcLoginUrl():Promise<string>{
 const config=oidcConfig();if(!config||!studioDataConfigured())throw new Error('Studio admin authentication is not configured.');
 const endpoints=await discoverOidc(config.issuer);
 const nonce=randomToken(),state=randomToken(),verifier=randomToken();
 const jar=await cookies();
 jar.set(STATE_COOKIE,signPayload('oidc-state',{state,nonce,verifier,exp:Math.floor(Date.now()/1000)+600},config.sessionSecret),
  {httpOnly:true,sameSite:'lax',secure:config.redirectUri.startsWith('https://'),path:'/',maxAge:600});
 return buildAuthorizationUrl(endpoints.authorization_endpoint,config,state,nonce,pkceChallenge(verifier));
}
export async function completeOidcLogin(code:string,state:string):Promise<{email:string}>{
 const config=oidcConfig();if(!config||!studioDataConfigured())throw new Error('Studio admin authentication is not configured.');
 const jar=await cookies();
 const pending=readPayload<{state?:string;nonce?:string;verifier?:string;exp?:number}>('oidc-state',jar.get(STATE_COOKIE)?.value,config.sessionSecret);
 jar.delete(STATE_COOKIE);
 if(!pending||pending.state!==state||typeof pending.nonce!=='string'||typeof pending.verifier!=='string'||!pending.exp||pending.exp<=Math.floor(Date.now()/1000))throw new Error('Sign-in request expired or invalid.');
 const endpoints=await discoverOidc(config.issuer);
 const tokenRes=await fetch(endpoints.token_endpoint,{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body:new URLSearchParams({grant_type:'authorization_code',code,redirect_uri:config.redirectUri,client_id:config.clientId,client_secret:config.clientSecret,code_verifier:pending.verifier})});
 if(!tokenRes.ok)throw new Error('Sign-in could not be completed with the identity provider.');
 const tokens=await tokenRes.json() as {id_token?:string};
 if(!tokens.id_token)throw new Error('The identity provider did not return an identity token.');
 const claims=await verifyIdToken(tokens.id_token,endpoints.jwks_uri,config,pending.nonce);
 const owner=await studioData.ownerByEmail(claims.email);
 if(!owner)throw new Error('This email is not approved for studio administration.');
 jar.set(SESSION_COOKIE,issueSession(owner.email,config.sessionSecret),
  {httpOnly:true,sameSite:'lax',secure:config.redirectUri.startsWith('https://'),path:'/',maxAge:8*3600});
 return {email:owner.email};
}
export async function studioLogout():Promise<void>{
 if(localAdminConfig())(await cookies()).delete(LOCAL_ADMIN_COOKIE);
 const config=oidcConfig();if(config)(await cookies()).delete(SESSION_COOKIE);
}
