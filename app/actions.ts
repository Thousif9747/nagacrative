'use server';
import {revalidatePath} from 'next/cache';
import {redirect} from 'next/navigation';
import {z} from 'zod';
import {db} from '../lib/supabase';
import {kinds} from '../lib/catalog';
const get=(f:FormData,k:string)=>String(f.get(k)??'').trim();
const go=(path:string,message:string):never=>redirect(path+'?message='+encodeURIComponent(message));
const uuid=z.uuid();
const safePath=(v:string)=>/^\/(?!\/)[a-z0-9/?&=+%-]*$/i.test(v)?v:'/account';
async function session(){
 const client=await db();if(!client)return null;
 const {data:{user}}=await client.auth.getUser();
 return user?{client,user}:null;
}
async function owner(){
 const auth=await session();
 if(!auth)return null;
 const {data}=await auth.client.rpc('studio_owner');
 return data===true?auth:null;
}
export async function signIn(form:FormData){
 const client=await db(),next=safePath(get(form,'next'));
 if(!client)return go('/account','Supabase is not configured.');
 const email=z.email().safeParse(get(form,'email'));
 if(!email.success)return go('/account','Enter a valid email address.');
 const {error}=await client.auth.signInWithPassword({email:email.data,password:get(form,'password')});
 if(error)return go('/account','Sign-in failed. Check your credentials.');
 redirect(next);
}
export async function signUp(form:FormData){
 const client=await db();
 if(!client)return go('/account','Supabase is not configured.');
 const email=z.email().safeParse(get(form,'email')),password=get(form,'password');
 if(!email.success||password.length<12)return go('/account','Enter a valid email and a password of at least 12 characters.');
 const origin=process.env.NEXT_PUBLIC_SITE_URL||'http://localhost:3000';
 const {data,error}=await client.auth.signUp({email:email.data,password,options:{emailRedirectTo:new URL('/auth/confirm',origin).toString()}});
 if(error)return go('/account','Account creation failed. Please try again.');
 if(data.session)redirect('/account');
 return go('/account','Check your email to confirm your account.');
}
export async function signOut(){const client=await db();await client?.auth.signOut();redirect('/')}
const requestSchema=z.object({name:z.string().min(1).max(120),email:z.email(),phone:z.string().regex(/^[+0-9 ()-]{7,24}$/),date:z.union([z.iso.date(),z.literal('')]),end:z.union([z.iso.date(),z.literal('')]),location:z.string().max(300),notes:z.string().max(3000)});
export async function submitRequest(form:FormData){
 const auth=await session();if(!auth)return go('/account','Sign in to send a request.');
 const division=get(form,'division'),entry=get(form,'entry');
 const details=requestSchema.safeParse(Object.fromEntries(['name','email','phone','date','end','location','notes'].map(k=>[k,get(form,k)])));
 if(!details.success||!['photo','design','equipment','support'].includes(division)||(entry&&!uuid.safeParse(entry).success))return go('/bookings','Check the request details and try again.');
 const {error}=await auth.client.rpc('studio_request',{entry:entry||null,service:division,details:details.data});
 return go('/bookings',error?'The request could not be sent. Check the dates and listing.':'Request received. The studio will review it.');
}
export async function checkout(lines:unknown){
 const auth=await session();if(!auth)return {error:'Sign in before placing your order.'};
 const filters=z.object({brightness:z.number().min(50).max(150),contrast:z.number().min(50).max(150),saturate:z.number().min(0).max(200),warmth:z.number().min(-100).max(100)}).optional();
 const slot=z.object({path:z.string().max(300).optional(),x:z.number().min(-50).max(50),y:z.number().min(-50).max(50),zoom:z.number().min(1).max(3),rotation:z.number().min(-180).max(270),width:z.number().int().min(0),height:z.number().int().min(0),flip:z.boolean().optional(),filters});
 const design=z.object({layout:z.enum(['frame','collage','round','mug','text','tee','cushion','phone','keyring','acrylic','bottle','canvas']),variant:z.string().max(120),slots:z.array(slot).max(12),message:z.string().max(500).optional(),fontFamily:z.string().max(80).optional(),fontSize:z.number().min(1).max(200).optional(),textColor:z.string().max(20).optional(),textAlign:z.enum(['left','center','right']).optional(),textRotation:z.number().min(-180).max(180).optional(),textX:z.number().min(-50).max(50).optional(),textY:z.number().min(-50).max(50).optional(),template:z.string().max(80).optional()});
 const schema=z.array(z.object({id:uuid,quantity:z.number().int().min(1).max(50),message:z.string().max(500),photo:z.string().max(300).optional(),variant:z.string().max(120).optional(),design:design.optional()})).min(1).max(25);
 const cart=schema.safeParse(lines);if(!cart.success)return {error:'Check the items in your bag.'};
 const {data,error}=await auth.client.rpc('place_pickup_order',{lines:cart.data});
 return error?{error:'Could not place the order. Check stock or required photographs.'}:{id:String(data)};
}
export async function uploadPhoto(form:FormData){
 const auth=await session();if(!auth)return {error:'Sign in before uploading a photograph.'};
 const file=form.get('file');
 if(!(file instanceof File)||!file.size||file.size>10485760||!['image/jpeg','image/png','image/webp'].includes(file.type))return {error:'Choose a JPG, PNG or WebP image of up to 10 MB.'};
 const signature=new Uint8Array(await file.slice(0,12).arrayBuffer());
 const valid=file.type==='image/jpeg'?signature[0]===255&&signature[1]===216&&signature[2]===255:file.type==='image/png'?signature.slice(0,8).join(',')==='137,80,78,71,13,10,26,10':String.fromCharCode(...signature.slice(0,4))==='RIFF'&&String.fromCharCode(...signature.slice(8,12))==='WEBP';
 if(!valid)return {error:'The uploaded file does not match its image format.'};
 const path=auth.user.id+'/'+crypto.randomUUID()+'.'+file.type.split('/')[1];
 const {error}=await auth.client.storage.from('customer-files').upload(path,file);
 return error?{error:'Upload failed. Try again.'}:{path};
}
const safeLink=(s:string)=>/^\/(?![\\/])[a-z0-9]/i.test(s)||s==='#services'||/^https:\/\/[^\s]+$/i.test(s);
export async function saveEntry(form:FormData){
 const auth=await owner();if(!auth)return go('/admin','Owner access is required.');
 const kind=get(form,'kind'),slug=get(form,'slug'),title=get(form,'title'),image=get(form,'image'),id=get(form,'id'),price=get(form,'price'),stock=get(form,'stock'),position=get(form,'position');
 const back='/admin?module='+encodeURIComponent(kind);
 const finish=(message:string)=>redirect(back+'&message='+encodeURIComponent(message));
 if(!kinds.includes(kind)||!/^([a-z0-9]+-)*[a-z0-9]+$/.test(slug)||slug.length>120||!title||title.length>200||(image&&!safeLink(image))||(id&&!uuid.safeParse(id).success))return finish('Check the name, slug and image URL.');
 let data;
 try{data=z.record(z.string(),z.unknown()).parse(JSON.parse(get(form,'data')||'{}'));for(const k of ['href','firstLink','secondLink','mobileImage'])if(data[k]!==undefined&&(typeof data[k]!=='string'||!safeLink(data[k] as string)))throw Error();}catch{return finish('Check the settings JSON and links.')}
 const row={kind,slug,title,description:get(form,'description'),image,price:price?Number(price):null,stock:Number(stock||0),position:Number(position||0),data,published:form.get('published')==='on'};
 const file=form.get('media');
 if(file instanceof File&&file.size){
  if(file.size>10485760||!['image/jpeg','image/png','image/webp'].includes(file.type))return finish('Choose a JPG, PNG or WebP image of up to 10 MB.');
  const path=crypto.randomUUID()+'.'+file.type.split('/')[1];
  const upload=await auth.client.storage.from('studio-media').upload(path,file);
  if(upload.error)return finish('Image upload failed.');
  row.image=auth.client.storage.from('studio-media').getPublicUrl(path).data.publicUrl;
 }
 const q=auth.client.from('catalog');
 const {error}=id?await q.update(row).eq('id',id):await q.insert(row);
 revalidatePath('/','layout');
 return finish(error?'Could not save record. Check values and unique slug.':'Record saved.');
}
export async function addAsset(form:FormData){
 const auth=await owner();if(!auth)return go('/admin','Owner access is required.');
 const equipment=get(form,'equipment'),tag=get(form,'tag');
 if(!uuid.safeParse(equipment).success||!tag||tag.length>100)return go('/admin','Enter an equipment listing and asset tag.');
 const {error}=await auth.client.from('rental_assets').insert({equipment_id:equipment,asset_tag:tag});
 return go('/admin',error?'Could not add equipment unit.':'Equipment unit added.');
}
export async function advance(form:FormData){
 const auth=await owner();if(!auth)return go('/admin','Owner access is required.');
 const type=get(form,'type'),id=get(form,'id'),next_status=get(form,'status');
 if(!uuid.safeParse(id).success||!['order','request'].includes(type))return go('/admin','Invalid record.');
 const {error}=await auth.client.rpc(type==='order'?'advance_order':'advance_request',{[type+'_id']:id,next_status});
 return go('/admin',error?'Could not update the status. Check the transition and equipment availability.':'Status updated.');
}
export async function publishProof(form:FormData){
 const auth=await owner();
 if(!auth)return go('/admin','Owner access is required.');
 const record=get(form,'record'),type=get(form,'type'),file=form.get('file');
 if(!uuid.safeParse(record).success||!['order','request'].includes(type)||!(file instanceof File)||!file.size||file.size>10485760||!['image/jpeg','image/png','image/webp'].includes(file.type))return go('/admin','Choose a supported image of up to 10 MB.');
 const path=crypto.randomUUID()+'.'+file.type.split('/')[1];
 const {error:uploadError}=await auth.client.storage.from('design-proofs').upload(path,file);
 if(uploadError)return go('/admin','Proof upload failed.');
 const {error}=await auth.client.rpc('publish_proof',{record_id:record,record_type:type,path});
 return go('/admin',error?'Could not publish the proof for this record.':'Proof sent for approval.');
}
export async function decideProof(form:FormData){
 const type=get(form,'type'),path=type==='order'?'/orders':'/bookings';
 const auth=await session();
 if(!auth)return go('/account','Sign in to review the proof.');
 const id=get(form,'id'),decision=get(form,'decision'),note=get(form,'note');
 if(!uuid.safeParse(id).success||!['approved','changes_requested'].includes(decision)||note.length>1000)return go(path,'Check the proof decision.');
 const {error}=await auth.client.rpc('decide_proof',{proof_id:id,decision_value:decision,decision_note:note});
 return go(path,error?'The proof is no longer available for review.':'Your response was recorded.');
}
export async function createGallery(form:FormData){
 const auth=await owner();
 if(!auth)return go('/admin','Owner access is required.');
 const request=get(form,'request'),title=get(form,'title'),expiry=get(form,'expiry'),limit=Number(get(form,'limit'));
 if(!uuid.safeParse(request).success||!title||title.length>200||!z.iso.date().safeParse(expiry).success||!Number.isInteger(limit)||limit<1||limit>500)return go('/admin','Check gallery title, expiry and selection limit.');
 const expires_at=new Date(expiry+'T23:59:59+05:30');
 if(expires_at<=new Date())return go('/admin','Choose a future gallery expiry.');
 const result=await auth.client.from('galleries').insert({request_id:request,title,expires_at:expires_at.toISOString(),selection_limit:limit}).select('id').single();
 if(result.error)return go('/admin','Could not create the gallery.');
 redirect('/account/gallery/'+result.data.id);
}
export async function uploadGalleryPhoto(form:FormData){
 const auth=await owner(),id=get(form,'gallery');
 if(!auth||!uuid.safeParse(id).success)return go('/admin','Owner access is required.');
 const path='/account/gallery/'+id,file=form.get('file'),caption=get(form,'caption');
 if(!(file instanceof File)||!file.size||file.size>10485760||!['image/jpeg','image/png','image/webp'].includes(file.type)||caption.length>200)return go(path,'Choose a valid image up to 10 MB.');
 const object_path=id+'/'+crypto.randomUUID()+'.'+file.type.split('/')[1];
 const upload=await auth.client.storage.from('private-galleries').upload(object_path,file);
 if(upload.error)return go(path,'Photograph upload failed.');
 const {error}=await auth.client.from('gallery_photos').insert({gallery_id:id,object_path,caption});
 return go(path,error?'Could not add the photograph.':'Photograph added.');
}
export async function selectGalleryPhoto(form:FormData){
 const auth=await session(),id=get(form,'id'),gallery=get(form,'gallery');
 if(!auth||!uuid.safeParse(id).success||!uuid.safeParse(gallery).success)return go('/bookings','Gallery unavailable.');
 const {error}=await auth.client.rpc('select_gallery_photo',{photo_key:id,selected:get(form,'selected')==='true'});
 return go('/account/gallery/'+gallery,error?'Could not update your selection. Check the gallery limit.':'Album selection updated.');
}
