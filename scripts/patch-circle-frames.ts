import {readFileSync} from 'node:fs';

if(!process.env.PG_CONNECTION_STRING){
 const match=readFileSync('.env.local','utf8').match(/^PG_CONNECTION_STRING=(.+)$/m);
 if(match?.[1])process.env.PG_CONNECTION_STRING=match[1].trim();
}

async function main(){
 const {studioSql}=await import('../lib/neon');
 const sql=studioSql();
 // Exact inner circle of the 12-inch gold-rim circle frame photograph (rim spans ~10%..90%).
 const rows=await sql`
  update studio_catalog
  set data = jsonb_set(data,'{personalisation,views,0,area}',
   '{"x":10.5,"y":10.5,"width":79,"height":79,"shape":"ellipse","rotation":0}'::jsonb)
   || jsonb_build_object('layout','round')
  where id='nck-personalized-gifts-personalized-gold-rim-circle-photo-frame'
  returning id,title
 `;
 console.log('Adjusted circle frames:',rows);
}
main().catch(error=>{console.error(error);process.exitCode=1});
