import {readPersonalisation} from './personalisation';
import type {PersonalisationConfig,PrintView} from './personalisation';
import type {Layout} from './design-draft';

type PrintSpec={printWidth:number;printHeight:number;area:PrintView['area'];maxPhotos:number};
const specs:Record<Layout,PrintSpec>={
 mug:{printWidth:8,printHeight:3.8,area:{x:18,y:22,width:64,height:56,shape:'rectangle',rotation:0},maxPhotos:1},
 frame:{printWidth:8,printHeight:6,area:{x:18,y:18,width:64,height:64,shape:'rectangle',rotation:0},maxPhotos:1},
 collage:{printWidth:8,printHeight:8,area:{x:12,y:12,width:76,height:76,shape:'rectangle',rotation:0},maxPhotos:3},
 round:{printWidth:5,printHeight:5,area:{x:18,y:18,width:64,height:64,shape:'ellipse',rotation:0},maxPhotos:1},
 tee:{printWidth:8,printHeight:10,area:{x:25,y:18,width:50,height:46,shape:'rectangle',rotation:0},maxPhotos:1},
 cushion:{printWidth:8,printHeight:8,area:{x:20,y:20,width:60,height:60,shape:'ellipse',rotation:0},maxPhotos:1},
 phone:{printWidth:3,printHeight:5.5,area:{x:18,y:14,width:64,height:72,shape:'rounded',rotation:0},maxPhotos:1},
 keyring:{printWidth:2.5,printHeight:2.5,area:{x:20,y:20,width:60,height:60,shape:'ellipse',rotation:0},maxPhotos:1},
 acrylic:{printWidth:4,printHeight:6,area:{x:18,y:16,width:64,height:68,shape:'rectangle',rotation:0},maxPhotos:1},
 bottle:{printWidth:7,printHeight:2.8,area:{x:18,y:28,width:64,height:44,shape:'rounded',rotation:0},maxPhotos:1},
 canvas:{printWidth:10,printHeight:7.5,area:{x:10,y:10,width:80,height:80,shape:'rectangle',rotation:0},maxPhotos:1},
 text:{printWidth:6,printHeight:2,area:{x:10,y:25,width:80,height:50,shape:'rectangle',rotation:0},maxPhotos:0},
};

export function defaultPersonalisation(image:string,layout:Layout,mockupLabel='Front'):PersonalisationConfig|undefined{
 if(!image)return undefined;
 const spec=specs[layout]||specs.frame;
 const config={
  version:1 as const,
  views:[{id:'view-1',label:mockupLabel,variant:'',mockup:image,overlay:'',mask:'',area:spec.area,printWidth:spec.printWidth,printHeight:spec.printHeight,dpi:300}],
  photoEnabled:spec.maxPhotos>0,
  textEnabled:true,
  maxPhotos:spec.maxPhotos,
  maxTextLayers:3,
  maxTextLength:120,
  minimumImageWidth:Math.round(Math.min(spec.printWidth,spec.printHeight)*150),
  charge:0,
  templates:[
   {id:'love',label:'With love',message:'With love',color:'#171717'},
   {id:'birthday',label:'Happy Birthday',message:'Happy Birthday',color:'#0d1e38'},
   {id:'forever',label:'Forever yours',message:'Forever yours',color:'#171717'},
  ],
 };
 return readPersonalisation(config);
}
export function layoutSpec(layout:Layout){return specs[layout]||specs.frame;}
