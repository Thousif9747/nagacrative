'use client';
import {useRef} from 'react';
import Link from 'next/link';
import {ChevronLeft,ChevronRight} from 'lucide-react';
import {tCategory} from '../lib/i18n';
import type {ContentTranslations} from './content-text';
import {ContentText} from './content-text';
import {useLanguage} from './language-provider';

export type CategoryItem={name:string;image:string;href:string;count?:number;translations?:ContentTranslations};

export function CategoryRail({categories,label='Shop by category'}:{categories:CategoryItem[];label?:string}){
 const {lang}=useLanguage();
 const track=useRef<HTMLDivElement>(null);
 if(!categories.length)return null;
 const scroll=(direction:number)=>track.current?.scrollBy({left:direction*track.current.clientWidth*.8,behavior:window.matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});
 return <section className="category-rail" aria-label={label}>
  <div className="category-rail-heading">
   <h2>{label}</h2>
   <div className="category-rail-arrows">
    <button type="button" className="circle" aria-label="Scroll categories left" onClick={()=>scroll(-1)}><ChevronLeft size={18}/></button>
    <button type="button" className="circle" aria-label="Scroll categories right" onClick={()=>scroll(1)}><ChevronRight size={18}/></button>
   </div>
  </div>
  <div className="category-rail-track" ref={track}>
   {categories.map(category=><Link className="category-chip" key={category.name+'|'+category.href} href={category.href}>
    <span className="category-chip-image">{category.image?<img src={category.image} alt="" loading="lazy" decoding="async"/>:<span aria-hidden="true">✦</span>}</span>
    <span className="category-chip-copy"><strong><ContentText fallback={tCategory(lang,category.name)} translations={category.translations}/></strong>{typeof category.count==='number'&&<small>{category.count} {category.count===1?'gift':'gifts'}</small>}</span>
   </Link>)}
  </div>
 </section>;
}
