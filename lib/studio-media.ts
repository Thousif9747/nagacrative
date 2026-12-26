import {S3Client,PutObjectCommand,GetObjectCommand} from '@aws-sdk/client-s3';
import {randomUUID} from 'node:crypto';
import {studioSql} from './neon';
export function mediaClient(){return new S3Client({region:process.env.AWS_REGION,endpoint:process.env.AWS_ENDPOINT_URL_S3,forcePathStyle:true,credentials:{accessKeyId:process.env.AWS_ACCESS_KEY_ID!,secretAccessKey:process.env.AWS_SECRET_ACCESS_KEY!}});}
export async function uploadStudioMedia(file:File){
 if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>3*1024*1024)throw new Error('Use a JPG, PNG or WebP image under 3 MB.');
 const bytes=Buffer.from(await file.arrayBuffer());
 const valid=file.type==='image/jpeg'?bytes[0]===255&&bytes[1]===216:file.type==='image/png'?bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])):bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WEBP';
 if(!valid)throw new Error('Image content does not match its format.');
 const id=randomUUID(),key='uploads/'+id;
 let storedKey=key;
 try{
  await mediaClient().send(new PutObjectCommand({Bucket:process.env.NAGA_MEDIA_BUCKET,Key:key,Body:bytes,ContentType:file.type}));
 }catch{
  // S3-compatible endpoint can be unavailable (for example quota exhausted); store in Postgres so admin uploads keep working.
  // S3 endpoint unavailable (for example quota exhausted): store bytes in studio_catalog JSONB (no indexed 8KB limit).
  storedKey='db:'+id;
  const sql=studioSql();
  await sql`insert into studio_catalog(id,kind,slug,title,description,image,price,position,published,data) values(${id},'media',${id},${file.name.slice(0,200)},'','',null,0,false,${JSON.stringify({contentType:file.type,base64:bytes.toString('base64')})}::jsonb) on conflict(id) do update set data=excluded.data`;
  await sql`insert into studio_media(id,object_key,content_type,filename) values(${id},${storedKey},${file.type},${file.name.slice(0,200)}) on conflict(id) do nothing`;
  return '/media/'+id;
 }
 await studioSql()`insert into studio_media(id,object_key,content_type,filename) values(${id},${storedKey},${file.type},${file.name.slice(0,200)})`;
 return '/media/'+id;
}
export {GetObjectCommand};
