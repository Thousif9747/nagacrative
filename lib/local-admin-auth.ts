import {scryptSync,timingSafeEqual} from 'node:crypto';
import {cookies,headers} from 'next/headers';
import {issueSession,readSession} from './studio-oidc';
import {studioDataConfigured} from './studio-data';

export const LOCAL_ADMIN_COOKIE='nck_local_admin_session';

/** Password-based owner auth works locally (PGlite) or on AWS (PG_CONNECTION_STRING) when explicitly configured. */
export function localAdminConfig(){
 if(!studioDataConfigured())return null;
 const email=(process.env.STUDIO_LOCAL_ADMIN_EMAIL||'').trim().toLowerCase();
 const passwordHash=(process.env.STUDIO_LOCAL_ADMIN_PASSWORD_HASH||'').trim();
 const secret=(process.env.STUDIO_LOCAL_ADMIN_SECRET||'').trim();
 if(!email.includes('@')||!(/^[0-9a-f]{32}:[0-9a-f]{128}$/i).test(passwordHash)||secret.length<32)return null;
 return {email,passwordHash,secret};
}
export function verifyLocalPassword(password:string,stored:string){
 if(password.length<1||password.length>256)return false;
 const [salt,hash]=stored.split(':');
 if(!salt||!hash)return false;
 const actual=scryptSync(password,Buffer.from(salt,'hex'),64);
 const expected=Buffer.from(hash,'hex');
 return actual.length===expected.length&&timingSafeEqual(actual,expected);
}
export async function localAdminSession(){
 const config=localAdminConfig();if(!config)return null;
 try{
  const session=readSession((await cookies()).get(LOCAL_ADMIN_COOKIE)?.value,config.secret);
  return session?.email===config.email?session:null;
 }catch{return null}
}
export async function setLocalAdminSession(email:string){
 const config=localAdminConfig();if(!config||email.toLowerCase()!==config.email)throw new Error('Owner sign-in is unavailable.');
 const proto=(await headers()).get('x-forwarded-proto')||'http';
 (await cookies()).set(LOCAL_ADMIN_COOKIE,issueSession(config.email,config.secret,8*3600),
  {httpOnly:true,sameSite:'lax',secure:proto==='https',path:'/',maxAge:8*3600});
}
