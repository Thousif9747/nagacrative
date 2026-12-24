export type Layout='frame'|'collage'|'round'|'mug'|'text'|'tee'|'cushion'|'phone'|'keyring'|'acrylic'|'bottle'|'canvas';
export type LayoutSpec={slots:number;ratio:number;width:number;label:string;printWidth:number;dpi:number};
export const layouts:Record<Layout,LayoutSpec>={
 frame:{slots:1,ratio:1.25,width:1500,label:'Photo frame',printWidth:6,dpi:300},
 collage:{slots:3,ratio:1,width:900,label:'Photo collage',printWidth:8,dpi:300},
 round:{slots:1,ratio:1,width:650,label:'Round keepsake',printWidth:5,dpi:300},
 mug:{slots:1,ratio:2,width:1800,label:'Photo mug',printWidth:8,dpi:300},
 text:{slots:0,ratio:2,width:0,label:'Engraved text',printWidth:6,dpi:300},
 tee:{slots:2,ratio:.8,width:1500,label:'T-shirt front & back',printWidth:8,dpi:300},
 cushion:{slots:1,ratio:1,width:1500,label:'Photo cushion',printWidth:8,dpi:300},
 phone:{slots:1,ratio:.52,width:1000,label:'Phone case',printWidth:3,dpi:300},
 keyring:{slots:1,ratio:1,width:800,label:'Photo keyring',printWidth:2.5,dpi:300},
 acrylic:{slots:1,ratio:1,width:1000,label:'Acrylic keepsake',printWidth:4,dpi:300},
 bottle:{slots:1,ratio:2.5,width:1500,label:'Photo bottle',printWidth:7,dpi:300},
 canvas:{slots:1,ratio:1.33,width:1800,label:'Canvas print',printWidth:10,dpi:300},
};
export const isLayout=(value:unknown):value is Layout=>typeof value==='string'&&Object.hasOwn(layouts,value);
export type TextAlign='left'|'center'|'right';
export type Slot={file:File|null;x:number;y:number;zoom:number;rotation:number;width:number;height:number;flip?:boolean;fit?:'contain'|'cover';viewId?:string};
export type Draft={
 layout:Layout;
 slots:Slot[];
 message:string;
 variant:string;
 fontFamily?:string;
 fontSize?:number;
 textColor?:string;
 textAlign?:TextAlign;
 textRotation?:number;
 textX?:number;
 textY?:number;
 template?:string;
 productId?:string;
 productSlug?:string;
 productName?:string;
 updatedAt?:number;
 textLayers?:import('./personalisation').TextLayer[];
 personalisation?:import('./personalisation').PersonalisationConfig;
 activeView?:string;
 remoteId?:string;
};
export const blankSlot=():Slot=>({file:null,x:0,y:0,zoom:1,rotation:0,width:0,height:0,flip:false,fit:'cover'});

const categories:Record<string,Layout>={
 'Mugs':'mug','Magic mugs':'mug','Magic mirrors':'round','Photo frames':'frame','Keyrings':'keyring','Cushions':'cushion',
 'Gift sets':'collage','Apparel':'tee','T-shirts':'tee','Bottles & flasks':'bottle','Phone cases':'phone',
 'LED gifts':'acrylic','Acrylic gifts':'acrylic','Canvas prints':'canvas','Clocks & keepsakes':'round','Other gifts':'frame',
};
export function layoutForCategory(category:string,requested?:unknown):Layout{
 if(isLayout(requested))return requested;
 return categories[category]||'frame';
}

export function draftStore<T>(mode:IDBTransactionMode,work:(store:IDBObjectStore)=>IDBRequest<T>):Promise<T>{
 return new Promise((resolve,reject)=>{
  const request=indexedDB.open('naga-designs',1);
  request.onupgradeneeded=()=>request.result.createObjectStore('drafts');
  request.onerror=()=>reject(request.error);
  request.onsuccess=()=>{
   const database=request.result,tx=database.transaction('drafts',mode);
   const result=work(tx.objectStore('drafts'));
   tx.oncomplete=()=>{database.close();resolve(result.result)};
   tx.onabort=()=>{database.close();reject(tx.error)};
  };
 });
}
export const loadDraft=(id:string)=>draftStore('readonly',store=>store.get(id)) as Promise<Draft|undefined>;
export const saveDraft=(id:string,draft:Draft)=>draftStore('readwrite',store=>store.put({...draft,updatedAt:Date.now()},id));
export const deleteDraft=(id:string)=>draftStore('readwrite',store=>store.delete(id));
export function listDrafts():Promise<{key:string;draft:Draft}[]>{
 return new Promise((resolve,reject)=>{
  if(typeof indexedDB==='undefined'){resolve([]);return}
  const request=indexedDB.open('naga-designs',1);
  request.onupgradeneeded=()=>request.result.createObjectStore('drafts');
  request.onerror=()=>reject(request.error);
  request.onsuccess=()=>{
   const database=request.result;
   if(!database.objectStoreNames.contains('drafts')){database.close();resolve([]);return}
   const tx=database.transaction('drafts','readonly'),store=tx.objectStore('drafts');
   const keys=store.getAllKeys(),values=store.getAll();
   tx.oncomplete=()=>{
    database.close();
    resolve(keys.result.map((key,index)=>({key:String(key),draft:values.result[index] as Draft})).filter(item=>item.draft&&typeof item.draft==='object'&&isLayout(item.draft.layout)));
   };
   tx.onabort=()=>{database.close();reject(tx.error)};
  };
 });
}
