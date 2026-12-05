import {db} from '../../../../lib/supabase';
import {z} from 'zod';
export async function GET(_request:Request,{params}:{params:Promise<{id:string}>}){
 const {id}=await params;
 const client=await db();
 if(!client||!z.uuid().safeParse(id).success||!(await client.auth.getUser()).data.user)return new Response('Proof unavailable',{status:404});
 const {data}=await client.from('proofs').select('object_path').eq('id',id).maybeSingle();
 if(!data)return new Response('Proof unavailable',{status:404});
 const signed=await client.storage.from('design-proofs').createSignedUrl(data.object_path,60);
 if(!signed.data)return new Response('Proof unavailable',{status:404});
 return new Response(null,{status:302,headers:{Location:signed.data.signedUrl,'Cache-Control':'private, no-store'}});
}
