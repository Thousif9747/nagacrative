import Link from 'next/link';
import {connection} from 'next/server';
import {redirect} from 'next/navigation';
import {studioAuthConfigured,studioOwner} from '../../../lib/studio-auth';
import {requireStudioSql,studioDataConfigured} from '../../../lib/studio-data';
import {money} from '../../../lib/catalog';
import {StudioOrderAssets} from '../../../components/studio-order-list';
import {advanceStudioOrder} from '../studio-actions';
export const dynamic='force-dynamic';
export const metadata={title:'Personalised order production',robots:{index:false,follow:false}};
export default async function Orders(){
 if(!studioAuthConfigured()||!studioDataConfigured())redirect('/admin/login');
 await connection();
 if(!await studioOwner())redirect('/admin/login');
 let rows:any[];
 try{const sql=await requireStudioSql();rows=await sql`select o.*,coalesce(jsonb_agg(to_jsonb(i)) filter(where i.id is not null),'[]') as items from studio_orders o left join studio_order_items i on i.order_id=o.id group by o.id order by o.created_at desc limit 100`;}
 catch{return <main className="wrap panel"><Link prefetch={false} href="/admin">← Studio console</Link><h1>Personalised orders</h1><p>The additive customer-design migration has not been installed. Existing Supabase orders remain in the legacy workflow.</p></main>;}
 return <main className="wrap"><nav className="crumb"><Link prefetch={false} href="/admin">Studio console</Link><span>/ Order production</span></nav><div className="banner"><h1>Personalised orders</h1><p>Private originals, product previews and printable artwork. Payment is due at the studio; no online payment success is assumed.</p></div>
 {!rows.length&&<p className="empty">No orders have been placed yet.</p>}
 {rows.map(row=><article className="panel fields" key={row.id}><h2>Order {row.id.slice(0,8)}</h2><p>{row.customer_email} · {money(Number(row.amount))} · {row.status}</p>{Array.isArray(row.items)&&row.items.map((item:any)=><details key={item.id}><summary>{item.title} × {item.quantity}</summary><p>{item.variant}</p><p>{money(Number(item.base_price))} + {money(Number(item.personalisation_charge))} personalisation per item</p>{item.design_snapshot&&<StudioOrderAssets snapshot={item.design_snapshot}/>}</details>)}<form action={advanceStudioOrder} className="fields"><input type="hidden" name="id" value={row.id}/><label>Production status<select name="status" defaultValue={row.status}>{['placed','processing','ready','completed','cancelled'].map(status=><option key={status}>{status}</option>)}</select></label><button className="button compact">Update order</button></form></article>)}</main>;
}

