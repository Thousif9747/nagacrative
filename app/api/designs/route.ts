import {randomUUID} from 'node:crypto';
import {studioSql} from '../../../lib/neon';
import {designIdentity,trustedMutation} from '../../../lib/design-identity';
import {designSnapshotSchema,snapshotAssets,validateDesignForProduct} from '../../../lib/design-snapshot';
const response=(body:unknown,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store'}});
export async function GET(){try{const identity=await designIdentity();if(!identity)return response({designs:[]});const rows=await studioSql()`select d.id,d.product_id,d.name,d.snapshot,d.updated_at,p.slug from studio_saved_designs d join studio_catalog p on p.id=d.product_id where d.owner_scope=${identity.scope} and not d.archived order by d.updated_at desc limit 100`;return response({designs:rows});}catch{return response({error:'Cloud designs are not available yet. Your browser designs are unchanged.'},503);}}
export async function POST(request:Request){
 if(!trustedMutation(request))return response({error:'Invalid request origin.'},403);
 try{
  const identity=await designIdentity(true);if(!identity)return response({error:'A design session is required.'},401);
  const body=await request.json();if(JSON.stringify(body).length>100000)return response({error:'Design configuration is too large.'},400);
  const parsed=designSnapshotSchema.safeParse(body.snapshot);if(!parsed.success)return response({error:'Check your design settings.'},400);
  const sql=studioSql(),products=await sql`select * from studio_catalog where id=${String(body.productId)} and kind='product' and published`;
  if(!products.length)return response({error:'Product unavailable.'},404);
  const snapshot=validateDesignForProduct(parsed.data,{data:products[0].data});const ids=snapshotAssets(snapshot);
  if(ids.length){const assets=await sql`select id from studio_design_assets where owner_scope=${identity.scope} and id=any(${ids}::uuid[])`;if(assets.length!==ids.length)return response({error:'One or more private design assets are unavailable.'},403);}
  const id=typeof body.id==='string'&&/^[0-9a-f-]{36}$/.test(body.id)?body.id:randomUUID();
  const count=await sql`select count(*)::int as total from studio_saved_designs where owner_scope=${identity.scope} and not archived`;if(count[0].total>=100&&!body.id)return response({error:'You can keep up to 100 cloud designs.'},400);
  const saved=await sql`insert into studio_saved_designs(id,owner_scope,product_id,name,snapshot) values(${id},${identity.scope},${products[0].id},${products[0].title},${JSON.stringify(snapshot)}::jsonb) on conflict(id) do update set snapshot=excluded.snapshot,name=excluded.name,updated_at=now() where studio_saved_designs.owner_scope=${identity.scope} and studio_saved_designs.product_id=excluded.product_id returning id`;
  return saved.length?response({id:saved[0].id}):response({error:'This design is not available to your session.'},403);
 }catch(error){return response({error:'Cloud save is not ready or the design is incompatible with this product. Your browser copy is still available.'},503);}
}
export async function DELETE(request:Request){if(!trustedMutation(request))return response({error:'Invalid request origin.'},403);const identity=await designIdentity();if(!identity)return response({error:'Sign in or reopen the original browser session.'},401);try{const {id}=await request.json();if(!/^[0-9a-f-]{36}$/.test(id))return response({error:'Invalid design.'},400);await studioSql()`update studio_saved_designs set archived=true,updated_at=now() where id=${id} and owner_scope=${identity.scope}`;return response({ok:true});}catch{return response({error:'Could not archive the cloud design.'},503);}}
