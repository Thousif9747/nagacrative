export type PhotoRegion={x:number;y:number;width:number;height:number;round?:boolean};

/** Photo openings measured against the shipped product photographs. */
export function productPhotoRegions(slug:string|undefined):PhotoRegion[]|undefined{
 if(!slug)return undefined;
 if(slug.includes('customized-dual-photo-frame-folding-book-style'))return [
  {x:11.5,y:27.8,width:31,height:45},
  {x:58.1,y:27.8,width:30.6,height:45},
 ];
 if(slug.includes('personalized-mdf-best-couple-four-photo-tabletop-frame'))return [
  {x:19,y:3,width:23,height:23,round:true},
  {x:19,y:25,width:23,height:23,round:true},
  {x:19,y:48,width:23,height:23,round:true},
  {x:47,y:6,width:38,height:57},
 ];
 if(slug.includes('personalized-red-love-three-photo-frame'))return [
  {x:47,y:30,width:41,height:26},
  {x:13,y:51,width:25,height:40},
  {x:46,y:64,width:42,height:27},
 ];
 if(slug.includes('personalized-acrylic-photo-wall-clock-12'))return [
  {x:40,y:2,width:20,height:20,round:true},{x:20,y:7,width:20,height:20,round:true},{x:60,y:7,width:20,height:20,round:true},
  {x:5,y:22,width:20,height:20,round:true},{x:75,y:22,width:20,height:20,round:true},
  {x:2,y:42,width:20,height:20,round:true},{x:78,y:42,width:20,height:20,round:true},
  {x:5,y:62,width:20,height:20,round:true},{x:75,y:62,width:20,height:20,round:true},
  {x:20,y:75,width:20,height:20,round:true},{x:40,y:79,width:20,height:20,round:true},{x:60,y:75,width:20,height:20,round:true},
 ];
 return undefined;
}
