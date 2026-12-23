import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);require('tsx/cjs');
const {loadReferenceEntries}=require('../lib/reference-catalogue.ts');
const {defaultPersonalisation}=require('../lib/chethu-personalisation.ts');
const {readPersonalisation}=require('../lib/personalisation.ts');

test('every local Chethu product has a valid product-photo mockup and printable area',async()=>{
 const rows=await loadReferenceEntries();
 assert.equal(rows.length,68);
 for(const row of rows){
  assert.equal(typeof row.data.personalisation,'object',row.id+' missing personalisation');
  assert.ok(readPersonalisation(row.data.personalisation),row.id+' invalid config');
  const view=row.data.personalisation.views[0];
  assert.equal(view.mockup,row.image,row.id+' mockup must be the product photo');
  assert.ok(view.mockup.startsWith('/product-photos/chethu'),row.id+' mockup not local');
  assert.ok(view.area.x+view.area.width<=100.01&&view.area.y+view.area.height<=100.01,row.id+' print area out of bounds');
  assert.equal(view.dpi,300);
 }
 const mug=rows.find(r=>r.data.layout==='mug');
 assert.equal(mug?.data.personalisation?.views?.[0]?.printWidth,8);
 assert.equal(mug?.data.personalisation?.views?.[0]?.printHeight,3.8);
 assert.equal(mug?.data.personalisation?.maxPhotos,1);
 assert.equal(defaultPersonalisation('', 'mug'),undefined);
});
