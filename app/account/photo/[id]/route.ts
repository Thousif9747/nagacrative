import {db} from '../../../../lib/supabase';
import {z} from 'zod';
export async function GET(request:Request,{params}:{params:Promise<{id:string}>}){
 const {id}=await params;
 const client=await db();
 if(!client||!z.uuid().safeParse(id).success||!(await client.auth.getUser()).data.user)return new Response('Photo unavailable',{status:404});
 const {data}=await client.from('order_items').select('photo_path,design_snapshot').eq('id',id).maybeSingle();
 const slot=new URL(request.url).searchParams.get('slot');
 const path=slot===null?data?.photo_path:/^[0-2]$/.test(slot)?data?.design_snapshot?.slots?.[Number(slot)]?.path:null;
 if(typeof path!=='string')return new Response('Photo unavailable',{status:404});
 const signed=await client.storage.from('customer-files').createSignedUrl(path,60);
 if(!signed.data)return new Response('Photo unavailable',{status:404});
 return new Response(null,{status:302,headers:{Location:signed.data.signedUrl,'Cache-Control':'private, no-store'}});
}
