'use client';
import {useEffect,useMemo,useRef,useState} from 'react';
import Link from 'next/link';
import {Clock,Search,X} from 'lucide-react';
import {useLanguage} from './language-provider';

export type SearchItem={title:string;href:string;category?:string;image?:string;keywords?:string};

const recentKey='naga-recent-searches';

export function SearchBox({items}:{items:SearchItem[]}){
 const {translate}=useLanguage();
 const [query,setQuery]=useState('');
 const [debounced,setDebounced]=useState('');
 const [open,setOpen]=useState(false);
 const [recent,setRecent]=useState<string[]>([]);
 const [active,setActive]=useState(-1);
 const box=useRef<HTMLDivElement>(null);
 const input=useRef<HTMLInputElement>(null);

 useEffect(()=>{
  try{const stored=JSON.parse(localStorage.getItem(recentKey)||'[]');if(Array.isArray(stored))setRecent(stored.filter(value=>typeof value==='string').slice(0,5))}catch{}
 },[]);

 useEffect(()=>{
  const timer=window.setTimeout(()=>setDebounced(query.trim().toLowerCase()),160);
  return()=>window.clearTimeout(timer);
 },[query]);

 useEffect(()=>{
  const close=(event:MouseEvent)=>{if(box.current&&!box.current.contains(event.target as Node))setOpen(false)};
  const escape=(event:KeyboardEvent)=>{if(event.key==='Escape'){setOpen(false);input.current?.blur()}};
  document.addEventListener('mousedown',close);
  document.addEventListener('keydown',escape);
  return()=>{document.removeEventListener('mousedown',close);document.removeEventListener('keydown',escape)};
 },[]);

 const results=useMemo(()=>{
  if(!debounced)return [];
  const seen=new Set<string>();
  return items.filter(item=>{
   const haystack=(item.title+' '+(item.category||'')+' '+(item.keywords||'')).toLowerCase();
   const key=item.title.toLowerCase();
   if(seen.has(key))return false;
   if(!haystack.includes(debounced))return false;
   seen.add(key);
   return true;
  }).slice(0,6);
 },[debounced,items]);

 function remember(value:string){
  const next=[value,...recent.filter(item=>item!==value)].slice(0,5);
  setRecent(next);
  try{localStorage.setItem(recentKey,JSON.stringify(next))}catch{}
 }

 return <div ref={box} className="search-box">
  <form role="search" action="/search" method="get" onSubmit={()=>{if(query.trim())remember(query.trim())}}>
   <label className="search-field">
    <Search size={19} aria-hidden/>
    <input ref={input} type="search" name="q" value={query} placeholder={translate('header.searchPlaceholder','Search personalised gifts, mugs, frames and more…')} aria-label={translate('header.search','Search')} autoComplete="off" onChange={event=>{setQuery(event.target.value);setOpen(true);setActive(-1)}} onFocus={()=>setOpen(true)} onKeyDown={event=>{
     if(event.key==='ArrowDown'){event.preventDefault();setActive(value=>Math.min(value+1,results.length-1))}
     if(event.key==='ArrowUp'){event.preventDefault();setActive(value=>Math.max(value-1,-1))}
     if(event.key==='Enter'&&active>=0&&results[active]){event.preventDefault();remember(query.trim());window.location.href=results[active].href}
    }}/>
    {query&&<button type="button" className="search-clear" aria-label={translate('common.close','Close')} onClick={()=>{setQuery('');setDebounced('');input.current?.focus()}}><X size={16}/></button>}
    <button type="submit" className="search-submit">{translate('header.search','Search')}</button>
   </label>
  </form>
  {open&&<div className="search-panel">
   {!debounced&&recent.length>0&&<div className="search-recent">
    <p>{translate('header.recent','Recent searches')}</p>
    {recent.map(value=><button type="button" key={value} onClick={()=>{setQuery(value);input.current?.focus()}}><Clock size={14}/>{value}</button>)}
   </div>}
   {debounced&&results.length===0&&<p className="search-empty">{translate('header.noResults','No matching gifts. Try another word.')}</p>}
   {results.length>0&&<ul className="search-results" role="listbox" aria-label={translate('header.suggestions','Suggestions')}>
    {results.map((item,index)=><li key={item.href} role="option" aria-selected={index===active}>
     <Link href={item.href} onClick={()=>remember(query.trim())} onMouseEnter={()=>setActive(index)}>
      {item.image?<img src={item.image} alt="" width={44} height={44} loading="lazy"/>:<span className="search-thumb"/>}
      <span><strong>{item.title}</strong>{item.category&&<small>{item.category}</small>}</span>
     </Link>
    </li>)}
   </ul>}
  </div>}
 </div>;
}
