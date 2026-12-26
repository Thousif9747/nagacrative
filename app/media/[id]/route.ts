import {studioSql} from '../../../lib/neon';
import {studioOwner} from '../../../lib/studio-auth';
import {mediaClient,GetObjectCommand} from '../../../lib/studio-media';
export async function GET(_request:Request,{params}:{params:Promise<{id:string}>}){
 const {id}=await params;
 if(!/^[0-9a-f-]{36}$/.test(id))return new Response('Not found',{status:404});
 const path='/media/'+id,sql=studioSql();
 const publicRows=await sql`select id from studio_catalog where published and (image=${path} or data->'gallery' ? ${path} or data->>'mobileImage'=${path} or exists (select 1 from jsonb_array_elements(case when jsonb_typeof(data->'personalisation'->'views')='array' then data->'personalisation'->'views' else '[]'::jsonb end) as view where view->>'mockup'=${path} or view->>'overlay'=${path} or view->>'mask'=${path})) and (kind<>'advertisement' or ((nullif(data->>'startsAt','') is null or (data->>'startsAt')::timestamptz<=now()) and (nullif(data->>'endsAt','') is null or (data->>'endsAt')::timestamptz>=now()))) limit 1`;
 const publicImage=publicRows.length>0;
 if(!publicImage&&!await studioOwner())return new Response('Not found',{status:404});
 const rows=await sql`select * from studio_media where id=${id}`;
 if(!rows.length)return new Response('Not found',{status:404});
 const objectKey=String(rows[0].object_key||'');
 const headers={'Content-Type':String(rows[0].content_type),'Cache-Control':publicImage?'public, max-age=60, s-maxage=60':'private, no-store','X-Content-Type-Options':'nosniff'};
 if(objectKey.startsWith('db:')){
  const media=await sql`select data->>'base64' as base64 from studio_catalog where id=${id} and kind='media'`;
  const encoded=media[0]?.base64;
  if(!encoded)return new Response('Not found',{status:404});
  return new Response(new Uint8Array(Buffer.from(String(encoded),'base64')),{headers});
 }
 const object=await mediaClient().send(new GetObjectCommand({Bucket:process.env.NAGA_MEDIA_BUCKET,Key:objectKey}));
 const bytes=await object.Body!.transformToByteArray();
 return new Response(new Uint8Array(bytes).buffer,{headers:headers});
}
