'use client';
import {SavedDraftArtwork} from './design-editor';
import {OrderProgress} from './order-progress';
import Link from 'next/link';
import {useEffect,useState} from 'react';
import {CalendarDays,Camera,Check,ChevronRight,Gift,Heart,Image as ImageIcon,Package,PencilRuler,User} from 'lucide-react';
import {followUpMessage,studioContact,whatsappLink} from '../lib/contact';

export type DemoRecord={id:string;title:string;kind:string;status:string;detail?:string;designs?:string[]};
const key='naga-demo-activity';
const samples:DemoRecord[]=[
 {id:'DEMO-1042',title:'Personalised Photo Mug',kind:'order',status:'Design ready for review',detail:'Studio pickup · ₹299'},
 {id:'DEMO-1040',title:'LED Photo Frame',kind:'order',status:'Ready for pickup',detail:'Studio pickup · ₹1,899'},
 {id:'DEMO-2048',title:'Birthday Package 2',kind:'photo',status:'Sample booking confirmed',detail:'Birthday photography and decoration'},
 {id:'DEMO-2050',title:'Mirrorless Camera',kind:'equipment',status:'Sample rental reserved',detail:'Studio pickup · Refundable deposit'},
 {id:'DEMO-2051',title:'Wedding Invitation Design',kind:'design',status:'Design ready for review',detail:'Digital invitation · Proof version 1'}
];
function activity():DemoRecord[]{try{return JSON.parse(localStorage.getItem(key)||'[]')}catch{return []}}
export function recordDemo(record:Omit<DemoRecord,'id'>){
 const id='DEMO-'+crypto.randomUUID().slice(0,8).toUpperCase();
 localStorage.setItem(key,JSON.stringify([{...record,id},...activity()].slice(0,25)));
 return id;
}
const money=(value:number)=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0}).format(value/100);
export function DemoRequest({title,division,price,weekly,deposit}:{title:string;division:string;price?:number|null;weekly?:number;deposit?:number}){
 const [step,setStep]=useState(0),[start,setStart]=useState(''),[end,setEnd]=useState(''),[id,setId]=useState(''),[service,setService]=useState(title),[error,setError]=useState('');
 const rental=division==='equipment',design=division==='design',support=division==='support';
 const stages=rental?['Equipment','Dates','Review']:design?['Brief','Timeline','Review']:support?['Topic','Details','Review']:['Details','Date','Confirm'];
 const days=start&&end?Math.max(0,Math.round((Date.parse(end)-Date.parse(start))/86400000)):0;
 const daily=price??0;
 const rent=weekly?Math.min(days*daily,Math.floor(days/7)*weekly+(days%7)*daily,Math.ceil(days/7)*weekly):days*daily;
 if(id)return <div className="notice" role="status"><h3><Check size={16}/> Demo request saved</h3><p>{id} · Saved in this browser for the walkthrough.</p><div className="actions"><a className="button compact" href={whatsappLink(studioContact.phone,followUpMessage(division,id,service,true,[start,end].filter(Boolean).join(' to ')))} target="_blank" rel="noopener noreferrer">Send request on WhatsApp</a><Link href="/bookings">View demo bookings →</Link></div></div>;
 return <form className="fields demo-form" onSubmit={event=>{
  event.preventDefault();
  if(step===1&&rental&&days<1){setError('Choose a return date after pickup.');return}
  setError('');
  if(step<2){setStep(step+1);return}
  const detail=rental?days+' day'+(days===1?'':'s')+' · '+money(rent)+' rent':start||'Date to be arranged';
  setId(recordDemo({title:service,kind:division,status:'Demo request saved',detail}));
 }}>
 <ol className="stepper">{stages.map((stage,i)=><li key={stage} aria-current={step===i?'step':undefined}><span>{i<step?<Check size={14}/>:i+1}</span>{stage}</li>)}</ol>
 {step===0&&<>{title==='Book a Shoot'?<label>Choose a service<select value={service} onChange={e=>setService(e.target.value)}>{['Book a Shoot','Wedding','Pre-Wedding','Birthday','Maternity','Baby Shoot','Corporate'].map(s=><option key={s}>{s}</option>)}</select></label>:<p className="notice">{title}</p>}
 {!rental&&<label>{design?'Project title':support?'Enquiry topic':'Guest name'}<input autoComplete="off" defaultValue={design?'Sample invitation':support?'Studio visit':'Demo guest'} required/></label>}
 {design&&<label>Design brief<textarea defaultValue="Warm ivory invitation with teal accents." required/></label>}</>}
 {step===1&&<>{support?<label>Message<textarea defaultValue="I would like to learn about studio pickup." required/></label>:<label>{rental?'Pickup date':design?'Preferred deadline':'Event date'}<input type="date" value={start} onChange={e=>setStart(e.target.value)} required/></label>}
 {rental&&<label>Return date<input type="date" value={end} onChange={e=>setEnd(e.target.value)} required/></label>}
 {!rental&&!design&&!support&&<label>Event location<input defaultValue="Malur" required/></label>}
 {error&&<p role="alert">{error}</p>}</>}
 {step===2&&<div className="notice"><strong>{service}</strong>{start&&<p>{start}{end?' to '+end:''}</p>}{rental&&<><p>{days} day{days!==1?'s':''} · Rental estimate {money(rent)}</p><p>Refundable deposit {money(deposit??0)}</p></>}<p>Sample data only. This walkthrough does not contact the studio.</p></div>}
 <div className="actions">{step>0&&<button type="button" className="button outline compact" onClick={()=>setStep(step-1)}>Back</button>}<button className="button compact">{step===2?'Save demo request':'Next'} <ChevronRight size={16}/></button></div>
 </form>;
}
export function DemoAccount({route}:{route:string}){
 const [records,setRecords]=useState<DemoRecord[]>(samples),[selection,setSelection]=useState<string[]>([]);
 useEffect(()=>{setRecords([...activity(),...samples]);try{setSelection(JSON.parse(localStorage.getItem('naga-demo-album')||'[]'))}catch{}},[]);
 function togglePhoto(photo:string){
  const next=selection.includes(photo)?selection.filter(p=>p!==photo):[...selection,photo];
  if(next.length>2)return;
  setSelection(next);localStorage.setItem('naga-demo-album',JSON.stringify(next));
 }
 function decide(id:string,status:string){
  localStorage.setItem('naga-demo-proof-'+id,status);
  setRecords(rows=>rows.map(x=>x.id===id?{...x,status}:x));
 }
 useEffect(()=>{setRecords(rows=>rows.map(x=>({...x,status:localStorage.getItem('naga-demo-proof-'+x.id)||x.status})))},[]);
 if(route==='account')return <div className="demo-dashboard"><section className="panel account-profile"><span className="badge-icon"><User/></span><div><h2>Demo Guest</h2><p>Sample customer account</p></div></section><div className="account-tiles">{[[Package,'Orders','/orders'],[CalendarDays,'Bookings','/bookings'],[PencilRuler,'Saved designs','/designs'],[Heart,'Wishlist','/wishlist'],[ImageIcon,'Sample Gallery','/bookings#demo-gallery']].map(([Icon,name,href])=>{const Glyph=Icon as typeof Package;return <Link className="panel" key={String(href)} href={String(href)}><Glyph size={20}/><strong>{String(name)}</strong><ChevronRight size={15}/></Link>})}</div><section className="panel"><h2>Help & preferences</h2><p>Browse the sample privacy policy and studio contact page.</p><div className="actions"><Link className="button outline compact" href="/pages/privacy">Privacy</Link><Link className="button outline compact" href="/contact">Studio contact</Link></div></section></div>;
 const orders=route==='orders';
 return <><div className="demo-dashboard">{records.filter(r=>orders?r.kind==='order':r.kind!=='order').map(row=><article key={row.id} className="panel activity-card"><small>{row.id}</small><h3>{row.title}</h3><p>{row.detail}</p><span className="status-pill">{row.status}</span>
 <div className="actions activity-actions"><a className="button outline compact" href={whatsappLink(studioContact.phone,followUpMessage(row.kind,row.id,row.title,true,row.detail))} target="_blank" rel="noopener noreferrer">{orders?'Send order':'Send request'} on WhatsApp</a></div>
 {orders&&<OrderProgress status={row.status==='Ready for pickup'?'ready':row.status==='Demo design approved'?'processing':'placed'} proof={row.status==='Design ready for review'||row.status==='Demo changes requested'?'available':undefined}/>}
 {row.designs?.length&&<details><summary>View submitted artwork</summary>{row.designs.map(id=><SavedDraftArtwork key={id} draftKey={id}/>)}</details>}
 {row.status==='Design ready for review'&&<details><summary>Review sample proof</summary>{row.designs?.length?row.designs.map(id=><SavedDraftArtwork key={id} draftKey={id}/>):<img src={row.kind==='order'?'/studio/mug.jpg':'/studio/design.jpg'} alt="Sample proof artwork"/>}<div className="actions"><button className="button compact" onClick={()=>decide(row.id,'Demo design approved')}>Approve sample</button><button className="button outline compact" onClick={()=>decide(row.id,'Demo changes requested')}>Request changes</button></div></details>}
 </article>)}</div>
 {!orders&&<><div className="actions home-section"><Link className="button outline compact" href="/packages">Compare packages</Link><Link className="button outline compact" href="/rentals">Explore rental gear</Link><Link className="button outline compact" href="/design">Design services</Link></div><section className="panel" id="demo-gallery"><h2>Sample Private Gallery</h2><p role="status">{selection.length} of 2 photos selected for your album</p><div className="cards gallery-demo">{['wedding','prewedding','child','baby'].map(photo=><article className="card" key={photo}><img src={'/studio/'+photo+'.jpg'} alt={photo+' sample photograph'}/><div className="card-copy"><button type="button" className={'button compact '+(selection.includes(photo)?'':'outline')} aria-pressed={selection.includes(photo)} disabled={selection.length>=2&&!selection.includes(photo)} onClick={()=>togglePhoto(photo)}>{selection.includes(photo)?'Selected':'Select for album'}</button></div></article>)}</div></section></>}</>;
}
export function DemoHighlights({type}:{type:string}){
 if(type==='personalise')return <ol className="demo-steps">{['Choose a Gift','Add Your Photo','Personalise','Approve the Proof','Collect Your Gift'].map((s,i)=><li key={s}><span>{i+1}</span>{s}</li>)}</ol>;
 if(type==='benefits')return <div className="benefits">{[[Camera,'Photography & films'],[Gift,'Personalised keepsakes'],[PencilRuler,'Design & printing'],[CalendarDays,'Local studio visits']].map(([Icon,label])=>{const Glyph=Icon as typeof Camera;return <div key={String(label)}><Glyph size={22}/><strong>{String(label)}</strong></div>})}</div>;
 if(type==='social')return <div className="cards studio-highlights">{[['wedding','Wedding photography','/portfolio'],['birthday','Celebration décor','/packages'],['design','Design and printing','/design']].map(([image,label,href])=><Link key={image} className="card" href={href}><img src={'/studio/'+image+'.jpg'} alt=""/><div className="card-copy"><strong>{label}</strong></div></Link>)}</div>;
 if(type==='visit')return <div className="visit-demo"><p>Explore a studio visit, pickup or service enquiry in the demo.</p><Link className="button compact" href="/contact">Plan a Studio Visit</Link></div>;
 return null;
}
export function DemoWishlist({products}:{products:{id:string;title:string;slug:string;image:string;price:number}[]}){
 const [ids,setIds]=useState<string[]>([]);
 useEffect(()=>{try{setIds(JSON.parse(localStorage.getItem('naga-wishlist')||'[]'))}catch{}},[]);
 const saved=products.filter(p=>ids.includes(p.id));
 return saved.length?<div className="cards product">{saved.map(p=><article className="card" key={p.id}><Link href={'/gifts/'+p.slug}><img src={p.image} alt={p.title}/><div className="card-copy"><strong>{p.title}</strong><p>{money(p.price)}</p></div></Link><div className="card-copy"><button className="button compact outline" onClick={()=>{const next=ids.filter(id=>id!==p.id);setIds(next);localStorage.setItem('naga-wishlist',JSON.stringify(next))}}>Remove</button></div></article>)}</div>:<div className="empty"><h2>No saved gifts yet</h2><Link href="/gifts">Browse the gifts store →</Link></div>;
}
