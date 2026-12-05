import {isLayout,layouts} from '../lib/design-draft';
type SavedSlot={path?:string;x:number;y:number;zoom:number;rotation:number};
export function OrderArtwork({item}:{item:{id:string;title:string;quantity:number;customisation:string;photo_path:string|null;design_snapshot?:{layout:unknown;variant?:string;slots?:SavedSlot[]}}}){
 const design=item.design_snapshot;
 return <div className="fields">
  <strong>{item.title} × {item.quantity}</strong>
  {design?.variant&&<p>{design.variant}</p>}
  {item.customisation&&<p>{item.customisation}</p>}
  {design&&isLayout(design.layout)?<div className={'design-print layout-'+design.layout}>
   {design.slots?.map((slot,index)=>slot.path&&<a key={index} href={'/account/photo/'+item.id+'?slot='+index} className="design-slot" style={{aspectRatio:layouts[design.layout as keyof typeof layouts].ratio}} aria-label={'Open original for photo '+(index+1)}>
    <img src={'/account/photo/'+item.id+'?slot='+index} alt={'Submitted photo '+(index+1)} loading="lazy" style={{transform:'translate('+slot.x+'%, '+slot.y+'%) scale('+slot.zoom+') rotate('+slot.rotation+'deg)'}}/>
   </a>)}
  </div>:item.photo_path&&<a href={'/account/photo/'+item.id}>Open private photo</a>}
 </div>;
}
