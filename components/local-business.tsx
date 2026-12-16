import {studioContact,studioMaps} from '../lib/contact';

const siteUrl=process.env.NEXT_PUBLIC_SITE_URL||'http://localhost:3000';

export function LocalBusiness(){
 const data={
  '@context':'https://schema.org',
  '@type':'LocalBusiness',
  name:'NCK Creative Studio',
  description:'Personalised gifts, photography and films, graphic design and printing, and camera rentals in Malur, Karnataka.',
  url:siteUrl,
  telephone:studioContact.phone,
  image:siteUrl+'/studio/wedding.jpg',
  logo:siteUrl+'/studio/nck-logo.png',
  address:{'@type':'PostalAddress',streetAddress:'Municipal Office, Nehru Extension',addressLocality:'Malur',addressRegion:'Karnataka',postalCode:'563130',addressCountry:'IN'},
  areaServed:'Malur, Karnataka, India',
  hasMap:studioMaps(studioContact.address),
  priceRange:'₹',
 };
 return <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(data)}}/>;
}
