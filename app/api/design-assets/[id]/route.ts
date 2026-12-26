import {studioSql} from '../../../../lib/neon';
import {designIdentity} from '../../../../lib/design-identity';
import {studioOwner} from '../../../../lib/studio-auth';
import {mediaClient,GetObjectCommand} from '../../../../lib/studio-media';
export async function GET(request:Request,{params}:{params:Promise<{id:string}>}){try{const {id}=await params;if(!/^[0-9a-f-]{36}$/.test(id))return new Response('Not found',{status:404});const identity=await designIdentity();const owner=await studioOwner();if(!identity&&!owner)return new Response('Not found',{status:404});const sql=studioSql();const rows=owner?await sql`select * from studio_design_assets where id=${id}`:await sql`select * from studio_design_assets where id=${id} and owner_scope=${identity!.scope}`;if(!rows.length)return new Response('Not found',{status:404});const row=rows[0];let bytes:Uint8Array;
if(String(row.object_key||'').startsWith('db:')){
 const media=await sql`select data->>'base64' as base64 from studio_catalog where id=${id} and kind='media'`;
 if(!media[0]?.base64)return new Response('Not found',{status:404});
 bytes=new Uint8Array(Buffer.from(String(media[0].base64),'base64'));
}else{
 const object=await mediaClient().send(new GetObjectCommand({Bucket:process.env.NAGA_MEDIA_BUCKET,Key:row.object_key}));
 bytes=await object.Body!.transformToByteArray();
}return new Response(new Uint8Array(bytes).buffer,{headers:{'Content-Type':row.content_type,'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff',...(new URL(request.url).searchParams.has('download')?{'Content-Disposition':`attachment; filename="naga-${row.role}-${id}.${row.content_type==='image/png'?'png':row.content_type==='image/webp'?'webp':'jpg'}"`}:{})}});}catch{return new Response('Asset unavailable',{status:404});}}
