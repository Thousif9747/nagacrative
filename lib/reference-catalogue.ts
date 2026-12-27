import imported from '../docs/local-product-catalogue-full.json';
import mugCatalogue from '../docs/chethu-mugs.json';
import type {Entry} from './catalog';
import {readdir,readFile} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {join} from 'node:path';
import {isLayout,layoutForCategory} from './design-draft';
import {defaultPersonalisation} from './chethu-personalisation';

export type ChethuProduct={slug:string;name:string;price:number;originalPrice?:number;image:string;category?:string;categories?:string[];description?:string;layout?:unknown};

const categoryTitles:Record<string,string>={
 'mugs':'Mugs','photo-frames':'Photo frames','frames':'Photo frames','keyrings':'Keyrings','keychains':'Keyrings',
 'cushions':'Cushions','pillows':'Cushions','apparel':'Apparel','t-shirts':'Apparel','bottles':'Bottles & flasks',
 'flasks':'Bottles & flasks','phone-cases':'Phone cases','acrylic':'Acrylic gifts','led-gifts':'LED gifts',
 'canvas':'Canvas prints','clocks':'Clocks & keepsakes','magnifiers':'Other gifts','stationery':'Stationery',
 'chocolates':'Chocolates','gift-sets':'Gift sets','name-boards':'Name boards','calendars':'Calendars',
 'electronics':'Electronics','small-gifts':'Small gifts','soft-toys':'Soft toys',
};
const titleCase=(slug:string)=>slug.replace(/[-_]+/g,' ').replace(/\b\w/g,c=>c.toUpperCase());
export function chethuCategory(file:string,itemCategory?:string):string{
 if(itemCategory)return itemCategory;
 const base=file.replace(/^chethu-/i,'').replace(/\.json$/i,'').toLowerCase();
 return categoryTitles[base]||titleCase(base);
}
function chethuEntry(item:ChethuProduct,file:string,index:number):Entry|null{
 const slug=String(item.slug||'').trim();
 if(!slug||!item.name||!Number.isFinite(item.price))return null;
 const category=chethuCategory(file,item.category);
 const categories=[...new Set([category,...(Array.isArray(item.categories)?item.categories.filter((value):value is string=>typeof value==='string'&&value.trim().length>0):[])])];
 const fileSlug=file.replace(/\.json$/i,'');
 const folder=fileSlug==='chethu-mugs'?'chethu-mugs':fileSlug.replace(/^chethu-/,'');
 let image=item.image;
 if(item.image&&!item.image.startsWith('/')&&!item.image.startsWith('http'))image='/'+item.image;
 if(fileSlug==='chethu-mugs'){
  const extension=new URL(item.image).pathname.split('.').at(-1)?.toLowerCase()==='jpg'?'jpg':'png';
  const candidates=[extension,...['webp','png','jpg'].filter(candidate=>candidate!==extension)];
  image=candidates.map(candidate=>`/product-photos/chethu-mugs/${slug}.${candidate}`)
   .find(candidate=>existsSync(join(process.cwd(),'public',candidate)))||`/product-photos/chethu-mugs/${slug}.${extension}`;
 }else if(image?.startsWith('http')){
  const extension=new URL(image).pathname.split('.').at(-1)?.toLowerCase();
  const ext=extension&&['jpg','jpeg','png','webp'].includes(extension)?(extension==='jpeg'?'jpg':extension):'png';
  const candidates=[ext,...['webp','png','jpg'].filter(candidate=>candidate!==ext)];
  const local=candidates.map(candidate=>`/product-photos/chethu/${folder}/${slug}.${candidate}`)
   .find(candidate=>existsSync(join(process.cwd(),'public',candidate)));
  if(local)image=local;
 }
 const prefix=fileSlug==='chethu-mugs'?'nck-mug':('nck-'+folder.replace(/[^a-z0-9]+/gi,'-').toLowerCase());
 const id=prefix+'-'+slug;
 const layout=item.layout||(category==='Mugs'?'mug':layoutForCategory(category));
 const chosen=isLayout(layout)?layout:'frame';
 return {id,slug:id,kind:'product',title:item.name,
  description:item.description||'Personalise this gift with your photo and message.',image,price:item.price,position:index,published:true,
  data:{reference:true,category,categories,sku:'NCK-'+(fileSlug==='chethu-mugs'?'MUG':folder.replace(/[^a-z0-9]+/gi,'').toUpperCase())+'-'+String(index+1).padStart(3,'0'),
   gallery:image?[image]:[],alt:item.name,approvedPhotos:image?.startsWith('/'),customisable:true,photoRequired:chosen!=='text',
   layout:chosen,personalisation:defaultPersonalisation(image,chosen),
   originalPrice:item.originalPrice,priceExact:true,sourceUrl:item.image?.startsWith('http')?item.image:undefined}};
}
async function loadChethuEntries():Promise<Entry[]>{
 const docs=join(process.cwd(),'docs');
 const files=(await readdir(docs)).filter(name=>/^chethu-.*\.json$/i.test(name)).sort();
 const out:Entry[]=[],seen=new Set<string>();
 for(const file of files){
  const raw=JSON.parse(await readFile(join(docs,file),'utf8'));
  if(!Array.isArray(raw))continue;
  raw.forEach((item:ChethuProduct,index:number)=>{
   const entry=chethuEntry(item,file,index);
   if(entry&&!seen.has(entry.id)){seen.add(entry.id);out.push(entry)}
  });
 }
 return out;
}

