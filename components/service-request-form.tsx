'use client';
import {useState} from 'react';
import {CheckCircle2,Upload,ShieldCheck} from 'lucide-react';

export type EquipmentOption={id:string;title:string;dailyRate:number};

const services=['Camera Rental','Photography','Graphic Design','Birthday Decoration','Personalised Gift','Other'];
const money=(paise:number)=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:paise%100?2:0}).format(paise/100);

async function compressAadhaar(file:File):Promise<File>{
 try{
  if(['image/jpeg','image/png','image/webp'].includes(file.type)&&file.size<=1.5*1024*1024)return file;
  const bitmap=await createImageBitmap(file);
  const scale=Math.min(1,1600/Math.max(bitmap.width,bitmap.height));
  const canvas=document.createElement('canvas');
  canvas.width=Math.max(1,Math.round(bitmap.width*scale));
  canvas.height=Math.max(1,Math.round(bitmap.height*scale));
  const context=canvas.getContext('2d');
  if(!context)return file;
  context.drawImage(bitmap,0,0,canvas.width,canvas.height);
  bitmap.close?.();
  const blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,'image/jpeg',.82));
  return blob?new File([blob],file.name.replace(/\.[^.]+$/,'')+'.jpg',{type:'image/jpeg'}):file;
 }catch{return file}
}

export function ServiceRequestForm({equipment}:{equipment:EquipmentOption[]}){
 const [service,setService]=useState('Camera Rental');
 const [equipmentId,setEquipmentId]=useState(equipment[0]?.id||'');
 const [startDate,setStartDate]=useState('');
 const [endDate,setEndDate]=useState('');
 const [aadhaarName,setAadhaarName]=useState('');
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState('');
 const [done,setDone]=useState(false);
 const isRental=service==='Camera Rental';
 const selected=equipment.find(item=>item.id===equipmentId);
 const start=Date.parse(startDate),end=Date.parse(endDate);
 const days=isRental&&Number.isFinite(start)&&Number.isFinite(end)&&end>=start?Math.round((end-start)/86400000)+1:0;
 const discount=days>2?10:0;
 const dailyRate=selected?.dailyRate||0;
 const base=dailyRate*days;
 const total=base-Math.round(base*discount/100);
 const today=new Date().toISOString().slice(0,10);

 async function submit(event:React.FormEvent<HTMLFormElement>){
  event.preventDefault();
  setBusy(true);setError('');
  try{
   const form=event.currentTarget;
   const file=form.querySelector<HTMLInputElement>('input[name="aadhaar"]')?.files?.[0];
   if(!file)throw new Error('Upload your Aadhaar card to verify your identity.');
   const payload=new FormData(form);
   payload.set('service',service);
   payload.set('equipmentId',equipmentId);
   payload.set('equipmentName',selected?.title||'');
   payload.set('dailyRate',String(Math.round(dailyRate/100)));
   payload.set('aadhaar',await compressAadhaar(file));
   const response=await fetch('/api/service-requests',{method:'POST',body:payload});
   const data=await response.json().catch(()=>({error:'Unexpected server response.'}));
   if(!response.ok)throw new Error(data.error||'Could not submit your request.');
   setDone(true);
  }catch(err){setError(err instanceof Error?err.message:'Could not submit your request.')}
  finally{setBusy(false)}
 }

 if(done)return <section className="panel service-request-success"><CheckCircle2 size={34}/><h2>Request received</h2><p>Your details and Aadhaar card have been sent to the studio for verification and approval. We will contact you on your mobile number.</p><button type="button" className="button outline compact" onClick={()=>setDone(false)}>Send another request</button></section>;

 return <section className="panel service-request-panel" id="service-request">
  <span className="eyebrow">ONE FORM FOR ALL SERVICES</span>
  <h2>Book a service or camera rental</h2>
  <p>Share your requirements and Aadhaar verification. The studio reviews and approves every request.</p>
  <form className="fields" onSubmit={submit}>
   <label>Service<select name="service" value={service} onChange={e=>setService(e.target.value)}>{services.map(item=><option key={item}>{item}</option>)}</select></label>
   {isRental&&<>
    <label>Camera / equipment<select name="equipment" value={equipmentId} onChange={e=>setEquipmentId(e.target.value)}>{equipment.map(item=><option key={item.id} value={item.id}>{item.title}{item.dailyRate?(' · '+money(item.dailyRate)+' / day'):''}</option>)}</select></label>
    <div className="admin-field-pair">
     <label>Pickup date<input type="date" name="startDate" min={today} value={startDate} onChange={e=>setStartDate(e.target.value)} required/></label>
     <label>Return date<input type="date" name="endDate" min={startDate||today} value={endDate} onChange={e=>setEndDate(e.target.value)} required/></label>
    </div>
    {days>0&&<div className="service-price-box">
     <strong>{days} {days===1?'day':'days'}</strong>
     {dailyRate>0&&<span>Base {money(base)}</span>}
     <span className={'service-discount'+(discount?' active':'')}>{discount?`${discount}% off applied for booking more than 2 days`:'Book more than 2 days to get 10% off'}</span>
     {total>0&&<b>Estimated total {money(total)}</b>}
    </div>}
   </>}
   <div className="admin-field-pair">
    <label>Full name<input name="name" autoComplete="name" required maxLength={120}/></label>
    <label>Mobile number<input name="phone" type="tel" autoComplete="tel" required maxLength={24} placeholder="10-digit mobile"/></label>
   </div>
   <label>Email (optional)<input name="email" type="email" autoComplete="email"/></label>
   <label>Full address<textarea name="address" autoComplete="street-address" required maxLength={500} placeholder="House / street, area, city, PIN"/></label>
   <label className="service-aadhaar"><span>Aadhaar card <small>(JPG, PNG or WebP — required for approval)</small></span><input type="file" name="aadhaar" accept="image/jpeg,image/png,image/webp" required onChange={e=>setAadhaarName(e.target.files?.[0]?.name||'')}/>{aadhaarName&&<small>Selected: {aadhaarName}</small>}</label>
   <label>Additional requirements<textarea name="notes" maxLength={3000} placeholder="Tell us what you need…"/></label>
   <p className="service-privacy"><ShieldCheck size={15}/> Your Aadhaar card is visible only to the studio owner for approval.</p>
   {error&&<p className="notice" role="alert">{error}</p>}
   <button className="button compact" disabled={busy}><Upload size={16}/>{busy?'Sending request…':'Submit request for approval'}</button>
  </form>
 </section>;
}
