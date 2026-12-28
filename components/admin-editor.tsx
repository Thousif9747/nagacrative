'use client';
import {useActionState,useState} from 'react';
import type {ChangeEvent,DragEvent} from 'react';
import {saveStudioRecord} from '../app/admin/studio-actions';
import {PrintAreaEditor} from './print-area-editor';
import {TranslationEditor} from './translation-editor';
import {readPersonalisation} from '../lib/personalisation';
import type {Entry} from '../lib/catalog';

/** Keep large or uncommon image formats within serverless request limits without asking the owner to resize them. */
async function prepareImage(file:File):Promise<File>{
 try{
  if(['image/jpeg','image/png','image/webp'].includes(file.type)&&file.size<=3.5*1024*1024)return file;
  const bitmap=await createImageBitmap(file);
  const scale=Math.min(1,2200/Math.max(bitmap.width,bitmap.height));
  const canvas=document.createElement('canvas');
  canvas.width=Math.max(1,Math.round(bitmap.width*scale));
  canvas.height=Math.max(1,Math.round(bitmap.height*scale));
  const context=canvas.getContext('2d');
  if(!context)return file;
  context.drawImage(bitmap,0,0,canvas.width,canvas.height);
  bitmap.close?.();
  const type=file.type==='image/png'?'image/png':'image/jpeg';
  const blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,type,.88));
  return blob?new File([blob],file.name.replace(/\.[^.]+$/,'')+'.'+(type==='image/png'?'png':'jpg'),{type}):file;
 }catch{return file}
}

