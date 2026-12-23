import {getCatalog} from '../lib/catalog';
import {writeFileSync} from 'node:fs';

const esc=(value:unknown)=>{
  if(value===null||value===undefined)return 'NULL';
  if(typeof value==='number')return String(value);
  if(typeof value==='boolean')return value?'true':'false';
  const text=typeof value==='string'?value:JSON.stringify(value);
  return "'"+text.replaceAll("'","''")+"'";
};

(async()=>{
  const {entries}=await getCatalog();
  const products=entries.filter(e=>e.kind==='product'&&e.price!==null);
  // One pass per category so every category is represented, then fill to 1000.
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
  chosen.sort((a,b)=>(a.position??0)-(b.position??0));

  const lines:string[]=[];
  lines.push('-- 1000 products, all categories, generated from local catalogue');
  lines.push('BEGIN;');
  lines.push('TRUNCATE studio_catalog RESTART IDENTITY CASCADE;');
  // Keep non-product entries (settings, hero, navigation, categories, etc.) so the UI still works.
  for(const e of entries.filter(e=>e.kind!=='product')){
    const data=JSON.stringify(e.data??{});
    lines.push(`INSERT INTO studio_catalog (id,kind,slug,title,description,image,price,position,published,data,created_at,updated_at) VALUES (${esc(e.id)},${esc(e.kind)},${esc(e.slug)},${esc(e.title)},${esc(e.description||'')},${esc(e.image||'')},${esc(e.price??null)},${esc(e.position??0)},${esc(e.published??true)},${esc(data)},now(),now()) ON CONFLICT (id) DO UPDATE SET title=EXCLUDED.title,data=EXCLUDED.data,updated_at=now();`);
  }
  for(const e of chosen){
    const data=JSON.stringify(e.data??{});
    lines.push(`INSERT INTO studio_catalog (id,kind,slug,title,description,image,price,position,published,data,created_at,updated_at) VALUES (${esc(e.id)},${esc(e.kind)},${esc(e.slug)},${esc(e.title)},${esc(e.description||'')},${esc(e.image||'')},${esc(e.price??null)},${esc(e.position??0)},${esc(e.published??true)},${esc(data)},now(),now()) ON CONFLICT (id) DO UPDATE SET title=EXCLUDED.title,data=EXCLUDED.data,updated_at=now();`);
  }
  lines.push('COMMIT;');
  writeFileSync('seed-aws.sql',lines.join('\n'));
  console.log(`Products: ${chosen.length}, categories: ${groups.size}, total rows: ${entries.filter(e=>e.kind!=='product').length+chosen.length}`);
})();
