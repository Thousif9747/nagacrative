import {randomUUID} from 'node:crypto';
import {PutObjectCommand} from '@aws-sdk/client-s3';
import {studioSql} from '../../../lib/neon';
import {mediaClient} from '../../../lib/studio-media';
import {designIdentity,trustedMutation} from '../../../lib/design-identity';
export async function POST(request:Request){
 if(Number(request.headers.get('content-length')||0)>4*1024*1024)return Response.json({error:'Upload request is too large.'},{status:413});
 if(!trustedMutation(request))return Response.json({error:'Invalid request origin.'},{status:403});
 try{const identity=await designIdentity(true);if(!identity)return Response.json({error:'A private session is required.'},{status:401});
 const form=await request.formData(),file=form.get('file'),role=String(form.get('role'));
 if(!(file instanceof File)||file.size<1||file.size>3*1024*1024||!['image/jpeg','image/png','image/webp'].includes(file.type)||!['original','preview','print'].includes(role))return Response.json({error:'Use a JPG, PNG or WebP image under 3 MB.'},{status:400});
 const bytes=Buffer.from(await file.arrayBuffer());const valid=file.type==='image/jpeg'?bytes[0]===255&&bytes[1]===216&&bytes[2]===255:file.type==='image/png'?bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])):bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WEBP';if(!valid)return Response.json({error:'The file does not match its image format.'},{status:400});
 const sql=studioSql(),rate=await sql`select count(*)::int as total from studio_design_assets where owner_scope=${identity.scope} and created_at>now()-interval '1 hour'`;if(rate[0].total>=80)return Response.json({error:'Upload limit reached. Please try again later.'},{status:429});
 const id=randomUUID(),key='customer-designs/'+id;
 let objectKey=key;
 try{
  await mediaClient().send(new PutObjectCommand({Bucket:process.env.NAGA_MEDIA_BUCKET,Key:key,Body:bytes,ContentType:file.type}));
 }catch{
  objectKey='db:'+id;
  await sql`insert into studio_catalog(id,kind,slug,title,description,image,price,position,published,data) values(${id},'media',${id},${file.name.slice(0,200)},'','',null,0,false,${JSON.stringify({contentType:file.type,base64:bytes.toString('base64')})}::jsonb) on conflict(id) do update set data=excluded.data`;
 }
 await sql`insert into studio_design_assets(id,owner_scope,object_key,content_type,byte_size,role) values(${id},${identity.scope},${objectKey},${file.type},${bytes.length},${role})`;
 return Response.json({id},{headers:{'Cache-Control':'private, no-store'}});
 }catch{return Response.json({error:'Private uploads are not available yet. Keep the browser copy and try again later.'},{status:503});}
}
