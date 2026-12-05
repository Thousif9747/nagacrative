'use client';

import {useEffect,useState} from 'react';
import Link from 'next/link';
import {ArrowUpRight,Sparkles} from 'lucide-react';
import {whatsappLink} from '../lib/contact';

type GiftItem={title:string;slug:string;image:string;category:string;price:number};
export function GiftFinder({products}:{products:GiftItem[]}){
 const [category,setCategory]=useState('All');
 const [budget,setBudget]=useState('2000');
 const [occasion,setOccasion]=useState('Just because');
 const categories=['All',...new Set(products.map(p=>p.category))];
 const preferred:Record<string,string[]>={Birthday:['Mugs','Magic mirrors','Cushions'],Anniversary:['Photo frames','Magic mirrors','Cushions'],Corporate:['Gift sets','Keyrings','Bottles & flasks']};
 const matches=products.filter(p=>(category==='All'||p.category===category)&&p.price<=Number(budget)*100).sort((a,b)=>Number(preferred[occasion]?.includes(b.category)||false)-Number(preferred[occasion]?.includes(a.category)||false));
 return <section className="discovery" id="gift-finder"><div className="section-heading"><div><span className="eyebrow">THE GIFT EDIT</span><h2>A little thought. A lot of meaning.</h2><p>Find your starting point. Make it personal.</p></div><Link href="/gifts">All gifts <ArrowUpRight size={18}/></Link></div><div className="finder-controls"><label>What’s the occasion?<select value={occasion} onChange={e=>setOccasion(e.target.value)}>{['Just because','Birthday','Anniversary','Corporate'].map(v=><option key={v}>{v}</option>)}</select></label><label>Your budget<select value={budget} onChange={e=>setBudget(e.target.value)}>{[500,1000,2000].map(v=><option value={v} key={v}>Up to ₹{v.toLocaleString('en-IN')}</option>)}</select></label><span aria-live="polite">{matches.length} ideas to explore</span></div><div className="category-tabs" aria-label="Choose gift category">{categories.map(c=><button key={c} aria-pressed={category===c} onClick={()=>setCategory(c)}>{c}</button>)}</div><div className="discovery-grid">{matches.slice(0,8).map(p=><Link className="discovery-card" href={'/gifts/'+p.slug} key={p.slug}><div className="discovery-image"><img src={p.image} alt={p.title+' — illustrative image'} loading="lazy"/><span><ArrowUpRight size={20}/></span></div><small>{p.category}</small><h3>{p.title}</h3><p>From <strong>₹{(p.price/100).toLocaleString('en-IN')}</strong><span>Explore →</span></p></Link>)}</div>{!matches.length&&<p className="notice">No gifts in this selection. Try a higher budget or another category.</p>}</section>;
}

