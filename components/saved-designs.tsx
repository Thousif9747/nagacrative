'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {deleteDraft,layouts,listDrafts} from '../lib/design-draft';
import type {DesignSnapshot} from '../lib/design-snapshot';
import type {Draft} from '../lib/design-draft';
import {SavedDraftArtwork} from './design-editor';

type Saved={key:string;draft:Draft};

export function SavedDesigns(){
 const [items,setItems]=useState<Saved[]|null>(null);
 const [error,setError]=useState('');
 const [cloud,setCloud]=useState<{id:string;slug:string;name:string;snapshot:DesignSnapshot}[]>([]);
 const [cloudStatus,setCloudStatus]=useState('');
 const [removing,setRemoving]=useState('');
 const load=()=>listDrafts()
  .then(rows=>{rows.sort((a,b)=>(b.draft.updatedAt||0)-(a.draft.updatedAt||0));setItems(rows)})
  .catch(()=>{setError('Saved designs are unavailable in this browser.');setItems([])});
 useEffect(()=>{load();fetch('/api/designs',{cache:'no-store'}).then(async r=>{const data=await r.json();if(!r.ok)throw Error(data.error);setCloud(data.designs||[]);}).catch(()=>setCloudStatus('Cloud designs could not be loaded. Please retry; your browser designs remain available.'));},[]);
 async function remove(key:string){
  if(removing)return;
  setRemoving(key);setError('');
  try{
   await deleteDraft(key);
   setItems(current=>(current||[]).filter(item=>item.key!==key));
  }catch{setError('Could not delete that design. Check browser storage.')}
  finally{setRemoving('')}
 }
 if(items===null)return <p role="status">Opening your saved designs…</p>;
 return <section className="saved-designs">
  <div className="section-heading">
   <div><p className="eyebrow">Your studio shelf</p><h2>My saved designs</h2></div>
   <p>Saved privately in this browser. Open a design to keep editing or add it to your bag.</p>
  </div>
  <section className="panel"><h3>Private cloud designs</h3><p>{cloudStatus||'Signed-in designs belong to your account. Guest designs remain linked to this browser session.'}</p><div className="saved-design-grid">{cloud.map(item=><article key={item.id} className="panel"><h3>{item.name}</h3>{item.snapshot.outputs[0]?.preview&&<img src={'/api/design-assets/'+item.snapshot.outputs[0].preview} alt="Your saved product preview" loading="lazy"/>}<Link className="button compact" href={'/gifts/'+item.slug+'?cloud='+item.id}>Restore cloud design</Link><button type="button" className="button outline compact" onClick={async()=>{const r=await fetch('/api/designs',{method:'DELETE',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:item.id})});if(r.ok)setCloud(c=>c.filter(v=>v.id!==item.id));else setCloudStatus('Could not archive the cloud design.');}}>Archive cloud design</button></article>)}</div></section>
  {error&&<p className="notice" role="alert">{error}</p>}
  {items.length===0?<div className="empty-state">
   <h3>No saved designs yet</h3>
   <p>Start a personalised gift, then choose <strong>Save design</strong> to keep it here.</p>
   <Link className="button compact" href="/gifts">Browse personalised gifts</Link>
  </div>:<div className="saved-design-grid">
   {items.map(({key,draft})=>{
    const product=draft.productSlug?('/gifts/'+draft.productSlug+'?draft='+encodeURIComponent(key)):'/gifts';
    return <article className="panel saved-design-card" key={key}>
     <div className="saved-design-art"><SavedDraftArtwork draftKey={key}/></div>
     <div className="saved-design-copy">
      <p className="eyebrow">{layouts[draft.layout].label}</p>
      <h3>{draft.productName||'Personalised gift'}</h3>
      {draft.message&&<p className="saved-design-message">“{draft.message}”</p>}
      <p className="saved-design-date">{draft.updatedAt?'Saved '+new Intl.DateTimeFormat('en-IN',{day:'numeric',month:'short',year:'numeric'}).format(draft.updatedAt):'Saved in this browser'}</p>
      <div className="actions">
       <Link className="button outline compact" href={product}>Open design</Link>
       <button className="button outline compact" type="button" disabled={Boolean(removing)} onClick={()=>remove(key)}>{removing===key?'Deleting…':'Delete'}</button>
      </div>
     </div>
    </article>;
   })}
  </div>}
 </section>;
}
