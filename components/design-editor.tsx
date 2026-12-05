'use client';
import {useEffect,useRef,useState} from 'react';
import type {PointerEvent} from 'react';
import {blankSlot,layouts,loadDraft} from '../lib/design-draft';
import type {Draft,Slot} from '../lib/design-draft';

function Photo({slot}:{slot:Slot}){
 const [url,setUrl]=useState('');
 useEffect(()=>{
  if(!slot.file){setUrl('');return}
  const next=URL.createObjectURL(slot.file);
  setUrl(next);
  return()=>URL.revokeObjectURL(next);
 },[slot.file]);
 return url?<img src={url} alt="Your uploaded photograph" draggable={false} style={{transform:'translate('+slot.x+'%, '+slot.y+'%) scale('+slot.zoom+') rotate('+slot.rotation+'deg)'}}/>:<span>Add a photo</span>;
}
const clamp=(value:number,min:number,max:number)=>Math.min(max,Math.max(min,value));
export function SavedDraftArtwork({draftKey}:{draftKey:string}){
 const [draft,setDraft]=useState<Draft>();
 const [unavailable,setUnavailable]=useState(false);
 useEffect(()=>{let mounted=true;loadDraft(draftKey).then(value=>{if(mounted){setDraft(value);setUnavailable(!value)}}).catch(()=>{if(mounted)setUnavailable(true)});return()=>{mounted=false}},[draftKey]);
 if(!draft)return <p>{unavailable?'Saved artwork is unavailable in this browser.':'Opening saved artwork…'}</p>;
 return <div className="design-preview flat-preview">
  {draft.variant&&<p>{draft.variant}</p>}
  <div className={'design-print layout-'+draft.layout}>{draft.slots.map((slot,i)=><div className="design-slot" key={i} style={{aspectRatio:layouts[draft.layout].ratio}}><Photo slot={slot}/></div>)}{draft.message&&<p className="design-message">{draft.message}</p>}</div>
 </div>;
}
export function DesignEditor({draft,change,image}:{draft:Draft;change:(draft:Draft)=>void;image:string}){
 const [active,setActive]=useState(0),[view,setView]=useState<'product'|'print'>('product'),[error,setError]=useState('');
 const drag=useRef(new Map<number,{x:number;y:number}>());
 const slot=draft.slots[active];
 const format=layouts[draft.layout];
 const update=(next:Partial<Slot>,index=active)=>change({...draft,slots:draft.slots.map((current,i)=>i===index?{...current,...next}:current)});
 function swap(){
  const slots=[...draft.slots],other=(active+1)%slots.length;
  [slots[active],slots[other]]=[slots[other],slots[active]];
  change({...draft,slots});
 }
 function move(event:PointerEvent<HTMLElement>,index:number){
  const before=drag.current.get(event.pointerId);
  const current=draft.slots[index];
  if(!before||!current.file)return;
  const second=[...drag.current.entries()].find(([id])=>id!==event.pointerId)?.[1];
  const after={x:event.clientX,y:event.clientY};
  drag.current.set(event.pointerId,after);
  if(second){
   const distance=Math.hypot(before.x-second.x,before.y-second.y);
   if(distance>0)update({zoom:clamp(current.zoom*Math.hypot(after.x-second.x,after.y-second.y)/distance,1,3)},index);
   return;
  }
  const box=event.currentTarget.getBoundingClientRect();
  update({x:clamp(current.x+100*(after.x-before.x)/box.width,-50,50),y:clamp(current.y+100*(after.y-before.y)/box.height,-50,50)},index);
 }
 return <div className="fields personalise-editor">
 <div className="actions" aria-label="Preview mode">
  <button type="button" className={'button compact '+(view==='product'?'':'outline')} aria-pressed={view==='product'} onClick={()=>setView('product')}>Product preview</button>
  <button type="button" className={'button compact '+(view==='print'?'':'outline')} aria-pressed={view==='print'} onClick={()=>setView('print')}>Flat print view</button>
 </div>
 <figure className={'design-preview '+(view==='product'?'product-preview':'flat-preview')}>
  {view==='product'&&image&&<img className="mockup-reference" src={image} alt="Product reference"/>}
  <div className={'design-print layout-'+draft.layout} aria-label="Editable artwork">
   {draft.slots.map((photo,i)=><button key={i} className="design-slot" type="button" style={{aspectRatio:format.ratio,touchAction:photo.file?'none':undefined}} aria-label={'Select photo slot '+(i+1)} aria-pressed={active===i} onClick={()=>setActive(i)} onPointerDown={event=>{if(!photo.file)return;setActive(i);event.currentTarget.setPointerCapture(event.pointerId);drag.current.set(event.pointerId,{x:event.clientX,y:event.clientY})}} onPointerMove={event=>move(event,i)} onPointerUp={event=>drag.current.delete(event.pointerId)} onPointerCancel={event=>drag.current.delete(event.pointerId)}><Photo slot={photo}/><small>{i+1}</small></button>)}
   {draft.message&&<p className="design-message">{draft.message}</p>}
   {!draft.slots.length&&!draft.message&&<p>Enter your engraving text below.</p>}
  </div>
  <figcaption>{view==='product'?'Product reference and artwork preview':'Dashed line marks the suggested safe area. Final placement is confirmed in your proof.'}</figcaption>
 </figure>
 {slot&&<><label>Photo {active+1} of {draft.slots.length}<input key={active} type="file" accept="image/jpeg,image/png,image/webp" onChange={async event=>{
  const file=event.target.files?.[0];if(!file)return;
  if(file.size>10485760||!['image/jpeg','image/png','image/webp'].includes(file.type)){setError('Choose a JPG, PNG or WebP up to 10 MB.');return;}
  try{const bitmap=await createImageBitmap(file);const {width,height}=bitmap;bitmap.close();setError('');update({...blankSlot(),file,width,height});}
  catch{setError('This photo could not be opened. Try a different image.');}
 }}/></label>
 {slot.file&&<>
  {Math.min(slot.width,slot.height*format.ratio)/slot.zoom<format.width&&<p className="notice" role="status">This crop may print blurry. Try a larger original or zoom out.</p>}
  <div className="design-adjust"><label>Zoom<input type="range" min={1} max={3} step={.05} value={slot.zoom} onChange={e=>update({zoom:+e.target.value})}/></label><label>Horizontal position<input type="range" min={-50} max={50} value={slot.x} onChange={e=>update({x:+e.target.value})}/></label><label>Vertical position<input type="range" min={-50} max={50} value={slot.y} onChange={e=>update({y:+e.target.value})}/></label></div>
  <div className="actions"><button className="button outline compact" type="button" onClick={()=>update({rotation:(slot.rotation+90)%360})}>Rotate 90°</button><button className="button outline compact" type="button" onClick={()=>update(blankSlot())}>Remove photo</button>{draft.slots.length>1&&<button className="button outline compact" type="button" onClick={swap}>Swap with next slot</button>}</div>
 </>}
 </>}
 <label>{draft.layout==='text'?'Engraving text':'Personal message'}<input maxLength={120} value={draft.message} onChange={event=>change({...draft,message:event.target.value})}/></label>
 {error&&<p role="alert">{error}</p>}
 </div>;
}
