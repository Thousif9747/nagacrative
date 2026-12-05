import {headers} from 'next/headers';
export async function localAdminPreview(){
 if(process.env.NODE_ENV!=='development'||process.env.NAGA_ADMIN_PREVIEW!=='true')return false;
 const host=(await headers()).get('host')||'';
 return /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host);
}
