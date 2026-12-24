import type {PersonalisationConfig} from './personalisation';
import type {Layout} from './design-draft';
import {productPhotoRegions} from './product-photo-regions';
import {layoutSpec} from './chethu-personalisation';
import {productPlacement} from './product-placements';

export function productPersonalisation(name:string,image:string,layout:Layout,config:PersonalisationConfig|undefined){
 const regions=productPhotoRegions(name.toLowerCase().replace(/[^a-z0-9]+/g,'-'));
 if(!config)return {layout,config};
 if(!regions){
  const view=config.views[0];
  const standard=layoutSpec(layout).area;
  const autoArea=view&&['x','y','width','height','shape','rotation'].every(key=>view.area[key as keyof typeof standard]===standard[key as keyof typeof standard]);
  const placement=productPlacement(name,layout);
  if(!autoArea||!placement)return {layout,config};
  const pen=/\bpen\b/i.test(name)&&!/gift set|gift combo/i.test(name);
  return {layout:pen?'text' as Layout:layout,config:{...config,photoEnabled:pen?false:config.photoEnabled,maxPhotos:pen?0:config.maxPhotos,views:[{...view,area:placement},...config.views.slice(1)]}};
 }
 const view=config.views[0];
 const updated={...view,mockup:image,area:{x:10,y:10,width:80,height:80,shape:'rectangle' as const,rotation:0},printWidth:8,printHeight:regions.length===2?4:8};
 return {layout:'collage' as Layout,config:{...config,photoEnabled:true,maxPhotos:regions.length,views:[updated]}};
}
