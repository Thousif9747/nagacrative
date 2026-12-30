'use client';
import {useEffect,useState,useTransition} from 'react';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {checkout,uploadPhoto} from '../app/actions';
import {recordDemo} from './demo';
import dynamic from 'next/dynamic';
import {SavedDraftArtwork} from './design-editor';
import {saveCloudDraft,restoreCloudDraft} from '../lib/cloud-designs';
import {T} from './t';
import {readPersonalisation} from '../lib/personalisation';
import {productPersonalisation} from '../lib/product-personalisation';
import type {PersonalisationConfig} from '../lib/personalisation';
const DesignEditor=dynamic(()=>import('./design-editor').then(m=>m.DesignEditor),{loading:()=> <p role="status">Opening personalisation studio…</p>});
import {blankSlot,isLayout,layouts,loadDraft,saveDraft} from '../lib/design-draft';
import type {Draft} from '../lib/design-draft';
type Line={key?:string;id:string;slug?:string;name:string;price:number;quantity:number;message:string;photo?:string;variant?:string;draftKey?:string};
const key='naga-cart';
function read(demo:boolean):Line[]{try{return JSON.parse(localStorage.getItem(demo?key:key+'-live')||'[]')}catch{return []}}
const write=(lines:Line[],demo:boolean)=>{localStorage.setItem(demo?key:key+'-live',JSON.stringify(lines));window.dispatchEvent(new Event('naga-cart-change'));};
const rupees=(paise:number)=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR'}).format(paise/100);
export function Personalise({id,slug,name,image,price,customisable,required,demo,layout,variants,edit,design,instructions,configuration,cloud}:{id:string;slug:string;name:string;image:string;price:number;customisable:boolean;required:boolean;demo:boolean;layout?:unknown;variants?:string[];edit?:string;design?:string;instructions?:string;configuration?:PersonalisationConfig;cloud?:string}){
 const setup=productPersonalisation(name,image,isLayout(layout)?layout:'frame',readPersonalisation(configuration));
 const chosen=setup.layout;
 const config=setup.config;
 const enabled=customisable;
 const unitPrice=price+(enabled?(config?.charge||0):0);
 const [draft,setDraft]=useState<Draft>(()=>({layout:chosen,slots:config?Array.from({length:config.photoEnabled?config.maxPhotos:0},(_,i)=>({...blankSlot(),viewId:config.views[Math.min(i,config.views.length-1)].id})):Array.from({length:layouts[chosen].slots},blankSlot),message:'',variant:variants?.[0]||'',productId:id,productSlug:slug,productName:name,personalisation:config,activeView:config?.views[0].id}));
 const [quantity,setQuantity]=useState(1),[stored,setStored]=useState(false),[message,status]=useState(''),[busy,start]=useTransition();
 const router=useRouter();
 const editLine=edit?readLineKey(edit):undefined;
 const activeKey=editLine||design||'product:'+id;
 useEffect(()=>{
  let mounted=true;
  (cloud?restoreCloudDraft(cloud):loadDraft(activeKey)).then(saved=>{
   if(!mounted||!saved||saved.layout!==chosen)return;
   setDraft({...saved,productId:id,productSlug:slug,productName:name,personalisation:config});
   const item=read(demo).find(line=>line.key===editLine&&line.id===id);
   if(item)setQuantity(item.quantity);
  }).catch(()=>{if(mounted)status('Saved designs are unavailable in this browser.')}).finally(()=>{if(mounted)setStored(true)});
  return()=>{mounted=false};
 },[activeKey,chosen,demo,editLine,id,name,slug,cloud]);
 const full=draft.slots.every(slot=>slot.file);
 function save(){
  start(async()=>{try{await saveDraft(activeKey,draft);if(!demo&&enabled&&config){try{const remoteId=await saveCloudDraft(draft);const synced={...draft,remoteId};setDraft(synced);await saveDraft(activeKey,synced);status('Design saved privately to the cloud and this browser.');}catch(error){status('Saved in this browser. '+(error instanceof Error?error.message:'Cloud save is unavailable.'));}}else status('Design saved in this browser.')}catch{status('Could not save this design. Check browser storage.')}});
 }
 function add(){
  const lines=read(demo),index=lines.findIndex(line=>line.key===editLine&&line.id===id);
  if(index===-1&&lines.length>=25){status('Your bag has reached its item limit.');return;}
  if(enabled&&(draft.layout==='text'&&!draft.message.trim()||(required||draft.layout==='collage')&&!full)){status('Complete the required personalisation before adding this gift.');return;}
  const key=index===-1?crypto.randomUUID():lines[index].key!;
  const next:Line={key,id,slug,name,price:unitPrice,quantity,message:draft.message,variant:draft.variant};
  start(async()=>{
   try{
    if(enabled){next.draftKey=key;await saveDraft(key,draft);}
    write(index===-1?[...lines,next]:lines.map((line,i)=>i===index?next:line),demo);
    if(index!==-1){router.push('/cart');return;}
    status('Added to your bag.');
   }catch{status('Could not save this gift. Check browser storage.');}
  });
 }
 return <form className="fields" onSubmit={event=>{event.preventDefault();add()}}>
 {variants&&variants.length>0&&<label>Format<select value={draft.variant} disabled={busy||!stored} onChange={event=>setDraft({...draft,variant:event.target.value})}>{variants.map(variant=><option key={variant}>{variant}</option>)}</select></label>}
 {enabled&&<details className="product-customizer" open={Boolean(edit||design||cloud)||undefined}><summary><span><strong>Personalise your product</strong><small>{config?.maxPhotos||layouts[chosen].slots} photo{(config?.maxPhotos||layouts[chosen].slots)===1?'':'s'} · Live product preview</small></span><span aria-hidden="true">↗</span></summary><DesignEditor draft={draft} change={setDraft} image={image}/></details>}
 {enabled&&config&&<p>Base price {rupees(price)} + personalisation {rupees(config.charge)} = {rupees(unitPrice)} per item</p>}
 {instructions&&<p className="notice">{instructions}</p>}
 <label><T k="product.quantity">Quantity</T><input type="number" min={1} max={50} value={quantity} onChange={event=>setQuantity(+event.target.value)} required/></label>
 <div className="actions editor-actions">{customisable&&<button className="button outline compact" type="button" disabled={busy||!stored} onClick={save}><T k="editor.saveDesign">Save design</T></button>}<button type="submit" className="button compact" disabled={busy||!stored}>{busy?'Saving…':editLine?'Update bag':'Add to Bag'}</button></div>
 <p role="status">{message} {message==='Added to your bag.'&&<Link href="/cart">View bag →</Link>}</p>
 </form>;
}
function readLineKey(value:string){return /^[0-9a-f-]{36}$/i.test(value)?value:undefined;}
async function prepareOrder(lines:Line[]){
 return Promise.all(lines.map(async line=>{
  if(!line.draftKey)return line;
  const draft=await loadDraft(line.draftKey);
  if(!draft)throw Error('A gift design is missing. Reopen it in your bag.');
  const slots=[];
  for(const slot of draft.slots){
   const {file,x,y,zoom,rotation,width,height,flip,viewId,filters}=slot;
   if(!file){slots.push({x,y,zoom,rotation,width,height,flip,viewId,filters});continue;}
   const form=new FormData();
   form.set('file',file);
   const result=await uploadPhoto(form);
   if(result.error||!result.path)throw Error(result.error||'Photo upload failed.');
   slots.push({path:result.path,x,y,zoom,rotation,width,height,flip,viewId,filters});
  }
  return {...line,photo:slots.find(slot=>slot.path)?.path,design:{layout:draft.layout,variant:draft.variant,slots,message:draft.message,fontFamily:draft.fontFamily,fontSize:draft.fontSize,textColor:draft.textColor,textAlign:draft.textAlign,textRotation:draft.textRotation,textX:draft.textX,textY:draft.textY,template:draft.template,textLayers:draft.textLayers,personalisation:draft.personalisation}};
 }));
}
export function Cart({demo,neon=false}:{demo:boolean;neon?:boolean}){
 const [lines,set]=useState<Line[]>([]),[message,notice]=useState(''),[busy,start]=useTransition(),[ready,setReady]=useState(false);
 const [checkoutKey]=useState(()=>crypto.randomUUID());
 const [method,setMethod]=useState('Studio pickup'),[review,setReview]=useState(false);
 const router=useRouter();
 useEffect(()=>{set(read(demo));setReady(true)},[demo]);
 function update(next:Line[]){write(next,demo);set(next)}
 if(!ready)return <p role="status">Opening your bag…</p>;
 if(!lines.length)return <div className="empty"><h2>Your bag is empty</h2><Link href="/gifts">Browse personalised gifts →</Link></div>;
 const total=lines.reduce((sum,l)=>sum+l.price*l.quantity,0);
 return <div className="panel fields">{lines.map((line,i)=><div key={line.key||i} className="panel"><strong>{line.name}</strong><p>{rupees(line.price)} per item</p>{line.variant&&<p>{line.variant}</p>}{line.message&&<p>{line.message}</p>}{line.draftKey&&<div className="cart-design"><SavedDraftArtwork draftKey={line.draftKey}/></div>}{line.slug&&line.draftKey&&<div className="actions"><Link className="button outline compact" href={'/gifts/'+line.slug+'?edit='+line.key}>Edit design</Link><button type="button" className="button outline compact" disabled={busy||lines.length>=25} onClick={()=>start(async()=>{try{const draft=await loadDraft(line.draftKey!);if(!draft)throw Error();const key=crypto.randomUUID();await saveDraft(key,draft);update([...lines,{...line,key,draftKey:key}]);notice('Design duplicated.');}catch{notice('Unable to duplicate the design.');}})}>Duplicate design</button></div>}<label>Quantity<input disabled={busy} type="number" min={1} max={50} value={line.quantity} onChange={e=>{const quantity=Number(e.target.value);if(Number.isInteger(quantity)&&quantity>=1&&quantity<=50)update(lines.map((l,k)=>k===i?{...l,quantity}:l))}}/></label><button disabled={busy} className="button outline" onClick={()=>update(lines.filter((_,k)=>k!==i))}>Remove</button></div>)}<h2>Estimated total {rupees(total)}</h2>
 {demo?<>{review?<form className="fields" onSubmit={e=>{e.preventDefault();start(async()=>{try{const designs:string[]=[];for(const line of lines){if(!line.draftKey)continue;const saved=await loadDraft(line.draftKey);if(!saved)throw Error('Reopen the missing design from your bag.');const snapshot='order:'+crypto.randomUUID();await saveDraft(snapshot,saved);designs.push(snapshot);}recordDemo({title:lines.map(l=>l.name).join(', '),kind:'order',status:designs.length?'Design ready for review':'Demo checkout completed',detail:method+' · '+rupees(total+(method==='Delivery'?6000:0)),designs});update([]);router.push('/orders?message=Demo+checkout+saved+in+this+browser');}catch(error){notice(error instanceof Error?error.message:'Could not save the demo order.');}})}}><label>Fulfilment<select value={method} onChange={e=>setMethod(e.target.value)}><option>Studio pickup</option><option>Delivery</option></select></label>{method==='Delivery'&&<label>Sample address<input required defaultValue="Demo address, Malur, Karnataka"/></label>}<p>{method==='Delivery'?'Sample shipping ₹60 · ':''}Total {rupees(total+(method==='Delivery'?6000:0))}</p><p className="notice">Demo only. No payment will be collected.</p><button className="button compact" disabled={busy}>Place demo order</button></form>:<button className="button compact" onClick={()=>setReview(true)}>Continue to Demo Checkout</button>}</>:<><p>Studio pickup · Pay at the studio</p><button className="button" disabled={busy} onClick={()=>start(async()=>{let result:{error?:string;id?:string};try{if(neon){const payload=[];for(const line of lines){let designId;if(line.draftKey){const draft=await loadDraft(line.draftKey);if(!draft)throw Error('Reopen the missing design.');designId=await saveCloudDraft(draft);await saveDraft(line.draftKey,{...draft,remoteId:designId});}payload.push({id:line.id,quantity:line.quantity,variant:line.variant||'',designId});}const response=await fetch('/api/studio-checkout',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({key:checkoutKey,lines:payload})});result=await response.json();}else result=await checkout(await prepareOrder(lines));}catch(error){notice(error instanceof Error?error.message:'Could not prepare the design.');return;}if(result.error||!result.id){notice(result.error||'Order not confirmed. Please try again.');return}update([]);router.push('/orders?message=Pickup+order+placed')})}>{busy?'Placing order…':'Place pickup order'}</button></>}
 <p role="status">{message}</p></div>;
}
