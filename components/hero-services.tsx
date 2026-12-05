'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {ArrowUpRight,ChevronLeft,ChevronRight,Pause,Play} from 'lucide-react';
import {OptimizedImage} from './optimized-image';
const defaultSlides=[
 {title:'Personalised Gifts',caption:'Your memories. Your everyday favourites.',image:'/studio/product-views/photo-mug-front.jpg',href:'/gifts'},
 {title:'Photography & Films',caption:'Your people. Your story. Beautifully captured.',image:'/studio/wedding.jpg',href:'/photography'},
 {title:'Graphic Design',caption:'Fresh ideas for brands and big occasions.',image:'/studio/logo-design.jpg',href:'/design'},
 {title:'Camera Rentals',caption:'The gear for your next great idea.',image:'/studio/camera.jpg',href:'/rentals'},
];
export function HeroServices({slides=defaultSlides}:{slides?:{title:string;caption:string;image:string;href:string}[]}){
 const [index,setIndex]=useState(0),[paused,setPaused]=useState(false),[interaction,setInteraction]=useState(false);
 useEffect(()=>{const preference=window.matchMedia('(prefers-reduced-motion: reduce)');if(paused||interaction||preference.matches||slides.length<2)return;const timer=setInterval(()=>{if(!document.hidden)setIndex(i=>(i+1)%slides.length)},4500);return()=>clearInterval(timer)},[paused,interaction,slides.length]);
 const slide=slides[index%slides.length];
 if(!slide)return null;
 return <div className="editorial-hero-art hero-service-slider" role="region" aria-label="Explore our services" aria-roledescription="carousel" onMouseEnter={()=>setInteraction(true)} onMouseLeave={()=>setInteraction(false)} onFocus={()=>setInteraction(true)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setInteraction(false)}} onKeyDown={e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();setIndex(i=>(i+(e.key==='ArrowRight'?1:slides.length-1))%slides.length)}}}>
 <OptimizedImage key={slide.image} src={slide.image} alt={slide.title} sizes="(max-width:650px) 100vw,50vw" priority/>
 <div className="hero-service-controls"><button className="circle" aria-label="Previous service" onClick={()=>setIndex(i=>(i+slides.length-1)%slides.length)}><ChevronLeft size={18}/></button><span>{index+1} / {slides.length}</span><button className="circle" aria-label="Next service" onClick={()=>setIndex(i=>(i+1)%slides.length)}><ChevronRight size={18}/></button><button className="circle" aria-label={paused?'Play services':'Pause services'} onClick={()=>setPaused(!paused)}>{paused?<Play size={15}/>:<Pause size={15}/>}</button></div>
 <Link href={slide.href} className="hero-product-label"><span>{slide.caption}<strong>{slide.title}</strong></span><ArrowUpRight/></Link>
 <div className="hero-service-dots" aria-label="Select service">{slides.map((s,i)=><button key={s.href} aria-label={'Show '+s.title} aria-pressed={i===index} onClick={()=>setIndex(i)}/>)}</div>
 </div>;
}

