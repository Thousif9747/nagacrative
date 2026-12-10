'use client';
import {useState} from 'react';
import type {ContentTranslations} from './content-text';
export function TranslationEditor({initial,kind}:{initial?:ContentTranslations;kind:string}){
 const [values,setValues]=useState<ContentTranslations>(initial||{});
 return <details className="translation-editor"><summary>Content translations · Kannada, Telugu, Hindi, Tamil</summary><input type="hidden" name="translations" value={JSON.stringify(values)}/><p>Enter business-approved translations. Blank fields use the original English content. Customer personalisation text is never translated.</p>{([['kn','ಕನ್ನಡ'],['te','తెలుగు'],['hi','हिन्दी'],['ta','தமிழ்']] as const).map(([lang,label])=><fieldset key={lang} className="fields"><legend>{label}</legend>{(['title','description',...(['hero','advertisement'].includes(kind)?['caption','cta'] as const:[])] as const).map(field=><label key={field}>{field}<textarea lang={lang} maxLength={field==='description'?5000:300} value={values[lang]?.[field]||''} onChange={e=>setValues(v=>({...v,[lang]:{...v[lang],[field]:e.target.value}}))}/></label>)}</fieldset>)}</details>;
}
