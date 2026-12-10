'use client';
import {useEffect,useState,useTransition} from 'react';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {checkout,uploadPhoto} from '../app/actions';
import {recordDemo} from './demo';
import {DesignEditor,SavedDraftArtwork} from './design-editor';
import {blankSlot,isLayout,layouts,loadDraft,saveDraft} from '../lib/design-draft';
import type {Draft} from '../lib/design-draft';
type Line={key?:string;id:string;slug?:string;name:string;price:number;quantity:number;message:string;photo?:string;variant?:string;draftKey?:string};
const key='naga-cart';
function read(demo:boolean):Line[]{try{return JSON.parse(localStorage.getItem(demo?key:key+'-live')||'[]')}catch{return []}}
const write=(lines:Line[],demo:boolean)=>{localStorage.setItem(demo?key:key+'-live',JSON.stringify(lines));window.dispatchEvent(new Event('naga-cart-change'));};
const rupees=(paise:number)=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR'}).format(paise/100);
export function Personalise({id,slug,name,image,price,customisable,required,demo,layout,variants,edit,design,instructions}:{id:string;slug:string;name:string;image:string;price:number;customisable:boolean;required:boolean;demo:boolean;layout?:unknown;variants?:string[];edit?:string;design?:string;instructions?:string}){
 const chosen=isLayout(layout)?layout:'frame';
 const [draft,setDraft]=useState<Draft>(()=>({layout:chosen,slots:Array.from({length:layouts[chosen].slots},blankSlot),message:'',variant:variants?.[0]||'',productId:id,productSlug:slug,productName:name}));
 const [quantity,setQuantity]=useState(1),[stored,setStored]=useState(false),[message,status]=useState(''),[busy,start]=useTransition();
 const router=useRouter();
 const editLine=edit?readLineKey(edit):undefined;
 const activeKey=editLine||design||'product:'+id;
 useEffect(()=>{
  let mounted=true;
  loadDraft(activeKey).then(saved=>{
   if(!mounted||!saved||saved.layout!==chosen)return;
   setDraft({...saved,productId:id,productSlug:slug,productName:name});
   const item=read(demo).find(line=>line.key===editLine&&line.id===id);
   if(item)setQuantity(item.quantity);
  }).catch(()=>{if(mounted)status('Saved designs are unavailable in this browser.')}).finally(()=>{if(mounted)setStored(true)});
  return()=>{mounted=false};
 },[activeKey,chosen,demo,editLine,id,name,slug]);
 const full=draft.slots.every(slot=>slot.file);
 function save(){
  start(async()=>{try{await saveDraft(activeKey,draft);status('Design saved in this browser.')}catch{status('Could not save this design. Check browser storage.')}});
 }
 function add(){
  const lines=read(demo),index=lines.findIndex(line=>line.key===editLine&&line.id===id);
  if(index===-1&&lines.length>=25){status('Your bag has reached its item limit.');return;}
  if(draft.layout==='text'&&!draft.message.trim()||(required||draft.layout==='collage')&&!full){status('Complete the required personalisation before adding this gift.');return;}
  const key=index===-1?crypto.randomUUID():lines[index].key!;
  const next:Line={key,id,slug,name,price,quantity,message:draft.message,variant:draft.variant};
  start(async()=>{
   try{
    if(customisable){next.draftKey=key;await saveDraft(key,draft);}
    write(index===-1?[...lines,next]:lines.map((line,i)=>i===index?next:line),demo);
    if(index!==-1){router.push('/cart');return;}
    status('Added to your bag.');
   }catch{status('Could not save this gift. Check browser storage.');}
  });
 }
 return <form className="fields" onSubmit={event=>{event.preventDefault();add()}}>
 {variants&&variants.length>0&&<label>Format<select value={draft.variant} disabled={busy||!stored} onChange={event=>setDraft({...draft,variant:event.target.value})}>{variants.map(variant=><option key={variant}>{variant}</option>)}</select></label>}
 {customisable&&<DesignEditor draft={draft} change={setDraft} image={image}/>}
 {instructions&&<p className="notice">{instructions}</p>}
 <label>Quantity<input type="number" min={1} max={50} value={quantity} onChange={event=>setQuantity(+event.target.value)} required/></label>
 <div className="actions editor-actions">{customisable&&<button className="button outline compact" type="button" disabled={busy||!stored} onClick={save}>Save design</button>}<button type="submit" className="button compact" disabled={busy||!stored}>{busy?'Saving…':editLine?'Update bag':'Add to Bag'}</button></div>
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
   const {file,x,y,zoom,rotation,width,height,flip}=slot;
   if(!file){slots.push({x,y,zoom,rotation,width,height,flip});continue;}
   const form=new FormData();
   form.set('file',file);
   const result=await uploadPhoto(form);
   if(result.error||!result.path)throw Error(result.error||'Photo upload failed.');
   slots.push({path:result.path,x,y,zoom,rotation,width,height,flip});
  }
  return {...line,photo:slots.find(slot=>slot.path)?.path,design:{layout:draft.layout,variant:draft.variant,slots,message:draft.message,fontFamily:draft.fontFamily,fontSize:draft.fontSize,textColor:draft.textColor,textAlign:draft.textAlign,textRotation:draft.textRotation,textX:draft.textX,textY:draft.textY,template:draft.template}};
 }));
}
export function Cart({demo}:{demo:boolean}){
 const [lines,set]=useState<Line[]>([]),[message,notice]=useState(''),[busy,start]=useTransition(),[ready,setReady]=useState(false);
 const [method,setMethod]=useState('Studio pickup'),[review,setReview]=useState(false);
 const router=useRouter();
 useEffect(()=>{set(read(demo));setReady(true)},[demo]);
 function update(next:Line[]){write(next,demo);set(next)}
 if(!ready)return <p role="status">Opening your bag…</p>;
 if(!lines.length)return <div className="empty"><h2>Your bag is empty</h2><Link href="/gifts">Browse personalised gifts →</Link></div>;
 const total=lines.reduce((sum,l)=>sum+l.price*l.quantity,0);
 return <div className="panel fields">{lines.map((line,i)=><div key={line.key||i} className="panel"><strong>{line.name}</strong><p>{rupees(line.price)} per item</p>{line.variant&&<p>{line.variant}</p>}{line.message&&<p>{line.message}</p>}{line.draftKey&&<div className="cart-design"><SavedDraftArtwork draftKey={line.draftKey}/></div>}{line.slug&&line.draftKey&&<div className="actions"><Link className="button outline compact" href={'/gifts/'+line.slug+'?edit='+line.key}>Edit design</Link><button type="button" className="button outline compact" disabled={busy||lines.length>=25} onClick={()=>start(async()=>{try{const draft=await loadDraft(line.draftKey!);if(!draft)throw Error();const key=crypto.randomUUID();await saveDraft(key,draft);update([...lines,{...line,key,draftKey:key}]);notice('Design duplicated.');}catch{notice('Unable to duplicate the design.');}})}>Duplicate design</button></div>}<label>Quantity<input disabled={busy} type="number" min={1} max={50} value={line.quantity} onChange={e=>{const quantity=Number(e.target.value);if(Number.isInteger(quantity)&&quantity>=1&&quantity<=50)update(lines.map((l,k)=>k===i?{...l,quantity}:l))}}/></label><button disabled={busy} className="button outline" onClick={()=>update(lines.filter((_,k)=>k!==i))}>Remove</button></div>)}<h2>Estimated total {rupees(total)}</h2>
 {demo?<>{review?<form className="fields" onSubmit={e=>{e.preventDefault();start(async()=>{try{const designs:string[]=[];for(const line of lines){if(!line.draftKey)continue;const saved=await loadDraft(line.draftKey);if(!saved)throw Error('Reopen the missing design from your bag.');const snapshot='order:'+crypto.randomUUID();await saveDraft(snapshot,saved);designs.push(snapshot);}recordDemo({title:lines.map(l=>l.name).join(', '),kind:'order',status:designs.length?'Design ready for review':'Demo checkout completed',detail:method+' · '+rupees(total+(method==='Delivery'?6000:0)),designs});update([]);router.push('/orders?message=Demo+checkout+saved+in+this+browser');}catch(error){notice(error instanceof Error?error.message:'Could not save the demo order.');}})}}><label>Fulfilment<select value={method} onChange={e=>setMethod(e.target.value)}><option>Studio pickup</option><option>Delivery</option></select></label>{method==='Delivery'&&<label>Sample address<input required defaultValue="Demo address, Malur, Karnataka"/></label>}<p>{method==='Delivery'?'Sample shipping ₹60 · ':''}Total {rupees(total+(method==='Delivery'?6000:0))}</p><p className="notice">Demo only. No payment will be collected.</p><button className="button compact" disabled={busy}>Place demo order</button></form>:<button className="button compact" onClick={()=>setReview(true)}>Continue to Demo Checkout</button>}</>:<><p>Studio pickup · Pay at the studio</p><button className="button" disabled={busy} onClick={()=>start(async()=>{let payload;try{payload=await prepareOrder(lines)}catch(error){notice(error instanceof Error?error.message:'Could not prepare the design.');return;}const result=await checkout(payload);if(result.error){notice(result.error);return}update([]);router.push('/orders?message=Pickup+order+placed')})}>{busy?'Placing order…':'Place pickup order'}</button></>}
 <p role="status">{message}</p></div>;
}
