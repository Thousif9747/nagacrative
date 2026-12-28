import {readFileSync} from 'node:fs';

if(!process.env.PG_CONNECTION_STRING){
 const match=readFileSync('.env.local','utf8').match(/^PG_CONNECTION_STRING=(.+)$/m);
 if(match?.[1])process.env.PG_CONNECTION_STRING=match[1].trim();
}

const homeCategories=[
 {name:'Birthday Events',image:'/studio/birthday-decor/birthday-06.jpg',href:'/#birthday-celebration'},
 {name:'Wedding',image:'/studio/wedding.jpg',href:'/portfolio?category=Wedding'},
 {name:'Pre-Wedding Shoot',image:'/studio/prewedding.jpg',href:'/portfolio?category=Pre-Wedding'},
 {name:'Engagement',image:'/studio/engagement.jpg',href:'/portfolio?category=Engagement'},
 {name:'Baby Shoot',image:'/studio/baby.jpg',href:'/portfolio?category=Baby Shoot'},
 {name:'Maternity',image:'/studio/maternity.jpg',href:'/portfolio?category=Maternity'},
 {name:'Events',image:'/studio/event.jpg',href:'/portfolio?category=Events'},
 {name:'Personalised Gifts',image:'/studio/hamper.jpg',href:'/gifts'},
];

async function main(){
 const {studioSql}=await import('../lib/neon');
 const sql=studioSql();
 // Remove the earlier product-based category rows that are no longer part of the homepage rail.
 const existing=await sql`select id from studio_catalog where kind='category'`;
 const keep=new Set(homeCategories.map(item=>'category-'+item.name.toLowerCase().replace(/[^a-z0-9]+/g,'-')));
 for(const row of existing){
  if(!keep.has(String(row.id)))await sql`delete from studio_catalog where id=${String(row.id)} and kind='category'`;
 }
 for(const [position,item] of homeCategories.entries()){
  const slug='category-'+item.name.toLowerCase().replace(/[^a-z0-9]+/g,'-');
  const data={enabled:true,href:item.href,reference:true};
  await sql`
   INSERT INTO studio_catalog (id,kind,slug,title,description,image,price,position,published,data)
   VALUES (${slug},'category',${slug},${item.name},'',${item.image},null,${position},true,${JSON.stringify(data)}::jsonb)
   ON CONFLICT (id) DO UPDATE SET title=EXCLUDED.title,image=EXCLUDED.image,position=EXCLUDED.position,published=true,data=EXCLUDED.data
  `;
 }
 // Make portfolio categories filterable via /portfolio?category=...
 const portfolios=await sql`select id,title,data from studio_catalog where kind='portfolio' and published`;
 for(const row of portfolios){
  await sql`update studio_catalog set data = data || ${JSON.stringify({category:String(row.title)})}::jsonb where id=${String(row.id)}`;
 }
 console.log(`Home categories seeded: ${homeCategories.length}; portfolio categories tagged: ${portfolios.length}`);
}
main().catch(error=>{console.error(error);process.exitCode=1});
