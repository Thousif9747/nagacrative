import Link from 'next/link';
import {PartyPopper,Sparkles,Check,ArrowUpRight} from 'lucide-react';
import type {Entry} from '../lib/catalog';
import {money} from '../lib/catalog';
import {studioContact,whatsappLink} from '../lib/contact';

export type BirthdayPackage={name:string;price:number;badge?:string;includes:string[]};

const defaultPackages:BirthdayPackage[]=[
 {name:'Birthday Celebration – Essential',price:20000,badge:'₹20,000 package',includes:['Birthday decoration','12x18 photo frame free','1 video editing free','Full photoshoot','25 seat albums']},
 {name:'Birthday Celebration – Grand',price:35000,badge:'Most popular',includes:['Birthday decoration','16x24 photo frame free','1 video editing free','Full photoshoot','45 seat album']},
];
const defaultGallery=['/studio/birthday.jpg','/studio/event.jpg','/studio/cake.jpg','/studio/child.jpg','/studio/event-banner.jpg','/studio/engagement.jpg'];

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
  <div className="birthday-gallery" aria-label="Birthday decoration gallery">{gallery.map((image,index)=><div className="birthday-photo" key={image+index}><img src={image} alt={'Birthday decoration setup '+(index+1)} loading="lazy"/></div>)}</div>
 </section>;
}
