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
export type PhotoFilters={brightness:number;contrast:number;saturate:number;warmth:number};
export const defaultPhotoFilters:PhotoFilters={brightness:100,contrast:100,saturate:100,warmth:0};
export function photoFilterCss(filters?:PhotoFilters):string{
 if(!filters)return '';
 const brightness=clampNumber(filters.brightness,50,150,100),contrast=clampNumber(filters.contrast,50,150,100),saturate=clampNumber(filters.saturate,0,200,100),warmth=clampNumber(filters.warmth,-100,100,0);
 const parts=[`brightness(${brightness}%)`,`contrast(${contrast}%)`,`saturate(${saturate}%)`];
 if(warmth>0)parts.push(`sepia(${Math.round(warmth*.5)}%)`);
 if(warmth<0)parts.push(`hue-rotate(${Math.round(warmth*.35)}deg)`);
 return parts.join(' ');
}
function clampNumber(value:number,min:number,max:number,fallback:number){return Number.isFinite(value)?Math.min(max,Math.max(min,value)):fallback}

export const photoFilterPresets:{name:string;filters:PhotoFilters}[]=[
 {name:'Original',filters:{...defaultPhotoFilters}},
 {name:'Bright',filters:{brightness:114,contrast:108,saturate:105,warmth:0}},
 {name:'Warm',filters:{brightness:104,contrast:104,saturate:112,warmth:55}},
 {name:'Vivid',filters:{brightness:103,contrast:112,saturate:145,warmth:0}},
 {name:'B & W',filters:{brightness:105,contrast:110,saturate:0,warmth:0}},
 {name:'Sepia',filters:{brightness:103,contrast:100,saturate:85,warmth:100}},
 {name:'Soft',filters:{brightness:108,contrast:92,saturate:90,warmth:12}},
];

export type Slot={file:File|null;x:number;y:number;zoom:number;rotation:number;width:number;height:number;flip?:boolean;fit?:'contain'|'cover';viewId?:string;filters?:PhotoFilters};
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
export const blankSlot=():Slot=>({file:null,x:0,y:0,zoom:1,rotation:0,width:0,height:0,flip:false,fit:'cover',filters:{...defaultPhotoFilters}});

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
