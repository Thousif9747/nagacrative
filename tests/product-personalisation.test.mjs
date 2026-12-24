import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readdirSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
const require=createRequire(import.meta.url);
require('tsx/cjs');
const {productPersonalisation}=require('../lib/product-personalisation.ts');
const {mugPreviewView}=require('../lib/mug-preview.ts');
const {productPhotoRegions}=require('../lib/product-photo-regions.ts');
const {readPersonalisation}=require('../lib/personalisation.ts');
const {productPlacement}=require('../lib/product-placements.ts');
const {defaultPersonalisation}=require('../lib/chethu-personalisation.ts');
const {layoutForCategory}=require('../lib/design-draft.ts');
const {chethuCategory}=require('../lib/reference-catalogue.ts');

test('dual photo frame gets two distinct photo positions and preserves its frame overlay',()=>{
 const image='/product-photos/chethu/personalized-gifts/customized-dual-photo-frame-folding-book-style.png';
 const view={id:'front',label:'Front',variant:'',mockup:image,overlay:'',mask:'',area:{x:10,y:10,width:80,height:80,shape:'rectangle',rotation:0},printWidth:8,printHeight:6,dpi:300};
 const config={version:1,views:[view],photoEnabled:true,textEnabled:true,maxPhotos:1,maxTextLayers:3,maxTextLength:120,minimumImageWidth:600,charge:0,templates:[]};
 const result=productPersonalisation('Customized Dual Photo Frame – Folding Book Style',image,'frame',config);
 assert.equal(result.layout,'collage');
 assert.equal(result.config.maxPhotos,2);
 assert.equal(result.config.views[0].mockup,image);
});

test('regular product keeps its configured print area',()=>{
 const config={views:[{area:{x:20,y:20,width:60,height:60}}],maxPhotos:1};
 const result=productPersonalisation('Single Photo Frame','/frame.png','frame',config);
 assert.equal(result.layout,'frame');
 assert.equal(result.config,config);
});

test('three and four photo products expose each opening separately',()=>{
 assert.equal(productPhotoRegions('nck-personalized-gifts-personalized-red-love-three-photo-frame').length,3);
 assert.equal(productPhotoRegions('nck-personalized-gifts-personalized-mdf-best-couple-four-photo-tabletop-frame').length,4);
});

test('12-photo clock retains twelve positions through validation',()=>{
 const image='/product-photos/chethu/personalized-gifts/personalized-acrylic-photo-wall-clock-12-photos.png';
 const config={version:1,views:[{id:'front',label:'Front',variant:'',mockup:image,overlay:'',mask:'',area:{x:10,y:10,width:80,height:80,shape:'rectangle',rotation:0},printWidth:8,printHeight:8,dpi:300}],photoEnabled:true,textEnabled:true,maxPhotos:1,maxTextLayers:3,maxTextLength:120,minimumImageWidth:600,charge:0,templates:[]};
 const result=productPersonalisation('Personalized Acrylic Photo Wall Clock – 12 Photo Floral Design',image,'frame',config);
 assert.equal(result.config.maxPhotos,12);
 assert.equal(productPhotoRegions('nck-personalized-gifts-personalized-acrylic-photo-wall-clock-12-photos').length,12);
 assert.equal(readPersonalisation(result.config)?.maxPhotos,12);
});

test('imported mug preview uses blank mug without overwriting print dimensions',()=>{
 const view={mockup:'/product-photos/chethu-mugs/birthday-photo-mug.png',area:{x:10,y:12,width:60,height:76,shape:'rounded',rotation:0},printWidth:8,printHeight:3.8};
 const result=mugPreviewView(view,'mug');
 assert.equal(result.mockup,'/studio/ceramic-photo-mug.jpg');
 assert.equal(result.printWidth,8);
 assert.equal(result.area.x,28);
 assert.equal(result.area.shape,'rectangle');
 assert.equal(productPersonalisation('Birthday Photo Mug',view.mockup,'mug',{maxPhotos:1,views:[view]}).config.maxPhotos,1);
 assert.equal(view.mockup,'/product-photos/chethu-mugs/birthday-photo-mug.png');
});

test('photo positions follow the visible product surface',()=>{
 assert.deepEqual(productPlacement('Personalized Photo Square Fur Pillow','frame'),{x:33,y:25,width:45,height:46,shape:'rectangle',rotation:0});
 assert.deepEqual(productPlacement('ViVO Customized Mobile Back Cover','frame'),{x:50,y:30,width:30,height:60,shape:'rounded',rotation:0});
 assert.deepEqual(productPlacement('Personalized Gold-Rim Circle Photo Frame','frame'),{x:14,y:10,width:72,height:72,shape:'ellipse',rotation:0});
 const image='/product-photos/chethu/engraving-gifts/personalized-black-and-gold-pen.png';
 const config={version:1,views:[{id:'front',label:'Front',variant:'',mockup:image,overlay:'',mask:'',area:{x:18,y:18,width:64,height:64,shape:'rectangle',rotation:0},printWidth:8,printHeight:6,dpi:300}],photoEnabled:true,textEnabled:true,maxPhotos:1,maxTextLayers:3,maxTextLength:120,minimumImageWidth:600,charge:0,templates:[]};
 const pen=productPersonalisation('Personalized Black and Gold Pen',image,'frame',config);
 assert.equal(pen.layout,'text');
 assert.equal(pen.config.photoEnabled,false);
 assert.equal(pen.config.views[0].area.y,45);
 const custom={...config,views:[{...config.views[0],area:{x:4,y:5,width:20,height:20,shape:'rectangle',rotation:0}}]};
 assert.equal(productPersonalisation('Personalized Black and Gold Pen',image,'frame',custom).config,custom);
});

test('each imported product receives a valid product-specific placement',()=>{
 let checked=0;
 for(const file of readdirSync(join(process.cwd(),'docs')).filter(file=>/^chethu-.*\.json$/.test(file))){
  const products=JSON.parse(readFileSync(join(process.cwd(),'docs',file),'utf8'));
  for(const product of products){
   const layout=product.layout||layoutForCategory(chethuCategory(file,product.category));
   const image='/product-photos/'+product.slug+'.png';
   const config=defaultPersonalisation(image,layout);
   const result=productPersonalisation(product.name,image,layout,config);
   assert.ok(result.config,product.name);
   assert.ok(readPersonalisation(result.config),product.name);
   if(layout!=='mug'&&!productPhotoRegions(product.slug)){
    const print=result.config.views[0].area;
    assert.ok(print.x+print.width<=100&&print.y+print.height<=100,product.name);
    assert.ok(productPlacement(product.name,layout),product.name);
   }
   checked++;
  }
 }
 assert.ok(checked>=68);
});
