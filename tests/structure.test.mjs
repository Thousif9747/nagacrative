import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
test('PWA manifest references shipped icons',()=>{
 const manifest=JSON.parse(read('public/manifest.webmanifest'));
 assert.equal(manifest.display,'standalone');
 for(const icon of manifest.icons)assert.ok(existsSync(new URL('../public'+icon.src,import.meta.url)));
});
test('all generated catalogue photographs are shipped',()=>{
 for(const name of ['hero','camera','mug','design','drone','birthday','cake','mirror','cushion','wedding','prewedding','child','baby'])assert.ok(existsSync(new URL('../public/studio/'+name+'.jpg',import.meta.url)));
});
test('every design service has a distinct, shipped artwork image',()=>{
 const catalog=read('lib/catalog.ts');
 const section=catalog.split("item('design','design-'+i")[0].split('\n').at(-1);
 const names=[...section.matchAll(/\['[^']+','([a-z-]+)'\]/g)].map(match=>match[1]);
 assert.equal(names.length,6);
 assert.equal(new Set(names).size,names.length);
 for(const name of names)assert.ok(existsSync(new URL('../public/studio/'+name+'.jpg',import.meta.url)),name);
});
test('database migration declares storage isolation and rental range constraint',()=>{
 const sql=read('supabase/migrations/202611250001_core.sql');
 assert.match(sql,/'customer-files','customer-files',false/);
 assert.match(sql,/exclude using gist\(asset_id with =,period with &&\)/);
 assert.match(sql,/select \* into product .*for update/);
});
