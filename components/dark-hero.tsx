'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {ArrowRight,ChevronLeft,ChevronRight,Pause,Play} from 'lucide-react';

export type DarkHeroSlide={eyebrow?:string;title:string;emphasis?:string;caption?:string;image:string;href:string;cta?:string;alt?:string};

export function DarkHero({slides}:{slides:DarkHeroSlide[]}){
 const [index,setIndex]=useState(0),[paused,setPaused]=useState(false),[interaction,setInteraction]=useState(false),[reduced,setReduced]=useState(false);
 const count=slides.length;
 useEffect(()=>{
  const preference=window.matchMedia('(prefers-reduced-motion: reduce)');
  const update=()=>setReduced(preference.matches);
  update();preference.addEventListener('change',update);
  return()=>preference.removeEventListener('change',update);
 },[]);
 useEffect(()=>{
  if(paused||interaction||reduced||count<2)return;
  const timer=setInterval(()=>{if(!document.hidden)setIndex(i=>(i+1)%count)},4800);
  return()=>clearInterval(timer);
 },[paused,interaction,reduced,count]);
 if(!count)return null;
 const current=slides[index%count];
 const go=(delta:number)=>setIndex(i=>(i+delta+count)%count);
 return <section className="dark-hero" role="region" aria-roledescription="carousel" aria-label="Featured studio collections"
  onMouseEnter={()=>setInteraction(true)} onMouseLeave={()=>setInteraction(false)}
  onFocus={()=>setInteraction(true)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setInteraction(false)}}
  onKeyDown={e=>{if(e.key==='ArrowRight'){e.preventDefault();go(1)}else if(e.key==='ArrowLeft'){e.preventDefault();go(-1)}}}>
  <div className="dark-hero-media" aria-hidden="true">
   {slides.map((slide,i)=><img key={slide.image+i} src={slide.image} alt="" className={'dark-hero-img'+(i===index?' active':'')} loading={i===0?'eager':'lazy'} decoding="async"/>)}
   <span className="dark-hero-vignette"/>
  </div>
  <div className="dark-hero-copy" aria-live="polite" aria-atomic="true">
   {current.eyebrow&&<p className="dark-hero-eyebrow">{current.eyebrow}</p>}
   <h1 key={'t'+index}>{current.title} {current.emphasis&&<em>{current.emphasis}</em>}</h1>
   {current.caption&&<p className="dark-hero-caption" key={'c'+index}>{current.caption}</p>}
   <div className="dark-hero-actions"><Link className="dark-hero-cta" href={current.href || '/gifts'}>{current.cta||'Explore'}<ArrowRight size={17} aria-hidden="true"/></Link></div>
  </div>
  <button type="button" className="dark-hero-arrow dark-hero-prev" aria-label="Previous slide" onClick={()=>go(-1)}><ChevronLeft size={18} aria-hidden="true"/></button>
  <button type="button" className="dark-hero-arrow dark-hero-next" aria-label="Next slide" onClick={()=>go(1)}><ChevronRight size={18} aria-hidden="true"/></button>
  <div className="dark-hero-pager">
   <div className="dark-hero-dots" role="group" aria-label="Choose a slide">
    {slides.map((slide,i)=><button type="button" key={slide.image+i} aria-label={'Show slide '+(i+1)+': '+slide.title} aria-pressed={i===index} onClick={()=>setIndex(i)}/>)}
   </div>
   <span className="dark-hero-count" aria-live="off">{index+1} / {count}</span>
   <button type="button" className="dark-hero-pause" aria-label={paused?'Play slideshow':'Pause slideshow'} aria-pressed={paused} onClick={()=>setPaused(p=>!p)}>{paused?<Play size={14} aria-hidden="true"/>:<Pause size={14} aria-hidden="true"/>}</button>
  </div>
  <span className="sr-only">{current.alt||current.title}</span>
 </section>;
}
