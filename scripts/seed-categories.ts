import {readFileSync} from 'node:fs';

if(!process.env.PG_CONNECTION_STRING){
 const match=readFileSync('.env.local','utf8').match(/^PG_CONNECTION_STRING=(.+)$/m);
 if(match?.[1])process.env.PG_CONNECTION_STRING=match[1].trim();
}

const giftOrder=['Mugs','Personalized Gifts','Custom Led Lamps','Engraving Gifts','Customized T-Shirts','Notebooks','Photo Books'];
const eventCategories=[
 {name:'Birthday Events',image:'/studio/birthday-decor/birthday-06.jpg',href:'/#birthday-celebration'},
 {name:'Wedding',image:'/studio/wedding.jpg',href:'/portfolio?category=Wedding'},
 {name:'Pre-Wedding Shoot',image:'/studio/prewedding.jpg',href:'/portfolio?category=Pre-Wedding'},
 {name:'Engagement',image:'/studio/engagement.jpg',href:'/portfolio?category=Engagement'},
 {name:'Baby Shoot',image:'/studio/baby.jpg',href:'/portfolio?category=Baby Shoot'},
 {name:'Maternity',image:'/studio/maternity.jpg',href:'/portfolio?category=Maternity'},
 {name:'Events',image:'/studio/event.jpg',href:'/portfolio?category=Events'},
];

async function main(){
 const {studioSql}=await import('../lib/neon');
 const sql=studioSql();
 const products=await sql`select data->>'category' as cat,min(image) as image,count(*)::int as n from studio_catalog where kind='product' and published group by 1 order by n desc,1`;
 const giftMap=new Map<string,{image:string;count:number}>();
 for(const row of products){
  const cat=String(row.cat||'').trim();
  if(!cat)continue;
  if(!giftMap.has(cat))giftMap.set(cat,{image:String(row.image||'/studio/hamper.jpg'),count:Number(row.n)});
 }
 const giftNames=[...giftOrder.filter(name=>giftMap.has(name)),...[...giftMap.keys()].filter(name=>!giftOrder.includes(name))];
 const all=[
  ...giftNames.map(name=>({name,image:giftMap.get(name)!.image,href:'/gifts?category='+encodeURIComponent(name)})),
  ...eventCategories,
 ];
 const keep=new Set(all.map(item=>'category-'+item.name.toLowerCase().replace(/[^a-z0-9]+/g,'-')));
 const existing=await sql`select id from studio_catalog where kind='category'`;
 for(const row of existing){
  if(!keep.has(String(row.id)))await sql`delete from studio_catalog where id=${String(row.id)} and kind='category'`;
 }
 for(const [position,item] of all.entries()){
  const slug='category-'+item.name.toLowerCase().replace(/[^a-z0-9]+/g,'-');
  const data={enabled:true,href:item.href,reference:true};
  await sql`
   INSERT INTO studio_catalog (id,kind,slug,title,description,image,price,position,published,data)
   VALUES (${slug},'category',${slug},${item.name},'',${item.image},null,${position},true,${JSON.stringify(data)}::jsonb)
   ON CONFLICT (id) DO UPDATE SET title=EXCLUDED.title,image=EXCLUDED.image,position=EXCLUDED.position,published=true,data=EXCLUDED.data
  `;
 }
 const portfolios=await sql`select id,title from studio_catalog where kind='portfolio' and published`;
 for(const row of portfolios){
  await sql`update studio_catalog set data = data || ${JSON.stringify({category:String(row.title)})}::jsonb where id=${String(row.id)}`;
 }
 console.log(`Categories seeded: ${giftNames.length} gifts + ${eventCategories.length} events = ${all.length}`);
}
main().catch(error=>{console.error(error);process.exitCode=1});
