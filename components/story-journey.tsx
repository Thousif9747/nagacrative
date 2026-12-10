import Link from 'next/link';
import {ArrowRight} from 'lucide-react';
import {T} from './t';

/**
 * Original lightweight SVG scene. No external animation library, so it stays
 * cheap on low-end phones. Animation is disabled by prefers-reduced-motion.
 */
export function StoryJourney(){
 return <section className="story-journey" aria-labelledby="story-journey-heading">
  <div className="story-journey-copy">
   <span className="eyebrow">THE NAGA GIFT JOURNEY</span>
   <h2 id="story-journey-heading"><T k="home.storyHeading">From your memories to your doorstep</T></h2>
   <p><T k="home.storyText">Choose a gift, make it personal and let us create something special for you.</T></p>
   <Link className="button" href="/gifts"><T k="common.createYourGift">Create Your Gift</T> <ArrowRight size={16} aria-hidden/></Link>
   <ol className="story-steps">
    <li><T k="story.pick">Choose a gift</T></li>
    <li><T k="story.personalise">Add your memories</T></li>
    <li><T k="story.make">We create it</T></li>
    <li><T k="story.pack">Hand-packed with care</T></li>
    <li><T k="story.deliver">Delivered to your door</T></li>
   </ol>
  </div>
  <div className="story-journey-art" aria-hidden="true">
   <svg viewBox="0 0 640 360" role="presentation" focusable="false">
    <defs>
     <linearGradient id="story-sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#faf7f2"/><stop offset="1" stopColor="#f2ece2"/>
     </linearGradient>
     <linearGradient id="story-window" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stopColor="#f5b82e"/><stop offset="1" stopColor="#f7cf72"/>
     </linearGradient>
    </defs>
    <rect width="640" height="360" rx="24" fill="url(#story-sky)"/>
    <circle cx="536" cy="72" r="34" fill="#f7d98f" opacity=".55"/>
    <g className="journey-route"><path d="M170 268 C260 268 300 210 360 210 S470 268 540 262" fill="none" stroke="#c8bda9" strokeWidth="3" strokeLinecap="round" strokeDasharray="8 10"/></g>
    <g className="journey-shop">
     <rect x="58" y="150" width="150" height="118" rx="10" fill="#fff" stroke="#e5e7eb" strokeWidth="2"/>
     <path d="M48 152 L132 96 L218 152Z" fill="#171717"/>
     <rect x="80" y="178" width="46" height="46" rx="6" fill="url(#story-window)"/>
     <rect x="140" y="188" width="52" height="80" rx="6" fill="#7c3aed" opacity=".85"/>
     <rect x="120" y="122" width="78" height="20" rx="7" fill="#f5b82e"/>
     <text x="159" y="137" textAnchor="middle" fontSize="12" fontWeight="700" fill="#171717">NAGA</text>
     <rect x="72" y="268" width="126" height="8" rx="4" fill="#e5e7eb"/>
    </g>
    <g className="journey-gift">
     <rect x="300" y="236" width="44" height="36" rx="5" fill="#fff" stroke="#e5e7eb" strokeWidth="2"/>
     <rect x="317" y="236" width="10" height="36" fill="#f5b82e"/>
     <path d="M322 236 c-14 -16 12 -22 0 0 M322 236 c14 -16 -12 -22 0 0" fill="none" stroke="#7c3aed" strokeWidth="3" strokeLinecap="round"/>
    </g>
    <g className="journey-van">
     <rect x="360" y="208" width="86" height="44" rx="9" fill="#7c3aed"/>
     <path d="M446 220 h20 l16 20 v12 h-36z" fill="#8b5cf6"/>
     <circle cx="384" cy="256" r="11" fill="#171717"/><circle cx="384" cy="256" r="4" fill="#fff"/>
     <circle cx="460" cy="256" r="11" fill="#171717"/><circle cx="460" cy="256" r="4" fill="#fff"/>
     <rect x="376" y="220" width="26" height="16" rx="4" fill="#ede9fe"/>
     <path d="M406 220 h26" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".6"/>
    </g>
    <g className="journey-home">
     <rect x="500" y="190" width="96" height="78" rx="8" fill="#fff" stroke="#e5e7eb" strokeWidth="2"/>
     <path d="M488 192 L548 148 L608 192Z" fill="#171717"/>
     <rect x="522" y="218" width="26" height="24" rx="4" fill="url(#story-window)"/>
     <rect x="560" y="212" width="24" height="56" rx="4" fill="#0f766e" opacity=".75"/>
     <rect x="508" y="268" width="80" height="7" rx="4" fill="#e5e7eb"/>
    </g>
    <g className="journey-sparkles" fill="#f5b82e">
     <circle cx="270" cy="150" r="4"/><circle cx="294" cy="132" r="3"/><circle cx="250" cy="176" r="2.5"/>
     <circle cx="480" cy="150" r="3"/><circle cx="500" cy="130" r="2.5"/>
    </g>
   </svg>
  </div>
 </section>;
}
