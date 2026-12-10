'use client';
import {createContext,useCallback,useContext,useEffect,useMemo,useState} from 'react';
import {defaultLang,isLang,t} from '../lib/i18n';
import type {Lang} from '../lib/i18n';

type LanguageContextValue={lang:Lang;setLang:(lang:Lang)=>void;translate:(key:string,fallback?:string)=>string};
const LanguageContext=createContext<LanguageContextValue>({
 lang:defaultLang,
 setLang:()=>undefined,
 translate:(key,fallback)=>t(defaultLang,key,fallback),
});

const storageKey='naga-language';
const eventName='naga-language-change';

export function LanguageProvider({children}:{children:React.ReactNode}){
 const [lang,setLangState]=useState<Lang>(defaultLang);

 useEffect(()=>{
  let stored:Lang=defaultLang;
  try{const value=localStorage.getItem(storageKey);if(isLang(value))stored=value}
  catch{}
  setLangState(stored);
  document.documentElement.lang=stored;
  const sync=(event:Event)=>{
   const next=(event as CustomEvent<string>).detail;
   if(isLang(next)){setLangState(next);document.documentElement.lang=next}
  };
  window.addEventListener(eventName,sync);
  return()=>window.removeEventListener(eventName,sync);
 },[]);

 const setLang=useCallback((next:Lang)=>{
  setLangState(next);
  document.documentElement.lang=next;
  try{localStorage.setItem(storageKey,next)}catch{}
  window.dispatchEvent(new CustomEvent(eventName,{detail:next}));
 },[]);

 const translate=useCallback((key:string,fallback?:string)=>t(lang,key,fallback),[lang]);
 const value=useMemo(()=>({lang,setLang,translate}),[lang,setLang,translate]);
 return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage(){return useContext(LanguageContext)}
