'use client';

import {useRef,useState} from 'react';
import {ChevronLeft,ChevronRight,Maximize2,X} from 'lucide-react';
import {OptimizedImage} from './optimized-image';

export function ProductGallery({title,images,illustrative=false}:{title:string;images:string[];illustrative?:boolean}){
 const [index,setIndex]=useState(0);
 const dialog=useRef<HTMLDialogElement>(null);
 const move=(offset:number)=>setIndex(current=>(current+offset+images.length)%images.length);
 const alt=title+(illustrative?' illustration':'')+' — view '+(index+1);
 return <figure className="product-gallery">
  <div className="product-gallery-picture">
   <OptimizedImage src={images[index]} alt={alt} sizes="(max-width: 650px) 100vw, 55vw" fit="contain" priority/>
   <button type="button" className="circle product-gallery-expand" aria-label="Enlarge product image" onClick={()=>dialog.current?.showModal()}><Maximize2 size={17}/></button>
   {images.length>1&&<><button type="button" className="circle product-gallery-previous" aria-label="Previous image" onClick={()=>move(-1)}><ChevronLeft size={19}/></button><button type="button" className="circle product-gallery-next" aria-label="Next image" onClick={()=>move(1)}><ChevronRight size={19}/></button></>}
  </div>
  {images.length>1&&<div className="product-gallery-thumbs" role="group" aria-label="Product images">{images.map((image,i)=><button type="button" key={image} aria-label={'Show image '+(i+1)} aria-pressed={i===index} onClick={()=>setIndex(i)}><img src={image} alt="" width={55} height={55} decoding="async"/></button>)}</div>}
  <figcaption aria-live="polite">{illustrative?'Illustrative product image':'Product image'}{images.length>1?' · '+(index+1)+' / '+images.length:''}</figcaption>
  <dialog className="product-gallery-dialog" ref={dialog} aria-label={'Enlarged image of '+title}>
   <button type="button" className="circle product-gallery-expand" aria-label="Close enlarged image" onClick={()=>dialog.current?.close()}><X size={20}/></button>
   <OptimizedImage src={images[index]} alt={alt} sizes="(max-width: 650px) 100vw, 55vw" fit="contain" priority/>
  </dialog>
 </figure>;
}
