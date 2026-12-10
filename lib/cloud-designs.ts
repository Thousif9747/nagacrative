import type {Draft} from './design-draft';
import type {DesignSnapshot} from './design-snapshot';
import {draftTextLayers,canvasBlob,renderProductPreview,printBlob} from './artwork';
async function upload(blob:Blob,role:'original'|'preview'|'print',filename:string){const form=new FormData();form.set('file',blob,filename);form.set('role',role);const response=await fetch('/api/design-assets',{method:'POST',body:form});const value=await response.json();if(!response.ok)throw Error(value.error||'Private upload failed.');return value.id as string;}
export async function saveCloudDraft(draft:Draft){
 if(!draft.personalisation||!draft.productId)throw Error('This product needs an approved mockup before cloud saving.');
 const slots=[];for(const slot of draft.slots){const {file,...crop}=slot;slots.push({...crop,...(file?{assetId:await upload(file,'original',file.name)}:{})});}
 const outputs=[];
 for(const view of draft.personalisation.views.filter(v=>!v.variant||v.variant===draft.variant)){
  const preview=await upload(await canvasBlob(await renderProductPreview(draft,view)),'preview',view.id+'-preview.png');
  const print=await upload(await printBlob(draft,view),'print',view.id+'-print.png');outputs.push({viewId:view.id,preview,print});
 }
 const snapshot:DesignSnapshot={version:2,layout:draft.layout,variant:draft.variant,slots,textLayers:draftTextLayers(draft),personalisation:draft.personalisation,outputs};
 const response=await fetch('/api/designs',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:draft.remoteId,productId:draft.productId,snapshot})});const result=await response.json();if(!response.ok)throw Error(result.error||'Cloud save failed.');return result.id as string;
}
export async function restoreCloudDraft(id:string):Promise<Draft>{const response=await fetch('/api/designs',{cache:'no-store'});const result=await response.json();if(!response.ok)throw Error(result.error||'Cloud designs are unavailable.');const row=result.designs.find((item:{id:string})=>item.id===id);if(!row)throw Error('This design is not available to your account or browser session.');const snapshot=row.snapshot as DesignSnapshot;const slots=[];for(const slot of snapshot.slots){const {assetId,...crop}=slot;let file:File|null=null;if(assetId){const asset=await fetch('/api/design-assets/'+assetId,{cache:'no-store'});if(!asset.ok)throw Error('An original photo could not be restored.');const blob=await asset.blob();file=new File([blob],'restored-photo.'+(blob.type==='image/png'?'png':blob.type==='image/webp'?'webp':'jpg'),{type:blob.type});}slots.push({...crop,file});}return {layout:snapshot.layout,variant:snapshot.variant,slots,textLayers:snapshot.textLayers,personalisation:snapshot.personalisation,message:snapshot.textLayers.map(t=>t.text).join('\n'),productId:row.product_id,productName:row.name,remoteId:row.id,updatedAt:Date.parse(row.updated_at)};}
