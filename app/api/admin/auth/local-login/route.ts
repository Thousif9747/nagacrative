import {localAdminConfig,setLocalAdminSession,verifyLocalPassword} from '../../../../../lib/local-admin-auth';
import {studioData} from '../../../../../lib/studio-data';

export const dynamic='force-dynamic';
const attempts=new Map<string,{count:number;until:number}>();

export async function POST(request:Request){
 const url=new URL(request.url);
 if(!['localhost','127.0.0.1'].includes(url.hostname)||request.headers.get('origin')!==url.origin)return new Response('Forbidden',{status:403});
 const config=localAdminConfig();if(!config)return new Response('Local admin is not configured.',{status:503});
 const key=request.headers.get('x-forwarded-for')||'localhost';
 const previous=attempts.get(key);if(previous&&previous.until>Date.now()&&previous.count>=5)return new Response('Too many sign-in attempts. Try again later.',{status:429});
 let form:FormData;try{form=await request.formData()}catch{return new Response('Invalid form',{status:400})}
 const email=String(form.get('email')||'').trim().toLowerCase();
 const password=String(form.get('password')||'');
 const owner=email===config.email?await studioData.ownerByEmail(email):null;
 if(!owner||!verifyLocalPassword(password,config.passwordHash)){
  attempts.set(key,{count:(previous?.until&&previous.until>Date.now()?previous.count:0)+1,until:Date.now()+15*60*1000});
  return Response.redirect(new URL('/admin/login?error=Invalid%20owner%20sign-in',url),303);
 }
 attempts.delete(key);
 await setLocalAdminSession(owner.email);
 return Response.redirect(new URL('/admin',url),303);
}