const services={Photography:['Wedding','Pre-wedding','Birthday','Baby & maternity','Corporate event'],Design:['Logo & branding','Invitations','Social media','Packaging','Print & signage'],Rentals:['Camera kit','Portrait lens','Lighting kit','Gimbal','Drone']};
export function ServicePlanner({phone}:{phone:string}){
 const [division,setDivision]=useState<keyof typeof services>('Photography');
 const [choice,setChoice]=useState('Wedding');
 const [date,setDate]=useState('');
 const [notes,setNotes]=useState('');
 const [ready,setReady]=useState(false);
 const message=`Hello NAGA Creative Studio, I would like a ${division.toLowerCase()} quote.\nService: ${choice}\nPreferred date: ${date||'Flexible'}\nBrief: ${notes||'Please help me choose the right options.'}`;
 return <section className="service-planner" id="plan-project"><div><span className="eyebrow">YOUR IDEA, OUR STUDIO</span><h2>Let’s make<br/>something yours.</h2><p>A celebration, a brand, or your next shoot.<br/>Build a brief in a few taps.</p><div className="planner-note"><Sparkles size={20}/> One studio. Plenty of possibilities.</div></div><form className="fields" onSubmit={e=>{e.preventDefault();setReady(true);}} onChange={()=>setReady(false)}><div className="category-tabs">{(Object.keys(services) as (keyof typeof services)[]).map(s=><button type="button" key={s} aria-pressed={division===s} onClick={()=>{setDivision(s);setChoice(services[s][0]);setReady(false);}}>{s}</button>)}</div><label>What are we creating?<select value={choice} onChange={e=>setChoice(e.target.value)}>{services[division].map(s=><option key={s}>{s}</option>)}</select></label><label>Preferred date · optional<input type="date" value={date} onChange={e=>setDate(e.target.value)} min={new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Kolkata'}).format(new Date())}/></label><label>Tell us your idea<textarea value={notes} onChange={e=>setNotes(e.target.value)} maxLength={1500} placeholder="Location, style, quantity or equipment you have in mind…"/></label><button className="button">Prepare my brief <ArrowUpRight size={18}/></button>{ready&&<div className="brief-result" role="status"><p>{message}</p><a className="button" href={whatsappLink(phone,message)} target="_blank" rel="noopener noreferrer">Continue on WhatsApp ↗</a><small>This opens a draft. Availability and pricing are confirmed by the studio.</small></div>}</form></section>;
}

export function PersonalisationPreview({title,sku,phone,category}:{title:string;sku:string;phone:string;category:string}){
 const [file,setFile]=useState<File|null>(null);
 const [photo,setPhoto]=useState('');
 const [message,setMessage]=useState('Made for you');
 const [tone,setTone]=useState('#e5f2ed');
 const [zoom,setZoom]=useState(1);
 const [quantity,setQuantity]=useState(1);
 const [error,setError]=useState('');
 useEffect(()=>{if(!file){setPhoto('');return;}const url=URL.createObjectURL(file);setPhoto(url);return()=>URL.revokeObjectURL(url);},[file]);
 const suitable=['Mugs','Photo frames','Magic mirrors','Cushions','Keyrings','LED gifts','Apparel','Phone cases'].includes(category);
 const enquiry=`Hello NAGA Creative Studio, I would like to enquire about ${title} (${sku}).\nQuantity: ${quantity}\nMessage: ${message}\n${photo?'I have a photo to share separately.':''}\nPlease confirm options, final price and pickup timing.`;
 return <div className="personalisation-tool"><details open={suitable}><summary><Sparkles size={17}/> {suitable?'Make it personal':'Add your gift message'}</summary><div className="fields">{suitable&&<><div className={'live-artwork '+(category==='Magic mirrors'||category==='Keyrings'?'round-artwork':'')} style={{background:tone}}><div className="artwork-photo">{photo?<img src={photo} alt="Your selected photo preview" style={{transform:`scale(${zoom})`}}/>:<span>Your favourite photo<br/><small>starts here</small></span>}</div><strong>{message||'Your message'}</strong></div><small>Concept preview · final layout is confirmed with the studio.</small><label>Add a photo<input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>{const selected=e.target.files?.[0];if(!selected)return;if(!['image/jpeg','image/png','image/webp'].includes(selected.type)||selected.size>10*1024*1024){setError('Choose a JPG, PNG or WebP image under 10 MB.');e.target.value='';return;}setFile(selected);setZoom(1);setError('');}}/></label>{error&&<p role="alert">{error}</p>}{photo&&<><label>Photo zoom<input type="range" min="1" max="2" step="0.05" value={zoom} onChange={e=>setZoom(Number(e.target.value))}/></label><button type="button" className="text-action" onClick={()=>setFile(null)}>Remove photo</button></>}<div className="tone-options" aria-label="Preview background">{[['Mint','#e5f2ed'],['Ivory','#faf2e3'],['Blush','#f7e5e3']].map(([label,color])=><button type="button" key={label} style={{background:color}} aria-pressed={tone===color} onClick={()=>setTone(color)}>{label}</button>)}</div></>}<label>Your message<input maxLength={60} value={message} onChange={e=>setMessage(e.target.value)}/></label><label>Quantity<input type="number" min="1" max="100" value={quantity} onChange={e=>setQuantity(Math.min(100,Math.max(1,Number(e.target.value)||1)))}/></label></div></details><a className="button personalisation-cta" href={whatsappLink(phone,enquiry)} target="_blank" rel="noopener noreferrer">Enquire about my design <ArrowUpRight size={18}/></a><small>Your photo stays in this browser. Attach it separately in WhatsApp; this preview does not place an order.</small></div>;
}
