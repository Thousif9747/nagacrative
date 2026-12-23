import {oidcLoginUrl,studioAuthConfigured} from '../../../../../lib/studio-auth';
export const dynamic='force-dynamic';
export async function GET(){
 if(!studioAuthConfigured())return new Response('Studio admin authentication is not configured.',{status:503});
 try{return Response.redirect(await oidcLoginUrl(),302)}
 catch{return new Response('Identity provider is unavailable.',{status:503})}
}
