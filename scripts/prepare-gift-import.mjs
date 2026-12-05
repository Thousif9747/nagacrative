import {readFile,writeFile} from 'node:fs/promises';
const rows=JSON.parse(await readFile(new URL('../lib/gift-import.json',import.meta.url),'utf8'));
const quote=value=>"'"+String(value).replaceAll("'","''")+"'";
const csv=value=>'"'+String(value??'').replaceAll('"','""')+'"';
const header=['sku','slug','product','category','variant','print_template','photo_slots','reference_url','naga_price_paise','naga_stock','naga_pickup_days','approved_image'];
const sheet=[header],sql=[];
for(const [slug,title,category,image,_demo,layout,size,source] of rows){
 const sku='NAGA-'+slug.toUpperCase(),slots=layout==='collage'?3:layout==='text'?0:1;
 sheet.push([sku,slug,title,category,size,layout,slots,source,'','','','']);
 const data={sku,category,layout,customisable:true,photoRequired:slots>0,variants:slug==='acrylic-photo-frame'?['8 × 12 in','12 × 18 in']:[size],
  recipient:category==='Corporate Gifts'?'Team':category==='Frames'||category==='Mirrors'?'Couple':'Anyone',
  occasions:category==='Corporate Gifts'?['corporate']:['birthday','anniversary','wedding']};
 sql.push(`('product',${quote(slug)},${quote(title)},'Personalise this gift with NAGA Creative Studio.','',null,0,false,${quote(JSON.stringify(data))}::jsonb)`);
}
await writeFile(new URL('../docs/gift-import-review.csv',import.meta.url),sheet.map(row=>row.map(csv).join(',')).join('\r\n')+'\r\n');
await writeFile(new URL('../supabase/gift-drafts.sql',import.meta.url),'-- Review product availability and approve NAGA pricing and imagery before publishing.\ninsert into public.catalog(kind,slug,title,description,image,price,stock,published,data) values\n'+sql.join(',\n')+'\non conflict(kind,slug) do nothing;\n');