export function AdminEditor({kind,row,categories}:{kind:string;row?:Entry;categories:string[]}){
 const [state,action,pending]=useActionState(saveStudioRecord,null);
 const [title,setTitle]=useState(row?.title||'');const [slug,setSlug]=useState(row?.slug||'');const [slugTouched,setSlugTouched]=useState(!!row);
 const [image,setImage]=useState(row?.image||'');const [focus,setFocus]=useState(Number(row?.data.focusY??50));
 const [galleryText,setGalleryText]=useState((row?.data.gallery||[]).join('\n'));
 const [uploading,setUploading]=useState(false);const [uploadError,setUploadError]=useState('');
 const galleryUrls=()=>galleryText.split('\n').map(v=>v.trim()).filter(Boolean);
 async function uploadFiles(files:FileList|File[]){
  const list=[...files].filter(f=>f.size>0);if(!list.length)return;
  setUploading(true);setUploadError('');
  const added:string[]=[];
  try{
   for(const file of list){
    const prepared=await prepareImage(file);
    const fd=new FormData();fd.append('media',prepared);
    const res=await fetch('/api/admin/media',{method:'POST',body:fd});
    const text=await res.text();
    let data:{urls?:string[];error?:string}={};
    try{data=JSON.parse(text)}catch{throw Error(res.ok?'Upload failed.':`Upload rejected by the server (${res.status}).`)}
    if(!res.ok)throw Error(data.error||`Upload failed (${res.status}).`);
    if(!Array.isArray(data.urls))throw Error('Unexpected upload response.');
    added.push(...data.urls);
   }
   if(added.length){
    setGalleryText([...new Set([...added,...galleryUrls()])].join('\n'));
    setImage(added[0]);
   }
  }catch(error){setUploadError(error instanceof Error?error.message:'Upload failed.')}
  finally{setUploading(false)}
 }
 function deleteImage(url:string){
  const remaining=galleryUrls().filter(item=>item!==url);
  setGalleryText(remaining.join('\n'));
  if(image===url)setImage(remaining[0]||'');
 }
 const onFile=(e:ChangeEvent<HTMLInputElement>)=>{uploadFiles(e.target.files||[]);e.target.value=''};
 const onDrop=(e:DragEvent<HTMLLabelElement>)=>{e.preventDefault();uploadFiles(e.dataTransfer.files||[])};
 const content=row?.data||{};
 return <form className="admin-editor fields" action={action}><input type="hidden" name="id" value={row?.id||''}/><input type="hidden" name="kind" value={kind}/><div className="admin-form-columns"><div className="fields"><h2>Content details</h2><label>Title<input name="title" value={title} onChange={e=>{setTitle(e.target.value);if(!slugTouched)setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,''));}} maxLength={200} required/></label><label>Page URL slug<input name="slug" value={slug} onChange={e=>{setSlugTouched(true);setSlug(e.target.value);}} pattern="[a-z0-9]+(-[a-z0-9]+)*" required/></label><label>Description<textarea name="description" defaultValue={row?.description||''} maxLength={5000}/></label>{['product','photo','design','equipment'].includes(kind)&&<><div className="admin-field-pair"><label>Starting price (₹)<input name="price" type="number" min="0" step="0.01" defaultValue={row?.price==null?'':row.price/100}/></label><label>Category<input name="category" list="studio-categories" defaultValue={content.category||''}/><datalist id="studio-categories">{categories.map(c=><option key={c}>{c}</option>)}</datalist></label></div><label>Product / service code<input name="sku" defaultValue={content.sku||''}/></label><label>Specialties / features · one per line<textarea name="features" defaultValue={(content.features||[]).join('\n')}/></label></>}{kind==='product'&&<details className="admin-optional fields"><summary>Stock, variants & collections</summary><label>Stock quantity · blank means untracked<input name="stock" type="number" min="0" step="1" defaultValue={content.stock??''}/></label><label className="admin-check"><input type="checkbox" name="available" defaultChecked={content.available!==false}/> Available to order</label><label>Variants · one per line<textarea name="variants" defaultValue={(content.variants||[]).join('\n')}/></label><label>Original price (₹) · optional<input name="originalPrice" type="number" min="0" step="0.01" defaultValue={typeof content.originalPrice==='number'?content.originalPrice/100:''}/></label><label className="admin-check"><input type="checkbox" name="quickShop" defaultChecked={content.quickShop||false}/> Show in Quick Shop</label><label className="admin-check"><input type="checkbox" name="newArrival" defaultChecked={content.newArrival||false}/> Show in New Arrivals</label><label>Occasion tags · one per line<textarea name="occasions" defaultValue={(content.occasions||[]).join('\n')}/></label></details>}{kind==='product'&&<fieldset className="admin-personalisation"><legend>Personalisation</legend><label className="admin-check"><input name="customisable" type="checkbox" defaultChecked={Boolean(content.customisable)}/> Enable live personalisation</label><label className="admin-check"><input name="photoRequired" type="checkbox" defaultChecked={Boolean(content.photoRequired)}/> Customer photo required</label><details className="admin-optional fields"><summary>Set up the product print area</summary><label>Printable layout<select name="layout" defaultValue={typeof content.layout==='string'?content.layout:'frame'}>{['frame','mug','collage','round','tee','cushion','phone','keyring','acrylic','bottle','canvas','text'].map(value=><option key={value} value={value}>{value}</option>)}</select></label><label>Personalisation instructions<textarea name="instructions" defaultValue={typeof content.instructions==='string'?content.instructions:''} maxLength={800}/></label><PrintAreaEditor initial={readPersonalisation(content.personalisation)}/></details></fieldset>}{['hero','advertisement'].includes(kind)&&<><label>Caption<input name="caption" defaultValue={content.caption||''} maxLength={300}/></label><label>Button destination<input name="href" defaultValue={content.href||'/gifts'}/></label>{kind==='hero'&&<label>Mobile banner image URL<input name="mobileImage" defaultValue={typeof content.mobileImage==='string'?content.mobileImage:''} placeholder="/studio/banner-mobile.jpg"/></label>}</>}{kind==='advertisement'&&<><label>Display placement<select name="placement" defaultValue={content.placement||'middle'}><option value="top">Below homepage hero</option><option value="middle">Middle of homepage</option><option value="bottom">Before footer</option></select></label><div className="admin-field-pair"><label>Starts at (India time)<input name="startsAt" type="datetime-local" defaultValue={content.startsAt?localDate(content.startsAt):''}/></label><label>Ends at (India time)<input name="endsAt" type="datetime-local" defaultValue={content.endsAt?localDate(content.endsAt):''}/></label></div></>}{kind==='settings'&&<><label>Phone / WhatsApp<input name="phone" defaultValue={content.phone||'+91 7676100579'}/></label><label>Address<textarea name="address" defaultValue={content.address||''}/></label><label>Location<input name="location" defaultValue={content.location||'Malur, Karnataka'}/></label><label>Opening hours<input name="hours" defaultValue={content.hours||''}/></label><label>Announcement bar<textarea name="announcement" defaultValue={typeof content.announcement==='string'?content.announcement:''} maxLength={160}/></label><label className="admin-check"><input name="announcementVisible" type="checkbox" defaultChecked={content.announcementVisible!==false}/> Show announcement bar</label><label>Announcement link<input name="announcementHref" defaultValue={typeof content.announcementHref==='string'?content.announcementHref:''} placeholder="/gifts or https://…"/></label></>}</div><div className="fields"><h2>Images & publishing</h2>{image&&<div className="admin-image-preview"><img src={image} alt="Selected image preview" style={{objectPosition:'50% '+focus+'%'}}/></div>}<input type="hidden" name="image" value={image}/><input type="hidden" name="gallery" value={galleryText}/>
  <label className={'admin-upload-zone'+(uploading?' busy':'')} onDragOver={e=>e.preventDefault()} onDrop={onDrop}><strong>{uploading?'Uploading…':'Choose or drop images'}</strong><small>Add as many images as you like · first image becomes the main image · use × to delete</small><input type="file" multiple accept="image/*" disabled={uploading} onChange={onFile}/></label>
  {uploadError&&<p className="notice" role="alert">{uploadError}</p>}
  {galleryUrls().length>0&&<div className="admin-gallery-picker" role="group" aria-label="Product images">{galleryUrls().map((url,i)=><div className="admin-gallery-item" key={url+i}><button type="button" className={'admin-gallery-thumb'+(url===image?' active':'')} aria-pressed={url===image} aria-label={'Use image '+(i+1)+' as main'} onClick={()=>setImage(url)}><img src={url} alt=""/><span>{url===image?'Main':'Set main'}</span></button><button type="button" className="admin-gallery-delete" aria-label={'Delete image '+(i+1)} title="Delete image" onClick={()=>deleteImage(url)}>×</button></div>)}</div>}
