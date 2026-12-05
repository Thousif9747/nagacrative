'use client';

import {useEffect,useId,useRef,useState} from 'react';
import Link from 'next/link';
import {ArrowUpRight,ChevronLeft,ChevronRight,Pause,Play} from 'lucide-react';

type Slide={title:string;image:string;href:string;type:'Product'|'Service'};

export function StudioCarousel({slides}:{slides:Slide[]}){
 const [step,setStep]=useState(0);
 const [paused,setPaused]=useState(false);
 const [hovered,setHovered]=useState(false);
 const [focused,setFocused]=useState(false);
 const [reduced,setReduced]=useState(true);
 const [inView,setInView]=useState(false);
 const gallery=useRef<HTMLElement>(null);
 const touch=useRef<number|null>(null);
 const lastSwipe=useRef(0);
 const trackId=useId();
 const count=slides.length;
 const active=count?(step%count+count)%count:0;

 useEffect(()=>{
  const preference=window.matchMedia('(prefers-reduced-motion: reduce)');
  const update=()=>setReduced(preference.matches);
  update();
  preference.addEventListener('change',update);
  return()=>preference.removeEventListener('change',update);
 },[]);
 useEffect(()=>{
  if(!gallery.current)return;
  const observer=new IntersectionObserver(([entry])=>setInView(entry.isIntersecting),{threshold:.3});
  observer.observe(gallery.current);
  return()=>observer.disconnect();
 },[]);
 useEffect(()=>{
  if(paused||hovered||focused||reduced||!inView||count<2)return;
  const timer=window.setInterval(()=>{if(!document.hidden)setStep(value=>value+1)},3400);
  return()=>window.clearInterval(timer);
 },[paused,hovered,focused,reduced,inView,count]);
 if(count<2)return null;

 const angle=360/count;
 const move=(direction:number)=>setStep(value=>value+direction);
 const select=(index:number)=>setStep(value=>{
  const current=(value%count+count)%count;
  const distance=(index-current+count)%count;
  return value+(distance>count/2?distance-count:distance);
 });
 const current=slides[active];
 return <section id="studio-showcase" className="home-section studio-orbit" ref={gallery} aria-label="Gifts and services" aria-roledescription="carousel">
  <div className="studio-orbit-heading">
   <h2>Gifts to give. Moments to keep.</h2>
   <Link className="button outline compact" href="/gifts">Shop all gifts <ArrowUpRight size={15}/></Link>
  </div>
  <div onMouseEnter={()=>setHovered(true)} onMouseLeave={()=>setHovered(false)} onFocus={()=>setFocused(true)} onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget))setFocused(false)}}
   onKeyDown={event=>{if(event.key==='ArrowLeft'||event.key==='ArrowRight'){event.preventDefault();move(event.key==='ArrowLeft'?-1:1)}}}>
   <div className="studio-orbit-stage" onTouchStart={event=>{touch.current=event.touches[0]?.clientX??null}} onTouchCancel={()=>{touch.current=null}} onTouchEnd={event=>{
    const end=event.changedTouches[0]?.clientX;
    if(touch.current!==null&&end!==undefined&&Math.abs(end-touch.current)>36){lastSwipe.current=Date.now();move(end<touch.current?1:-1)}
    touch.current=null;
   }}>
    <div id={trackId} className="studio-orbit-track" style={{transform:'rotateY('+(-step*angle)+'deg)'}}>
     {slides.map((slide,i)=>{
      const distance=Math.min((i-active+count)%count,(active-i+count)%count);
      return <div className="studio-orbit-card" key={slide.href} data-distance={distance} aria-hidden={i!==active} style={{transform:'rotateY('+(i*angle)+'deg) translateZ(var(--orbit-depth))'}}>
      <Link href={slide.href} prefetch={false} tabIndex={i===active?0:-1} aria-label={'View '+slide.title} onClick={event=>{
       if(Date.now()-lastSwipe.current<350){event.preventDefault();return}
       if(i!==active){event.preventDefault();select(i)}
      }}>
       <img src={slide.image} alt="" loading="lazy"/>
       <span><small>{slide.type}</small><strong>{slide.title}</strong><ArrowUpRight size={15} aria-hidden/></span>
      </Link>
     </div>})}
    </div>
   </div>
   <div className="studio-orbit-selection" aria-live={paused||hovered||focused||reduced?'polite':'off'}>
    <strong>{current.title}</strong><Link className="button compact" href={current.href} prefetch={false}>{current.type==='Product'?'View product':'Explore service'} <ArrowUpRight size={15}/></Link>
   </div>
   <div className="studio-orbit-controls">
    <button type="button" className="circle" aria-label="Previous item" aria-controls={trackId} onClick={()=>move(-1)}><ChevronLeft size={20}/></button>
    <span aria-live={paused||hovered||focused||reduced?'polite':'off'}>{active+1} / {count}</span>
    <button type="button" className="circle" aria-label="Next item" aria-controls={trackId} onClick={()=>move(1)}><ChevronRight size={20}/></button>
    {!reduced&&<button type="button" className="circle" aria-label={paused?'Resume rotation':'Pause rotation'} onClick={()=>setPaused(value=>!value)}>{paused?<Play size={15}/>:<Pause size={15}/>}</button>}
   </div>
   <div className="studio-orbit-picker" role="group" aria-label="Choose a product or service">
    {slides.map((slide,i)=><button key={slide.href} type="button" aria-label={'Show '+slide.title} aria-pressed={i===active} aria-controls={trackId} onClick={()=>select(i)}><img src={slide.image} alt="" loading="lazy"/></button>)}
   </div>
  </div>
 </section>;
}
