'use client';
import {useEffect,useState} from 'react';
import {ShoppingBag} from 'lucide-react';
import {useLanguage} from './language-provider';

export function CartCount({demo}:{demo:boolean}){
 const [count,setCount]=useState(0);
 useEffect(()=>{
  const read=()=>{
   try{
    const lines=JSON.parse(localStorage.getItem(demo?'naga-cart':'naga-cart-live')||'[]');
    setCount(Array.isArray(lines)?lines.reduce((total,line)=>total+(Number(line.quantity)||0),0):0);
   }catch{setCount(0)}
  };
  read();
  const storage=(event:StorageEvent)=>{if(!event.key||event.key.startsWith('naga-cart'))read()};
  window.addEventListener('storage',storage);
  window.addEventListener('naga-cart-change',read);
  return()=>{window.removeEventListener('storage',storage);window.removeEventListener('naga-cart-change',read)};
 },[demo]);
 return <span className={'cart-count'+(count>0?' has-items':'')} aria-hidden={count===0}>{count>99?'99+':count}</span>;
}

export function CartIconLink({demo}:{demo:boolean}){
 const {translate}=useLanguage();
 return <a href="/cart" className="cart-link" aria-label={translate('header.cart','Shopping bag')}>
  <ShoppingBag size={20} aria-hidden/>
  <CartCount demo={demo}/>
 </a>;
}
