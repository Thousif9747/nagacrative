import type {PrintView} from './personalisation';
export type Area=PrintView['area'];
export type Handle='nw'|'n'|'ne'|'e'|'se'|'s'|'sw'|'w';
export const clamp=(n:number,min:number,max:number)=>Math.round(Math.max(min,Math.min(max,n))*10)/10;

export function applyPrintDrag(start:Area,mode:'move'|Handle,dx:number,dy:number,options:{ratio?:number;lockAspect?:boolean}={}):{area:Area;snap:{x:boolean;y:boolean}}{
 const a=start;
 if(mode==='move'){
  let x=clamp(a.x+dx,0,100-a.width),y=clamp(a.y+dy,0,100-a.height);
  const snapX=clamp(50-a.width/2,0,100-a.width),snapY=clamp(50-a.height/2,0,100-a.height);
  const hitX=Math.abs(x-snapX)<1.5,hitY=Math.abs(y-snapY)<1.5;
  if(hitX)x=snapX;if(hitY)y=snapY;
  return {area:{...a,x,y},snap:{x:hitX,y:hitY}};
 }
 const h=mode,right=a.x+a.width,bottom=a.y+a.height;
 let x=a.x,y=a.y,width=a.width,height=a.height;
 if(options.lockAspect&&options.ratio&&options.ratio>0){
  const ratio=options.ratio;
  const anchorX=h.includes('w')?right:a.x,anchorY=h.includes('n')?bottom:a.y;
  const horizontal=h==='e'||h==='w',vertical=h==='n'||h==='s';
  const widthFromDx=clamp(a.width+(h.includes('w')?-dx:dx),2,100-anchorX);
  const heightFromDy=clamp(a.height+(h.includes('n')?-dy:dy),2,100-anchorY);
  let w:number,hh:number;
  if(horizontal||(!vertical&&Math.abs(widthFromDx-a.width)/a.width>=Math.abs(heightFromDy-a.height)/a.height)){w=widthFromDx;hh=w/ratio}
  else{hh=heightFromDy;w=hh*ratio}
  const maxWidth=Math.min(100-anchorX,(100-anchorY)*ratio);
  width=clamp(Math.min(w,hh*ratio),Math.min(2*ratio,maxWidth),maxWidth);
  height=width/ratio;
  x=h.includes('w')?anchorX-width:anchorX;y=h.includes('n')?anchorY-height:anchorY;
 }else{
  if(h.includes('e'))width=clamp(a.width+dx,2,100-a.x);
  if(h.includes('s'))height=clamp(a.height+dy,2,100-a.y);
  if(h.includes('w')){x=clamp(a.x+dx,0,right-2);width=right-x;}
  if(h.includes('n')){y=clamp(a.y+dy,0,bottom-2);height=bottom-y;}
 }
 return {area:{...a,x,y,width,height},snap:{x:false,y:false}};
}