const productGalleries: Record<string,string> = {
 'personalized magic mirror led photo frame':'round-mirror',
 'led frame-a15':'led-photo-frame',
 'personalized 06oz ceramic photo mug':'photo-mug',
 'round shape wooden engraving keychain':'wood-keyring',
 'personalized photo printed pillow':'photo-cushion',
 'personalized corporate gift combo set':'corporate-gift',
};
const startingRupees:Record<string,number>={
 'Photo frames':499,'LED gifts':899,'Magic mirrors':599,Mugs:299,Keyrings:149,Cushions:449,
 'Gift sets':799,Apparel:499,'Bottles & flasks':599,Chocolates:99,'Small gifts':99,'Soft toys':399,
 Electronics:399,'Phone cases':349,Calendars:349,'Name boards':699,'Clocks & keepsakes':649,
 'Canvas prints':799,Stationery:149,'Other gifts':299,
};

const productPhotos: [RegExp, string, string][] = [
 [/magic mirror|mirror photo/i,'mirror','Magic mirrors'],
 [/flask|water bottle|sipper|tumbler/i,'personalised-bottle','Bottles & flasks'],
 [/hamper|gift (?:combo|set|box)|corporate gift/i,'corporate-desk-set','Gift sets'],
 [/key\s*(?:chain|ring)/i,'keyring','Keyrings'],
 [/pillow|cushion/i,'cushion','Cushions'],
 [/t[ -]?shirts?|jersey|polo/i,'tee','Apparel'],
 [/coffee mug|beer mug|ceramic mug|mugs?/i,'mug','Mugs'],
 [/chocolate|candy/i,'gift-chocolates','Chocolates'],
 [/badge|magnet|rakhi/i,'gift-badges','Small gifts'],
 [/teddy|soft toy|plush/i,'gift-plush','Soft toys'],
 [/flash drive|pen drive|charger|usb|memory card|cables?|headphone|earphone/i,'gift-electronics','Electronics'],
 [/phone case|(?:mobile|phone).*covers?|back cover/i,'phone-case','Phone cases'],
 [/calendar/i,'calendar','Calendars'],
 [/name ?board|name plate/i,'name-board','Name boards'],
 [/\bclock\b|award|crystal|trophy|memento/i,'gift-awards','Clocks & keepsakes'],
 [/collage|\bmdf\b.*frame/i,'mdf-photo-collage','Photo frames'],
 [/led.*frame|light.*frame/i,'led-table-frame','LED gifts'],
 [/frames?|standee/i,'frame','Photo frames'],
 [/canvas/i,'canvas','Canvas prints'],
 [/pens?\b|notebook|diar(?:y|ies)|stationery/i,'gift-stationery','Stationery'],
];

