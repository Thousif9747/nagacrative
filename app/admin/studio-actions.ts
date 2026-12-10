'use server';
import {redirect} from 'next/navigation';
import {revalidatePath} from 'next/cache';
import {randomUUID} from 'node:crypto';
import {z} from 'zod';
import {personalisationSchema,imagePath} from '../../lib/personalisation';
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
const editableKinds=['product','category','advertisement','hero','photo','design','equipment','portfolio','settings','page','faq','testimonial','occasion'];
const safeImage=(url:string)=>imagePath.safeParse(url).success;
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
 const stockText=String(form.get('stock')||'').trim();
 const stock=stockText===''?undefined:Number(stockText);
 const variants=[...new Set(String(form.get('variants')||'').split('\n').map(v=>v.trim()).filter(Boolean))];
 const originalText=String(form.get('originalPrice')||'').trim();const originalPrice=originalText?Math.round(Number(originalText)*100):undefined;
 if(stock!==undefined&&(!Number.isInteger(stock)||stock<0||stock>10000000)||variants.length>100||variants.some(v=>v.length>120)||originalPrice!==undefined&&(!Number.isSafeInteger(originalPrice)||originalPrice<0))return {error:'Check stock, variants and original price.'};
 let personalisation;let translations;
 try{
  const raw=String(form.get('personalisation')||'');
  if(raw){const rawConfig=JSON.parse(raw);
   const allFiles=[...form.values()].filter((value):value is File=>value instanceof File&&value.size>0);if(allFiles.reduce((sum,file)=>sum+file.size,0)>3*1024*1024)return {error:'Keep all files in one save under 3 MB combined.'};
   if(Array.isArray(rawConfig.views))for(let index=0;index<Math.min(rawConfig.views.length,6);index++)for(const field of ['mockup','overlay','mask']){const file=form.get(field+'-'+index);if(file instanceof File&&file.size)rawConfig.views[index][field]=await uploadStudioMedia(file);}
   const parsedConfig=personalisationSchema.safeParse(rawConfig);if(form.get('customisable')==='on'&&!parsedConfig.success)return {error:parsedConfig.error.issues.map(i=>i.message).join(' ')};if(parsedConfig.success)personalisation=parsedConfig.data;}
  if(kind==='product'&&form.get('customisable')==='on'&&!personalisation)return {error:'Configure a valid blank mockup and printable area before enabling personalisation.'};
  const translated=z.record(z.enum(['en','kn','te','hi','ta']),z.object({title:z.string().max(300).optional(),description:z.string().max(5000).optional(),caption:z.string().max(300).optional(),cta:z.string().max(300).optional()})).safeParse(JSON.parse(String(form.get('translations')||'{}')));
  if(!translated.success)return {error:'Check the content translations.'};translations=translated.data;
 }catch{return {error:'Check the personalisation configuration and translations.'};}
 const start=String(form.get('startsAt')||''),end=String(form.get('endsAt')||'');
 if((start&&!Number.isFinite(Date.parse(start+'+05:30')))||(end&&!Number.isFinite(Date.parse(end+'+05:30')))||(start&&end&&Date.parse(end+'+05:30')<Date.parse(start+'+05:30')))return {error:'Choose a valid advertisement date range.'};
 try{
  const media=form.getAll('media').filter((f):f is File=>f instanceof File&&f.size>0);
  if(media.length>6||gallery.length>12)return {error:'Use up to six new images and twelve gallery images.'};
  if(media.reduce((sum,file)=>sum+file.size,0)>3*1024*1024)return {error:'Keep the combined upload size under 3 MB, or upload images in separate saves.'};
  for(const file of media){const url=await uploadStudioMedia(file);if(!image)image=url;gallery.push(url);}
  const data={...(old[0]?.data||{}),personalisation,translations,...(kind==='product'?{stock,variants,originalPrice,available:form.get('available')==='on',quickShop:form.get('quickShop')==='on',newArrival:form.get('newArrival')==='on',occasions:String(form.get('occasions')||'').split('\n').map(v=>v.trim()).filter(Boolean)}:{}),seoTitle:String(form.get('seoTitle')||'').slice(0,100),seoDescription:String(form.get('seoDescription')||'').slice(0,300),category:String(form.get('category')||''),sku:String(form.get('sku')||old[0]?.data?.sku||'NAGA-'+id.slice(0,8)),gallery:[...new Set([image,...gallery].filter(Boolean))],alt:String(form.get('alt')||parsed.data.title),focusY:Math.min(100,Math.max(0,Number(form.get('focusY')||50))),featured:form.get('featured')==='on',href,caption:String(form.get('caption')||''),placement:String(form.get('placement')||'middle'),startsAt:start?new Date(start+'+05:30').toISOString():'',endsAt:end?new Date(end+'+05:30').toISOString():'',features:String(form.get('features')||'').split('\n').filter(Boolean),reference:kind==='product',approvedPhotos:kind==='product'?form.get('approvedPhotos')==='on':undefined,enquiryOnly:['photo','design','equipment'].includes(kind),customisable:kind==='product'?form.get('customisable')==='on':undefined,photoRequired:kind==='product'?form.get('photoRequired')==='on':undefined,layout:kind==='product'?String(form.get('layout')||'frame'):undefined,instructions:kind==='product'?String(form.get('instructions')||''):undefined,phone:String(form.get('phone')||''),whatsapp:String(form.get('phone')||''),address:String(form.get('address')||''),location:String(form.get('location')||'Malur, Karnataka'),hours:String(form.get('hours')||''),announcement:String(form.get('announcement')||''),announcementVisible:form.get('announcementVisible')==='on',announcementHref,mobileImage};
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
export async function advanceStudioOrder(form:FormData){
 const owner=await requireStudioOwner();const id=String(form.get('id')),status=String(form.get('status'));
 if(!z.uuid().safeParse(id).success||!['placed','processing','ready','completed','cancelled'].includes(status))throw Error('Invalid order status.');
 const result=await studioSql()`update studio_orders set status=${status} where id=${id} and ((status='placed' and ${status} in ('processing','cancelled')) or (status='processing' and ${status} in ('ready','cancelled')) or (status='ready' and ${status}='completed')) returning id`;
 if(result.length)await studioSql()`insert into studio_audit(owner_email,action,record_id) values(${owner.email},${'order '+status},${id})`;
 revalidatePath('/admin/orders');revalidatePath('/orders');redirect('/admin/orders');
}
