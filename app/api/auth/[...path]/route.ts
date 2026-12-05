import {studioAuth} from '../../../../lib/studio-auth';
const handler=(method:'GET'|'POST'|'PUT'|'PATCH'|'DELETE')=>async(request:Request,context:{params:Promise<{path:string[]}>})=>{
 if(!process.env.NEON_AUTH_BASE_URL)return Response.json({error:'Authentication is not configured.'},{status:503});
 return studioAuth().handler()[method](request,context);
};
export const GET=handler('GET'),POST=handler('POST'),PUT=handler('PUT'),PATCH=handler('PATCH'),DELETE=handler('DELETE');
