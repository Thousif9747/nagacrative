import Link from 'next/link';
import {ArrowUpRight,Camera,Gift,ImagePlus} from 'lucide-react';

const steps=[
 {number:'01',title:'Capture your moment',text:'Book a wedding, family or celebration shoot with the studio.',image:'/studio/wedding.jpg',href:'/photography',action:'Explore photography',Icon:Camera},
 {number:'02',title:'Make it yours',text:'Choose a favourite image and preview it on a personalised gift.',image:'/studio/mug.jpg',href:'/gifts',action:'Personalise a gift',Icon:ImagePlus},
 {number:'03',title:'Keep it close',text:'Review the design proof, then arrange delivery or studio pickup.',image:'/studio/frame.jpg',href:'/gifts',action:'See keepsakes',Icon:Gift},
];

export function StoryJourney(){
 return <section className="story-journey" aria-labelledby="story-journey-heading">
  <div className="story-journey-intro">
   <span className="eyebrow">ONLY AT NCK · THE CREATIVE JOURNEY</span>
   <h2 id="story-journey-heading">Capture it. Personalise it. Keep it.</h2>
   <p>One studio for the moments you live and the keepsakes you give.</p>
  </div>
  <div className="story-journey-cards">{steps.map(({number,title,text,image,href,action,Icon})=><article className="story-journey-card" key={number}>
   <div className="story-journey-photo"><img src={image} alt="" loading="lazy"/><span>{number}</span></div>
   <div className="story-journey-card-copy"><Icon size={22} aria-hidden/><h3>{title}</h3><p>{text}</p><Link href={href}>{action} <ArrowUpRight size={16} aria-hidden/></Link></div>
  </article>)}</div>
 </section>;
}
