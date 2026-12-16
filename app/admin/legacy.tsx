import {notFound} from 'next/navigation';
import Link from 'next/link';
import {Camera,LayoutDashboard} from 'lucide-react';
import {Proofs} from '../../components/proofs';
import {OrderArtwork} from '../../components/order-artwork';
import {db} from '../../lib/supabase';
import {kinds,money} from '../../lib/catalog';
import {addAsset,advance,createGallery,saveEntry,signOut} from '../actions';
export const metadata={title:'Studio Admin',robots:{index:false,follow:false}};
export const dynamic='force-dynamic';
const labels:Record<string,string>={settings:'Business settings',hero:'Hero banners',navigation:'Navigation',section:'Website builder',division:'Business divisions',category:'Categories',collection:'Collections',occasion:'Occasions',product:'Products',photo:'Photography services',package:'Packages',portfolio:'Portfolio',design:'Graphic design',equipment:'Rental equipment',page:'Pages',faq:'FAQs',testimonial:'Testimonials',media:'Media library'};
const requestTransitions:Record<string,string[]>={received:['in_review','cancelled'],in_review:['confirmed','cancelled'],confirmed:['completed','cancelled']};
const orderTransitions:Record<string,string[]>={placed:['processing','cancelled'],processing:['ready','cancelled'],ready:['completed']};
function EntryForm({kind,row}:{kind:string;row?:any}){
 return <form className="fields" action={saveEntry}><input type="hidden" name="kind" value={kind}/><input type="hidden" name="id" value={row?.id||''}/>
 <label>Title<input name="title" defaultValue={row?.title} maxLength={200} required/></label><label>Slug<input name="slug" defaultValue={row?.slug} pattern="[a-z0-9]+(-[a-z0-9]+)*" required/></label>
 <label>Description<textarea name="description" defaultValue={row?.description}/></label><label>Image URL<input name="image" defaultValue={row?.image}/></label><label>Or upload an image<input type="file" name="media" accept="image/jpeg,image/png,image/webp"/></label>
 {['product','package','photo','design','equipment'].includes(kind)&&<label>Price in paise<input name="price" type="number" min={0} max={1000000000} defaultValue={row?.price??''}/></label>}
 {kind==='product'&&<label>Stock<input name="stock" type="number" min={0} defaultValue={row?.stock??0}/></label>}
 <label>Display position<input name="position" type="number" defaultValue={row?.position??0}/></label><label>Additional settings (JSON)<textarea name="data" defaultValue={JSON.stringify(row?.data??{},null,2)}/></label>
 <label>Published<input name="published" type="checkbox" defaultChecked={row?.published??false}/></label><button className="button compact">Save {row?'changes':'record'}</button></form>;
}
export default async function Admin({searchParams}:{searchParams:Promise<{module?:string;message?:string}>}){
 if(process.env.NAGA_DEMO==='true')notFound();
 const {module,message}=await searchParams,client=await db();
 const user=client?(await client.auth.getUser()).data.user:null;
 const allowed=user?(await client!.rpc('studio_owner')).data===true:false;
 if(!allowed)return <main className="wrap"><section className="empty"><h1>Studio Admin</h1><p>{client?(user?'This account does not have owner access.':'Sign in with the studio owner account.'):'Connect a Supabase project to access the admin panel.'}</p><Link className="button" href={user?'/account':'/account?next=/admin'}>{user?'Account':'Sign in'}</Link></section></main>;
 const current=module&&kinds.includes(module)?module:null;
 const [catalog,orders,requests,assets]=await Promise.all([
  client!.from('catalog').select('*').order('position').limit(500),
  client!.from('orders').select('*,order_items(id,title,quantity,customisation,photo_path,design_snapshot),proofs(id,version,decision,note)').order('created_at',{ascending:false}).limit(50),
  client!.from('requests').select('*,proofs(id,version,decision,note),galleries(id)').order('created_at',{ascending:false}).limit(50),
  client!.from('rental_assets').select('*').limit(100)
 ]);
 const orderRows=orders.data??[],requestRows=requests.data??[],entries=catalog.data??[];
 const metrics=[['Recent pickup order value',money(orderRows.filter(o=>o.status!=='cancelled').reduce((sum,o)=>sum+Number(o.amount),0))],['Recent gift orders',orderRows.length],['Recent shoot requests',requestRows.filter(r=>r.division==='photo').length],['Confirmed recent rentals',requestRows.filter(r=>r.division==='equipment'&&r.status==='confirmed').length]];
 return <main className="wrap admin-grid"><aside className="side"><Link className="brand" href="/"><img src="/studio/nck-logo.png" alt="NCK Creative Studio logo"/> NCK</Link><Link href="/admin"><LayoutDashboard size={16}/> Dashboard</Link><details open><summary>Manage catalogue & website</summary>{kinds.map(k=><Link key={k} className={current===k?'selected':''} href={'/admin?module='+k}>{labels[k]}</Link>)}</details><form action={signOut}><button className="button outline compact">Sign out</button></form></aside>
 <div><h1>{current?labels[current]:'Dashboard'}</h1>{message&&<p className="notice" role="status">{message}</p>}{[catalog,orders,requests,assets].some(result=>result.error)&&<p role="alert">Some records could not be loaded.</p>}
 {current?<div className="records"><details className="panel"><summary>Create record</summary><EntryForm kind={current}/></details>{entries.filter(e=>e.kind===current).map(row=><details className="panel" key={row.id}><summary>{row.title} · {row.published?'Published':'Draft'}</summary><EntryForm kind={current} row={row}/></details>)}</div>:<>
 <div className="metrics">{metrics.map(([label,value])=><div className="panel metric" key={label}><p>{label}</p><strong>{value}</strong></div>)}</div>
 <section className="panel"><h2>Pickup order report</h2><form className="fields" action="/admin/report" method="get"><label>From<input type="date" name="from"/></label><label>To<input type="date" name="to"/></label><button className="button compact">Download CSV</button></form></section>
 {orderRows.some(o=>o.order_items?.length)&&<section className="panel records"><h2>Gift personalisation</h2>{orderRows.filter(o=>o.order_items?.length).map(o=><details key={o.id}><summary>Order {o.id.slice(0,8)}</summary><div className="records">{o.order_items.map((item:Parameters<typeof OrderArtwork>[0]['item'])=><OrderArtwork key={item.id} item={item}/>)}</div></details>)}</section>}
 <section className="panel"><h2>Physical rental units</h2><form className="fields" action={addAsset}><label>Equipment<select name="equipment" required><option value="">Select equipment</option>{entries.filter(e=>e.kind==='equipment').map(e=><option key={e.id} value={e.id}>{e.title}</option>)}</select></label><label>Asset tag<input name="tag" required maxLength={100}/></label><button className="button compact">Add unit</button></form><ul>{assets.data?.map(a=><li key={a.id}>{a.asset_tag} · {entries.find(e=>e.id===a.equipment_id)?.title}</li>)}</ul></section>
 {[[orderRows,'order','Recent gift orders',orderTransitions],[requestRows,'request','Recent service requests',requestTransitions]].map(([rows,type,title,transitions])=><section className="panel" key={String(type)}><h2>{String(title)}</h2>{!(rows as any[]).length&&<p>No records.</p>}{(rows as any[]).map(row=><details key={row.id}><summary>{row.division||'Pickup order'} · {row.id.slice(0,8)} · {row.status.replaceAll('_',' ')}</summary>{row.division==='photo'&&(row.galleries?.id?<Link className='button outline compact' href={'/account/gallery/'+row.galleries.id}>Manage private gallery</Link>:<form className='panel fields' action={createGallery}><input type='hidden' name='request' value={row.id}/><label>Gallery title<input name='title' required maxLength={200}/></label><label>Gallery expiry<input name='expiry' type='date' required/></label><label>Album selection limit<input name='limit' type='number' min={1} max={500} defaultValue={25} required/></label><button className='button compact'>Create private gallery</button></form>)}{row.details&&<dl>{Object.entries(row.details).filter(([,value])=>!!value).map(([key,value])=><div key={key}><dt>{key}</dt><dd>{String(value)}</dd></div>)}</dl>}{row.amount!==undefined&&<p>{money(row.amount)}</p>}{(type==='order'||row.division==='design')&&<Proofs proofs={row.proofs||[]} owner={type==='order'?['placed','processing'].includes(row.status):['in_review','confirmed'].includes(row.status)} type={type==='order'?'order':'request'} record={row.id}/>}{(transitions as Record<string,string[]>)[row.status]?.length>0&&<form className="fields" action={advance}><input type="hidden" name="type" value={String(type)}/><input type="hidden" name="id" value={row.id}/><label>Next status<select name="status">{(transitions as Record<string,string[]>)[row.status].map(s=><option key={s} value={s}>{s.replaceAll('_',' ')}</option>)}</select></label><button className="button compact">Update status</button></form>}</details>)}</section>)}</>}
 </div></main>;
}



