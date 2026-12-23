import {redirect} from 'next/navigation';
import {requireAdminCsrf,studioLogout} from '../../../../../lib/studio-auth';
export const dynamic='force-dynamic';
export async function GET(){return new Response('Method not allowed',{status:405,headers:{allow:'POST'}})}
export async function POST(request:Request){
 let form:FormData;
 try{form=await request.formData()}catch{return new Response('Invalid request',{status:400})}
 try{await requireAdminCsrf(String(form.get('csrf')||''))}
 catch(error){return new Response(error instanceof Error&&error.message.includes('CSRF')?'Forbidden':'Owner access required',{status:error instanceof Error&&error.message.includes('CSRF')?403:401})}
 await studioLogout();
 redirect('/admin/login');
}
