'use server';
import {redirect} from 'next/navigation';
import {revalidatePath} from 'next/cache';
import {randomUUID} from 'node:crypto';
import {z} from 'zod';
import {studioAuth,requireStudioOwner} from '../../lib/studio-auth';
import {studioSql} from '../../lib/neon';
import {uploadStudioMedia} from '../../lib/studio-media';
export async function ownerLogin(_previous:{error:string}|null,form:FormData){
 const mode=String(form.get('mode'));
 const email=String(form.get('email')||'').trim().toLowerCase();
 const allowed=await studioSql()`select email from studio_owners where lower(email)=${email}`;
 if(!allowed.length)return {error:'This email is not approved for studio administration.'};
 const password=String(form.get('password')||'');
 if(password.length<12)return {error:'Use a password with at least 12 characters.'};
 const result=mode==='register'?await studioAuth().signUp.email({email,password,name:'NAGA Studio Owner'}):await studioAuth().signIn.email({email,password});
 if(result.error)return {error:result.error.message||'Unable to sign in. Verify your email if a code was sent.'};
 if(mode==='register')redirect('/admin/login?verify=1');
 redirect('/admin');
}
export async function ownerLogout(){await studioAuth().signOut();redirect('/admin/login');}
export async function verifyOwnerEmail(_previous:{error:string}|null,form:FormData){
 const email=String(form.get('email')||'').trim().toLowerCase();
 const allowed=await studioSql()`select email from studio_owners where lower(email)=${email}`;
 if(!allowed.length)return {error:'This email is not approved for studio administration.'};
 const {error}=await studioAuth().emailOtp.verifyEmail({email,otp:String(form.get('otp')||'')});
 if(error)return {error:error.message||'Verification failed.'};
 redirect('/admin/login?message=Email verified. Sign in to continue.');
}
const contentSchema=z.object({title:z.string().trim().min(1).max(200),slug:z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(150),description:z.string().max(5000),price:z.number().int().min(0).max(1000000000).nullable(),position:z.number().int().min(-10000).max(10000)});
const editableKinds=['product','category','advertisement','hero','photo','design','equipment','portfolio','settings'];
const safeImage=(url:string)=>url===''||/^\/(?!\/)/.test(url)||/^https:\/\//.test(url);
const safeLink=(url:string)=>/^\/(?!\/)/.test(url)||/^https:\/\//.test(url);
export async function saveStudioRecord(_previous:{error:string}|null,form:FormData){
 const owner=await requireStudioOwner();
 const kind=String(form.get('kind'));
 if(!editableKinds.includes(kind))return {error:'Unknown module.'};
 const parsed=contentSchema.safeParse({title:form.get('title'),slug:form.get('slug'),description:form.get('description')||'',price:form.get('price')===''?null:Math.round(Number(form.get('price'))*100),position:Number(form.get('position')||0)});
 if(!parsed.success)return {error:'Check the title, URL slug, price and display position.'};
 const sql=studioSql(),id=String(form.get('id')||randomUUID());
 const old=await sql`select * from studio_catalog where id=${id}`;
 if(old.length&&old[0].kind!==kind)return {error:'This record belongs to another module.'};
 let image=String(form.get('image')||'').trim();
 const gallery=String(form.get('gallery')||'').split('\n').map(s=>s.trim()).filter(Boolean);
 if(!safeImage(image)||gallery.some(url=>!safeImage(url)))return {error:'Use a local image path or an HTTPS image URL.'};
 const href=String(form.get('href')||'/gifts');
 if(!safeLink(href))return {error:'Use a website path or HTTPS link.'};
 const mobileImage=String(form.get('mobileImage')||'').trim();
 if(!safeImage(mobileImage))return {error:'Use a local path or HTTPS URL for the mobile banner.'};
 const announcementHref=String(form.get('announcementHref')||'').trim();
 if(announcementHref&&!safeLink(announcementHref))return {error:'Use a website path or HTTPS link for the announcement.'};
 const start=String(form.get('startsAt')||''),end=String(form.get('endsAt')||'');
 if((start&&!Number.isFinite(Date.parse(start+'+05:30')))||(end&&!Number.isFinite(Date.parse(end+'+05:30')))||(start&&end&&Date.parse(end+'+05:30')<Date.parse(start+'+05:30')))return {error:'Choose a valid advertisement date range.'};
 try{
  const media=form.getAll('media').filter((f):f is File=>f instanceof File&&f.size>0);
  if(media.length>6||gallery.length>12)return {error:'Use up to six new images and twelve gallery images.'};
  if(media.reduce((sum,file)=>sum+file.size,0)>3*1024*1024)return {error:'Keep the combined upload size under 3 MB, or upload images in separate saves.'};
  for(const file of media){const url=await uploadStudioMedia(file);if(!image)image=url;gallery.push(url);}
  const data={...(old[0]?.data||{}),category:String(form.get('category')||''),sku:String(form.get('sku')||old[0]?.data?.sku||'NAGA-'+id.slice(0,8)),gallery:[...new Set([image,...gallery].filter(Boolean))],alt:String(form.get('alt')||parsed.data.title),focusY:Math.min(100,Math.max(0,Number(form.get('focusY')||50))),featured:form.get('featured')==='on',href,caption:String(form.get('caption')||''),placement:String(form.get('placement')||'middle'),startsAt:start?new Date(start+'+05:30').toISOString():'',endsAt:end?new Date(end+'+05:30').toISOString():'',features:String(form.get('features')||'').split('\n').filter(Boolean),reference:kind==='product',approvedPhotos:kind==='product'?form.get('approvedPhotos')==='on':undefined,enquiryOnly:['photo','design','equipment'].includes(kind),customisable:kind==='product'?form.get('customisable')==='on':undefined,photoRequired:kind==='product'?form.get('photoRequired')==='on':undefined,layout:kind==='product'?String(form.get('layout')||'frame'):undefined,instructions:kind==='product'?String(form.get('instructions')||''):undefined,phone:String(form.get('phone')||''),whatsapp:String(form.get('phone')||''),address:String(form.get('address')||''),location:String(form.get('location')||'Malur, Karnataka'),hours:String(form.get('hours')||''),announcement:String(form.get('announcement')||''),announcementVisible:form.get('announcementVisible')==='on',announcementHref,mobileImage};
  await sql`insert into studio_catalog(id,kind,slug,title,description,image,price,position,published,data) values(${id},${kind},${parsed.data.slug},${parsed.data.title},${parsed.data.description},${image},${parsed.data.price},${parsed.data.position},${form.get('published')==='on'},${JSON.stringify(data)}::jsonb) on conflict(id) do update set slug=excluded.slug,title=excluded.title,description=excluded.description,image=excluded.image,price=excluded.price,position=excluded.position,published=excluded.published,data=excluded.data,updated_at=now()`;
  await sql`insert into studio_audit(owner_email,action,record_id) values(${owner.email},${old.length?'updated':'created'},${id})`;
 }catch(error){console.error('Studio save failed',error instanceof Error?error.message:'Unknown error');return {error:'Could not save. Check that the slug is unique and all images are valid (under 3 MB each).'};}
 revalidatePath('/','layout');redirect('/admin?module='+kind+'&message=Saved');
}
export async function setStudioPublication(form:FormData){
 const owner=await requireStudioOwner(),sql=studioSql();
 const id=String(form.get('id'));const rows=await sql`update studio_catalog set published=not published,updated_at=now() where id=${id} returning kind`;
 if(rows.length)await sql`insert into studio_audit(owner_email,action,record_id) values(${owner.email},'publication changed',${id})`;
 revalidatePath('/','layout');redirect('/admin?module='+String(rows[0]?.kind||'product'));
}
