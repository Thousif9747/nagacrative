import {loadReferenceEntries} from '../lib/reference-catalogue';
import {writeFileSync} from 'node:fs';

const esc=(value:unknown)=>"'"+String(value).replaceAll("'","''")+"'";
(async()=>{
 const rows=await loadReferenceEntries();
 const lines=['-- Additive update: attach product-photo personalisation config to Chethu rows','BEGIN;'];
 for(const row of rows){
  lines.push(`UPDATE studio_catalog SET data = data || jsonb_build_object('personalisation', ${esc(JSON.stringify(row.data.personalisation))}::jsonb, 'photoRequired', ${row.data.photoRequired?'true':'false'}) WHERE id = ${esc(row.id)} AND kind = 'product';`);
 }
 lines.push('COMMIT;');
 writeFileSync('patch-chethu-personalisation.sql',lines.join('\n'));
 console.log(`Prepared personalisation patch for ${rows.length} products`);
})();
