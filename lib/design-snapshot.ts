import {z} from 'zod';
import {personalisationSchema,textLayerSchema} from './personalisation';
export const snapshotSlotSchema=z.object({assetId:z.uuid().optional(),viewId:z.string().max(40).optional(),x:z.number().min(-50).max(50),y:z.number().min(-50).max(50),zoom:z.number().min(1).max(3),rotation:z.number().min(-180).max(270),width:z.number().int().min(0).max(20000),height:z.number().int().min(0).max(20000),flip:z.boolean().optional(),filters:z.object({brightness:z.number().min(50).max(150),contrast:z.number().min(50).max(150),saturate:z.number().min(0).max(200),warmth:z.number().min(-100).max(100)}).optional()});
export const designSnapshotSchema=z.object({version:z.literal(2),layout:z.enum(['frame','collage','round','mug','text','tee','cushion','phone','keyring','acrylic','bottle','canvas']),variant:z.string().max(120),slots:z.array(snapshotSlotSchema).max(12),textLayers:z.array(textLayerSchema).max(8),personalisation:personalisationSchema,outputs:z.array(z.object({viewId:z.string().max(40),preview:z.uuid().optional(),print:z.uuid().optional()})).max(6)});
export type DesignSnapshot=z.infer<typeof designSnapshotSchema>;
export function validateDesignForProduct(snapshot:DesignSnapshot,product:{data:Record<string,any>},complete=false){
 const parsed=personalisationSchema.safeParse(product.data.personalisation);if(!product.data.customisable||!parsed.success)throw Error('Personalisation is not configured for this product.');
 const config=parsed.data;
 if(snapshot.slots.length>config.maxPhotos||snapshot.textLayers.length>config.maxTextLayers)throw Error('This design exceeds the product layer limits.');
 if(!config.photoEnabled&&snapshot.slots.some(s=>s.assetId)||!config.textEnabled&&snapshot.textLayers.some(t=>t.text))throw Error('This product does not support those design tools.');
 if(snapshot.textLayers.some(t=>t.text.length>config.maxTextLength))throw Error('A text layer is too long.');
 const views=new Set(config.views.filter(v=>!v.variant||v.variant===snapshot.variant).map(v=>v.id));
 if(!views.size||snapshot.slots.some(s=>s.viewId&&!views.has(s.viewId))||snapshot.textLayers.some(t=>t.viewId&&!views.has(t.viewId)))throw Error('Choose an available product view.');
 if(Array.isArray(product.data.variants)&&product.data.variants.length&&!product.data.variants.includes(snapshot.variant))throw Error('Choose an available product variant.');
 if(complete&&product.data.photoRequired&&!snapshot.slots.some(s=>s.assetId))throw Error('A customer photograph is required.');
 if(complete&&!snapshot.slots.some(s=>s.assetId)&&!snapshot.textLayers.some(t=>t.text.trim()))throw Error('Complete your design before ordering.');
 if(complete&&[...views].some(id=>!snapshot.outputs.some(o=>o.viewId===id&&o.preview&&o.print)))throw Error('Generate the preview and print artwork for each view before ordering.');
 return {...snapshot,personalisation:config};
}
export function snapshotAssets(snapshot:DesignSnapshot){return [...new Set([...snapshot.slots.flatMap(s=>s.assetId?[s.assetId]:[]),...snapshot.outputs.flatMap(o=>[o.preview,o.print].filter((id):id is string=>!!id))])];}