const friendlyNames:Record<string,string>={
 'personalized magic mirror led photo frame':'LED Magic Mirror Photo Frame',
 'led frame-a15':'LED Photo Frame',
 'personalized 06oz ceramic photo mug':'Personalised Photo Mug',
 'round shape wooden engraving keychain':'Engraved Wooden Keyring',
 'personalized photo printed pillow':'Photo Printed Cushion',
 'personalized corporate gift combo set':'Corporate Gift Combo Set',
 'couple tshirt cts01':'Personalised Couple T-Shirt',
 'couple tshirt cts02':'Personalised Couple T-Shirt',
 'vacuum flask black color':'Personalised Vacuum Flask',
 'vacuum flask blue color':'Personalised Vacuum Flask',
};
function friendlyTitle(raw:string,category:string){
 const key=raw.toLowerCase().replace(/\s+/g,' ').trim();
 if(friendlyNames[key])return friendlyNames[key];
 const cleaned=key.split(/[|\u2013\u2014]/)[0]
  .replace(/\b(?:cts|sku|model|item)\s*-?\s*\d+[a-z]*/gi,'')
  .replace(/\bchethu creations\b|\bmy album zone\b/gi,'')
  .replace(/\s+\d{3,}[a-z]?$/i,'').replace(/\s+/g,' ').trim().replace(/personalized/gi,'personalised')
  .replace(/\bt\s?-?shirts?\b/gi,'T-shirt').replace(/\bkeychains?\b/gi,'keyring')
  .replace(/\bpillows?\b/gi,'cushion');
 const titled=cleaned.replace(/\b[a-z]/g,character=>character.toUpperCase())
  .replace(/\bLed\b/g,'LED').replace(/\bUsb\b/g,'USB').replace(/\bMdf\b/g,'MDF')
  .replace(/\bOz\b/g,'oz').replace(/\bAnd\b/g,'&');
 return titled||category+' gift';
}
const sourceEntry = (row: (typeof imported.products)[number], position: number): Entry => {
 const sourceSlug = row.source === 'Chethu Creations' ? 'chethu' : 'album-zone';
 const sourcePath = new URL(row.sourceUrl).pathname.split('/').filter(Boolean).at(-1) || 'product';
 const legacySlug = sourceSlug + '-' + position + '-' + sourcePath.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 80);
 const rawTitle=row.product.replace(/\s*[-|–]?\s*\b(?:Chethu Creations|My Album Zone)\b/gi,'').trim()||'Personalised gift';
 const title = friendlyTitle(rawTitle,'');
 const slug='naga-'+(position+1)+'-'+title.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,72);
 const category = Array.isArray(row.category)
  ? row.category.find(value => value !== 'All Products' && value !== 'Uncategorized')
  : row.category;
 const photo=productPhotos.find(([pattern])=>pattern.test(title))||productPhotos.find(([pattern])=>pattern.test(category||''));
 const galleryName=productGalleries[title.toLowerCase()];
 const gallery=galleryName?['front','angle'].map(view=>'/studio/product-views/'+galleryName+'-'+view+'.jpg'):[];
 const giftCategory=photo?.[2]||'Other gifts';
 return {id:slug,slug,kind:'product',title,description:row.specification || '',image:gallery[0]||'/studio/'+(photo?.[1]||'hamper')+'.jpg',price:startingRupees[giftCategory]*100,position,published:false,
  data:{reference:true,legacySlug,sku:'NAGA-'+String(position+1).padStart(4,'0'),category:giftCategory,
   gallery,alt:gallery.length?title+' illustration':(photo?.[2]||'Gift')+' illustration'}};
};

const mugEntries:Entry[]=(mugCatalogue as ChethuProduct[]).map((mug,position)=>chethuEntry(mug,'chethu-mugs.json',position)!).filter(Boolean);
const referenceEntries=mugEntries;

export async function loadReferenceEntries(){
 const chethu=await loadChethuEntries();
 const files=await readdir(join(process.cwd(),'public','product-photos'),{withFileTypes:true});
 const bySku=new Map<string,{file:string;position:number}[]>();
 for(const entry of files){
  if(!entry.isFile())continue;
  const match=/^(NAGA-\d{4})-(\d{2})\.(?:jpg|jpeg|png|webp)$/i.exec(entry.name);
  if(!match)continue;
  const sku=match[1].toUpperCase();
  const list=bySku.get(sku)||[];
  list.push({file:entry.name,position:Number(match[2])});
  bySku.set(sku,list);
 }
 if(!bySku.size)return chethu.length?chethu:referenceEntries;
 return chethu.map(entry=>{
  const photos=bySku.get(entry.data.sku);
  if(!photos?.length)return entry;
  const gallery=photos.sort((a,b)=>a.position-b.position||a.file.localeCompare(b.file)).map(photo=>'/product-photos/'+photo.file);
  return {...entry,image:gallery[0],data:{...entry.data,gallery,alt:entry.title,approvedPhotos:true}};
 });
}
