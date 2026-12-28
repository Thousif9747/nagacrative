import {readFileSync} from 'node:fs';

if(!process.env.PG_CONNECTION_STRING){
 const match=readFileSync('.env.local','utf8').match(/^PG_CONNECTION_STRING=(.+)$/m);
 if(match?.[1])process.env.PG_CONNECTION_STRING=match[1].trim();
}

const data={
 packages:[
  {name:'Birthday Celebration – Essential',price:2000000,badge:'Most loved',includes:['Birthday decoration','12x18 photo frame free','1 video editing free','Full photoshoot','25 seat albums']},
  {name:'Birthday Celebration – Grand',price:3500000,badge:'Premium celebration',includes:['Birthday decoration','16x24 photo frame free','1 video editing free','Full photoshoot','45 seat album']},
 ],
 gallery:['/studio/birthday.jpg','/studio/event.jpg','/studio/cake.jpg','/studio/child.jpg','/studio/event-banner.jpg','/studio/engagement.jpg'],
 alt:'Birthday decoration and celebration setup',
 href:'/photography',
};

async function main(){
 const {studioSql}=await import('../lib/neon');
 const sql=studioSql();
 await sql`
  INSERT INTO studio_catalog (id,kind,slug,title,description,image,price,position,published,data)
  VALUES ('birthday-celebration','birthday','birthday-celebration','Birthday Celebration Packages','Beautiful balloon décor, a full photoshoot, albums and keepsakes — everything for their big day in one celebration.','/studio/birthday.jpg',null,0,true,${JSON.stringify(data)}::jsonb)
  ON CONFLICT (id) DO NOTHING
 `;
 console.log('Birthday celebration record ready');
}
main().catch(error=>{console.error(error);process.exitCode=1});
