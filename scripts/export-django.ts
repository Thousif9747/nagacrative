import {getCatalog} from '../lib/catalog';
import {writeFileSync} from 'node:fs';

(async()=>{
  const {entries}=await getCatalog();
  const products=entries.filter(e=>e.kind==='product'&&e.price!==null);
  const groups=new Map<string,typeof products>();
  for(const e of products){
    const cat=String(e.data?.category||'Other gifts');
    if(!groups.has(cat))groups.set(cat,[]);
    groups.get(cat)!.push(e);
  }
  const chosen:typeof products=[];
  for(const list of groups.values())chosen.push(list[0]);
  const seen=new Set(chosen.map(e=>e.id));
  for(const e of products){
    if(chosen.length>=1000)break;
    if(!seen.has(e.id)){chosen.push(e);seen.add(e.id)}
  }
  const out=chosen.map(e=>({
    id:e.id,
    name:e.title,
    slug:e.slug,
    category:String(e.data?.category||'Other gifts'),
    price:Number((e.price!/100).toFixed(2)),
    description:e.description||'',
    image:e.image||'',
    position:e.position||0,
    data:e.data||{},
  }));
  writeFileSync('django-products.json',JSON.stringify(out));
  console.log(`Exported ${out.length} products across ${groups.size} categories`);
})();
