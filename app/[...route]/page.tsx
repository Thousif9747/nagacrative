import Link from 'next/link';
import {notFound,redirect} from 'next/navigation';
import {entryCategories,getCatalog,money,Entry} from '../../lib/catalog';
import {DemoAccount,DemoRequest,DemoWishlist} from '../../components/demo';
import {Proofs} from '../../components/proofs';
import {OrderArtwork} from '../../components/order-artwork';
import {OrderProgress} from '../../components/order-progress';
import {ProductGallery} from '../../components/product-gallery';
import {ShareButton} from '../../components/share-button';
import {readPersonalisation} from '../../lib/personalisation';
import {ContentText} from '../../components/content-text';
import {layoutForCategory} from '../../lib/design-draft';
import {followUpMessage,studioContact,studioMaps,whatsappLink} from '../../lib/contact';
import {db} from '../../lib/supabase';
import {Cards,Media,Shell} from '../../components/store';
import {CategoryRail} from '../../components/category-rail';
import {Cart,Personalise} from '../../components/shop';
import {StudioCustomerAccount} from '../../components/studio-order-list';
import {SavedDesigns} from '../../components/saved-designs';
import {signIn,signUp,signOut,submitRequest} from '../actions';
import {ServiceRequestForm} from '../../components/service-request-form';
import {MessageCircle} from 'lucide-react';
const siteUrl=process.env.NEXT_PUBLIC_SITE_URL||'http://localhost:3000';
const routes:Record<string,[string,string,string]>={gifts:['product','Personalised Gifts Store','Unique, custom-made gifts for your loved ones.'],photography:['photo','Photography & Films','Wedding, family and event photography.'],packages:['package','Photography & Event Packages','Choose from curated packages for your special occasion.'],design:['design','Graphic Design & Printing','Creative designs for personal, business and event needs.'],rentals:['equipment','Camera & Equipment Rentals','Professional cameras and gear for shoots and projects.'],portfolio:['portfolio','Our Photography Portfolio','A closer look at the stories we capture.'],pages:['page','Studio information','']};
export const dynamic='force-dynamic';
type Props={params:Promise<{route:string[]}>;searchParams:Promise<Record<string,string|undefined>>};
export async function generateMetadata({params}:Props){
 const {route:[route,slug]}=await params;
 const {entries}=await getCatalog();const entry=entries.find(e=>e.kind===routes[route]?.[0]&&e.slug===slug);
 return {alternates:{canonical:'/'+[route,slug].filter(Boolean).join('/')},openGraph:{url:'/'+[route,slug].filter(Boolean).join('/')},title:entry?.data.seoTitle||entry?.title||routes[route]?.[1]||({designs:'My Saved Designs',account:'Your Account',cart:'Shopping Bag',orders:'Your Orders',bookings:'Studio Bookings',wishlist:'Your Wishlist',contact:'Visit Our Studio'} as Record<string,string>)[route]||route,description:entry?.data.seoDescription||entry?.description||routes[route]?.[2],robots:['account','cart','orders','bookings','designs','search'].includes(route)?{index:false,follow:false}:undefined};
}
function Request({entry,division,demo}:{entry?:Entry;division:string;demo:boolean}){
 return <section className="panel"><h2>{division==='equipment'?'Request a rental':division==='design'?'Request a design':'Get in touch'}</h2>
 {demo?<DemoRequest title={entry?.title||(division==="support"?"Studio Enquiry":"Book a Shoot")} division={division} price={entry?.price} weekly={entry?.data.weekly} deposit={entry?.data.deposit}/>:<form className="fields" action={submitRequest}>
 <input type="hidden" name="division" value={division}/><input type="hidden" name="entry" value={entry?.id||''}/>
 <label>Full name<input name="name" autoComplete="name" required maxLength={120}/></label>
 <label>Email<input type="email" name="email" autoComplete="email" required/></label>
 <label>Mobile number<input type="tel" name="phone" autoComplete="tel" required/></label>
 {['equipment','photo'].includes(division)&&<label>{division==='equipment'?'Pickup date':'Preferred event date'}<input type="date" name="date" required={division==='equipment'}/></label>}
 {division==='equipment'&&<label>Return date<input type="date" name="end" required/></label>}
 {division==='photo'&&<label>Event location or venue<input name="location" maxLength={300}/></label>}
 <label>Requirements<textarea name="notes" maxLength={3000}/></label><button className="button compact">Send request</button></form>}</section>
}
export default async function Page({params,searchParams}:Props){
 const [{route:[route,slug,...rest]},query,{entries,demo,failed}]=await Promise.all([params,searchParams,getCatalog()]);
 if(rest.length)notFound();
 const config=routes[route],entry=slug?entries.find(e=>e.kind===config?.[0]&&e.slug===slug):undefined;
 if(slug&&!entry){const legacy=route==='gifts'?entries.find(e=>e.data.legacySlug===slug):undefined;if(legacy)redirect('/gifts/'+legacy.slug);notFound();}
 let title=entry?.title||config?.[1]||({account:'Your Account',cart:'Shopping Bag',orders:'Your Orders',bookings:'Studio Bookings',designs:'My Saved Designs',search:'Search the Studio',wishlist:'Your Wishlist',contact:'Visit Our Studio'} as Record<string,string>)[route];
 if(!title)notFound();
 const description=entry?.description||config?.[2];
 const studio=entries.find(e=>e.kind==='settings');
 const studioPhone=studio?.data.phone||studioContact.phone, studioAddress=studio?.data.address||studioContact.address;
 const whatsapp=studio?.data.whatsapp||studioPhone;
 if(!entry&&config){const heading=entries.find(e=>e.kind==='page'&&e.slug===route);if(heading)title=heading.title}
 let content;
 if(entry){
  if(entry.data.reference){
   const category=String(entry.data.category);
   const categoryUrl='/gifts?category='+encodeURIComponent(category);
   const related=entries.filter(item=>item.kind==='product'&&item.id!==entry.id&&item.data.category===category).slice(0,4);
   const enquiry=whatsappLink(whatsapp,'Hello NCK Creative Studio, I would like to enquire about '+entry.title+' ('+entry.data.sku+').');
   const images=entry.data.gallery?.length?entry.data.gallery:[entry.image];
   const absolute=(path:string)=>path.startsWith('http')?path:siteUrl+path;
   const productLd={'@context':'https://schema.org','@type':'Product',name:entry.title,image:images.map(absolute),description:entry.description||entry.title,sku:entry.data.sku,category,brand:{'@type':'Brand',name:'NCK Creative Studio'},offers:{'@type':'Offer',url:siteUrl+'/gifts/'+entry.slug,priceCurrency:'INR',price:((entry.price||0)/100).toFixed(2),...(typeof entry.data.stock==='number'?{availability:entry.data.stock>0?'https://schema.org/InStock':'https://schema.org/OutOfStock'}:{}),itemCondition:'https://schema.org/NewCondition'}};
   const breadcrumbLd={'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'Home',item:siteUrl+'/'},{'@type':'ListItem',position:2,name:'Personalised Gifts',item:siteUrl+'/gifts'},{'@type':'ListItem',position:3,name:entry.title,item:siteUrl+'/gifts/'+entry.slug}]};
   content=<><script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(productLd).replace(/</g,'\\u003c')}}/><script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(breadcrumbLd).replace(/</g,'\\u003c')}}/><div className="detail gift-reference-detail">
    <ProductGallery key={entry.id} title={entry.title} images={images} illustrative={!entry.data.approvedPhotos}/>
    <section className="panel gift-reference-info">
     <Link className="gift-category-tag" href={categoryUrl}>{category}</Link>
     <h1><ContentText fallback={entry.title} translations={entry.data.translations}/></h1>
     <p className="gift-detail-price">{!entry.data.priceExact&&<span>From</span>} <strong>{money(entry.price!)}</strong>{entry.data.priceExact&&typeof entry.data.originalPrice==='number'&&<><del>{money(entry.data.originalPrice)}</del>{entry.data.originalPrice>entry.price!&&<span className="discount-badge inline">{Math.round((1-entry.price!/entry.data.originalPrice)*100)}% off</span>}</>}</p>
     <p>{entry.data.priceExact?'Confirm pickup timing with the studio before ordering.':'Final price and pickup timing depend on the option you choose.'}</p>
     {entry.description&&<p className="gift-detail-description"><ContentText fallback={entry.description} translations={entry.data.translations} field="description"/></p>}
     <p className="gift-reference-code">Product code {entry.data.sku}</p>
     <Personalise key={entry.id} id={entry.id} slug={entry.slug} name={entry.title} image={entry.image} price={entry.price!} customisable={Boolean(entry.data.customisable||entry.data.reference)} required={Boolean(entry.data.photoRequired||entry.data.reference)} configuration={readPersonalisation(entry.data.personalisation)} demo={demo} layout={layoutForCategory(category,entry.data.layout)} instructions={typeof entry.data.instructions==='string'?entry.data.instructions:undefined} variants={Array.isArray(entry.data.variants)?entry.data.variants.filter((value:unknown):value is string=>typeof value==='string'):['Standard']} edit={query.edit} design={query.draft} cloud={query.cloud}/><a className="text-action" href={whatsappLink(whatsapp,'Hello NCK Creative Studio, I would like to enquire about '+entry.title+' ('+entry.data.sku+').')} target="_blank" rel="noopener noreferrer">Prefer to share on WhatsApp?</a><Link href={categoryUrl} className="text-action">Explore more {category.toLowerCase()} →</Link>
     <p className="gift-detail-pickup">Studio pickup enquiries · Malur, Karnataka</p>
      <ol className="fulfilment-steps"><li><strong>1. Send your details</strong><span>Photo, name or message — share it with the studio.</span></li><li><strong>2. Approve the proof</strong><span>See the layout before it goes to print.</span></li><li><strong>3. Collect your gift</strong><span>Confirm pickup timing and payment with the studio.</span></li></ol>
     <div className="actions product-share"><ShareButton title={entry.title} text={'Personalised gift from NCK Creative Studio: '+entry.title}/></div>
     <div className="product-extra">
      <details><summary>Personalisation instructions</summary><p>Share a clear, high-resolution photo and the exact name, date or message you want. The studio will confirm the layout before printing.</p></details>
      <details><summary>Delivery and pickup</summary><p>Personalised gifts are collected from the studio in Malur. Confirm the current pickup timing with the studio before you order.</p></details>
      <details><summary>Returns</summary><p>Personalised items are made to order. Ask the studio about correcting a design before it is printed.</p></details>
      <details><summary>Frequently asked questions</summary><p><strong>Can I use a WhatsApp photo?</strong> Yes, but a larger original file prints more clearly.</p><p><strong>Can I change the design later?</strong> Reopen the saved design from your bag before checkout.</p></details>
     </div>
    </section>
   </div>{related.length>0&&<section className="home-section"><div className="section-heading"><h2>More {category.toLowerCase()}</h2><Link href={categoryUrl}>View all</Link></div><Cards type="product" entries={related} scrollLabel={'More '+category.toLowerCase()}/></section>}</>;
  }
  else if(['page','portfolio'].includes(entry.kind))content=<section className="panel editorial"><Media entry={entry}/><p>{entry.description}</p></section>;
  else content=<>{entry.kind==='product'&&entry.price!==null&&<script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify({'@context':'https://schema.org','@type':'Product',name:entry.title,description:entry.description||entry.title,image:[entry.image.startsWith('http')?entry.image:siteUrl+entry.image],sku:entry.data.sku,category:entry.data.category,brand:{'@type':'Brand',name:'NCK Creative Studio'},offers:{'@type':'Offer',url:siteUrl+'/'+(entry.kind==='product'?'gifts':'product')+'/'+entry.slug,priceCurrency:'INR',price:((entry.price||0)/100).toFixed(2),...(typeof entry.data.stock==='number'?{availability:entry.data.stock>0?'https://schema.org/InStock':'https://schema.org/OutOfStock'}:{})}})}}/>}<div className="detail"><div className="detail-photo"><Media entry={entry}/></div><section className="panel">
   {entry.price!==null&&<strong className="price">{money(entry.price)} {entry.kind==='equipment'&&<small>/ day</small>}</strong>}
   {entry.kind==='equipment'&&Number.isFinite(entry.data.weekly)&&<p>{money(entry.data.weekly)} / week</p>}
   {entry.kind==='equipment'&&Number.isFinite(entry.data.deposit)&&<p>Refundable security deposit {money(entry.data.deposit)}</p>}
   {Array.isArray(entry.data.features)&&<ul>{entry.data.features.map((f:string)=><li key={f}>{f}</li>)}</ul>}
   {entry.kind==='product'&&Number.isInteger(entry.data.pickupDays)&&<p>{demo?'Demo pickup estimate':'Estimated studio pickup'}: {entry.data.pickupDays} days</p>}
   {demo&&entry.kind==='product'&&entry.data.pickupDays===undefined&&<p>Ask the studio for pickup timing.</p>}
   {entry.data.enquiryOnly?<div className="fields"><p>Ask the studio for availability and a quote.</p><a className="button compact" href={whatsappLink(whatsapp,'Hello NCK Creative Studio, I would like to enquire about '+entry.title+'.')} target="_blank" rel="noopener noreferrer">Enquire on WhatsApp</a></div>:entry.kind==='product'&&entry.price!==null?<Personalise id={entry.id} slug={entry.slug} name={entry.title} image={entry.image} price={entry.price} configuration={readPersonalisation(entry.data.personalisation)} customisable={Boolean(entry.data.customisable||entry.data.photoRequired)} required={Boolean(entry.data.photoRequired)} demo={demo} layout={entry.data.layout} instructions={typeof entry.data.instructions==='string'?entry.data.instructions:undefined} variants={Array.isArray(entry.data.variants)?entry.data.variants.filter((v:unknown):v is string=>typeof v==='string'):undefined} edit={query.edit} design={query.draft}/>:<Request division={entry.kind==='package'?'photo':entry.kind} entry={entry} demo={demo}/>}
  </section></div>{entry.kind==='product'&&<div className="actions product-share"><ShareButton title={entry.title} text={'NCK Creative Studio: '+entry.title}/></div>}</>;
 }else if(config||route==='search'){
  const requested=(query.q||'').trim().toLowerCase();
  const categories=[...new Set(entries.filter(e=>e.kind===config?.[0]).flatMap(e=>entryCategories(e.data)))];
  const types=['product','photo','package','design','equipment','portfolio'];
  const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Kolkata'}).format(new Date());
  const availableDays=query.pickup?(Date.parse(query.pickup)-Date.parse(today))/86400000:undefined;
  const budget=query.budget?Number(query.budget)*100:undefined;
  const filter=(type:string)=>entries.filter(e=>e.kind===type&&(!requested||(e.title+' '+e.description+' '+(e.data.category||'')+' '+(e.data.sku||'')).toLowerCase().includes(requested))&&(!query.category||entryCategories(e.data).includes(query.category))&&(!query.occasion||e.data.occasions?.includes(query.occasion))&&(!query.personalised||Boolean(e.data.customisable&&readPersonalisation(e.data.personalisation)))&&
   (route!=='gifts'||((!query.recipient||e.data.recipient===query.recipient)&&(budget===undefined||e.price!==null&&e.price<=budget)&&(availableDays===undefined||Number.isInteger(e.data.pickupDays)&&e.data.pickupDays<=availableDays))));
  const sorted=(type:string)=>{const rows=filter(type);if(query.sort==='low'||query.sort==='high')rows.sort((a,b)=>((a.price??0)-(b.price??0))*(query.sort==='low'?1:-1));return rows};
  const shown=config?[config[0]]:types;
  const productRows=shown.includes('product')?sorted('product'):[];
  const pageCount=Math.max(1,Math.ceil(productRows.length/24));
  const parsedPage=Number(query.page);
  const page=Number.isInteger(parsedPage)?Math.max(1,Math.min(pageCount,parsedPage)):1;
  function pageLink(next:number){
   const params=new URLSearchParams();
   for(const key of ['q','category','occasion','recipient','budget','pickup','sort','personalised']){
    const value=query[key];if(typeof value==='string'&&value)params.set(key,value);
   }
   params.set('page',String(next));
   return '/'+route+'?'+params.toString();
  }
  const referenceCatalogue=entries.some(e=>e.data.reference);
  const categoryCards=categories.map(cat=>{const first=entries.find(e=>e.kind===(config?.[0]||'product')&&entryCategories(e.data).includes(cat)&&e.image);return {name:cat,image:first?.image||'/studio/hamper.jpg',href:'/'+route+'?category='+encodeURIComponent(cat),count:entries.filter(e=>e.kind===(config?.[0]||'product')&&entryCategories(e.data).includes(cat)).length}});
  content=<>{route==='gifts'&&categoryCards.length>0&&<CategoryRail categories={categoryCards}/>}<div className={categories.length?'listing':''}>{categories.length>0&&<aside className="side"><strong>Categories</strong><Link href={'/'+route}>All</Link>{categories.map(cat=><Link key={cat} href={'/'+route+'?category='+encodeURIComponent(cat)} aria-current={query.category===cat?'page':undefined}>{cat}</Link>)}</aside>}
   <div><form className="filters"><input type="hidden" name="category" value={query.category||''}/><input className="search" aria-label="Search catalogue" name="q" type="search" placeholder={route==='gifts'?'Search personalised gifts…':'Search…'} defaultValue={query.q}/><select name="sort" aria-label="Sort" defaultValue={query.sort||''}><option value="">Featured</option><option value="low">Price low to high</option><option value="high">Price high to low</option></select>{route==='gifts'&&<><select name="occasion" aria-label="Occasion" defaultValue={query.occasion||''}><option value="">Any occasion</option>{entries.filter(e=>e.kind==='occasion').map(e=><option value={e.slug} key={e.id}>{e.title}</option>)}</select><select name="personalised" aria-label="Personalisation" defaultValue={query.personalised||''}><option value="">All gifts</option><option value="yes">Personalisation available</option></select><select name="recipient" aria-label="Recipient" defaultValue={query.recipient||''}><option value="">Any recipient</option>{[...new Set(entries.filter(e=>e.kind==='product'&&typeof e.data.recipient==='string').map(e=>String(e.data.recipient)))].map(recipient=><option key={recipient}>{recipient}</option>)}</select><select name="budget" aria-label="Maximum budget" defaultValue={query.budget||''}><option value="">Any budget</option>{[500,1000,1500,2000].map(max=><option key={max} value={max}>Under ₹{max}</option>)}</select><label className="pickup-filter">Pickup by<input className="search" name="pickup" type="date" min={today} defaultValue={query.pickup}/></label></>}<button className="button compact">Search</button></form>{['q','category','occasion','recipient','budget','pickup','sort','personalised'].some(key=>query[key])&&<Link className="text-action" href={'/'+route}>Clear filters</Link>}
 {referenceCatalogue&&shown.includes('product')&&<p className="notice">{productRows.length.toLocaleString('en-IN')} products</p>}
 {shown.map(type=>{
   const categoryGallery=route==='portfolio'&&query.category&&type==='portfolio'?(entries.find(e=>e.kind==='portfolio'&&e.data.category===query.category)?.data.gallery||[]):[];
   if(categoryGallery.length){const shootLink=whatsappLink(whatsapp,'Hello NCK Creative Studio, I would like to enquire about '+query.category+' photography / shoot.');return <div key={type}><div className="shoot-gallery-head"><h2>{query.category} gallery</h2><a className="button compact shoot-whatsapp" href={shootLink} target="_blank" rel="noopener noreferrer"><MessageCircle size={16} aria-hidden/>Contact us on WhatsApp</a></div><div className="category-gallery">{categoryGallery.map((src:string,index:number)=><a className="category-gallery-item" key={src+index} href={src} target="_blank" rel="noopener noreferrer"><img src={src} alt={query.category+' photo '+(index+1)} loading="lazy"/></a>)}</div><div className="shoot-gallery-foot"><a className="button shoot-whatsapp" href={shootLink} target="_blank" rel="noopener noreferrer"><MessageCircle size={18} aria-hidden/>Enquire about {query.category} on WhatsApp</a></div></div>}
   return <Cards key={type} type={type} entries={type==='product'?productRows.slice((page-1)*24,page*24):sorted(type)}/>;
  })}{!shown.some(t=>filter(t).length)&&<p className="empty">{failed?'The catalogue is temporarily unavailable.':'No matching listings.'}</p>}
 {pageCount>1&&<nav className="actions notice" aria-label="Product pages">{page>1&&<Link className="button outline compact" href={pageLink(page-1)}>Previous</Link>}<span>Page {page} of {pageCount}</span>{page<pageCount&&<Link className="button outline compact" href={pageLink(page+1)}>Next</Link>}</nav>}
 {route==='packages'&&sorted('package').length>1&&<div className="panel compare" tabIndex={0} aria-label="Compare event packages"><h2>Compare Packages</h2><table><thead><tr><th>Includes</th>{sorted('package').map(p=><th key={p.id} scope="col"><Link href={'/packages/'+p.slug}>{p.title}</Link></th>)}</tr></thead><tbody><tr><th scope="row">Price</th>{sorted('package').map(p=><td key={p.id}>{p.price===null?'Enquire':money(p.price)}</td>)}</tr><tr><th scope="row">Package features</th>{sorted('package').map(p=><td key={p.id}>{Array.isArray(p.data.features)&&<ul>{p.data.features.map((feature:string)=><li key={feature}>{feature}</li>)}</ul>}</td>)}</tr></tbody></table></div>}
 </div></div></>;
 }else if(route==='cart')content=<Cart demo={demo} neon={Boolean(process.env.DATABASE_URL||process.env.PG_CONNECTION_STRING||process.env.PG_LOCAL_SOCKET==='true')}/>;
 else if(route==='wishlist')content=<DemoWishlist products={entries.filter(e=>e.kind==='product'&&e.price!==null).map(e=>({...e,price:e.price!}))}/>;
 else if(route==='designs')content=<SavedDesigns/>;
 else if(demo&&['account','bookings','orders'].includes(route))content=<><DemoAccount route={route}/>{route==='bookings'&&<Request division='photo' demo/>}</>;
 else if(route==='contact')content=<><div className="panel studio-address"><h2>NCK Creative Studio</h2><address>{studioAddress}</address>{studio?.data.hours&&<p>{studio.data.hours}</p>}<div className="actions"><a className="button compact" href={'tel:'+studioPhone.replace(/[^+0-9]/g,'')}>{studioPhone}</a><a className="button outline compact" href={whatsappLink(whatsapp,'Hello NCK Creative Studio, I have an enquiry.')} target="_blank" rel="noopener noreferrer">WhatsApp Studio</a><a className="button outline compact" href={studio?.data.maps||studioMaps(studioAddress)} target="_blank" rel="noopener noreferrer">Get directions →</a></div></div><Request division="support" demo={demo}/></>;
 else if((process.env.DATABASE_URL||process.env.PG_CONNECTION_STRING||process.env.PG_LOCAL_SOCKET==='true')&&!process.env.NEXT_PUBLIC_SUPABASE_URL&&['account','orders','bookings'].includes(route))content=<StudioCustomerAccount route={route}/>;
 else {
 const client=await db();const user=client?(await client.auth.getUser()).data.user:null;
 if(!user)content=<section className="panel account"><p>{client?'Sign in to manage your orders and requests.':'Account access requires a configured Supabase project.'}</p>{client&&<form className="fields" action={signIn}><input type="hidden" name="next" value={query.next||'/'+route}/><label>Email<input type="email" name="email" required autoComplete="email"/></label><label>Password<input type="password" name="password" required autoComplete="current-password"/></label><button className="button compact">Sign in</button><button className="button outline compact" formAction={signUp}>Create an account</button></form>}</section>;
 else if(route==='account')content=<section className="panel fields"><p>{user.email}</p><Link href="/orders">My orders →</Link><Link href="/bookings">My bookings →</Link><Link href="/designs">My saved designs →</Link><form action={signOut}><button className="button outline compact">Sign out</button></form></section>;
 else {const base=route==='orders'?client!.from('orders').select('*,order_items(id,title,quantity,customisation,photo_path,design_snapshot),proofs(id,version,decision,note)'):client!.from('requests').select('*,proofs(id,version,decision,note),galleries(id)');const result=await base.eq('customer_id',user.id).order('created_at',{ascending:false}).limit(50);
 content=<>{result.error?<p role="alert">Could not load your records.</p>:result.data?.length?result.data.map(row=><article className="panel" key={row.id}><strong>{(row.division||'Pickup order')+' · '+row.id.slice(0,8)}</strong><p>{row.status.replaceAll('_',' ')} · {new Date(row.created_at).toLocaleDateString('en-IN',{timeZone:'Asia/Kolkata'})}</p>{typeof row.amount==='number'&&<p>{money(row.amount)}</p>}{route==='orders'&&<OrderProgress status={row.status} proof={row.proofs?.length?'available':undefined}/>}<div className='actions activity-actions'><a className='button outline compact' href={whatsappLink(whatsapp,followUpMessage(route==='orders'?'order':row.division,row.id,''))} target='_blank' rel='noopener noreferrer'>{route==='orders'?'Send order':'Send request'} on WhatsApp</a></div>{'galleries' in row&&row.galleries?.id&&<Link href={'/account/gallery/'+row.galleries.id}>Open private gallery →</Link>}{'order_items' in row&&Array.isArray(row.order_items)&&<details><summary>View submitted designs</summary><div className='records'>{row.order_items.map(item=><OrderArtwork key={item.id} item={item}/>)}</div></details>}<Proofs proofs={row.proofs||[]} type={route==='orders'?'order':'request'} record={row.id}/></article>):<p className="empty">No {route} yet.</p>}{route==='bookings'&&<><div className="actions"><Link className="button outline" href="/packages">Explore packages</Link><Link className="button outline" href="/rentals">Browse rentals</Link></div><Request division="photo" demo={demo}/></>}</>;
 }
 }
 const equipmentOptions=entries.filter(e=>e.kind==='equipment'&&e.published).map(e=>({id:e.id,title:e.title,dailyRate:Number(e.data.dailyRate||0)}));
 return <Shell entries={entries} demo={demo}><div className="wrap"><nav className="crumb" aria-label="Breadcrumb"><Link href="/">Home</Link><span>/</span>{entry?<><Link href={'/'+route}>{config[1]}</Link><span>/ {title}</span></>:<span>{title}</span>}</nav>{!entry?.data.reference&&<div className={"banner banner-"+route+(!entry&&["gifts","packages","rentals","design","photography","portfolio"].includes(route)?" has-art":"")}><div><h1>{title}</h1>{description&&<p>{description}</p>}</div></div>}{query.message&&<p className="notice" role="status">{query.message}</p>}{content}{['rentals','bookings','packages','contact','design','photography'].includes(route)&&<ServiceRequestForm equipment={equipmentOptions}/>}</div></Shell>;
}






