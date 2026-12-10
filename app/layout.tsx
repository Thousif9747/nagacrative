import type {Metadata} from 'next';
import './globals.css';
import './storefront.css';
import {Pwa} from '../components/client';
import {LocalBusiness} from '../components/local-business';
import {LanguageProvider} from '../components/language-provider';
const siteUrl=process.env.NEXT_PUBLIC_SITE_URL||'http://localhost:3000';
const title='NAGA Creative Studio | Malur';
const description='Personalised gifts, photography, graphic design and camera rentals in Malur, Karnataka.';
export const metadata:Metadata={
 metadataBase:new URL(siteUrl),
 title:{default:title,template:'%s | NAGA Creative Studio'},
 description,
 applicationName:'NAGA Creative Studio',
 keywords:['personalised gifts Malur','photography Malur','graphic design Malur','camera rentals Malur','custom gifts Karnataka','NAGA Creative Studio'],
 alternates:{canonical:'/'},
 openGraph:{type:'website',locale:'en_IN',url:'/',siteName:'NAGA Creative Studio',title,description,
  images:[{url:'/studio/wedding.jpg',width:1200,height:630,alt:'NAGA Creative Studio photography and personalised gifts'}]},
 twitter:{card:'summary_large_image',title,description,images:['/studio/wedding.jpg']},
 manifest:'/manifest.webmanifest',
 appleWebApp:{capable:true,statusBarStyle:'default'},
};
export default function Layout({children}:{children:React.ReactNode}){return <html lang="en"><body><LanguageProvider><LocalBusiness/>{children}<Pwa/></LanguageProvider></body></html>}
