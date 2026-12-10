'use client';
import {useLanguage} from './language-provider';

/**
 * Small client island used inside server components so navigation, buttons and
 * footer labels respond to the customer's saved language without making whole
 * pages dynamic. The server renders the English fallback first.
 */
export function T({k,children}:{k:string;children?:React.ReactNode}){
 const {translate}=useLanguage();
 const fallback=typeof children==='string'?children:undefined;
 return <>{translate(k,fallback)}</>;
}
