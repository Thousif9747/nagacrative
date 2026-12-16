'use client';

import Link from 'next/link';
import {useEffect,useRef} from 'react';

type Offer={title:string;caption:string;image:string;href:string;action:string};

export function HomeOffers({offers}:{offers:Offer[]}){
 const track=useRef<HTMLElement>(null);
 const paused=useRef(false);
 useEffect(()=>{
  const element=track.current;
  if(!element||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  let frame=0;
  let previous=0;
  const move=(now:number)=>{
   if(previous&&!paused.current&&!document.hidden){
    const halfway=element.scrollWidth/2;
    element.scrollLeft+=Math.min(now-previous,50)*0.035;
    if(element.scrollLeft>=halfway)element.scrollLeft-=halfway;
   }
   previous=now;
   frame=requestAnimationFrame(move);
  };
  frame=requestAnimationFrame(move);
  return ()=>cancelAnimationFrame(frame);
 },[]);
 return <section className="home-offers" ref={track} aria-label="Explore studio offers" onMouseEnter={()=>paused.current=true} onMouseLeave={()=>paused.current=false} onFocus={()=>paused.current=true} onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget))paused.current=false}} onTouchStart={()=>paused.current=true} onTouchEnd={()=>{window.setTimeout(()=>paused.current=false,1800)}}>
  {[...offers,...offers].map((offer,index)=><Link className="home-offer-card" href={offer.href} key={offer.title+index} aria-hidden={index>=offers.length} tabIndex={index>=offers.length?-1:undefined}><strong>{offer.title}</strong><span>{offer.caption}</span><img src={offer.image} alt="" loading="lazy"/><b>{offer.action} →</b></Link>)}
 </section>;
}
