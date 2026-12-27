import Link from 'next/link';
import {ProductCardActions} from './product-card-actions';
import {ContentText} from './content-text';
import {ArrowRight,Camera,Gift,PencilRuler,Aperture,MapPin,Search,User,ShoppingBag,CalendarDays,House,Package,Cake,Heart,Sparkles,Flower2,Briefcase,Check,Phone,MessageCircle} from 'lucide-react';
import {Entry,money} from '../lib/catalog';
import {studioContact,studioMapEmbed,studioMaps,whatsappLink} from '../lib/contact';
import {Favorite,ScrollCards} from './client';
import {OptimizedImage} from './optimized-image';
import {SearchBox} from './search-box';
import {CartIconLink} from './cart-count';
import {LanguageSelector} from './language-selector';
import {T} from './t';
type Route={name:string;path:string;key?:string};
const nav:Route[]=[
 {name:'Home',path:'/',key:'nav.home'},
 {name:'Photography',path:'/photography',key:'nav.photography'},
 {name:'Packages',path:'/packages',key:'nav.packages'},
 {name:'Gifts Store',path:'/gifts',key:'nav.gifts'},
 {name:'Graphic Design',path:'/design',key:'nav.design'},
 {name:'Camera Rentals',path:'/rentals',key:'nav.rentals'},
 {name:'Portfolio',path:'/portfolio',key:'nav.portfolio'},
 {name:'Contact',path:'/contact',key:'nav.contact'},
];
const iconFor=(kind:string)=>kind==='product'?Gift:kind==='photo'?Camera:kind==='design'?PencilRuler:Aperture;
export function Shell({entries,demo,children,home=false}:{entries:Entry[];demo:boolean;children:React.ReactNode;home?:boolean}){
 const studio=entries.find(e=>e.kind==='settings'),links=entries.filter(e=>e.kind==='navigation');
 const phone=studio?.data.phone||studioContact.phone;
 const whatsapp=studio?.data.whatsapp||phone;
 const address=studio?.data.address||studioContact.address;
 const directions=studio?.data.maps||studioMaps(address);
 const announcement=typeof studio?.data.announcement==='string'?studio.data.announcement:'Gifts & Graphic Studio';
 const announcementHref=typeof studio?.data.announcementHref==='string'?studio.data.announcementHref:'';
 const announcementVisible=studio?.data.announcementVisible!==false;
 const routes:Route[]=links.length?links.map(e=>({name:e.title,path:e.data.href})):nav;
 const searchItems=entries.filter(e=>['product','equipment','design','package','photo','portfolio'].includes(e.kind)).slice(0,400).map(e=>({title:e.title,href:(paths[e.kind]||'/pages')+'/'+e.slug,category:typeof e.data.category==='string'?e.data.category:undefined,image:e.image||undefined,keywords:e.description}));
 const brand=<><img src={studio?.image||'/studio/nck-logo.png'} alt="NCK Creative Studio logo"/><span><b>NCK</b><small>CREATIVE STUDIO</small></span></>;
 const enquiry=whatsappLink(whatsapp,'Hello NCK Creative Studio, I have an enquiry.');
 return <><div className={home?'top nck-home-top':'top'}><div className="wrap topline"><span><MapPin size={15}/> {studio?.data.location||'Malur, Karnataka'}</span>{studio?.data.hours&&<span>{studio.data.hours}</span>}<span className="push">{announcementVisible&&(announcementHref?<a href={announcementHref}>{announcement}</a>:announcement)}</span><a href={'tel:'+phone.replace(/[^+0-9]/g,'')}>{phone}</a><a href={enquiry} target='_blank' rel='noopener noreferrer'><T k="header.whatsapp">WhatsApp</T></a></div></div>
 <header className={home?'nck-home-header':undefined}>
  <div className="wrap header">
   <Link href="/" className="brand">{brand}</Link>
   <div className="header-search"><SearchBox items={searchItems}/></div>
   <div className="header-icons">
    {home&&<Link href="/contact" className="studio-location-pill"><MapPin size={20}/><span>Visit our studio<strong>Malur, Karnataka</strong></span></Link>}
    <LanguageSelector/>
    <Link href="/account" aria-label="Account"><User size={20}/></Link>
    <Link href="/wishlist" className="wishlist-link" aria-label="Wishlist"><Heart size={20}/></Link>
    <CartIconLink demo={demo}/>
   </div>
  </div>
  <div className="wrap header-nav-row">
   <nav className="desktop-nav" aria-label="Primary navigation">{routes.map(route=><Link key={route.path} href={route.path}>{route.key?<T k={route.key}>{route.name}</T>:route.name}</Link>)}</nav>
   <a className="header-whatsapp" href={enquiry} target="_blank" rel="noopener noreferrer"><MessageCircle size={16} aria-hidden/><T k="header.whatsapp">WhatsApp</T></a>
  </div>
 </header>
 {demo&&<div className="demo">Studio preview · Sample imagery and rates</div>}
 <main>{children}</main>
  <a className="mobile-whatsapp" href={enquiry} target="_blank" rel="noopener noreferrer" aria-label="Chat with NCK Creative Studio on WhatsApp"><MessageCircle size={20} aria-hidden/>Chat</a>
  <LanguageSelector variant="floating"/>
 <footer id="studio-footer">
  <div className="wrap foot studio-footer">
   <div className="footer-brand"><Link href="/" className="brand">{brand}</Link><p>{studio?.description||'Gifts & Graphic Studio · Malur, Karnataka'}</p><Link href="/admin/login" className="footer-contact">Admin login <ArrowRight size={16} aria-hidden/></Link><div className="footer-language"><span><T k="footer.language">Language</T></span><LanguageSelector variant="inline"/></div></div>
   <div><h2><T k="footer.explore">Explore the studio</T></h2><nav aria-label="Footer navigation">{routes.slice(1).map(route=><Link key={route.path} href={route.path}>{route.key?<T k={route.key}>{route.name}</T>:route.name}</Link>)}{entries.filter(e=>e.kind==='page').map(e=><Link key={e.id} href={'/pages/'+e.slug}>{e.title}</Link>)}</nav></div>
   <div><h2><T k="footer.visit">Visit &amp; contact</T></h2><address><MapPin size={18} aria-hidden/><span>{address}</span></address>{studio?.data.hours&&<p>{studio.data.hours}</p>}<a className="footer-contact" href={'tel:'+phone.replace(/[^+0-9]/g,'')}><Phone size={17} aria-hidden/>{phone}</a><a className="footer-contact" href={enquiry} target="_blank" rel="noopener noreferrer"><MessageCircle size={17} aria-hidden/><T k="footer.chat">Chat on WhatsApp</T></a></div>
   <div className="footer-location"><h2><T k="footer.map">Find us on the map</T></h2><iframe title="Map of NCK Creative Studio in Malur" src={studioMapEmbed(address)} loading="lazy" referrerPolicy="strict-origin-when-cross-origin"/><a className="footer-contact" href={directions} target="_blank" rel="noopener noreferrer">Get directions <ArrowRight size={16} aria-hidden/></a></div>
  </div>
 </footer>
 <nav className="bottom" aria-label="Mobile navigation">{[[House,'Home','/','nav.home'],[Gift,'Shop','/gifts','nav.shop'],[CalendarDays,'Bookings','/bookings','nav.bookings'],[Package,'Orders','/orders','nav.orders'],[User,'Account','/account','nav.account']].map(([Icon,label,path,key])=>{const Glyph=Icon as typeof House;return <Link key={String(path)} href={String(path)}><Glyph size={20}/><T k={String(key)}>{String(label)}</T></Link>})}</nav></>;
}
export function Media({entry}:{entry:Entry}){
 const focusY=typeof entry.data.focusY==='number'?Math.min(100,Math.max(0,entry.data.focusY)):50;
 const fit=['product','equipment','design'].includes(entry.kind)?'media-fit':'';
 return entry.image?<OptimizedImage src={entry.image} alt={entry.data.alt||entry.title} className={fit} sizes="(max-width: 650px) 46vw, 25vw" position={'50% '+focusY+'%'} fit={fit?'contain':'cover'}/>:<div className="media-empty"><Camera aria-hidden/></div>
}
export const paths:Record<string,string>={product:'/gifts',photo:'/photography',package:'/packages',portfolio:'/portfolio',design:'/design',equipment:'/rentals',division:'',occasion:'/gifts'};
export function Cards({type,entries,scrollLabel,grid}:{type:string;entries:Entry[];scrollLabel?:string;grid?:boolean}){
 if(!entries.length)return null;
 if(type==='occasion'){const icons=[Cake,Heart,Sparkles,Heart,Flower2,Gift,Gift,Briefcase];return <div className="occasions">{entries.map((e,i)=>{const Icon=icons[i%icons.length];return <Link key={e.id} href={'/gifts?occasion='+encodeURIComponent(e.slug)}><Icon size={27}/>{e.title}</Link>})}</div>}
 const cards=entries.map((e,i)=>{
 const link=type==='division'?'/'+e.slug:(paths[type]||'/pages')+'/'+e.slug;
 const Icon=iconFor(type);
 const off=type==='product'&&e.price!==null&&typeof e.data.originalPrice==='number'&&e.data.originalPrice>e.price?Math.round((1-e.price/e.data.originalPrice)*100):0;
 return <article key={e.id} className="card"><Link href={link} className="card-img"><Media entry={e}/>{off>0&&<span className="discount-badge">{off}% off</span>}</Link>{type==='product'&&<Favorite id={e.id}/>}<div className="card-copy">
 <Link className="card-title" href={link}>{type==='division'&&<span className="badge-icon"><Icon size={19}/></span>}<ContentText fallback={e.title} translations={e.data.translations}/></Link>
 {e.data.reference&&<p>{e.data.category}</p>}
 {e.price!==null&&<strong className="price">{e.data.reference&&!e.data.priceExact&&<small><T k="common.from">From</T>{' '}</small>}{money(e.price)}{type==='equipment'&&<small> / day</small>}</strong>}
 {type==='product'&&e.price!==null&&typeof e.data.originalPrice==='number'&&e.data.originalPrice>e.price&&<p><del className="was">{money(e.data.originalPrice)}</del><span className="discount">{Math.round((1-e.price/e.data.originalPrice)*100)}% off</span></p>}
 {type==='product'&&Array.isArray(e.data.variants)&&e.data.variants.length>0&&<p>{e.data.variants.join(' · ')}</p>}
 {type==='product'&&<ProductCardActions product={{id:e.id,slug:e.slug,title:e.title,description:e.description,image:e.image,price:e.price,customisable:Boolean(e.data.customisable),variants:Array.isArray(e.data.variants)?e.data.variants:[],available:e.data.available!==false&&e.data.stock!==0,translations:e.data.translations}}/>}
 {type==='division'&&<p><ContentText fallback={e.description} translations={e.data.translations} field="description"/></p>}
 {type==='package'&&Array.isArray(e.data.features)&&<ul className="checks">{e.data.features.map((f:string)=><li key={f}><Check size={14}/>{f}</li>)}</ul>}
 {['package','equipment','photo','design'].includes(type)&&<Link className={'button compact '+(type==='package'?'gold':'')} href={link}>{type==='package'?'Book Now':type==='equipment'?'Book Rental':type==='design'?'Request a Design':'View Service'} <ArrowRight size={14}/></Link>}
 </div></article>});
 if(grid)return <div className={'cards uniform-grid '+type}>{cards}</div>;
  return scrollLabel?<ScrollCards label={scrollLabel} kind={type}>{cards}</ScrollCards>:<div className={'cards '+type}>{cards}</div>;
}
export function Heading({title,description,href,label}:{title:string;description?:string;href?:string;label?:string}){return <div className="section-heading"><div><h2>{title}</h2>{description&&<p>{description}</p>}</div>{href&&<Link href={href}>{label||<T k="common.viewAll">View All</T>} <ArrowRight size={16}/></Link>}</div>}
