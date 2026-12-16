import Link from 'next/link';
import {ArrowUpRight} from 'lucide-react';

const ideas=[
 {title:'The wedding story',caption:'Turn a favourite portrait into a gift you can see every day.',moment:'/studio/wedding.jpg',keepsake:'/studio/frame.jpg',shoot:'/photography',gift:'/gifts?category=Photo%20frames'},
 {title:'The birthday story',caption:'Make a celebration photo part of their morning ritual.',moment:'/studio/birthday.jpg',keepsake:'/studio/mug.jpg',shoot:'/photography',gift:'/gifts?category=Mugs'},
 {title:'The little milestones',caption:'Keep the moments that pass too quickly close to home.',moment:'/studio/baby.jpg',keepsake:'/studio/cushion.jpg',shoot:'/photography',gift:'/gifts?category=Cushions'},
];

export function StudioLookbook(){
 return <section className="home-section studio-lookbook" aria-labelledby="studio-lookbook-title">
  <div className="studio-lookbook-heading"><div><span className="eyebrow">FROM THE CAMERA TO YOUR HOME</span><h2 id="studio-lookbook-title">One moment. So many ways to keep it.</h2><p>Explore a shoot, then make a keepsake with a photo you love.</p></div><Link href="/gifts">Explore personalised gifts <ArrowUpRight size={17} aria-hidden/></Link></div>
  <div className="studio-lookbook-grid">{ideas.map(idea=><article className="studio-lookbook-card" key={idea.title}>
   <div className="studio-lookbook-images"><img src={idea.moment} alt="Photography inspiration" loading="lazy"/><span>→</span><img src={idea.keepsake} alt="Personalised gift inspiration" loading="lazy"/></div>
   <div className="studio-lookbook-copy"><h3>{idea.title}</h3><p>{idea.caption}</p><div><Link href={idea.shoot}>Explore shoots</Link><Link href={idea.gift}>Shop the gift <ArrowUpRight size={15} aria-hidden/></Link></div></div>
  </article>)}</div>
 </section>;
}
