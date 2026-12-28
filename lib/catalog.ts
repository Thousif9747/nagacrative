import {publicDb} from './supabase';
import references from './gift-import.json';
export type Entry={id:string;kind:string;slug:string;title:string;description:string;image:string;price:number|null;position:number;published:boolean;data:Record<string,any>};
export function entryCategories(data:Record<string,unknown>):string[]{
 const extra=Array.isArray(data.categories)?data.categories.filter((value):value is string=>typeof value==='string'&&value.length>0):[];
 const primary=typeof data.category==='string'?data.category:'';
 return [...new Set([primary,...extra].filter(Boolean))];
}
const item=(kind:string,slug:string,title:string,description='',image='',price:number|null=null,data:Entry['data']={}):Entry=>({id:slug,kind,slug,title,description,image:image?'/studio/'+image+'.jpg':'',price,position:0,published:true,data});
export const divisions=[
 ['photography','Photography & Films','Wedding, pre-wedding, birthday and all types of shoots','camera'],
 ['gifts','Personalised Gifts','Customised mugs, frames, pillows, T-shirts and more','mug'],
 ['design','Graphic Design','Logos, invitations, banners, posters and printing','design'],
 ['rentals','Camera Rentals','Cameras, lenses, lights, gimbals and accessories','drone'],
];
export const sample=[
 item('settings','studio','NCK Creative Studio','Your one-stop shop for customised gifts, photography and design.','',null,{location:'Malur, Karnataka'}),
 item('hero','wedding','Every Moment Deserves Something','From timeless photography to personalised gifts and creative designs, we bring your special moments to life.','hero',null,{emphasis:'Extraordinary.',alt:'Indian wedding couple',first:'Explore Our Services',firstLink:'#services',second:'Shop Personalised Gifts',secondLink:'/gifts'}),
 item('hero','gifting','Make It Personal','Turn a favourite photo and a few words into a keepsake.','mug',null,{emphasis:'Make It Yours.',first:'Explore Gifts',firstLink:'/gifts'}),
 item('hero','celebrations','Celebrate Their Big Day','Bring photography, birthday décor and a printed album together.','birthday',null,{emphasis:'Celebrate Beautifully.',first:'Compare Packages',firstLink:'/packages'}),
 item('hero','camera-gear','Ready for Your Next Shoot','Explore cameras and gear for your production.','drone',null,{emphasis:'Create With Confidence.',first:'Browse Rentals',firstLink:'/rentals'}),
 ...divisions.map(v=>item('division',v[0],v[1],v[2],v[3])),
 ...['Birthday','Anniversary','Wedding','Valentine’s','Mother’s Day','Father’s Day','Festivals','Corporate'].map((v,i)=>item('occasion','occasion-'+i,v)),
 ...[2500000,3500000].map((price,i)=>item('package','birthday-'+(i+1),'Birthday Package '+(i+1),'Birthday photography & decoration',i?'cake':'birthday',price,{features:['Birthday decoration',i?'16 × 24 inch photo frame FREE':'12 × 18 inch photo frame FREE','One video editing FREE','Full photoshoot',i?'45-sheet album':'25-sheet album']})),
 ...[['Wedding','wedding',44],['Pre-Wedding','prewedding',43],['Birthday','child',42],['Baby Shoot','baby',48],['Maternity','maternity',36],['Events','event',50],['Engagement','engagement',38]].map(([name,image,focus],i)=>item('portfolio','gallery-'+i,String(name),'',String(image),null,{focusY:focus})),
 ...([
  ['Personalised Mug','mug',29900,'Mugs',[0,4]],
  ['Magic Mirror','mirror',129900,'Mirrors',[0,1,5]],
  ['Photo Cushion','cushion',59900,'Cushions',[0,2,6]],
  ['LED Photo Frame','frame',189900,'Frames',[0,3,7]],
  ['Personalised T-Shirt','tee',69900,'Apparel',[0,5,7]],
  ['Photo Keyring','keyring',24900,'Keyrings',[0,1,3]],
  ['Celebration Gift Hamper','hamper',159900,'Hampers',[0,4,6,7]],
  ['Desk Photo Calendar','calendar',49900,'Calendars',[0,5,7]],
  ['Custom Phone Case','phone-case',79900,'Phone Cases',[0,3,6]],
  ['Canvas Photo Print','canvas',119900,'Wall Art',[1,2,4]],
  ['Engraved Name Board','name-board',99900,'Wall Art',[2,5,6]],
 ] as [string,string,number,string,number[]][]).map(([name,image,price,category,occasions],i)=>item('product','gift-'+i,name,'Personalise a keepsake with your own photo and message.',image,price,{category,occasions:occasions.map(n=>'occasion-'+n),originalPrice:i===0?39900:undefined,customisable:true})),
 ...references.map(([slug,title,category,image,price,layout,size])=>item('product',String(slug),String(title),
  'Choose your format and personalise your gift for studio pickup.',String(image),Number(price),{
   category,layout,customisable:true,photoRequired:layout!=='text',
   variants:slug==='acrylic-photo-frame'?['8 × 12 in','12 × 18 in']:[size],
   pickupDays:layout==='collage'?3:2,
   recipient:category==='Corporate Gifts'?'Team':category==='Frames'||category==='Mirrors'?'Couple':'Anyone',
   occasions:category==='Corporate Gifts'?['occasion-7']:['occasion-0','occasion-1','occasion-2'],
  })),
 ...[['Wedding','wedding'],['Pre-Wedding','prewedding'],['Birthday','child'],['Maternity','maternity'],['Baby Shoot','baby'],['Corporate','event'],['Engagement','engagement']].map(([name,image],i)=>item('photo','shoot-'+i,name,'Photography and films for the moments that matter.',image,null,{focusY:40})),
 ...[['Logo Design','logo-design'],['Invitations','invitation'],['Banners & Flex','event-banner'],['Visiting Cards','business-cards'],['Social Media','social-media'],['Packaging & Labels','packaging']].map(([name,image],i)=>item('design','design-'+i,name,'Custom graphic design and printing.',image)),
 item('equipment','camera','Mirrorless Camera','Interchangeable-lens camera with kit accessories.','camera',250000,{category:'Cameras',deposit:1000000,weekly:1400000}),
 item('equipment','drone','Photography Drone','Stabilised aerial camera kit.','drone',350000,{category:'Drones',deposit:1500000,weekly:2000000}),
 item('equipment','second-camera','Compact Camera Kit','A compact stills and video setup for smaller productions.','camera',220000,{category:'Cameras',deposit:800000,weekly:1250000}),
 item('equipment','travel-drone','Travel Drone Kit','A compact aerial kit with controller and spare battery.','drone',300000,{category:'Drones',deposit:1200000,weekly:1700000}),
 item('equipment','prime-lens','Portrait Prime Lens','A fast lens for portraits and low-light sessions.','lens',65000,{category:'Lenses',deposit:350000,weekly:350000}),
 item('equipment','softbox','Softbox Lighting Kit','A diffused continuous light for studio shoots.','softbox',45000,{category:'Lighting',deposit:250000,weekly:250000}),
 item('equipment','gimbal','Three-Axis Camera Gimbal','Stabilised handheld footage for events and films.','gimbal',90000,{category:'Stabilisers',deposit:450000,weekly:500000}),
 item('equipment','tripod','Carbon Travel Tripod','A light tripod with a compact folded profile.','tripod',35000,{category:'Tripods',deposit:180000,weekly:190000}),
 item('faq','photo-quality','How do I choose a photo?','Use a sharp, well-lit original with room around faces.'),
 item('faq','pickup','Can I collect a gift at the studio?','The demo checkout shows how to choose studio pickup.'),
 item('testimonial','review-preview','Customer review layout','Approved reviews would appear here with the reviewer’s permission.'),
 item('page','about','About NCK Creative Studio','A creative studio in Malur bringing photography, customised gifting, design, printing and gear rentals together.','wedding'),
 item('page','privacy','Privacy policy preview','This preview keeps sample interactions in your browser. Avoid entering real contact details or customer photographs.'),
 item('page','delivery','Delivery and pickup preview','Studio pickup and delivery options appear during checkout. Final service areas and fees are subject to studio confirmation.'),
 item('page','rental-terms','Rental terms preview','Studio approval, pickup arrangements and deposit handling are shown as a demonstration.'),
 ...[['division','Explore Our Services',''],['occasion','Shop By Occasion','Find the perfect personalised gift for every special moment.'],['package','Featured Event Packages','Complete celebration with decoration, photography and more.'],['portfolio','Our Photography Portfolio','A glimpse of the beautiful stories we have captured.'],['product','Trending Gifts','Thoughtful keepsakes for your favourite people.'],['personalise','Make It Yours','From the first photo to the finished keepsake.'],['equipment','Camera & Equipment Rentals','Gear for your next production.'],['design','Graphic Design & Printing','Creative design for personal, business and event needs.'],['benefits','All Your Creative Needs, One Studio',''],['testimonial','Customer Stories','Review section preview'],['social','Studio Highlights','Explore photography, celebrations and design examples.'],['visit','Visit Our Studio','Malur, Karnataka'],['faq','Frequently Asked Questions','']].map(([type,title,description],i)=>item('section','section-'+i,title,description,'',null,{type}))
];
let dbUnavailableLogged=false;
export async function getCatalog(){
 if(process.env.NAGA_DEMO==='true')return {entries:sample,demo:true,failed:false,unconfigured:false};
 const localCatalog=async()=>{
  const {loadReferenceEntries}=await import('./reference-catalogue');
  const referenceEntries=await loadReferenceEntries();
  const studioEntries=sample.filter(e=>['hero','division','photo','design','portfolio','equipment'].includes(e.kind))
   .map(entry=>entry.kind==='equipment'?{...entry,price:null,data:{category:entry.data.category,enquiryOnly:true}}:
    ['photo','design'].includes(entry.kind)?{...entry,data:{...entry.data,enquiryOnly:true}}:entry);
  return {entries:[...studioEntries,...referenceEntries],demo:false,failed:false,unconfigured:true};
 };
 const explicitPostgres=Boolean(process.env.PG_CONNECTION_STRING||process.env.PG_LOCAL_SOCKET==='true');
 const useNeon=process.env.NAGA_USE_NEON==='true';
 // Local catalogue is the default so an unavailable Neon database never blocks the storefront.
 // Enable a database catalogue with PG_CONNECTION_STRING, PG_LOCAL_SOCKET=true or NAGA_USE_NEON=true.
 if(!explicitPostgres&&!useNeon)return localCatalog();
 if(process.env.DATABASE_URL||explicitPostgres||(process.env.NODE_ENV==='development'&&process.env.NAGA_ADMIN_PREVIEW==='true')){
  try{const {studioSql}=await import('./neon');const rows=await studioSql()`select * from studio_catalog where published order by position,created_at`;return {entries:rows.map(row=>({...row,price:row.price===null?null:Number(row.price)})) as Entry[],demo:false,failed:false,unconfigured:true};}
  catch(error){
   if(!dbUnavailableLogged){dbUnavailableLogged=true;console.warn('Studio catalogue falling back to local data:',error instanceof Error?error.message:'Unknown error')}
   return localCatalog();
  }
 }
 const client=publicDb();
 if(!client)return localCatalog();
 const {data,error}=await client.from('catalog').select('*').eq('published',true).order('position').order('created_at').limit(1000);
 if(error){console.error('Studio catalogue unavailable',error.message);return localCatalog();}
 return {entries:(data??[]) as Entry[],demo:false,failed:false,unconfigured:false};
}
export const money=(paise:number)=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:paise%100?2:0}).format(paise/100);
export const kinds=['settings','hero','navigation','section','division','category','collection','occasion','product','photo','package','portfolio','design','equipment','birthday','page','faq','testimonial','media'];

