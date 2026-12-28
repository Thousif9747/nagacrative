import {requireStudioOwner} from '../../../../lib/studio-auth';
import {uploadStudioMedia} from '../../../../lib/studio-media';
export const dynamic='force-dynamic';
export async function POST(request:Request){
 const url=new URL(request.url);
 if(request.headers.get('origin')!==url.origin)return Response.json({error:'Forbidden'},{status:403});
 try{await requireStudioOwner()}catch{return Response.json({error:'Owner access required'},{status:401})}
 let form:FormData;try{form=await request.formData()}catch{return Response.json({error:'Invalid form'},{status:400})}
 const files=form.getAll('media').filter((f):f is File=>f instanceof File&&f.size>0);
 if(!files.length)return Response.json({error:'Choose at least one image.'},{status:400});
 try{
  const urls:string[]=[];
  for(const file of files)urls.push(await uploadStudioMedia(file));
  return Response.json({urls});
 }catch(error){console.error('Admin media upload failed:',error instanceof Error?error.message:'Unknown error');return Response.json({error:error instanceof Error?error.message:'Upload failed.'},{status:400})}
}
