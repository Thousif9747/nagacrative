import {ContentText} from '../components/content-text';
import {DarkHero} from '../components/dark-hero';
import {entryCategories,getCatalog} from '../lib/catalog';
import Link from 'next/link';
import {Aperture,ArrowUpRight,Camera,Gift,PencilRuler} from 'lucide-react';
import {Hero} from '../components/client';
import {Cards,Heading,paths,Shell} from '../components/store';
import {DemoHighlights} from '../components/demo';
import {GiftFinder,ServicePlanner} from '../components/studio-tools';
import {StudioCarousel} from '../components/studio-carousel';
import {CategoryRail} from '../components/category-rail';
import {HomeOffers} from '../components/home-offers';
import {StoryJourney} from '../components/story-journey';
import {StudioLookbook} from '../components/studio-lookbook';
import {BirthdayCelebration} from '../components/birthday-celebration';
import {ServiceRequestForm} from '../components/service-request-form';
import type {Entry} from '../lib/catalog';
import {studioContact,whatsappLink} from '../lib/contact';
import {OptimizedImage} from '../components/optimized-image';
export const revalidate=60;
const preferredCategories=['Photo frames','Mugs','Keyrings','Magic mirrors','Cushions','Gift sets','Apparel','Bottles & flasks'];
const categoryPhoto=(category:string)=>{
 const name=category.toLowerCase();
 const photos:[string,string][]=[
  ['mug','mug.jpg'],['frame','frame.jpg'],['keyring','keyring.jpg'],['mirror','mirror.jpg'],
  ['cushion','cushion.jpg'],['pillow','cushion.jpg'],['apparel','tee.jpg'],['shirt','tee.jpg'],
  ['bottle','personalised-bottle.jpg'],['flask','personalised-bottle.jpg'],['phone','phone-case.jpg'],
  ['clock','gift-awards.jpg'],['chocolate','gift-chocolates.jpg'],['small gift','gift-badges.jpg'],
  ['led','led-table-frame.jpg'],['gift set','corporate-desk-set.jpg'],['corporate','corporate-desk-set.jpg'],
  ['stationery','gift-stationery.jpg'],['name board','name-board.jpg'],['calendar','calendar.jpg'],
  ['electronic','gift-electronics.jpg'],['other gift','gift-plush.jpg'],['gift','hamper.jpg'],
 ];
 return '/studio/'+(photos.find(([term])=>name.includes(term))?.[1]||'hamper.jpg');
};
const collectionHeadlines:Record<string,string>={
 'Photo frames':'Give your memories a frame',
 Mugs:'Make their morning',
 Keyrings:'Little gifts they’ll carry everywhere',
 'Magic mirrors':'Photos that light up the room',
 Cushions:'Make their favourite spot a little sweeter',
 'Gift sets':'Good things come together',
 Apparel:'Wear something made for you',
 'Bottles & flasks':'Take a little personality to go',
};
const homeServices=[
 ['photography','Photography & Films','Weddings, portraits & celebrations','wedding',Camera],
 ['gifts','Personalised Gifts','Photo keepsakes & custom gifts','hamper',Gift],
 ['design','Graphic Design','Branding, invitations & print','logo-design',PencilRuler],
 ['rentals','Camera Rentals','Cameras & production gear','camera',Aperture],
] as const;
const serviceSpecialties:Record<(typeof homeServices)[number][0],{summary:string;items:string[];ask:string}> = {
 photography:{
  summary:'Tell us the occasion, date and location. We’ll help you choose coverage that fits the day.',
  items:['Wedding & engagement photography','Pre-wedding portraits','Birthday & family photography','Maternity & baby portraits','Event photography & films'],
  ask:'Enquire about a shoot',
 },
 gifts:{
  summary:'Choose a gift and tell us the photo, name or message you want to add. Ask the studio about available finishes and pickup.',
  items:['Acrylic, LED & collage frames','Photo mugs & cushions','Engraved keyrings & keepsakes','Personalised apparel','Corporate gift sets'],
  ask:'Ask about a custom gift',
 },
 design:{
  summary:'Share your idea, where the artwork will be used and when you need it. We’ll help shape the design and print brief.',
  items:['Logo & brand identity','Invitations & stationery','Banners, flex & event signage','Social media creatives','Packaging & labels'],
  ask:'Discuss a design',
 },
 rentals:{
  summary:'Tell us your shoot dates and equipment needs so we can confirm what’s available and the pickup details.',
  items:['Mirrorless camera kits','Portrait lenses','Drone equipment','Lighting & stabilisers','Tripods & accessories'],
  ask:'Check rental availability',
 },
};
const serviceCardKinds={photography:'photo',gifts:'product',design:'design',rentals:'equipment'} as const;
export default async function Home(){
 const {entries,demo,failed,unconfigured}=await getCatalog();
 const sections=entries.filter(e=>e.kind==='section');
 const localGifts=unconfigured?entries.filter(entry=>entry.kind==='product'):[];
 const uniqueByTitle=(items:Entry[])=>items.filter((item,index,list)=>list.findIndex(other=>other.title.trim().toLowerCase()===item.title.trim().toLowerCase())===index);
 const allCategories=[...new Set<string>(localGifts.flatMap(entry=>entryCategories(entry.data)))];
 const orderedCategories=[...preferredCategories,...allCategories.filter(category=>!preferredCategories.includes(category))];
 const collections=orderedCategories.flatMap(category=>{
  const products=uniqueByTitle(localGifts.filter(entry=>entryCategories(entry.data).includes(category))).slice(0,4);
  return products.length?[{category,products}]:[];
 });
 const carouselSlides=homeServices.flatMap(([path,title,,image],index)=>{
  const product=collections[index]?.products[0];
  const service={title,image:'/studio/'+image+'.jpg',href:'/'+path,type:'Service' as const};
  return product?[service,{title:product.title,image:product.image,href:'/gifts/'+product.slug,type:'Product' as const}]:[service];
 });
 const featuredProducts=localGifts.filter(entry=>entry.data.featured).slice(0,8);
 const activeAdvertisements=entries.filter(entry=>entry.kind==='advertisement'&&(!entry.data.startsAt||Date.parse(entry.data.startsAt)<=Date.now())&&(!entry.data.endsAt||Date.parse(entry.data.endsAt)>=Date.now()));
 const adPlacement=(placement:string)=><div className="campaign-grid">{activeAdvertisements.filter(ad=>ad.data.placement===placement).map(ad=><Link key={ad.id} href={ad.data.href||'/gifts'} className="campaign-banner">{ad.image&&<img src={ad.image} alt={ad.data.alt||ad.title} style={{objectPosition:'50% '+(ad.data.focusY??50)+'%'}}/>}<div><span className="eyebrow">STUDIO EDIT</span><h2><ContentText fallback={ad.title} translations={ad.data.translations}/></h2><p><ContentText fallback={ad.data.caption||ad.description} translations={ad.data.translations} field={ad.data.caption?'caption':'description'}/></p><span className="text-action">Explore collection ↗</span></div></Link>)}</div>;
 const studio=entries.find(entry=>entry.kind==='settings');
 const phone=studio?.data.whatsapp||studio?.data.phone||studioContact.phone;
 const slides=entries.filter(e=>e.kind==='hero').slice(0,4);
 const giftSlide=slides.find(slide=>slide.slug==='gifting');
 const homeSlides=localGifts.length&&giftSlide?[
  {...giftSlide,title:'Your memories.',description:'Turn your favourite photos into gifts, or let us capture the next moment worth keeping.',image:'/studio/hamper.jpg',data:{emphasis:'Made personal.',first:'Shop personalised gifts',firstLink:'/gifts',second:'Explore the studio',secondLink:'#services',alt:'Personalised gift hamper'}},
  ...slides.filter(slide=>slide!==giftSlide),
 ]:slides;
 const studioPromos:Entry[]=[
  {id:'promo-gifts',kind:'hero',slug:'promo-gifts',title:'Your memories.',description:'Turn your favourite moments into meaningful gifts for the people you love.',image:'/studio/hamper.jpg',price:null,position:0,published:true,data:{emphasis:'Beautifully personalised.',first:'Personalise Your Gift',firstLink:'/gifts',second:'Explore gift collections',secondLink:'/gifts',alt:'Personalised gift hamper with a framed photograph'}},
  {id:'promo-wedding',kind:'hero',slug:'promo-wedding',title:'Every moment.',description:'Capture your most beautiful memories with NCK Creative Studio.',image:'/studio/wedding.jpg',price:null,position:1,published:true,data:{emphasis:'Every emotion. Forever.',first:'Explore Photography',firstLink:'/photography',second:'View portfolio',secondLink:'/portfolio',alt:'Wedding photography by NCK Creative Studio'}},
  {id:'promo-celebrations',kind:'hero',slug:'promo-celebrations',title:'Little things.',description:'Make every celebration special with thoughtfully personalised gifts.',image:'/studio/birthday.jpg',price:null,position:2,published:true,data:{emphasis:'Big moments.',first:'Explore Gift Collections',firstLink:'/gifts',second:'Shop by occasion',secondLink:'/gifts#occasions',alt:'Birthday gifts and personalised keepsakes'}},
  {id:'promo-rentals',kind:'hero',slug:'promo-rentals',title:'Professional gear.',description:'Explore cameras, lenses and photography equipment available for rent.',image:'/studio/camera.jpg',price:null,position:3,published:true,data:{emphasis:'Unlimited creativity.',first:'Explore Camera Rentals',firstLink:'/rentals',second:'Check availability',secondLink:'/rentals',alt:'Camera and lens rental equipment'}},
  {id:'promo-design',kind:'hero',slug:'promo-design',title:'Creativity that',description:'Professional designs for your business, celebrations and brand.',image:'/studio/logo-design.jpg',price:null,position:4,published:true,data:{emphasis:'brings ideas to life.',first:'Explore Design Services',firstLink:'/design',second:'Request a design',secondLink:'/design',alt:'Graphic design and branding services'}},
 ];
 const heroSlides:Entry[]=[...slides,...studioPromos].filter((slide,index,list)=>list.findIndex(item=>item.id===slide.id)===index).slice(0,5);
 const darkHeroSlides=heroSlides.map((slide,index)=>({
  eyebrow:index===0?'PERSONALISED WITH LOVE':(slide.slug==='promo-wedding'?'WEDDING & PORTRAITS':slide.slug==='promo-design'?'DESIGN & PRINT':slide.slug==='promo-rentals'?'CAMERA & GEAR':'NCK CREATIVE STUDIO'),
  title:slide.title,
  emphasis:typeof slide.data.emphasis==='string'?slide.data.emphasis:undefined,
  caption:slide.description,
  image:slide.image,
  href:typeof slide.data.firstLink==='string'&&slide.data.firstLink?slide.data.firstLink:(slide.data.href||'/gifts'),
  cta:typeof slide.data.first==='string'&&slide.data.first?slide.data.first:'Explore collection',
  alt:typeof slide.data.alt==='string'?slide.data.alt:slide.title,
 }));
 const categoryItems=entries.some(entry=>entry.kind==='category')?entries.filter(entry=>entry.kind==='category'&&entry.data.enabled!==false).map(entry=>({name:entry.title,image:entry.image||categoryPhoto(entry.title),href:entry.data.href||'/gifts?category='+encodeURIComponent(entry.data.category||entry.title),translations:entry.data.translations})):collections.map(({category})=>({name:category,image:categoryPhoto(category),href:'/gifts?category='+encodeURIComponent(category),count:localGifts.filter(entry=>entryCategories(entry.data).includes(category)).length}));
 const quickShop=uniqueByTitle([...localGifts.filter(entry=>entry.data.quickShop),...featuredProducts,...collections.flatMap(collection=>collection.products)]).slice(0,8);
 return <Shell entries={entries} demo={demo} home={localGifts.length>0}><div className={localGifts.length?'wrap naga-modern-home':'wrap'}>{localGifts.length>0&&<CategoryRail categories={categoryItems} label="Shop by category"/>}{!localGifts.length&&<Hero slides={homeSlides}/>}{failed&&<p role="alert">Studio content is temporarily unavailable.</p>}
 {sections.map(section=>{const type=String(section.data.type);const selected=Array.isArray(section.data.entries)?section.data.entries:[];const items=entries.filter(e=>e.kind===type&&(!selected.length||selected.includes(e.slug)));return <section id={type==='division'?'services':section.slug} key={section.id} className={'home-section section-'+type}>{type!=='division'&&<Heading title={section.title} description={section.description} href={section.data.href||paths[type]} label={section.data.linkLabel||(type==='package'?'View All Packages':type==='portfolio'?'View Full Gallery':undefined)}/>} {section.image&&<img className="section-image" src={section.image} alt={section.data.alt||''} loading="lazy"/>}{['page','faq','testimonial'].includes(type)?<div className="records">{items.map(item=><article className="panel" key={item.id}><h3>{item.title}</h3><p>{item.description}</p></article>)}</div>:<Cards type={type} entries={items} scrollLabel={["product","equipment","design","portfolio"].includes(type)?section.title:undefined} grid={type==='product'}/>} {demo&&<DemoHighlights type={type}/>}</section>})}
 {!sections.length&&!localGifts.length&&<section className="empty"><h1>NCK Creative Studio</h1><p>The studio is preparing its catalogue.</p></section>}
 {localGifts.length>0&&<>
  <DarkHero slides={darkHeroSlides}/>
  <HomeOffers offers={[
    {title:'Personalised favourites',caption:'Gifts made with your favourite memories',image:'/studio/cushion.jpg',href:'/gifts',action:'Shop gifts'},
    {title:'Gifts from ₹99',caption:'Small surprises, big smiles',image:'/studio/keyring.jpg',href:'/gifts',action:'Find a gift'},
    {title:'Photo keepsakes',caption:'Keep the moments that matter close',image:'/studio/led-table-frame.jpg',href:'/gifts',action:'Explore frames'},
    {title:'Creative design',caption:'Invitations, branding and more',image:'/studio/invitation.jpg',href:'/design',action:'See designs'},
    {title:'Capture the day',caption:'Photography for every celebration',image:'/studio/wedding.jpg',href:'/photography',action:'View services'},
    {title:'Camera rentals',caption:'The right gear for your next shoot',image:'/studio/camera.jpg',href:'/rentals',action:'Explore gear'},
   ]}/>
  <div className="trust-strip"><span>✓ Made personal in Malur</span><span>✓ Proof approved before printing</span><span>✓ Ask us about studio pickup</span><span>✓ Gifts, photography &amp; design</span></div><div className="studio-ribbon"><span>Made for gifting</span><span>Designed around you</span><span>Captured with care</span><span>Meet your local creative studio ↗</span></div>
  {adPlacement('top')}
  <section id="quick-shop" className="home-section quick-shop"><Heading title="Quick Shop" description="Personalised keepsakes from across the studio, ready to make yours." href="/gifts" label="Browse all products"/><Cards type="product" entries={quickShop} grid/></section>
  <StudioCarousel slides={carouselSlides}/>
  <GiftFinder products={collections.map(({category,products})=>({title:products[0].title,slug:products[0].slug,image:products[0].image,price:products[0].price||0,category}))}/><ServicePlanner phone={phone}/>
  <section id="services" className="home-section studio-services">
   <Heading title="Explore the studio"/>
   <div className="studio-service-grid">{homeServices.map(([path,title,description,image,Icon])=>
    <Link className="studio-service" href={'/'+path} key={path}>
     <div className="studio-service-photo"><OptimizedImage src={'/studio/'+image+'.jpg'} alt="" sizes="(max-width: 650px) 50vw, 25vw" fit="contain"/></div>
     <div className="studio-service-copy"><Icon size={17} aria-hidden/><span><strong>{title}</strong><small>{description}</small></span><ArrowUpRight className="studio-service-arrow" size={16} aria-hidden/></div>
    </Link>)}</div>
  </section>
  <section className="home-section studio-gift-categories"><Heading title="Find a gift that feels like them" href="/gifts" label="Shop all gifts"/><nav className="studio-category-grid" aria-label="Gift categories">{collections.slice(0,8).map(({category,products})=><Link className="studio-category" key={category} href={'/gifts?category='+encodeURIComponent(category)}><img src={products[0].image} alt="" width={120} height={84} loading="lazy" decoding="async"/><span>{category}</span></Link>)}</nav></section>
  <ServiceRequestForm equipment={entries.filter(e=>e.kind==='equipment'&&e.published).map(e=>({id:e.id,title:e.title,dailyRate:Number(e.data.dailyRate||0)}))}/>
  {adPlacement('middle')}
  <StoryJourney/>
  <BirthdayCelebration entry={entries.find(entry=>entry.kind==='birthday'&&entry.published)} phone={phone}/>
  <StudioLookbook/>
  <section className="home-section"><Heading title="Photography Inspiration" description="Explore styles for weddings, celebrations and family portraits." href="/portfolio" label="View gallery"/><Cards type="portfolio" entries={entries.filter(e=>e.kind==='portfolio')} scrollLabel="Photography inspiration"/></section>
  <section id="service-specialties" className="home-section studio-specialties">
   <Heading title="What we do at NCK" description="Explore each service and tell us what you have in mind."/>
   <div className="studio-specialty-grid">{homeServices.map(([path,title,,,Icon])=>{
    const service=serviceSpecialties[path];
    const kind=serviceCardKinds[path];
    const featured=path==='gifts'?collections.slice(0,4).map(collection=>collection.products[0]):entries.filter(entry=>entry.kind===kind);
    const enquiry=whatsappLink(phone,'Hello NCK Creative Studio, I would like to enquire about '+title+'.');
    return <article className="studio-specialty" key={path}>
     <h3><Icon size={20} aria-hidden/>{title}</h3>
     <p>{service.summary}</p>
     <ul>{service.items.map(item=><li key={item}>{item}</li>)}</ul>
     <Cards type={kind} entries={featured} scrollLabel={title+' options'}/>
     <div className="actions"><Link className="button outline compact" href={'/'+path}>Explore {title.toLowerCase()} <ArrowUpRight size={14} aria-hidden/></Link><a className="studio-specialty-enquiry" href={enquiry} target="_blank" rel="noopener noreferrer">{service.ask}</a></div>
    </article>;
   })}</div>
  </section>
  <section className="home-section after-rentals-products" aria-label="More personalised products">
   <span className="eyebrow">TAKE HOME SOMETHING PERSONAL</span>
   <Heading title="The shoot ends. The memories stay." description="Turn your favourite moments into something you can hold, gift and keep." href="/gifts" label="Explore all gifts"/>
   {[
    {title:'Your photos deserve more than a camera roll.',caption:'Frame the big days and the beautifully ordinary ones.',categories:['Photo frames','Magic mirrors','LED gifts']},
    {title:'Everyday essentials. A little more you.',caption:'A favourite face on a mug. A name on a keyring. Small details that make it yours.',categories:['Mugs','Keyrings','Bottles & flasks','Phone cases']},
    {title:'For their day. For your favourite people.',caption:'Thoughtful cushions, gift sets and keepsakes with a personal touch.',categories:['Cushions','Gift sets','Apparel','Clocks & keepsakes']}
   ].map(edit=>{const picks=edit.categories.flatMap(category=>collections.find(collection=>collection.category===category)?.products.slice(0,2)||[]);return picks.length>0&&<div className="gift-editorial-row" key={edit.title}><Heading title={edit.title} description={edit.caption}/><Cards type="product" entries={picks} scrollLabel={edit.title}/></div>})}
  </section>
  {adPlacement('bottom')}
 </>}
 </div></Shell>
}


