import {readFileSync} from 'node:fs';
import {loadReferenceEntries} from '../lib/reference-catalogue';

if(!process.env.PG_CONNECTION_STRING){
 const match=readFileSync('.env.local','utf8').match(/^PG_CONNECTION_STRING=(.+)$/m);
 if(match?.[1])process.env.PG_CONNECTION_STRING=match[1].trim();
}
async function main(){
 const {studioSql}=await import('../lib/neon');
 const sql=studioSql();
 const entries=await loadReferenceEntries();
 let inserted=0,updated=0;
 for(const entry of entries){
  const rows=await sql`
   INSERT INTO studio_catalog (id,kind,slug,title,description,image,price,position,published,data)
   VALUES (${entry.id},${entry.kind},${entry.slug},${entry.title},${entry.description},${entry.image},${entry.price},${entry.position},${entry.published},${JSON.stringify(entry.data)}::jsonb)
   ON CONFLICT (id) DO UPDATE SET
    title=EXCLUDED.title,
    description=EXCLUDED.description,
    image=EXCLUDED.image,
    price=EXCLUDED.price,
    data=EXCLUDED.data || (studio_catalog.data - 'alt' - 'gallery' - 'categories' - 'originalPrice'),
    updated_at=now()
   RETURNING (xmax = 0) AS inserted
  `;
  if(rows[0]?.inserted)inserted++;else updated++;
 }
 console.log(`Catalogue synced: ${inserted} inserted, ${updated} updated (${entries.length} total)`);
}
main().catch(error=>{console.error(error);process.exitCode=1});
