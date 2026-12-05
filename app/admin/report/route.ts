import {db} from '../../../lib/supabase';
export const dynamic='force-dynamic';
const day=/^\d{4}-\d{2}-\d{2}$/;
export async function GET(request:Request){
 const client=await db();
 if(!client||!(await client.auth.getUser()).data.user||!(await client.rpc('studio_owner')).data)return new Response('Owner access required',{status:403});
 const p=new URL(request.url).searchParams;
 const from=p.get('from'),to=p.get('to');
 if((from&&!day.test(from))||(to&&!day.test(to))||(from&&to&&from>to))return new Response('Invalid date range',{status:400});
 let query=client.from('orders').select('id,status,amount,created_at').order('created_at',{ascending:false}).limit(1001);
 if(from)query=query.gte('created_at',from+'T00:00:00+05:30');
 if(to)query=query.lte('created_at',to+'T23:59:59.999+05:30');
 const {data,error}=await query;
 if(error)return new Response('Report unavailable',{status:503});
 if(data.length>1000)return new Response('Select a narrower date range',{status:422});
 const text=['order_id,status,order_value_paise,created_at',...data.map(row=>[row.id,row.status,row.amount,row.created_at].join(','))].join('\r\n');
 return new Response(text,{headers:{'Content-Type':'text/csv; charset=utf-8','Content-Disposition':'attachment; filename="studio-pickup-orders.csv"','Cache-Control':'private, no-store'}});
}
