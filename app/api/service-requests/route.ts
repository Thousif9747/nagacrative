import {randomUUID} from 'node:crypto';
import {requireStudioSql} from '../../../lib/studio-data';
import {uploadStudioMedia} from '../../../lib/studio-media';

export const dynamic='force-dynamic';

const services=new Set(['Camera Rental','Photography','Graphic Design','Birthday Decoration','Personalised Gift','Other']);
const moneyAmount=(value:string|null)=>{
 const num=Number(value||0);
 return Number.isFinite(num)&&num>=0?Math.round(num):0;
};

export async function POST(request:Request){
 const origin=request.headers.get('origin');
 if(origin&&origin!==new URL(request.url).origin)return Response.json({error:'Forbidden'},{status:403});
 let form:FormData;
 try{form=await request.formData()}catch{return Response.json({error:'Invalid form.'},{status:400})}
 const get=(key:string)=>String(form.get(key)||'').trim();
 const service=get('service');
 const name=get('name'),phone=get('phone'),address=get('address'),notes=get('notes');
 const email=get('email'),equipmentId=get('equipmentId'),equipmentName=get('equipmentName');
 const startDate=get('startDate'),endDate=get('endDate');
 const aadhaar=form.get('aadhaar');
 if(!services.has(service))return Response.json({error:'Choose a valid service.'},{status:400});
 if(name.length<2||name.length>120)return Response.json({error:'Enter your full name.'},{status:400});
 if(!/^[+0-9 ()-]{10,24}$/.test(phone))return Response.json({error:'Enter a valid mobile number.'},{status:400});
 if(address.length<6||address.length>500)return Response.json({error:'Enter your full address.'},{status:400});
 if(!(aadhaar instanceof File)||!aadhaar.size)return Response.json({error:'Upload your Aadhaar card image.'},{status:400});
 if(!['image/jpeg','image/png','image/webp'].includes(aadhaar.type)||aadhaar.size>8*1024*1024)return Response.json({error:'Upload Aadhaar as a JPG, PNG or WebP image.'},{status:400});
 let days:number|null=null,dailyRate:number|null=null,baseAmount:number|null=null,totalAmount:number|null=null;
 if(service==='Camera Rental'){
  const start=Date.parse(startDate),end=Date.parse(endDate);
  if(!Number.isFinite(start)||!Number.isFinite(end)||end<start)return Response.json({error:'Choose valid pickup and return dates.'},{status:400});
  days=Math.max(1,Math.round((end-start)/86400000)+1);
  dailyRate=moneyAmount(get('dailyRate'));
  baseAmount=dailyRate*days;
 }
 const discountPercent=days!==null&&days>2?10:0;
 const discountAmount=Math.round((baseAmount||0)*discountPercent/100);
 totalAmount=baseAmount===null?null:baseAmount-discountAmount;
 try{
  const aadhaarPath=await uploadStudioMedia(aadhaar);
  const id=randomUUID();
  const sql=await requireStudioSql();
  await sql`
   INSERT INTO studio_service_requests
   (id,service,equipment_id,equipment_name,name,email,phone,address,aadhaar_path,start_date,end_date,days,daily_rate,base_amount,discount_percent,discount_amount,total_amount,notes)
   VALUES (${id},${service},${equipmentId},${equipmentName},${name},${email},${phone},${address},${aadhaarPath},${startDate||null},${endDate||null},${days},${dailyRate},${baseAmount},${discountPercent},${discountAmount},${totalAmount},${notes.slice(0,3000)})
  `;
  return Response.json({id,discountPercent,totalAmount});
 }catch(error){
  console.error('Service request failed:',error instanceof Error?error.message:'Unknown error');
  return Response.json({error:'Could not submit your request. Please try again.'},{status:500});
 }
}
