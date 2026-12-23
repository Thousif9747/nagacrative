import Link from 'next/link';
import {AdminLogin} from '../../../components/admin-login';
import {studioAuthConfigured} from '../../../lib/studio-auth';
import {localAdminConfig} from '../../../lib/local-admin-auth';
import {oidcConfig} from '../../../lib/studio-oidc';
export const metadata={title:'Owner sign in',robots:{index:false,follow:false}};
export default async function Login({searchParams}:{searchParams:Promise<{error?:string;message?:string}>}){
 const query=await searchParams;
 return <main className="studio-login"><section className="panel"><Link href="/" className="brand"><img src="/studio/nck-logo.png" alt="NCK Creative Studio logo"/> NCK</Link><span className="eyebrow">STUDIO CONSOLE</span><h1>Your studio.<br/>Under control.</h1><p>Manage products, campaigns and creative services.</p><AdminLogin local={Boolean(localAdminConfig())} oidc={Boolean(oidcConfig()&&studioAuthConfigured())} error={query.error}/>{query.message&&<p className="notice" role="status">{query.message}</p>}</section></main>;
}