<label>Image description<input name="alt" defaultValue={content.alt||''}/></label><label>Image focal point<input name="focusY" type="range" min="0" max="100" value={focus} onChange={e=>setFocus(Number(e.target.value))}/></label><label>Display position<input name="position" type="number" defaultValue={row?.position||0}/></label><label className="admin-check"><input name="published" type="checkbox" defaultChecked={row?.published??false}/> Published on website</label><label className="admin-check"><input name="featured" type="checkbox" defaultChecked={content.featured||false}/> Feature on homepage</label>{kind==='product'&&<label className="admin-check"><input name="approvedPhotos" type="checkbox" defaultChecked={content.approvedPhotos||false}/> These are actual product photographs</label>}
  {kind==='birthday'&&<div className="admin-birthday-packages">
   <h3>Birthday packages shown on homepage</h3>
   {[1,2,3].map(index=>{const pkg=(content.packages||[])[index-1]||{};return <div className="admin-package-card" key={index}>
    <h4>Package {index}</h4>
    <label>Heading<input name={'package'+index+'Title'} defaultValue={pkg.name||''} placeholder={'Birthday celebration '+index}/></label>
    <label>Price (₹)<input name={'package'+index+'Price'} type="number" min="0" defaultValue={pkg.price?Math.round(pkg.price/100):''} placeholder="20000"/></label>
    <label>Highlight badge<input name={'package'+index+'Badge'} defaultValue={pkg.badge||''} placeholder="Most popular"/></label>
    <label>What's included · one per line<textarea name={'package'+index+'Includes'} rows={5} defaultValue={(pkg.includes||[]).join('\n')} placeholder={'Birthday decoration\n12x18 photo frame free\n1 video editing free\nFull photoshoot\n25 seat albums'}/></label>
   </div>})}
  </div>}
 </div></div>{state?.error&&<p className="notice" role="alert">{state.error}</p>}<details className="admin-optional fields"><summary>Search and sharing</summary><label>SEO title<input name="seoTitle" maxLength={100} defaultValue={content.seoTitle||''}/></label><label>SEO description<textarea name="seoDescription" maxLength={300} defaultValue={content.seoDescription||''}/></label></details><TranslationEditor initial={content.translations} kind={kind}/><div className="admin-save"><span>Changes update the shared website catalogue.</span><button className="button compact" disabled={pending}>{pending?'Saving…':'Save changes'}</button></div></form>;
}
function localDate(value:string){const date=new Date(value);return new Date(date.getTime()+330*60000).toISOString().slice(0,16);}
