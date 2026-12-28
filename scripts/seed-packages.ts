import {readFileSync} from 'node:fs';

if(!process.env.PG_CONNECTION_STRING){
 const match=readFileSync('.env.local','utf8').match(/^PG_CONNECTION_STRING=(.+)$/m);
 if(match?.[1])process.env.PG_CONNECTION_STRING=match[1].trim();
}

const packages=[
 {
  id:'package-birthday-essential',slug:'birthday-celebration-essential',position:0,
  title:'Birthday Celebration – Essential',price:2000000,image:'/studio/birthday.jpg',
  description:'Complete birthday decoration, photoshoot, video editing and 25 seat albums.',
  data:{features:['Birthday decoration','12x18 photo frame free','1 video editing free','Full photoshoot','25 seat albums'],category:'Birthday packages',sku:'NCK-BDAY-20K',reference:true},
 },
 {
  id:'package-birthday-grand',slug:'birthday-celebration-grand',position:1,
  title:'Birthday Celebration – Grand',price:3500000,image:'/studio/event.jpg',
  description:'Premium birthday decoration, bigger photo frame, full photoshoot and 45 seat album.',
  data:{features:['Birthday decoration','16x24 photo frame free','1 video editing free','Full photoshoot','45 seat album'],category:'Birthday packages',sku:'NCK-BDAY-35K',reference:true},
 },
];

async function main(){
 const {studioSql}=await import('../lib/neon');
 const sql=studioSql();
 for(const pkg of packages){
  await sql`
   INSERT INTO studio_catalog (id,kind,slug,title,description,image,price,position,published,data)
   VALUES (${pkg.id},'package',${pkg.slug},${pkg.title},${pkg.description},${pkg.image},${pkg.price},${pkg.position},true,${JSON.stringify(pkg.data)}::jsonb)
   ON CONFLICT (id) DO NOTHING
  `;
 }
 console.log('Birthday packages seeded');
}
main().catch(error=>{console.error(error);process.exitCode=1});
