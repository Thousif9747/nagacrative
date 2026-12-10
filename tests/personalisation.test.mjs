import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
const require=createRequire(import.meta.url);require('tsx/cjs');
const {personalisationSchema,newPrintView}=require('../lib/personalisation.ts');
const {validateDesignForProduct}=require('../lib/design-snapshot.ts');
const {pngDpi}=require('../lib/artwork.ts');
const config={version:1,views:[{...newPrintView(),mockup:'/studio/blank.png'}],photoEnabled:true,textEnabled:true,maxPhotos:1,maxTextLayers:2,maxTextLength:100,minimumImageWidth:1200,charge:15000,templates:[]};
test('print configuration rejects out-of-bounds, unsafe URLs and oversized artwork',()=>{
 assert.equal(personalisationSchema.safeParse(config).success,true);
 assert.equal(personalisationSchema.safeParse({...config,views:[{...config.views[0],area:{...config.views[0].area,x:80,width:50}}]}).success,false);
 assert.equal(personalisationSchema.safeParse({...config,views:[{...config.views[0],mockup:'javascript:alert(1)'}]}).success,false);
 assert.equal(personalisationSchema.safeParse({...config,views:[{...config.views[0],printWidth:60,printHeight:60,dpi:600}]}).success,false);
});
test('product validation enforces layers, views, variants and required outputs',()=>{
 const product={data:{customisable:true,photoRequired:true,variants:['White'],personalisation:config}};
 const snapshot={version:2,layout:'mug',variant:'White',slots:[{assetId:'11111111-1111-4111-8111-111111111111',viewId:'view-1',x:0,y:0,zoom:1,rotation:23,width:2400,height:1600}],textLayers:[],personalisation:{...config,charge:1},outputs:[{viewId:'view-1',preview:'22222222-2222-4222-8222-222222222222',print:'33333333-3333-4333-8333-333333333333'}]};
 assert.equal(validateDesignForProduct(snapshot,product,true).personalisation.charge,15000);
 assert.throws(()=>validateDesignForProduct({...snapshot,variant:'Black'},product,true));
 assert.throws(()=>validateDesignForProduct({...snapshot,slots:[]},product,true));
 assert.throws(()=>validateDesignForProduct({...snapshot,outputs:[]},product,true));
});
test('PNG export writes actual DPI metadata',async()=>{
 const source=new Uint8Array(45);source.set([137,80,78,71,13,10,26,10]);
 const result=new Uint8Array(await (await pngDpi(new Blob([source]),300)).arrayBuffer());
 assert.equal(Buffer.from(result.subarray(37,41)).toString(),'pHYs');
 assert.equal(new DataView(result.buffer).getUint32(41),11811);
 assert.equal(result[49],1);
});
test('Neon pickup order validates ownership, prices, snapshots and idempotency atomically',async()=>{
 const db=new PGlite();try{
 await db.exec(await readFile(new URL('../db/001_studio.sql',import.meta.url),'utf8'));
 await db.exec(await readFile(new URL('../db/002_customer_designs.sql',import.meta.url),'utf8'));
 await db.query("insert into studio_catalog(id,kind,slug,title,price,published,data) values('mug','product','mug','Photo mug',29900,true,$1::jsonb)",[JSON.stringify({customisable:true,photoRequired:true,variants:['White'],stock:5,personalisation:config})]);
 const designId='11111111-1111-4111-8111-111111111111';
 const snapshot={version:2,variant:'White',personalisation:config,slots:[{assetId:'asset'}],outputs:[{viewId:'view-1',preview:'preview',print:'print'}]};
 await db.query('insert into studio_saved_designs(id,owner_scope,product_id,name,snapshot) values($1,$2,$3,$4,$5::jsonb)',[designId,'neon:alice','mug','Gift',JSON.stringify(snapshot)]);
 const lines=JSON.stringify([{id:'mug',quantity:2,variant:'White',designId,price:1}]);
 const key='22222222-2222-4222-8222-222222222222';
 const place=()=>db.query('select studio_place_pickup_order($1,$2,$3::jsonb,$4::uuid) as id',['neon:alice','alice@example.invalid',lines,key]);
 const first=(await place()).rows[0].id;assert.equal((await place()).rows[0].id,first);
 assert.equal(Number((await db.query('select amount from studio_orders')).rows[0].amount),89800);
 assert.equal((await db.query("select data->>'stock' as stock from studio_catalog where id='mug'")).rows[0].stock,'3');
 await assert.rejects(()=>db.query('select studio_place_pickup_order($1,$2,$3::jsonb,$4::uuid)',['neon:bob','bob@example.invalid',lines,'33333333-3333-4333-8333-333333333333']));
 await assert.rejects(()=>db.query('select studio_place_pickup_order($1,$2,$3::jsonb,$4::uuid)',['guest:alice','',lines,'44444444-4444-4444-8444-444444444444']));
 await db.query("update studio_catalog set price=50000 where id='mug'");
 assert.equal(Number((await db.query('select base_price from studio_order_items')).rows[0].base_price),29900);
 assert.equal((await db.query('select count(*)::int as total from studio_orders')).rows[0].total,1);
 }finally{await db.close();}
});
