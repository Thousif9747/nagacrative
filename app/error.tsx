'use client';

import {useEffect} from 'react';
import Link from 'next/link';

export default function Error({error,retry}:{error:unknown;retry:()=>void}){
 useEffect(()=>{console.error(error)},[error]);
 return <div className="wrap route-error" role="alert">
  <h1>We couldn’t load this page</h1>
  <p>The studio catalogue may be unavailable for a moment. Please try again, or send us a message on WhatsApp.</p>
  <div className="actions">
   <button className="button" type="button" onClick={retry}>Try again</button>
   <Link className="text-action" href="/">Back to home</Link>
  </div>
 </div>;
}
