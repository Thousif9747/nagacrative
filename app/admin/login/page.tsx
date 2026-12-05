import Link from 'next/link';
import {Camera} from 'lucide-react';
import {AdminLogin} from '../../../components/admin-login';
export const metadata={title:'Owner sign in',robots:{index:false,follow:false}};
export default async function Login({searchParams}:{searchParams:Promise<{verify?:string;message?:string}>}){const query=await searchParams;return <main className="studio-login"><section className="panel"><Link href="/" className="brand"><Camera/> NAGA</Link><span className="eyebrow">STUDIO CONSOLE</span><h1>Your studio.<br/>Under control.</h1><p>Manage products, campaigns and creative services.</p>{query.message&&<p className="notice" role="status">{query.message}</p>}{process.env.DATABASE_URL&&process.env.NEON_AUTH_BASE_URL?<AdminLogin verification={query.verify==='1'}/>:<p className="notice">Configure the Neon database and authentication environment to enable owner sign-in.</p>}</section></main>;}
