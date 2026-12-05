export type Layout='frame'|'collage'|'round'|'mug'|'text';
export const layouts={frame:{slots:1,ratio:1.25,width:1500},collage:{slots:3,ratio:1,width:900},round:{slots:1,ratio:1,width:650},mug:{slots:1,ratio:2,width:1800},text:{slots:0,ratio:2,width:0}};
export const isLayout=(value:unknown):value is Layout=>typeof value==='string'&&Object.hasOwn(layouts,value);
export type Slot={file:File|null;x:number;y:number;zoom:number;rotation:number;width:number;height:number};
export type Draft={layout:Layout;slots:Slot[];message:string;variant:string};
export const blankSlot=():Slot=>({file:null,x:0,y:0,zoom:1,rotation:0,width:0,height:0});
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
export const saveDraft=(id:string,draft:Draft)=>draftStore('readwrite',store=>store.put(draft,id));
