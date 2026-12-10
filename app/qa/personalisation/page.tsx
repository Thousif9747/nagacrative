import {notFound} from 'next/navigation';
import {PersonalisationQa} from '../../../components/personalisation-qa';
export default function Page(){if(process.env.NODE_ENV!=='development')notFound();return <main className="wrap"><div className="banner"><h1>Personalisation QA</h1><p>Development-only synthetic fixture. This is not a sellable product or an approved production mockup.</p></div><PersonalisationQa/></main>;}
