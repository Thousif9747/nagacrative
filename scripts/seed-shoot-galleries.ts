import {readFileSync} from 'node:fs';
import {readdirSync} from 'node:fs';

if(!process.env.PG_CONNECTION_STRING){
 const match=readFileSync('.env.local','utf8').match(/^PG_CONNECTION_STRING=(.+)$/m);
 if(match?.[1])process.env.PG_CONNECTION_STRING=match[1].trim();
}

const galleries:Record<string,string[]>={
 'Baby Shoot':readdirSync('public/studio/shoots/baby').sort().map(f=>'/studio/shoots/baby/'+f),
 'Pre-Wedding':readdirSync('public/studio/shoots/pre-wedding').sort().map(f=>'/studio/shoots/pre-wedding/'+f),
 'Wedding':readdirSync('public/studio/shoots/wedding').sort().map(f=>'/studio/shoots/wedding/'+f),
};

const homeCategories=[
 {name:'Gifts',image:'/studio/hamper.jpg',href:'/gifts'},
 {name:'Birthday Events',image:'/studio/birthday-decor/birthday-06.jpg',href:'/#birthday-celebration'},
 {name:'Wedding',image:galleries['Wedding'][0],href:'/portfolio?category=Wedding'},
 {name:'Pre-Wedding Shoot',image:galleries['Pre-Wedding'][0],href:'/portfolio?category=Pre-Wedding'},
 {name:'Engagement',image:'/studio/engagement.jpg',href:'/portfolio?category=Engagement'},
 {name:'Baby Shoot',image:galleries['Baby Shoot'][0],href:'/portfolio?category=Baby Shoot'},
 {name:'Maternity',image:'/studio/maternity.jpg',href:'/portfolio?category=Maternity'},
 {name:'Events',image:'/studio/event.jpg',href:'/portfolio?category=Events'},
];

async function main(){
 const {studioSql}=await import('../lib/neon');
 const sql=studioSql();
 // Attach the real shoot photos to matching portfolio & photography entries
 const entries=await sql`select id,title,kind,data from studio_catalog where kind in ('portfolio','photo') and published`;
 let attached=0;
 for(const row of entries){
  const gallery=galleries[String(row.title)];
  if(!gallery?.length)continue;
  await sql`update studio_catalog set image=${gallery[0]}, data = data || ${JSON.stringify({category:String(row.title),gallery})}::jsonb where id=${String(row.id)}`;
  attached++;
 }
 // Replace product subcategories with one Gifts category + shoot/event categories
 const keep=new Set(homeCategories.map(item=>'category-'+item.name.toLowerCase().replace(/[^a-z0-9]+/g,'-')));
 const existing=await sql`select id from studio_catalog where kind='category'`;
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
 console.log(`Attached galleries to ${attached} entries; home categories: ${homeCategories.length}`);
}
main().catch(error=>{console.error(error);process.exitCode=1});
