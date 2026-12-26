import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);require('tsx/cjs');
const {applyPrintDrag}=require('../lib/print-area-math.ts');
const base={x:25,y:25,width:50,height:50,shape:'rectangle',rotation:0};
const within=a=>a.x>=0&&a.y>=0&&a.width>=1&&a.height>=1&&a.x+a.width<=100.01&&a.y+a.height<=100.01;

test('print area move clamps to canvas and snaps to centre',()=>{
 const move=applyPrintDrag(base,'move',1,1);
 assert.deepEqual(move.snap,{x:true,y:true});
 assert.deepEqual([move.area.x,move.area.y],[25,25]);
 assert.equal(within(applyPrintDrag(base,'move',200,200).area),true);
 assert.equal(within(applyPrintDrag(base,'move',-200,-200).area),true);
});

test('all 8 resize handles stay within bounds and support aspect lock',()=>{
 for(const h of ['nw','n','ne','e','se','s','sw','w']){
  for(const [dx,dy] of [[30,-30],[-30,30],[200,200],[-200,-200]]){
   const r=applyPrintDrag(base,h,dx,dy,{ratio:2,lockAspect:true});
   assert.equal(within(r.area),true,h+' '+dx+','+dy);
   assert.ok(Math.abs(r.area.width/r.area.height-2)<0.35,h+' aspect '+JSON.stringify(r.area));
  }
 }
 const east=applyPrintDrag(base,'e',10,0);
 assert.equal(east.area.width,60);assert.equal(east.area.x,25);
 const west=applyPrintDrag(base,'w',10,0);
 assert.equal(west.area.x,35);assert.equal(west.area.width,40);
});
