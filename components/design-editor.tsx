'use client';
import {useEffect,useRef,useState} from 'react';
import type {PointerEvent} from 'react';
import {Download,FlipHorizontal2,RotateCcw,Undo2,Redo2,AlignLeft,AlignCenter,AlignRight,ImagePlus,Type} from 'lucide-react';
import {blankSlot,layouts,loadDraft} from '../lib/design-draft';
import type {Draft,Slot,TextAlign} from '../lib/design-draft';

const fontOptions=[
 {label:'Studio serif',value:'Georgia, "Times New Roman", serif'},
 {label:'Clean sans',value:'Inter, Arial, "Helvetica Neue", sans-serif'},
 {label:'Soft sans',value:'"Trebuchet MS", Verdana, sans-serif'},
 {label:'Classic',value:'"Times New Roman", Times, serif'},
 {label:'Mono',value:'"Courier New", Courier, monospace'},
];
const palette=['#171717','#ffffff','#f5b82e','#7c3aed','#0f766e','#b91c1c','#1d4ed8'];
const templates:{name:string;message:string;fontFamily:string;textColor:string;textAlign:TextAlign;textRotation:number}[]=[
 {name:'Birthday',message:'Happy Birthday',fontFamily:fontOptions[2].value,textColor:'#7c3aed',textAlign:'center',textRotation:0},
 {name:'Anniversary',message:'Happy Anniversary',fontFamily:fontOptions[0].value,textColor:'#b91c1c',textAlign:'center',textRotation:0},
 {name:'Wedding',message:'Mr & Mrs',fontFamily:fontOptions[0].value,textColor:'#171717',textAlign:'center',textRotation:0},
 {name:'Love',message:'Made with love',fontFamily:fontOptions[2].value,textColor:'#b91c1c',textAlign:'center',textRotation:-6},
 {name:'Family',message:'Our little family',fontFamily:fontOptions[1].value,textColor:'#0f766e',textAlign:'center',textRotation:0},
 {name:'Corporate',message:'With appreciation',fontFamily:fontOptions[1].value,textColor:'#1d4ed8',textAlign:'center',textRotation:0},
 {name:'Festival',message:'Season’s greetings',fontFamily:fontOptions[0].value,textColor:'#f5b82e',textAlign:'center',textRotation:0},
 {name:'Minimal',message:'',fontFamily:fontOptions[1].value,textColor:'#171717',textAlign:'center',textRotation:0},
];
const fontOf=(draft:Draft)=>draft.fontFamily||fontOptions[0].value;
const sizeOf=(draft:Draft)=>draft.fontSize||36;
const colorOf=(draft:Draft)=>draft.textColor||'#171717';
const alignOf=(draft:Draft):TextAlign=>draft.textAlign||'center';

function Photo({slot}:{slot:Slot}){
 const [url,setUrl]=useState('');
 useEffect(()=>{
  if(!slot.file){setUrl('');return}
  const next=URL.createObjectURL(slot.file);
  setUrl(next);
  return()=>URL.revokeObjectURL(next);
 },[slot.file]);
 const transform='translate('+slot.x+'%, '+slot.y+'%) scale('+slot.zoom+') scaleX('+(slot.flip?-1:1)+') rotate('+slot.rotation+'deg)';
 return url?<img src={url} alt="Your uploaded photograph" draggable={false} style={{transform}}/>:<span>Add a photo</span>;
}
const clamp=(value:number,min:number,max:number)=>Math.min(max,Math.max(min,value));

function ArtworkText({draft}:{draft:Draft}){
 if(!draft.message)return null;
 return <p className="design-message" style={{fontFamily:fontOf(draft),fontSize:'clamp(16px,'+sizeOf(draft)+'px,72px)',color:colorOf(draft),textAlign:alignOf(draft),left:(50+(draft.textX||0))+'%',top:(50+(draft.textY||0))+'%',transform:'translate(-50%,-50%) rotate('+(draft.textRotation||0)+'deg)'}}>{draft.message}</p>;
}

export function SavedDraftArtwork({draftKey}:{draftKey:string}){
 const [draft,setDraft]=useState<Draft>();
 const [unavailable,setUnavailable]=useState(false);
 useEffect(()=>{let mounted=true;loadDraft(draftKey).then(value=>{if(mounted){setDraft(value);setUnavailable(!value)}}).catch(()=>{if(mounted)setUnavailable(true)});return()=>{mounted=false}},[draftKey]);
 if(!draft)return <p>{unavailable?'Saved artwork is unavailable in this browser.':'Opening saved artwork…'}</p>;
 return <div className="design-preview flat-preview">
  {draft.variant&&<p>{draft.variant}</p>}
  <div className={'design-print layout-'+draft.layout}>{draft.slots.map((slot,i)=><div className="design-slot" key={i} style={{aspectRatio:layouts[draft.layout].ratio}}><Photo slot={slot}/></div>)}<ArtworkText draft={draft}/></div>
 </div>;
}

