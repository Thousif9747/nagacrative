'use client';
import {useEffect,useId,useRef,useState} from 'react';
import {ChevronLeft,ChevronRight,Heart,WifiOff} from 'lucide-react';
import type {Entry} from '../lib/catalog';
import {OptimizedImage} from './optimized-image';
export function Pwa(){
 const [online,setOnline]=useState(true);
 useEffect(()=>{const sync=()=>setOnline(navigator.onLine);sync();window.addEventListener('online',sync);window.addEventListener('offline',sync);if('serviceWorker' in navigator && process.env.NODE_ENV==='production') navigator.serviceWorker.register('/sw.js').catch(console.error);return()=>{window.removeEventListener('online',sync);window.removeEventListener('offline',sync)}},[]);
 return online?null:<div role="status" className="network"><WifiOff size={16}/> You are offline</div>;
}
export function Hero({slides}:{slides:Entry[]}){
 const [index,setIndex]=useState(0);const slide=slides[index];if(!slide)return null;
 const move=(step:number)=>setIndex((index+step+slides.length)%slides.length);
 const copy=slide.data;
 return <section className="hero" aria-label="Studio highlights">
 <div className="hero-copy"><h1>{slide.title}{copy.emphasis&&<><br/><em>{copy.emphasis}</em></>}</h1><p>{slide.description}</p><div className="actions">{copy.first&&<a className="button" href={copy.firstLink}>{copy.first} <span aria-hidden>→</span></a>}{copy.second&&<a className="button outline" href={copy.secondLink}>{copy.second}</a>}</div></div>
 {slide.image&&<picture>{copy.mobileImage&&<source media="(max-width:650px)" srcSet={copy.mobileImage}/>}<OptimizedImage src={slide.image} alt={copy.alt||''} sizes="(max-width: 650px) 100vw, 56vw" priority/></picture>}
 {slides.length>1&&<><button className="hero-prev circle" onClick={()=>move(-1)} aria-label="Previous slide"><ChevronLeft/></button><button className="hero-next circle" onClick={()=>move(1)} aria-label="Next slide"><ChevronRight/></button><div className="dots">{slides.map((s,i)=><button key={s.id} aria-label={'Slide '+(i+1)} aria-pressed={index===i} onClick={()=>setIndex(i)}/>)}</div></>}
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
