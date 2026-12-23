import {redirect} from 'next/navigation';
import {completeOidcLogin,studioAuthConfigured} from '../../../../../lib/studio-auth';
export const dynamic='force-dynamic';
export async function GET(request:Request){
 if(!studioAuthConfigured())redirect('/admin/login?error='+encodeURIComponent('Studio admin authentication is not configured.'));
 const url=new URL(request.url),code=url.searchParams.get('code'),state=url.searchParams.get('state');
 if(url.searchParams.get('error')||!code||!state)redirect('/admin/login?error='+encodeURIComponent('Sign-in was cancelled or incomplete.'));
 try{await completeOidcLogin(code,state)}
 catch(error){redirect('/admin/login?error='+encodeURIComponent(error instanceof Error?error.message:'Sign-in failed.'))}
 redirect('/admin');
}
