'use client';
import {useEffect,useId,useRef,useState} from 'react';
import {Check,Globe} from 'lucide-react';
import {languages} from '../lib/i18n';
import {useLanguage} from './language-provider';

export function LanguageSelector({variant='header'}:{variant?:'header'|'floating'|'inline'}){
 const {lang,setLang}=useLanguage();
 const [open,setOpen]=useState(false);
 const [mounted,setMounted]=useState(false);
 const box=useRef<HTMLDivElement>(null);
 const listId=useId();
 const current=languages.find(language=>language.code===lang)||languages[0];

 useEffect(()=>setMounted(true),[]);
 useEffect(()=>{
  if(!open)return;
  const close=(event:MouseEvent)=>{if(box.current&&!box.current.contains(event.target as Node))setOpen(false)};
  const escape=(event:KeyboardEvent)=>{if(event.key==='Escape')setOpen(false)};
  document.addEventListener('mousedown',close);
  document.addEventListener('keydown',escape);
  return()=>{document.removeEventListener('mousedown',close);document.removeEventListener('keydown',escape)};
 },[open]);

 return <div ref={box} className={'language-selector language-'+variant}>
  <button type="button" className="language-trigger" aria-haspopup="listbox" aria-expanded={open} aria-controls={listId} aria-label={'Language: '+current.label} onClick={()=>setOpen(value=>!value)}>
   <Globe size={variant==='floating'?20:18} aria-hidden/>
   {variant==='header'&&<span>{mounted?current.code.toUpperCase():'EN'}</span>}
   {variant==='inline'&&<span>{mounted?current.native:current.native}</span>}
  </button>
  {open&&<div className="language-menu" role="dialog" aria-label="Choose your language">
   <p>Choose your language</p>
   <ul id={listId} role="listbox" aria-label="Available languages">
    {languages.map(language=><li key={language.code} role="option" aria-selected={lang===language.code}>
     <button type="button" onClick={()=>{setLang(language.code);setOpen(false)}}>
      <span><strong>{language.native}</strong><small>{language.label}</small></span>
      {lang===language.code&&<Check size={16} aria-hidden/>}
     </button>
    </li>)}
   </ul>
  </div>}
 </div>;
}