export function DesignEditor({draft,change,image}:{draft:Draft;change:(draft:Draft)=>void;image:string}){
 const [active,setActive]=useState(0),[view,setView]=useState<'product'|'print'>('product'),[error,setError]=useState('');
 const [notice,setNotice]=useState(''),[busy,setBusy]=useState(false);
 const undo=useRef<Draft[]>([]),redo=useRef<Draft[]>([]);
 const [,setHistory]=useState(0);
 const drag=useRef(new Map<number,{x:number;y:number}>());
 const slot=draft.slots[active];
 const format=layouts[draft.layout];

 const commit=(next:Draft)=>{
  undo.current.push(draft);
  if(undo.current.length>40)undo.current.shift();
  redo.current=[];
  setHistory(value=>value+1);
  change(next);
 };
 const update=(patch:Partial<Slot>,index=active,record=true)=>{
  const next={...draft,slots:draft.slots.map((current,i)=>i===index?{...current,...patch}:current)};
  record?commit(next):change(next);
 };
 const setText=(patch:Partial<Draft>)=>{setError('');commit({...draft,...patch})};
 function undoStep(){const previous=undo.current.pop();if(!previous)return;redo.current.push(draft);setHistory(value=>value+1);change(previous)}
 function redoStep(){const next=redo.current.pop();if(!next)return;undo.current.push(draft);setHistory(value=>value+1);change(next)}
 function reset(){commit({...draft,slots:draft.slots.map(()=>blankSlot()),message:'',fontFamily:undefined,fontSize:undefined,textColor:undefined,textAlign:undefined,textRotation:undefined,textX:undefined,textY:undefined,template:undefined})}
 function swap(){
  const slots=[...draft.slots],other=(active+1)%slots.length;
  [slots[active],slots[other]]=[slots[other],slots[active]];
  commit({...draft,slots});
 }
 function move(event:PointerEvent<HTMLElement>,index:number){
  const before=drag.current.get(event.pointerId);
  const current=draft.slots[index];
  if(!before||!current.file)return;
  const second=[...drag.current.entries()].find(([id])=>id!==event.pointerId)?.[1];
  const after={x:event.clientX,y:event.clientY};
  drag.current.set(event.pointerId,after);
  if(second){
   const distance=Math.hypot(before.x-second.x,before.y-second.y);
   if(distance>0)update({zoom:clamp(current.zoom*Math.hypot(after.x-second.x,after.y-second.y)/distance,1,3)},index,false);
   return;
  }
  const box=event.currentTarget.getBoundingClientRect();
  update({x:clamp(current.x+100*(after.x-before.x)/box.width,-50,50),y:clamp(current.y+100*(after.y-before.y)/box.height,-50,50)},index,false);
 }
 function wrapText(context:CanvasRenderingContext2D,text:string,maxWidth:number){
  const words=text.split(/\s+/),lines:string[]=[];let line='';
  for(const word of words){
   const candidate=line?line+' '+word:word;
   if(context.measureText(candidate).width>maxWidth&&line){lines.push(line);line=word}else line=candidate;
  }
  if(line)lines.push(line);
  return lines.slice(0,6);
 }
 async function renderArtwork(target:Slot|null,transparent:boolean):Promise<Blob|null>{
  const spec=layouts[draft.layout];
  const width=Math.round(spec.printWidth*spec.dpi);
  const height=Math.round(width/spec.ratio);
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
  const context=canvas.getContext('2d');if(!context)return null;
  if(!transparent){context.fillStyle='#ffffff';context.fillRect(0,0,width,height)}
  if(target?.file){
   const bitmap=await createImageBitmap(target.file).catch(()=>null);
   if(!bitmap)return null;
   const scale=Math.max(width/(target.width||width),height/(target.height||height))*target.zoom;
   const drawWidth=(target.width||width)*scale,drawHeight=(target.height||height)*scale;
   context.save();
   context.translate(width/2+(target.x/100)*width,height/2+(target.y/100)*height);
   context.rotate(target.rotation*Math.PI/180);
   if(target.flip)context.scale(-1,1);
   context.drawImage(bitmap,-drawWidth/2,-drawHeight/2,drawWidth,drawHeight);
   context.restore();bitmap.close();
  }
  const text=(draft.message||'').trim();
  if(text){
   const scale=width/600;
   const fontSize=Math.max(12,sizeOf(draft)*scale);
   context.font='600 '+fontSize+'px '+fontOf(draft);
   context.fillStyle=colorOf(draft);
   context.textAlign=alignOf(draft);
   context.textBaseline='middle';
   const lines=wrapText(context,text,width*.88);
   const lineHeight=fontSize*1.22;
   const startY=-(lines.length-1)*lineHeight/2;
   context.save();
   context.translate(width/2+((draft.textX||0)/100)*width,height/2+((draft.textY||0)/100)*height);
   context.rotate((draft.textRotation||0)*Math.PI/180);
   lines.forEach((line,index)=>context.fillText(line,0,startY+index*lineHeight));
   context.restore();
  }
  return new Promise(resolve=>canvas.toBlob(blob=>resolve(blob),'image/png'));
 }
 async function download(kind:'print'|'preview'){
  setBusy(true);setError('');setNotice('');
  try{
   const spec=layouts[draft.layout];
   const slots=draft.slots.filter(item=>item.file);
   if(!slots.length&&!draft.message.trim()){setError('Add a photo or a message before downloading artwork.');return}
   const targets: (Slot|null)[]=slots.length?slots:[null];
   for(let index=0;index<targets.length;index++){
    const blob=await renderArtwork(targets[index],kind==='print');
    if(!blob)throw new Error('render');
    const url=URL.createObjectURL(blob);
    const link=document.createElement('a');
    link.href=url;
    link.download='naga-'+draft.layout+'-'+(kind==='print'?'print':'preview')+(targets.length>1?'-'+(index+1):'')+'.png';
    link.click();
    window.setTimeout(()=>URL.revokeObjectURL(url),4000);
   }
   setNotice(kind==='print'?'Print-ready PNG generated at '+spec.dpi+' DPI.':'Preview PNG downloaded.');
  }catch{setError('The artwork could not be generated. Try a different photo.')}
  finally{setBusy(false)}
 }

 return <div className="fields personalise-editor">
  <div className="editor-toolbar">
   <div className="actions" aria-label="Preview mode">
    <button type="button" className={'button compact '+(view==='product'?'':'outline')} aria-pressed={view==='product'} onClick={()=>setView('product')}>Product preview</button>
    <button type="button" className={'button compact '+(view==='print'?'':'outline')} aria-pressed={view==='print'} onClick={()=>setView('print')}>Flat print view</button>
   </div>
   <div className="actions editor-history">
    <button type="button" className="circle" aria-label="Undo" title="Undo" disabled={undo.current.length===0} onClick={undoStep}><Undo2 size={16}/></button>
    <button type="button" className="circle" aria-label="Redo" title="Redo" disabled={redo.current.length===0} onClick={redoStep}><Redo2 size={16}/></button>
    <button type="button" className="button outline compact" onClick={reset}><RotateCcw size={14} aria-hidden/> Reset design</button>
   </div>
  </div>
  <figure className={'design-preview '+(view==='product'?'product-preview':'flat-preview')}>
   {view==='product'&&image&&<img className="mockup-reference" src={image} alt="Product reference"/>}
   <div className={'design-print layout-'+draft.layout} aria-label="Editable artwork">
    {draft.slots.map((photo,i)=><button key={i} className="design-slot" type="button" style={{aspectRatio:format.ratio,touchAction:photo.file?'none':undefined}} aria-label={'Select photo slot '+(i+1)} aria-pressed={active===i} onClick={()=>setActive(i)} onPointerDown={event=>{if(!photo.file)return;setActive(i);undo.current.push(draft);redo.current=[];setHistory(value=>value+1);event.currentTarget.setPointerCapture(event.pointerId);drag.current.set(event.pointerId,{x:event.clientX,y:event.clientY})}} onPointerMove={event=>move(event,i)} onPointerUp={event=>drag.current.delete(event.pointerId)} onPointerCancel={event=>drag.current.delete(event.pointerId)}><Photo slot={photo}/><small>{i+1}</small></button>)}
    <ArtworkText draft={draft}/>
    {!draft.slots.length&&!draft.message&&<p>Enter your engraving text below.</p>}
   </div>
   <figcaption>{view==='product'?'Product reference and artwork preview':'Dashed line marks the suggested safe area. Final placement is confirmed in your proof.'}</figcaption>
  </figure>

  <div className="editor-templates" role="group" aria-label="Design templates">
   {templates.map(template=><button key={template.name} type="button" className={'template-chip'+(draft.template===template.name?' active':'')} onClick={()=>{const {name,...style}=template;setText({...style,template:name})}}>{template.name}</button>)}
  </div>

  {slot&&<>
   <label className="editor-upload"><ImagePlus size={16} aria-hidden/><strong>{slot.file?'Replace photo':'Upload photo'}</strong><input type="file" accept="image/jpeg,image/png,image/webp" onChange={async event=>{
    const file=event.target.files?.[0];if(!file)return;
    if(file.size>10485760||!['image/jpeg','image/png','image/webp'].includes(file.type)){setError('Choose a JPG, PNG or WebP up to 10 MB.');event.target.value='';return;}
    try{const bitmap=await createImageBitmap(file);const {width,height}=bitmap;bitmap.close();setError('');update({...blankSlot(),file,width,height});}
    catch{setError('This photo could not be opened. Try a different image.');}
   }}/></label>
   {slot.file&&<>
    {Math.min(slot.width,slot.height*format.ratio)/slot.zoom<format.width&&<p className="notice" role="status">This crop may print blurry. Try a larger original or zoom out.</p>}
    <div className="design-adjust">
     <label>Zoom<input type="range" min={1} max={3} step={.05} value={slot.zoom} onChange={e=>update({zoom:+e.target.value})}/></label>
     <label>Horizontal position<input type="range" min={-50} max={50} value={slot.x} onChange={e=>update({x:+e.target.value})}/></label>
     <label>Vertical position<input type="range" min={-50} max={50} value={slot.y} onChange={e=>update({y:+e.target.value})}/></label>
     <label>Rotation<input type="range" min={-180} max={180} step={1} value={slot.rotation} onChange={e=>update({rotation:+e.target.value})}/></label>
    </div>
    <div className="actions">
     <button className="button outline compact" type="button" onClick={()=>update({rotation:(slot.rotation+90)%360})}>Rotate 90°</button>
     <button className="button outline compact" type="button" aria-pressed={Boolean(slot.flip)} onClick={()=>update({flip:!slot.flip})}><FlipHorizontal2 size={14} aria-hidden/> Flip</button>
     <button className="button outline compact" type="button" onClick={()=>update({x:0,y:0})}>Centre</button>
     <button className="button outline compact" type="button" onClick={()=>update(blankSlot())}>Remove photo</button>
     {draft.slots.length>1&&<button className="button outline compact" type="button" onClick={swap}>Swap with next slot</button>}
    </div>
   </>}
  </>}

  <div className="editor-text">
   <label><Type size={15} aria-hidden/> {draft.layout==='text'?'Engraving text':'Personal message'}<textarea maxLength={160} rows={2} value={draft.message} onChange={event=>change({...draft,message:event.target.value})}/></label>
   <div className="editor-text-grid">
    <label>Font<select value={fontOf(draft)} onChange={event=>setText({fontFamily:event.target.value})}>{fontOptions.map(font=><option key={font.label} value={font.value}>{font.label}</option>)}</select></label>
    <label>Text size<input type="range" min={16} max={96} step={1} value={sizeOf(draft)} onChange={event=>setText({fontSize:+event.target.value})}/></label>
    <label>Text colour<span className="colour-row">{palette.map(colour=><button key={colour} type="button" className={'colour-swatch'+(colorOf(draft)===colour?' active':'')} style={{background:colour}} aria-label={'Text colour '+colour} aria-pressed={colorOf(draft)===colour} onClick={()=>setText({textColor:colour})}/>)}<input type="color" value={colorOf(draft)} aria-label="Custom text colour" onChange={event=>setText({textColor:event.target.value})}/></span></label>
    <label>Alignment<span className="align-row">{([[ 'left',AlignLeft],['center',AlignCenter],['right',AlignRight]] as const).map(([value,Icon])=><button key={value} type="button" className={'template-chip'+(alignOf(draft)===value?' active':'')} aria-label={'Align text '+value} aria-pressed={alignOf(draft)===value} onClick={()=>setText({textAlign:value})}><Icon size={15}/></button>)}</span></label>
    <label>Text rotation<input type="range" min={-45} max={45} step={1} value={draft.textRotation||0} onChange={event=>change({...draft,textRotation:+event.target.value})}/></label>
    <label>Move text horizontally<input type="range" min={-40} max={40} step={1} value={draft.textX||0} onChange={event=>change({...draft,textX:+event.target.value})}/></label>
    <label>Move text vertically<input type="range" min={-40} max={40} step={1} value={draft.textY||0} onChange={event=>change({...draft,textY:+event.target.value})}/></label>
   </div>
  </div>

  <div className="actions editor-downloads">
   <button type="button" className="button compact" disabled={busy} onClick={()=>download('preview')}><Download size={15} aria-hidden/> {busy?'Preparing…':'Download preview'}</button>
   <button type="button" className="button outline compact" disabled={busy} onClick={()=>download('print')}><Download size={15} aria-hidden/> Download print artwork</button>
  </div>
  {error&&<p role="alert">{error}</p>}
  {notice&&<p className="notice" role="status">{notice}</p>}
 </div>;
}
