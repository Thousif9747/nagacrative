'use client';
import {useEffect,useId,useRef,useState} from 'react';
import {ChevronLeft,ChevronRight,Heart,Pause,Play,WifiOff} from 'lucide-react';
import {ContentText} from './content-text';
import type {Entry} from '../lib/catalog';
import {OptimizedImage} from './optimized-image';
export function Pwa(){
 const [online,setOnline]=useState(true);
 useEffect(()=>{const sync=()=>setOnline(navigator.onLine);sync();window.addEventListener('online',sync);window.addEventListener('offline',sync);if('serviceWorker' in navigator && process.env.NODE_ENV==='production') navigator.serviceWorker.register('/sw.js').catch(console.error);return()=>{window.removeEventListener('online',sync);window.removeEventListener('offline',sync)}},[]);
 return online?null:<div role="status" className="network"><WifiOff size={16}/> You are offline</div>;
}
export function Hero({slides}:{slides:Entry[]}){
 const [step,setStep]=useState(0);
 const [paused,setPaused]=useState(false);
 const [hovered,setHovered]=useState(false);
 const [focused,setFocused]=useState(false);
 const [reduced,setReduced]=useState(true);
 const [inView,setInView]=useState(true);
 const region=useRef<HTMLElement>(null);
 const touch=useRef<number|null>(null);
 const count=slides.length;
 const index=count?(step%count+count)%count:0;
 const slide=slides[index];

 useEffect(()=>{
  const preference=window.matchMedia('(prefers-reduced-motion: reduce)');
  const sync=()=>setReduced(preference.matches);
  sync();
  preference.addEventListener('change',sync);
  return()=>preference.removeEventListener('change',sync);
 },[]);
 useEffect(()=>{
  if(!region.current)return;
  const observer=new IntersectionObserver(([entry])=>setInView(entry.isIntersecting),{threshold:.25});
  observer.observe(region.current);
  return()=>observer.disconnect();
 },[]);
 useEffect(()=>{
  if(paused||hovered||focused||reduced||!inView||count<2)return;
  const timer=window.setInterval(()=>{if(!document.hidden)setStep(value=>value+1)},5200);
  return()=>window.clearInterval(timer);
 },[paused,hovered,focused,reduced,inView,count]);

 if(!slide)return null;
 const move=(direction:number)=>setStep(value=>value+direction);
 const select=(next:number)=>setStep(value=>{
  const current=(value%count+count)%count;
  const distance=(next-current+count)%count;
  return value+(distance>count/2?distance-count:distance);
 });
 const copy=slide.data;
 const live=paused||hovered||focused||reduced?'polite':'off';
 return <section ref={region} className="hero hero-carousel" aria-label="Studio highlights" aria-roledescription="carousel" aria-live={live}
  onMouseEnter={()=>setHovered(true)} onMouseLeave={()=>setHovered(false)}
  onFocus={()=>setFocused(true)} onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget))setFocused(false)}}
  onKeyDown={event=>{if(event.key==='ArrowLeft'||event.key==='ArrowRight'){event.preventDefault();move(event.key==='ArrowLeft'?-1:1)}}}
  onTouchStart={event=>{touch.current=event.touches[0]?.clientX??null}}
  onTouchCancel={()=>{touch.current=null}}
  onTouchEnd={event=>{const end=event.changedTouches[0]?.clientX;if(touch.current!==null&&end!==undefined&&Math.abs(end-touch.current)>40)move(end<touch.current?1:-1);touch.current=null}}>
 <div className="hero-copy" key={'copy-'+slide.id}>
  <span className="eyebrow">NAGA CREATIVE STUDIO · MALUR</span>
  <h1><ContentText fallback={slide.title} translations={slide.data.translations}/>{copy.emphasis&&<><br/><em>{copy.emphasis}</em></>}</h1>
  <p><ContentText fallback={slide.description} translations={slide.data.translations} field="description"/></p>
  <div className="actions">{copy.first&&<a className="button" href={copy.firstLink}>{copy.first} <span aria-hidden>→</span></a>}{copy.second&&<a className="button outline" href={copy.secondLink}>{copy.second}</a>}</div>
 </div>
 {slide.image&&<picture key={'slide-'+slide.id} className="hero-slide-media">{copy.mobileImage&&<source media="(max-width:650px)" srcSet={copy.mobileImage}/>}<OptimizedImage src={slide.image} alt={copy.alt||''} sizes="(max-width: 650px) 100vw, 56vw" priority={index===0}/></picture>}
 {count>1&&<><button className="hero-prev circle" onClick={()=>move(-1)} aria-label="Previous slide"><ChevronLeft/></button><button className="hero-next circle" onClick={()=>move(1)} aria-label="Next slide"><ChevronRight/></button><div className="dots">{slides.map((item,i)=><button key={item.id} className={i===index?'active':''} aria-label={'Slide '+(i+1)} aria-pressed={i===index} onClick={()=>select(i)}/>)}</div>{!reduced&&<button className="hero-pause circle" type="button" aria-label={paused?'Resume carousel':'Pause carousel'} aria-pressed={paused} onClick={()=>setPaused(value=>!value)}>{paused?<Play size={16}/>:<Pause size={16}/>}</button>}</>}
 </section>;
}
export function Favorite({id}:{id:string}){
 const [selected,set]=useState(false);
 useEffect(()=>{set(JSON.parse(localStorage.getItem('naga-wishlist')||'[]').includes(id))},[id]);
 return <button type="button" className="circle favorite" aria-label={selected?'Remove from wishlist':'Save to wishlist'} aria-pressed={selected} onClick={()=>{const list:string[]=JSON.parse(localStorage.getItem('naga-wishlist')||'[]');localStorage.setItem('naga-wishlist',JSON.stringify(selected?list.filter(x=>x!==id):[...new Set([...list,id])]));set(!selected)}}><Heart size={17} fill={selected?'currentColor':'none'}/></button>
}
export function ScrollCards({label,kind,children}:{label:string;kind:string;children:React.ReactNode}){
 const track=useRef<HTMLDivElement>(null);
 const id=useId();
 const [edges,setEdges]=useState({back:false,next:false});
 useEffect(()=>{
  const element=track.current;
  if(!element)return;
  const update=()=>setEdges({back:element.scrollLeft>2,next:element.scrollLeft+element.clientWidth<element.scrollWidth-2});
  const resize=new ResizeObserver(update);
  resize.observe(element);
  update();
  element.addEventListener('scroll',update,{passive:true});
  return()=>{resize.disconnect();element.removeEventListener('scroll',update)};
 },[children]);
 const move=(direction:number)=>{
  const element=track.current;
  if(!element)return;
  const reduceMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  element.scrollBy({left:element.clientWidth*direction,behavior:reduceMotion?'instant':'smooth'});
 };
 return <div className="scroll-cards">
  {(edges.back||edges.next)&&<div className="scroll-controls">
   <button className="circle" type="button" aria-controls={id} aria-label={'Previous '+label} disabled={!edges.back} onClick={()=>move(-1)}><ChevronLeft size={19}/></button>
   <button className="circle" type="button" aria-controls={id} aria-label={'Next '+label} disabled={!edges.next} onClick={()=>move(1)}><ChevronRight size={19}/></button>
  </div>}
  <div ref={track} id={id} tabIndex={0} role="region" aria-label={label} className={'cards scroll-track '+kind}>{children}</div>
 </div>;
}
