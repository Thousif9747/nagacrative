'use client';
import {useEffect,useRef,useState} from 'react';
import {PartyPopper,Sparkles,Check,ArrowUpRight,ChevronLeft,ChevronRight,Pause,Play,Grid2X2,X} from 'lucide-react';
import type {Entry} from '../lib/catalog';
import {studioContact,whatsappLink} from '../lib/contact';

const money=(paise:number)=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:paise%100?2:0}).format(paise/100);

export type BirthdayPackage={name:string;price:number;badge?:string;includes:string[]};

const defaultPackages:BirthdayPackage[]=[
 {name:'Birthday Celebration – Essential',price:20000,badge:'₹20,000 package',includes:['Birthday decoration','12x18 photo frame free','1 video editing free','Full photoshoot','25 seat albums']},
 {name:'Birthday Celebration – Grand',price:35000,badge:'Most popular',includes:['Birthday decoration','16x24 photo frame free','1 video editing free','Full photoshoot','45 seat album']},
];
const defaultGallery=Array.from({length:33},(_,index)=>'/studio/birthday-decor/birthday-'+String(index+1).padStart(2,'0')+'.jpg');

function BirthdayCarousel({images}:{images:string[]}){
 const track=useRef<HTMLDivElement>(null);
 const [current,setCurrent]=useState(0);
 const [paused,setPaused]=useState(false);
 const [showAll,setShowAll]=useState(false);
 const [lightbox,setLightbox]=useState<number|null>(null);
 const count=images.length;
 const go=(index:number)=>{
  const next=(index+count)%count;
  setCurrent(next);
  const node=track.current;
  const slide=node?.children[next] as HTMLElement|undefined;
  if(node&&slide)node.scrollTo({left:slide.offsetLeft-node.offsetLeft,behavior:window.matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});
 };
 useEffect(()=>{
  if(paused||showAll||lightbox!==null||count<2||window.matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  const timer=window.setInterval(()=>go(current+1),4200);
  return ()=>window.clearInterval(timer);
 },[current,paused,showAll,lightbox,count]);
 useEffect(()=>{
  if(lightbox===null)return;
  const onKey=(event:KeyboardEvent)=>{
   if(event.key==='Escape')setLightbox(null);
   else if(event.key==='ArrowRight')setLightbox(i=>i===null?null:(i+1)%count);
   else if(event.key==='ArrowLeft')setLightbox(i=>i===null?null:(i-1+count)%count);
  };
  window.addEventListener('keydown',onKey);
  return ()=>window.removeEventListener('keydown',onKey);
 },[lightbox,count]);
 const onScroll=()=>{
  const node=track.current;
  if(!node||node.scrollWidth<=node.clientWidth)return;
  const index=Math.round(node.scrollLeft/node.clientWidth);
  if(index!==current&&index>=0&&index<count)setCurrent(index);
 };
 return <div className="birthday-carousel" onMouseEnter={()=>setPaused(true)} onMouseLeave={()=>setPaused(false)}>
  <div className="birthday-carousel-track" ref={track} onScroll={onScroll}>{images.map((image,index)=><div className="birthday-photo" key={image+index}><img src={image} alt={'Birthday decoration setup '+(index+1)} loading={index<2?'eager':'lazy'}/></div>)}</div>
  <div className="birthday-carousel-controls">
   <button type="button" className="birthday-arrow" aria-label="Previous birthday photo" onClick={()=>go(current-1)}><ChevronLeft size={18}/></button>
   <span className="birthday-count">{current+1} / {count}</span>
   <button type="button" className="birthday-arrow" aria-label="Next birthday photo" onClick={()=>go(current+1)}><ChevronRight size={18}/></button>
   <button type="button" className="birthday-arrow" aria-label={paused?'Play slideshow':'Pause slideshow'} onClick={()=>setPaused(value=>!value)}>{paused?<Play size={15}/>:<Pause size={15}/>}</button>
   <button type="button" className="birthday-view-all" aria-expanded={showAll} onClick={()=>setShowAll(value=>!value)}><Grid2X2 size={15}/>{showAll?'Hide all photos':'View all '+count+' photos'}</button>
  </div>
  {showAll&&<div className="birthday-all-grid">{images.map((image,index)=><button type="button" className="birthday-all-thumb" key={image+index} onClick={()=>setLightbox(index)} aria-label={'Enlarge birthday photo '+(index+1)}><img src={image} alt={'Birthday decoration '+(index+1)} loading="lazy"/></button>)}</div>}
  {lightbox!==null&&<div className="birthday-lightbox" role="dialog" aria-modal="true" aria-label="Birthday decoration photo" onClick={()=>setLightbox(null)}>
   <button type="button" className="birthday-lightbox-close" aria-label="Close photo" onClick={()=>setLightbox(null)}><X size={22}/></button>
   <button type="button" className="birthday-lightbox-arrow prev" aria-label="Previous photo" onClick={event=>{event.stopPropagation();setLightbox((lightbox-1+count)%count)}}><ChevronLeft size={24}/></button>
   <img src={images[lightbox]} alt={'Birthday decoration '+(lightbox+1)} onClick={event=>event.stopPropagation()}/>
   <button type="button" className="birthday-lightbox-arrow next" aria-label="Next photo" onClick={event=>{event.stopPropagation();setLightbox((lightbox+1)%count)}}><ChevronRight size={24}/></button>
   <span className="birthday-lightbox-count">{lightbox+1} / {count}</span>
  </div>}
 </div>;
}

export function BirthdayCelebration({entry,phone}:{entry?:Entry;phone?:string}){
 const data=entry?.data||{};
 const packages: BirthdayPackage[]=Array.isArray(data.packages)&&data.packages.length?data.packages:defaultPackages;
 const gallery:string[]=Array.isArray(data.gallery)&&data.gallery.length?data.gallery:(entry?.image?[entry.image,...defaultGallery]:defaultGallery);
 const title=entry?.title||'Birthday Celebration Packages';
 const caption=entry?.description||'Beautiful balloon décor, a full photoshoot, albums and keepsakes — everything for their big day in one celebration.';
 const contact=phone||studioContact.phone;
 return <section id="birthday-celebration" className="home-section birthday-section">
  <div className="birthday-head">
   <div>
    <span className="eyebrow"><PartyPopper size={15} aria-hidden/> BIRTHDAY CELEBRATION</span>
    <h2>{title}</h2>
    <p>{caption}</p>
   </div>
   <a className="button compact" href={whatsappLink(contact,'Hello NCK Creative Studio, I would like to book a Birthday Celebration package.')} target="_blank" rel="noopener noreferrer">Enquire on WhatsApp <ArrowUpRight size={15} aria-hidden/></a>
  </div>
  <div className="birthday-packages">{packages.map((pkg,index)=>{
   const items=Array.isArray(pkg.includes)?pkg.includes:[];
   const price=Number(pkg.price)||0;
   return <article className={'birthday-package'+(index===1?' featured':'')} key={pkg.name+index}>
    {(pkg.badge||index===1)&&<span className="birthday-badge"><Sparkles size={13} aria-hidden/>{pkg.badge||'Popular choice'}</span>}
    <h3>{pkg.name}</h3>
    <p className="birthday-price">{price?money(price):'Custom quote'}</p>
    <ul>{items.map(item=><li key={item}><Check size={15} aria-hidden/>{item}</li>)}</ul>
    <a className="button compact" href={whatsappLink(contact,'Hello NCK Creative Studio, I would like to book the '+pkg.name+' ('+(price?money(price):'custom quote')+').')} target="_blank" rel="noopener noreferrer">Book this package</a>
   </article>;
  })}</div>
  <BirthdayCarousel images={gallery}/>
 </section>;
}
