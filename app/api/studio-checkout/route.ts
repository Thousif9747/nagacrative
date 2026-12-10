import {z} from 'zod';
import {studioSql} from '../../../lib/neon';
import {designIdentity,trustedMutation} from '../../../lib/design-identity';
import {designSnapshotSchema,snapshotAssets,validateDesignForProduct} from '../../../lib/design-snapshot';
const bagSchema=z.object({key:z.uuid(),lines:z.array(z.object({id:z.string().min(1).max(150),quantity:z.number().int().min(1).max(50),variant:z.string().max(120).default(''),designId:z.uuid().optional()})).min(1).max(25)});
export async function POST(request:Request){
 if(!trustedMutation(request))return Response.json({error:'Invalid request origin.'},{status:403});
 const identity=await designIdentity();if(!identity?.authenticated)return Response.json({error:'Sign in before placing a pickup order.'},{status:401});
 try{const parsed=bagSchema.safeParse(await request.json());if(!parsed.success)return Response.json({error:'Check the items in your bag.'},{status:400});const sql=studioSql();
 for(const line of parsed.data.lines){const rows=await sql`select * from studio_catalog where id=${line.id} and kind='product' and published`;if(!rows.length)return Response.json({error:'One of the products is unavailable.'},{status:409});const product=rows[0];
  if(product.data.customisable){const designs=line.designId?await sql`select snapshot from studio_saved_designs where id=${line.designId} and owner_scope=${identity.scope} and product_id=${line.id} and not archived`:[];if(!designs.length)return Response.json({error:'Save the required design to your account before ordering.'},{status:400});const snapshot=validateDesignForProduct(designSnapshotSchema.parse(designs[0].snapshot),{data:product.data},true);const ids=snapshotAssets(snapshot);const assets=await sql`select id from studio_design_assets where owner_scope=${identity.scope} and id=any(${ids}::uuid[])`;if(assets.length!==ids.length)return Response.json({error:'Private artwork assets are missing. Reopen the design.'},{status:400});}
 }
 const result=await sql`select studio_place_pickup_order(${identity.scope},${identity.email},${JSON.stringify(parsed.data.lines)}::jsonb,${parsed.data.key}::uuid) as id`;
 return Response.json({id:result[0].id},{headers:{'Cache-Control':'private, no-store'}});
 }catch{return Response.json({error:'The order could not be placed. Check availability, variants and saved artwork. If the new database migration is pending, contact the studio.'},{status:409});}
}
