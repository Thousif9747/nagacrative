'use server';
import {redirect} from 'next/navigation';
import {revalidatePath} from 'next/cache';
import {randomUUID} from 'node:crypto';
import {z} from 'zod';
import {personalisationSchema,imagePath} from '../../lib/personalisation';
import {requireStudioOwner,requireAdminCsrf} from '../../lib/studio-auth';
import {requireStudioSql} from '../../lib/studio-data';
import {studioData} from '../../lib/studio-data';
import {uploadStudioMedia} from '../../lib/studio-media';

export async function ownerLogout(){redirect('/api/admin/auth/logout')}
const contentSchema=z.object({title:z.string().trim().min(1).max(200),slug:z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(150),description:z.string().max(5000),price:z.number().int().min(0).max(1000000000).nullable(),position:z.number().int().min(-10000).max(10000)});
const editableKinds=['product','birthday','category','advertisement','hero','photo','design','equipment','portfolio','settings','page','faq','testimonial','occasion'];
const safeImage=(url:string)=>imagePath.safeParse(url).success;
const safeLink=(url:string)=>/^\/(?!\/)/.test(url)||/^https:\/\//.test(url);
export async function saveStudioRecord(_previous:{error:string}|null,form:FormData){
 const owner=await requireStudioOwner();
 const kind=String(form.get('kind'));
 if(!editableKinds.includes(kind))return {error:'Unknown module.'};
 const parsed=contentSchema.safeParse({title:form.get('title'),slug:form.get('slug'),description:form.get('description')||'',price:form.get('price')===''?null:Math.round(Number(form.get('price'))*100),position:Number(form.get('position')||0)});
 if(!parsed.success)return {error:'Check the title, URL slug, price and display position.'};
 const id=String(form.get('id')||randomUUID());
 const old=await studioData.rowById(id);
 if(old&&old.kind!==kind)return {error:'This record belongs to another module.'};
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
 const birthdayPackages=[1,2,3].map(index=>({
  name:String(form.get('package'+index+'Title')||'').trim(),
  price:Math.round((Number(form.get('package'+index+'Price')||0))*100),
  badge:String(form.get('package'+index+'Badge')||'').trim(),
  includes:String(form.get('package'+index+'Includes')||'').split('\n').map(v=>v.trim()).filter(Boolean),
 })).filter(pkg=>pkg.name||pkg.price>0);
 let personalisation;let translations;
 const importedWithoutMockup=kind==='product'&&Boolean(old?.data?.reference&&old?.data?.customisable&&!old?.data?.personalisation);
 try{
  const raw=String(form.get('personalisation')||'');
  if(raw){const rawConfig=JSON.parse(raw);
   if(Array.isArray(rawConfig.views))for(let index=0;index<Math.min(rawConfig.views.length,6);index++)for(const field of ['mockup','overlay','mask']){const file=form.get(field+'-'+index);if(file instanceof File&&file.size)rawConfig.views[index][field]=await uploadStudioMedia(file);}
   const parsedConfig=personalisationSchema.safeParse(rawConfig);
   if(form.get('customisable')==='on'&&!parsedConfig.success&&!(importedWithoutMockup&&parsedConfig.error.issues.every(issue=>issue.path.at(-1)==='mockup')))return {error:parsedConfig.error.issues.map(i=>i.message).join(' ')};
   if(parsedConfig.success)personalisation=parsedConfig.data;}
  if(kind==='product'&&form.get('customisable')==='on'&&!personalisation&&!importedWithoutMockup)return {error:'Configure a valid blank mockup and printable area before enabling personalisation.'};
  const translated=z.partialRecord(z.enum(['en','kn','te','hi','ta']),z.object({title:z.string().max(300).optional(),description:z.string().max(5000).optional(),caption:z.string().max(300).optional(),cta:z.string().max(300).optional()})).safeParse(JSON.parse(String(form.get('translations')||'{}')));
  if(!translated.success)return {error:'Check the content translations.'};translations=translated.data;
 }catch{return {error:'Check the personalisation configuration and translations.'};}
 const start=String(form.get('startsAt')||''),end=String(form.get('endsAt')||'');
 if((start&&!Number.isFinite(Date.parse(start+'+05:30')))||(end&&!Number.isFinite(Date.parse(end+'+05:30')))||(start&&end&&Date.parse(end+'+05:30')<Date.parse(start+'+05:30')))return {error:'Choose a valid advertisement date range.'};
 try{
  const media=form.getAll('media').filter((f):f is File=>f instanceof File&&f.size>0);
  for(const file of media){const url=await uploadStudioMedia(file);if(!image)image=url;gallery.push(url);}
  const data={...(old?.data||{}),personalisation,translations,...(kind==='product'?{stock,variants,originalPrice,available:form.get('available')==='on',quickShop:form.get('quickShop')==='on',newArrival:form.get('newArrival')==='on',occasions:String(form.get('occasions')||'').split('\n').map(v=>v.trim()).filter(Boolean)}:{}),...(kind==='birthday'?{packages:birthdayPackages}:{}),seoTitle:String(form.get('seoTitle')||'').slice(0,100),seoDescription:String(form.get('seoDescription')||'').slice(0,300),category:String(form.get('category')||''),sku:String(form.get('sku')||old?.data?.sku||'NAGA-'+id.slice(0,8)),gallery:[...new Set([image,...gallery].filter(Boolean))],alt:String(form.get('alt')||parsed.data.title),focusY:Math.min(100,Math.max(0,Number(form.get('focusY')||50))),featured:form.get('featured')==='on',href,caption:String(form.get('caption')||''),placement:String(form.get('placement')||'middle'),startsAt:start?new Date(start+'+05:30').toISOString():'',endsAt:end?new Date(end+'+05:30').toISOString():'',features:String(form.get('features')||'').split('\n').filter(Boolean),reference:kind==='product',approvedPhotos:kind==='product'?form.get('approvedPhotos')==='on':undefined,enquiryOnly:['photo','design','equipment'].includes(kind),customisable:kind==='product'?form.get('customisable')==='on':undefined,photoRequired:kind==='product'?form.get('photoRequired')==='on':undefined,layout:kind==='product'?String(form.get('layout')||'frame'):undefined,instructions:kind==='product'?String(form.get('instructions')||''):undefined,phone:String(form.get('phone')||''),whatsapp:String(form.get('phone')||''),address:String(form.get('address')||''),location:String(form.get('location')||'Malur, Karnataka'),hours:String(form.get('hours')||''),announcement:String(form.get('announcement')||''),announcementVisible:form.get('announcementVisible')==='on',announcementHref,mobileImage};
  if(kind==='product'&&image&&image!==old?.image&&data.personalisation?.views?.[0]?.mockup===old?.image)data.personalisation.views[0].mockup=image;
  await studioData.upsertRecord({id,kind,slug:parsed.data.slug,title:parsed.data.title,description:parsed.data.description,image,price:parsed.data.price,position:parsed.data.position,published:form.get('published')==='on',data});
  await studioData.audit(owner.email,old?'updated':'created',id);
 }catch(error){
  const code=(error as {code?:string})?.code,message=error instanceof Error?error.message:'Unknown error';
  console.error('Studio save failed',message);
  if(code==='23505')return {error:'This URL slug is already used by another record. Choose a different slug.'};
  return {error:'Could not save: '+message.slice(0,180)};
 }
 revalidatePath('/','layout');redirect('/admin?module='+kind+'&message=Saved');
}
export async function setServiceRequestStatus(form:FormData){
 const owner=await requireStudioOwner();
 await requireAdminCsrf(String(form.get('csrf')||''));
 const id=String(form.get('id')||''),status=String(form.get('status')||'');
 if(!/^[0-9a-f-]{36}$/i.test(id)||!['approved','rejected','pending'].includes(status))return;
 const sql=await requireStudioSql();
 await sql`update studio_service_requests set status=${status},reviewed_at=now() where id=${id}`;
 await studioData.audit(owner.email,'service request '+status,id);
 redirect('/admin?module=service-request&message='+encodeURIComponent('Service request '+status));
}
export async function setStudioPublication(form:FormData){
 const owner=await requireStudioOwner();
 const id=String(form.get('id'));
 const kind=await studioData.togglePublication(id);
 if(kind)await studioData.audit(owner.email,'publication changed',id);
 revalidatePath('/','layout');redirect('/admin?module='+String(kind||'product'));
}
export async function advanceStudioOrder(form:FormData){
 const owner=await requireStudioOwner();const id=String(form.get('id')),status=String(form.get('status'));
 if(!z.uuid().safeParse(id).success||!['placed','processing','ready','completed','cancelled'].includes(status))throw Error('Invalid order status.');
 const changed=await studioData.advanceOrder(id,status);
 if(changed)await studioData.audit(owner.email,'order '+status,id);
 revalidatePath('/admin/orders');revalidatePath('/orders');redirect('/admin/orders');
}
