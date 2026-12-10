'use client';
import {useState} from 'react';
import {Check,Share2} from 'lucide-react';

export function ShareButton({title,text,className='button outline compact'}:{title:string;text?:string;className?:string}){
 const [copied,setCopied]=useState(false);
 async function share(){
  const url=window.location.href;
  try{
   if(navigator.share){await navigator.share({title,text:text||title,url});return}
   await navigator.clipboard.writeText(url);
   setCopied(true);
   window.setTimeout(()=>setCopied(false),2200);
  }catch{}
 }
 return <button type="button" className={className} onClick={share}>
  {copied?<Check size={15} aria-hidden/>:<Share2 size={15} aria-hidden/>}
  {copied?'Link copied':'Share'}
 </button>;
}
