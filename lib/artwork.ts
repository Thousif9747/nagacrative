import type {Draft,Slot} from './design-draft';
import {photoFilterCss} from './design-draft';
import {heartCanvasPath} from './print-shape';
import {fonts} from './personalisation';
import type {TextLayer,PrintView} from './personalisation';
import {mugPreviewView} from './mug-preview';
import {productPhotoRegions} from './product-photo-regions';
export function draftTextLayers(draft:Draft):TextLayer[]{return draft.textLayers??(draft.message?[{id:'legacy-message',text:draft.message,fontFamily:draft.fontFamily||fonts[0],fontSize:draft.fontSize||36,color:draft.textColor||'#171717',align:draft.textAlign||'center',weight:600,x:draft.textX||0,y:draft.textY||0,rotation:draft.textRotation||0}]:[]);}
export function viewSlots(draft:Draft,viewId?:string){return draft.slots.map((slot,index)=>({slot,index})).filter(({slot})=>!slot.viewId||!viewId||slot.viewId===viewId);}
function wrap(context:CanvasRenderingContext2D,text:string,maxWidth:number){const result:string[]=[];for(const paragraph of text.split('\n')){let line='';for(const word of paragraph.split(/\s+/)){const test=line?line+' '+word:word;if(context.measureText(test).width>maxWidth&&line){result.push(line);line=word;}else line=test;}result.push(line);}return result.slice(0,12);}
function roundClip(context:CanvasRenderingContext2D,width:number,height:number,shape:PrintView['area']['shape']){context.beginPath();if(shape==='heart')context.clip(heartCanvasPath(width,height));else{if(shape==='ellipse')context.ellipse(width/2,height/2,width/2,height/2,0,0,Math.PI*2);else if(shape==='rounded')context.roundRect(0,0,width,height,Math.min(width,height)*.12);else context.rect(0,0,width,height);context.clip();}}
async function imageBitmap(src:string|Blob){return typeof src==='string'?createImageBitmap(await fetch(src,{credentials:'same-origin'}).then(r=>{if(!r.ok)throw Error('An image could not be loaded.');return r.blob();})):createImageBitmap(src);}
export async function renderFlatArtwork(draft:Draft,view:PrintView):Promise<HTMLCanvasElement>{
 const canvas=document.createElement('canvas');canvas.width=Math.round(view.printWidth*view.dpi);canvas.height=Math.round(view.printHeight*view.dpi);
 const context=canvas.getContext('2d');if(!context)throw Error('Canvas is not available.');const {width,height}=canvas;
 const photos=viewSlots(draft,view.id);const columns=draft.layout==='collage'?(photos.length<=3?Math.max(1,photos.length):Math.ceil(Math.sqrt(photos.length))):1;const rows=Math.ceil(photos.length/columns);
 for(let i=0;i<photos.length;i++){const {slot}=photos[i];if(!slot.file)continue;const bitmap=await imageBitmap(slot.file);const cellW=width/columns,cellH=height/Math.max(1,rows);
  context.save();context.beginPath();context.rect((i%columns)*cellW,Math.floor(i/columns)*cellH,cellW,cellH);context.clip();
  const scale=(slot.fit==='contain'?Math.min(cellW/bitmap.width,cellH/bitmap.height):Math.max(cellW/bitmap.width,cellH/bitmap.height))*slot.zoom;
  context.translate((i%columns)*cellW+cellW/2+slot.x*cellW/100,Math.floor(i/columns)*cellH+cellH/2+slot.y*cellH/100);
  context.scale(slot.flip?-1:1,1);context.rotate(slot.rotation*Math.PI/180);
  context.filter=photoFilterCss(slot.filters);
  context.drawImage(bitmap,-bitmap.width*scale/2,-bitmap.height*scale/2,bitmap.width*scale,bitmap.height*scale);context.restore();bitmap.close();
 }
 for(const layer of draftTextLayers(draft).filter(l=>!l.viewId||l.viewId===view.id)){
  const fontSize=layer.fontSize*width/600;context.save();context.font=layer.weight+' '+fontSize+'px '+layer.fontFamily;context.fillStyle=layer.color;context.textAlign=layer.align;context.textBaseline='middle';const lines=wrap(context,layer.text,width*.9);context.translate(width*(.5+layer.x/100),height*(.5+layer.y/100));context.rotate(layer.rotation*Math.PI/180);lines.forEach((line,i)=>context.fillText(line,0,(i-(lines.length-1)/2)*fontSize*1.22));context.restore();
 }
 if(view.mask){const mask=await imageBitmap(view.mask);context.save();context.globalCompositeOperation='destination-in';context.drawImage(mask,0,0,width,height);context.restore();mask.close();}
 return canvas;
}
export async function renderProductPreview(draft:Draft,view:PrintView){
 view=mugPreviewView(view,draft.layout);
 const base=await imageBitmap(view.mockup),canvas=document.createElement('canvas');const scale=Math.min(1,1800/base.width);canvas.width=Math.round(base.width*scale);canvas.height=Math.round(base.height*scale);const context=canvas.getContext('2d');if(!context)throw Error('Canvas is not available.');context.fillStyle='#ffffff';context.fillRect(0,0,canvas.width,canvas.height);context.drawImage(base,0,0,canvas.width,canvas.height);base.close();
 const regions=productPhotoRegions(draft.productSlug);
 if(regions){for(let i=0;i<regions.length;i++){const slot=draft.slots[i];if(!slot?.file)continue;const region=regions[i],bitmap=await imageBitmap(slot.file),x=canvas.width*region.x/100,y=canvas.height*region.y/100,w=canvas.width*region.width/100,h=canvas.height*region.height/100;context.save();context.beginPath();if(region.round)context.ellipse(x+w/2,y+h/2,w/2,h/2,0,0,Math.PI*2);else context.rect(x,y,w,h);context.clip();const fitScale=(slot.fit==='contain'?Math.min(w/bitmap.width,h/bitmap.height):Math.max(w/bitmap.width,h/bitmap.height))*slot.zoom;context.translate(x+w/2+slot.x*w/100,y+h/2+slot.y*h/100);context.scale(slot.flip?-1:1,1);context.rotate(slot.rotation*Math.PI/180);context.filter=photoFilterCss(slot.filters);context.drawImage(bitmap,-bitmap.width*fitScale/2,-bitmap.height*fitScale/2,bitmap.width*fitScale,bitmap.height*fitScale);context.restore();bitmap.close();}for(const layer of draftTextLayers(draft).filter(layer=>layer.text.trim()&&(!layer.viewId||layer.viewId===view.id))){context.save();const size=Math.max(12,layer.fontSize*canvas.width/600);context.font=layer.weight+' '+size+'px '+layer.fontFamily;context.fillStyle=layer.color;context.textAlign=layer.align;context.textBaseline='middle';context.translate(canvas.width*(.5+layer.x/100),canvas.height*(.5+layer.y/100));context.rotate(layer.rotation*Math.PI/180);wrap(context,layer.text,canvas.width*.8).forEach((line,index,lines)=>context.fillText(line,0,(index-(lines.length-1)/2)*size*1.2));context.restore();}return canvas;}
 const art=await renderFlatArtwork(draft,view),a=view.area,w=canvas.width*a.width/100,h=canvas.height*a.height/100;context.save();context.translate(canvas.width*(a.x+a.width/2)/100,canvas.height*(a.y+a.height/2)/100);context.rotate(a.rotation*Math.PI/180);context.translate(-w/2,-h/2);if(draft.layout==='mug'){context.beginPath();context.moveTo(0,0);context.lineTo(w,0);context.lineTo(w,h*.92);context.quadraticCurveTo(w,h,w*.5,h);context.quadraticCurveTo(0,h,0,h*.92);context.closePath();context.clip();}else roundClip(context,w,h,a.shape);context.drawImage(art,0,0,w,h);context.restore();if(view.overlay){const overlay=await imageBitmap(view.overlay);context.drawImage(overlay,0,0,canvas.width,canvas.height);overlay.close();}return canvas;
}
export function canvasBlob(canvas:HTMLCanvasElement):Promise<Blob>{return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error('Image export failed.')),'image/png'));}
export async function printBlob(draft:Draft,view:PrintView){return pngDpi(await canvasBlob(await renderFlatArtwork(draft,view)),view.dpi);}
export async function pngDpi(blob:Blob,dpi:number){const bytes=new Uint8Array(await blob.arrayBuffer()),chunk=new Uint8Array(21),data=new DataView(chunk.buffer);data.setUint32(0,9);chunk.set([112,72,89,115],4);data.setUint32(8,Math.round(dpi/0.0254));data.setUint32(12,Math.round(dpi/0.0254));chunk[16]=1;let crc=0xffffffff;for(const byte of chunk.subarray(4,17)){crc^=byte;for(let bit=0;bit<8;bit++)crc=crc&1?(crc>>>1)^0xedb88320:crc>>>1;}data.setUint32(17,(crc^0xffffffff)>>>0);return new Blob([bytes.slice(0,33),chunk,bytes.slice(33)],{type:'image/png'});}
