'use client';
import {T} from './t';
import {useLanguage} from './language-provider';
import {useEffect,useRef,useState} from 'react';
import type {PointerEvent} from 'react';
import {Download,FlipHorizontal2,RotateCcw,Undo2,Redo2,AlignLeft,AlignCenter,AlignRight,ImagePlus,Type,Sparkles} from 'lucide-react';
import {ArtworkSurface,MockupArtwork} from './artwork-surface';
import {draftTextLayers,viewSlots,renderProductPreview,renderFlatArtwork,canvasBlob,printBlob} from '../lib/artwork';
import {blankSlot,defaultPhotoFilters,layouts,loadDraft,photoFilterCss,photoFilterPresets} from '../lib/design-draft';
import type {Draft,Slot,TextAlign,Layout} from '../lib/design-draft';
import type {PrintView} from '../lib/personalisation';

const fontOptions=[
 {label:'Studio serif',value:'Georgia, "Times New Roman", serif'},
 {label:'Clean sans',value:'Inter, Arial, "Helvetica Neue", sans-serif'},
 {label:'Soft sans',value:'"Trebuchet MS", Verdana, sans-serif'},
 {label:'Classic',value:'"Times New Roman", Times, serif'},
 {label:'Mono',value:'"Courier New", Courier, monospace'},
];
const palette=['#171717','#ffffff','#f5b82e','#7c3aed','#0f766e','#b91c1c','#1d4ed8'];
function flatView(layout:Draft['layout']):PrintView{
 const spec=layouts[layout];
 return {id:'flat',label:'Flat',variant:'',mockup:'',overlay:'',mask:'',area:{x:0,y:0,width:100,height:100,shape:'rectangle',rotation:0},printWidth:spec.printWidth,printHeight:Math.max(.5,Math.round(spec.printWidth/spec.ratio*100)/100),dpi:spec.dpi};
}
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
const fallbackMockups:Record<Layout,{image:string;area:PrintView['area']}>= {
 frame:{image:'/studio/frame.jpg',area:{x:30,y:20,width:42,height:67,shape:'rectangle',rotation:0}},
 collage:{image:'/studio/mdf-photo-collage.jpg',area:{x:10,y:39,width:83,height:36,shape:'rectangle',rotation:0}},
 round:{image:'/studio/product-views/round-mirror-front.jpg',area:{x:19,y:13,width:64,height:64,shape:'ellipse',rotation:0}},
 mug:{image:'/studio/ceramic-photo-mug.jpg',area:{x:24,y:30,width:46,height:55,shape:'rounded',rotation:0}},
 text:{image:'/studio/name-board.jpg',area:{x:22,y:35,width:58,height:28,shape:'rounded',rotation:0}},
 tee:{image:'/studio/tee.jpg',area:{x:37,y:39,width:30,height:32,shape:'rounded',rotation:0}},
 cushion:{image:'/studio/cushion.jpg',area:{x:23,y:24,width:54,height:54,shape:'rounded',rotation:0}},
 phone:{image:'/studio/phone-case.jpg',area:{x:34,y:28,width:34,height:56,shape:'rounded',rotation:0}},
 keyring:{image:'/studio/keyring.jpg',area:{x:38,y:52,width:27,height:27,shape:'ellipse',rotation:0}},
 acrylic:{image:'/studio/frame.jpg',area:{x:30,y:20,width:42,height:67,shape:'rectangle',rotation:0}},
 bottle:{image:'/studio/personalised-bottle.jpg',area:{x:39,y:35,width:25,height:45,shape:'rounded',rotation:0}},
 canvas:{image:'/studio/canvas.jpg',area:{x:14,y:8,width:71,height:75,shape:'rectangle',rotation:0}},
};
function fallbackView(draft:Draft,image:string):PrintView|undefined{
 if(!image)return undefined;
 const fallback=fallbackMockups[draft.layout],format=layouts[draft.layout];
 return {id:'preview',label:'Preview',variant:'',mockup:fallback.image,overlay:'',mask:'',area:fallback.area,printWidth:format.printWidth,printHeight:format.printWidth/format.ratio,dpi:format.dpi};
}

function Photo({slot}:{slot:Slot}){
 const [url,setUrl]=useState('');
 useEffect(()=>{
  if(!slot.file){setUrl('');return}
  const next=URL.createObjectURL(slot.file);
  setUrl(next);
  return()=>URL.revokeObjectURL(next);
 },[slot.file]);
 const transform='translate('+slot.x+'%, '+slot.y+'%) scale('+slot.zoom+') scaleX('+(slot.flip?-1:1)+') rotate('+slot.rotation+'deg)';
 return url?<img src={url} alt="Your uploaded photograph" draggable={false} style={{transform,filter:photoFilterCss(slot.filters)||undefined}}/>:<span>Add a photo</span>;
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
 if(draft.personalisation){const view=draft.personalisation.views.find(v=>v.id===draft.activeView)||draft.personalisation.views[0];return <MockupArtwork draft={draft} view={view}/>;}
 return <div className="design-preview flat-preview">
  {draft.variant&&<p>{draft.variant}</p>}
  <div className={'design-print layout-'+draft.layout}>{draft.slots.map((slot,i)=><div className="design-slot" key={i} style={{aspectRatio:layouts[draft.layout].ratio}}><Photo slot={slot}/></div>)}<ArtworkText draft={draft}/></div>
 </div>;
}

export function DesignEditor({draft,change,image}:{draft:Draft;change:(draft:Draft)=>void;image:string}){
 const {translate}=useLanguage();
 const [activeText,setActiveText]=useState(0);
 const [active,setActive]=useState(0),[view,setView]=useState<'product'|'print'>('product'),[error,setError]=useState('');
 const [notice,setNotice]=useState(''),[busy,setBusy]=useState(false);
 const undo=useRef<Draft[]>([]),redo=useRef<Draft[]>([]);
 const [,setHistory]=useState(0);
 const drag=useRef(new Map<number,{x:number;y:number}>());
 const slot=draft.slots[active];
 const format=layouts[draft.layout];
 const config=draft.personalisation;
 const productView=config?.views.find(v=>v.id===draft.activeView)||config?.views[0]||fallbackView(draft,image);
 const uploadedPhotos=draft.slots.filter(item=>item.file).length;
 const requiredPhotos=draft.slots.length;
 const printWidth=productView?.printWidth||format.printWidth;
 const printHeight=productView?.printHeight||format.printWidth/format.ratio;
 const selectedDpi=slot?.file?Math.round(Math.min(slot.width,slot.height*printWidth/printHeight)/printWidth/slot.zoom):0;
 const textLayers=draftTextLayers(draft);
 const selectedText=textLayers[activeText];
 const textStyle=selectedText?{...draft,fontFamily:selectedText.fontFamily,fontSize:selectedText.fontSize,textColor:selectedText.color,textAlign:selectedText.align,textRotation:selectedText.rotation,textX:selectedText.x,textY:selectedText.y}:draft;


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
 const setText=(patch:Partial<Draft>)=>{
  setError('');const layers=draftTextLayers(draft);const current=layers[activeText]||{id:crypto.randomUUID(),text:'',fontFamily:fontOptions[0].value,fontSize:36,color:'#171717',align:'center' as const,weight:600 as const,x:0,y:0,rotation:0,viewId:productView?.id};
  const next={...current,...(patch.message!==undefined?{text:patch.message}:{}),...(patch.fontFamily?{fontFamily:patch.fontFamily}:{}),...(patch.fontSize?{fontSize:patch.fontSize}:{}),...(patch.textColor?{color:patch.textColor}:{}),...(patch.textAlign?{align:patch.textAlign}:{}),...(patch.textRotation!==undefined?{rotation:patch.textRotation}:{}),...(patch.textX!==undefined?{x:patch.textX}:{}),...(patch.textY!==undefined?{y:patch.textY}:{})};
  layers[activeText]=next;commit({...draft,...patch,textLayers:layers,message:layers.map(l=>l.text).join('\n')});
 };
 const selectText=(index:number)=>{setActiveText(index);const l=textLayers[index];if(l)change({...draft,fontFamily:l.fontFamily,fontSize:l.fontSize,textColor:l.color,textAlign:l.align,textRotation:l.rotation,textX:l.x,textY:l.y});};
 function undoStep(){const previous=undo.current.pop();if(!previous)return;redo.current.push(draft);setHistory(value=>value+1);change(previous)}
 function redoStep(){const next=redo.current.pop();if(!next)return;undo.current.push(draft);setHistory(value=>value+1);change(next)}
 function reset(){commit({...draft,slots:draft.slots.map(s=>({...blankSlot(),viewId:s.viewId})),message:'',textLayers:[],fontFamily:undefined,fontSize:undefined,textColor:undefined,textAlign:undefined,textRotation:undefined,textX:undefined,textY:undefined,template:undefined})}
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
 async function download(kind:'print'|'preview'){
  setBusy(true);setError('');setNotice('');
  try{
   if(!draft.slots.some(slot=>slot.file)&&!draftTextLayers(draft).some(l=>l.text.trim()))throw Error('Add a photo or message first.');
   const views=config?.views||[flatView(draft.layout)];
   for(const productView of views){
    const blob=kind==='print'?await printBlob(draft,productView):config?await canvasBlob(await renderProductPreview(draft,productView)):await canvasBlob(await renderFlatArtwork(draft,productView));
    const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download='naga-'+kind+'-'+productView.label.toLowerCase().replace(/[^a-z0-9]+/g,'-')+'.png';link.click();window.setTimeout(()=>URL.revokeObjectURL(url),4000);
   }
   setNotice(kind==='print'?'Artwork exported at the configured physical dimensions and DPI. Original image quality is unchanged.':config?'Product mockup preview downloaded.':'Flat artwork preview downloaded.');
  }catch(error){setError(error instanceof Error?error.message:'The artwork could not be generated.')}
  finally{setBusy(false)}
 }

 return <div className="fields personalise-editor">
  <div className="editor-toolbar">
   <div className="actions" aria-label="Preview mode">
    <button type="button" className={'button compact '+(view==='product'?'':'outline')} aria-pressed={view==='product'} onClick={()=>setView('product')}><T k="editor.productPreview">Product preview</T></button>
    <button type="button" className={'button compact '+(view==='print'?'':'outline')} aria-pressed={view==='print'} onClick={()=>setView('print')}><T k="editor.printView">Flat print view</T></button>
   </div>
   <div className="actions editor-history">
    <button type="button" className="circle" aria-label="Undo" title="Undo" disabled={undo.current.length===0} onClick={undoStep}><Undo2 size={16}/></button>
    <button type="button" className="circle" aria-label="Redo" title="Redo" disabled={redo.current.length===0} onClick={redoStep}><Redo2 size={16}/></button>
    <button type="button" className="button outline compact" onClick={reset}><RotateCcw size={14} aria-hidden/> <T k="editor.reset">Reset design</T></button>
   </div>
  </div>
  {config&&<div className="actions" aria-label="Product views">{config.views.filter(v=>!v.variant||v.variant===draft.variant).map(v=><button type="button" key={v.id} className="button outline compact" aria-pressed={productView?.id===v.id} onClick={()=>{change({...draft,activeView:v.id});setActive(draft.slots.findIndex(slot=>slot.viewId===v.id));}}>{v.label}</button>)}</div>}
  <figure className={'design-preview '+(view==='product'?'product-preview':'flat-preview')}>
   {productView?<div className="configured-artwork" onPointerDown={event=>{if(active<0||!slot?.file)return;undo.current.push(draft);redo.current=[];event.currentTarget.setPointerCapture(event.pointerId);drag.current.set(event.pointerId,{x:event.clientX,y:event.clientY});}} onPointerMove={event=>move(event,active)} onPointerUp={event=>drag.current.delete(event.pointerId)} onPointerCancel={event=>drag.current.delete(event.pointerId)} style={{touchAction:slot?.file?'none':undefined}}>{view==='product'?<MockupArtwork draft={draft} view={productView}/>:<ArtworkSurface draft={draft} view={productView}/>}</div>:<div className={'design-print layout-'+draft.layout} aria-label="Editable artwork">
    {draft.slots.map((photo,i)=><button key={i} className="design-slot" type="button" style={{aspectRatio:format.ratio,touchAction:photo.file?'none':undefined}} aria-label={'Select photo slot '+(i+1)} aria-pressed={active===i} onClick={()=>setActive(i)} onPointerDown={event=>{if(!photo.file)return;setActive(i);undo.current.push(draft);redo.current=[];setHistory(value=>value+1);event.currentTarget.setPointerCapture(event.pointerId);drag.current.set(event.pointerId,{x:event.clientX,y:event.clientY})}} onPointerMove={event=>move(event,i)} onPointerUp={event=>drag.current.delete(event.pointerId)} onPointerCancel={event=>drag.current.delete(event.pointerId)}><Photo slot={photo}/><small>{i+1}</small></button>)}
    <ArtworkText draft={draft}/>
    {!draft.slots.length&&!draft.message&&<p>Enter your engraving text below.</p>}
   </div>}
   <figcaption>{view==='product'?'Approximate product preview. The studio confirms the final print proof.':'Dashed line marks the suggested safe area. Final placement is confirmed in your proof.'}</figcaption>
  </figure>

  {config&&<div className="actions" aria-label="Photo slots">{viewSlots(draft,productView?.id).map(({index})=><button key={index} type="button" className="button outline compact" aria-pressed={active===index} onClick={()=>setActive(index)}>{draft.slots.length===2&&draft.layout==='collage'?(index===0?'Left photo':'Right photo'):'Photo '+(index+1)}</button>)}</div>}
  {draft.slots.length>1&&<p className="editor-photo-note">Add {draft.slots.length} separate photos. Select each position above, then upload its photo. Each appears in the product preview.</p>}
  <div className="editor-readiness" role="status" aria-live="polite"><strong>{requiredPhotos===0?'Text design':`${uploadedPhotos} of ${requiredPhotos} photos added`}</strong><span>{requiredPhotos===0?'Add your message to complete the design.':uploadedPhotos<requiredPhotos?'Add the remaining photo'+(requiredPhotos-uploadedPhotos===1?'':'s')+' before ordering.':'All photo positions are filled.'}</span>{slot?.file&&<small>Selected photo: about {selectedDpi} DPI at print size · {selectedDpi>=200?'Ready for a sharp print':selectedDpi>=150?'Usable; a larger photo would be sharper':'Choose a larger photo or zoom out for a clearer print'}</small>}</div>
  <div className="editor-templates" role="group" aria-label="Design templates">
   {(config?config.templates.map(t=>({name:t.label,message:t.message,fontFamily:fontOptions[0].value,textColor:t.color,textAlign:'center' as const,textRotation:0})):templates).map(template=><button key={template.name} type="button" className={'template-chip'+(draft.template===template.name?' active':'')} onClick={()=>{const {name,...style}=template;setText({...style,template:name})}}>{template.name}</button>)}
  </div>

  {slot&&config?.photoEnabled!==false&&<>
   <label className="editor-upload"><ImagePlus size={16} aria-hidden/><strong>{translate(slot.file?'editor.replace':'editor.upload')}</strong><input type="file" accept="image/jpeg,image/png,image/webp" onChange={async event=>{
    const file=event.target.files?.[0];if(!file)return;
    if(file.size>10485760||!['image/jpeg','image/png','image/webp'].includes(file.type)){setError(translate('editor.fileError'));event.target.value='';return;}
    try{const bitmap=await createImageBitmap(file);const {width,height}=bitmap;bitmap.close();if(width*height>40000000)throw Error('Photo exceeds the 40 megapixel limit.');setError('');update({...blankSlot(),viewId:slot.viewId,file,width,height});}
    catch{setError(translate('editor.corrupt'));}
   }}/></label>
   {slot.file&&<>
    {Math.min(slot.width,slot.height*(productView?productView.printWidth/productView.printHeight:format.ratio))/slot.zoom<(productView?Math.max(config?.minimumImageWidth||0,productView.printWidth*productView.dpi):format.width)&&<p className="notice" role="status">This crop may print blurry. Try a larger original or zoom out.</p>}
    <details className="editor-tool-panel"><summary>Adjust photo <span>Zoom, move, rotate</span></summary><div className="design-adjust">
     <label><T k="editor.zoom">Zoom</T><input type="range" min={1} max={3} step={.05} value={slot.zoom} onChange={e=>update({zoom:+e.target.value})}/></label>
     <label><T k="editor.positionX">Horizontal position</T><input type="range" min={-50} max={50} value={slot.x} onChange={e=>update({x:+e.target.value})}/></label>
     <label><T k="editor.positionY">Vertical position</T><input type="range" min={-50} max={50} value={slot.y} onChange={e=>update({y:+e.target.value})}/></label>
     <label><T k="editor.rotation">Rotation</T><input type="range" min={-180} max={180} step={1} value={slot.rotation} onChange={e=>update({rotation:+e.target.value})}/></label>
    </div>
    <div className="actions editor-photo-actions">
     <button className="button outline compact" type="button" aria-pressed={slot.fit==='contain'} onClick={()=>update({fit:'contain',zoom:1,x:0,y:0,rotation:0,flip:false})}>Fit photo</button>
     <button className="button outline compact" type="button" aria-pressed={slot.fit!=='contain'} onClick={()=>update({fit:'cover',zoom:1,x:0,y:0,rotation:0,flip:false})}>{draft.layout==='mug'?'Cover whole mug':'Fill print area'}</button>
     <button className="button outline compact" type="button" onClick={()=>update({rotation:(slot.rotation+90)%360})}><T k="editor.rotate">Rotate 90°</T></button>
     <button className="button outline compact" type="button" aria-pressed={Boolean(slot.flip)} onClick={()=>update({flip:!slot.flip})}><FlipHorizontal2 size={14} aria-hidden/> Flip</button>
     <button className="button outline compact" type="button" onClick={()=>update({x:0,y:0})}><T k="editor.centre">Centre</T></button>
     <button className="button outline compact" type="button" onClick={()=>update({...blankSlot(),viewId:slot.viewId})}><T k="editor.remove">Remove photo</T></button>
     {draft.slots.length>1&&<button className="button outline compact" type="button" onClick={swap}>Swap with next slot</button>}
    </div>
    <p className="editor-fit-hint">Photo cropped? Choose <strong>Fit photo</strong> to show the entire image, or <strong>{draft.layout==='mug'?'Cover whole mug':'Fill print area'}</strong> to crop to the shape.</p>
    <div className="editor-filters">
     <div className="filter-header"><span><Sparkles size={15} aria-hidden/> Photo filters</span><button type="button" onClick={()=>update({filters:{...defaultPhotoFilters}})}>Reset</button></div>
     <div className="filter-presets" role="group" aria-label="Photo filter presets">{photoFilterPresets.map(preset=>{
      const current=slot.filters||defaultPhotoFilters;
      const active=Object.entries(preset.filters).every(([key,value])=>current[key as keyof typeof defaultPhotoFilters]===value);
      return <button type="button" key={preset.name} className={'filter-preset'+(active?' active':'')} aria-pressed={active} onClick={()=>update({filters:{...preset.filters}})}><span className={'filter-swatch swatch-'+preset.name.toLowerCase().replace(/[^a-z0-9]+/g,'-')} style={{filter:photoFilterCss(preset.filters)}}/><span>{preset.name}</span></button>;
     })}</div>
     <div className="filter-sliders">
      {([['Brightness','brightness',50,150,'%'],['Contrast','contrast',50,150,'%'],['Saturation','saturate',0,200,'%'],['Warmth','warmth',-100,100,'']] as const).map(([label,key,min,max,suffix])=>{
       const value=(slot.filters||defaultPhotoFilters)[key];
       const pct=Math.round((value-min)/(max-min)*100);
       return <label className="filter-slider" key={key}><span className="filter-slider-top"><span>{label}</span><output>{value>0&&key==='warmth'?'+':''}{value}{suffix}</output></span><input type="range" min={min} max={max} value={value} style={{'--pct':pct+'%'} as React.CSSProperties} onChange={e=>update({filters:{...(slot.filters||defaultPhotoFilters),[key]:+e.target.value}})}/></label>;
      })}
     </div>
    </div></details>
   </>}
  </>}

  {config?.textEnabled!==false&&<div className="editor-text"><div className="actions">{textLayers.map((layer,i)=><button type="button" className="button outline compact" key={layer.id} aria-pressed={i===activeText} onClick={()=>selectText(i)}>Text {i+1}</button>)}<button type="button" className="button outline compact" disabled={textLayers.length>=(config?.maxTextLayers||8)} onClick={()=>{const layers=[...textLayers,{id:crypto.randomUUID(),text:'Your text',fontFamily:fontOptions[0].value,fontSize:36,color:'#171717',align:'center' as const,weight:600 as const,x:0,y:0,rotation:0,viewId:productView?.id}];setActiveText(layers.length-1);commit({...draft,textLayers:layers,message:layers.map(l=>l.text).join('\n')});}}>Add text layer</button>{textLayers.length>0&&<button type="button" className="text-action" onClick={()=>{const layers=textLayers.filter((_,i)=>i!==activeText);setActiveText(0);commit({...draft,textLayers:layers,message:layers.map(l=>l.text).join('\n')});}}>Delete selected text</button>}</div>
   <label><Type size={15} aria-hidden/> {draft.layout==='text'?'Engraving text':'Personal message'}<textarea maxLength={config?.maxTextLength||160} rows={2} value={textLayers[activeText]?.text||''} onChange={event=>setText({message:event.target.value})}/></label>
   <details className="editor-tool-panel"><summary>Style your text <span>Font, colour, position</span></summary><div className="editor-text-grid">
    <label><T k="editor.font">Font</T><select value={fontOf(textStyle)} onChange={event=>setText({fontFamily:event.target.value})}>{fontOptions.map(font=><option key={font.label} value={font.value}>{font.label}</option>)}</select></label>
    <label><T k="editor.size">Text size</T><input type="range" min={16} max={96} step={1} value={sizeOf(textStyle)} onChange={event=>setText({fontSize:+event.target.value})}/></label>
    <label><T k="editor.colour">Text colour</T><span className="colour-row">{palette.map(colour=><button key={colour} type="button" className={'colour-swatch'+(colorOf(textStyle)===colour?' active':'')} style={{background:colour}} aria-label={'Text colour '+colour} aria-pressed={colorOf(textStyle)===colour} onClick={()=>setText({textColor:colour})}/>)}<input type="color" value={colorOf(textStyle)} aria-label="Custom text colour" onChange={event=>setText({textColor:event.target.value})}/></span></label>
    <label><T k="editor.align">Alignment</T><span className="align-row">{([[ 'left',AlignLeft],['center',AlignCenter],['right',AlignRight]] as const).map(([value,Icon])=><button key={value} type="button" className={'template-chip'+(alignOf(textStyle)===value?' active':'')} aria-label={'Align text '+value} aria-pressed={alignOf(textStyle)===value} onClick={()=>setText({textAlign:value})}><Icon size={15}/></button>)}</span></label>
    <label><T k="editor.textRotation">Text rotation</T><input type="range" min={-45} max={45} step={1} value={textStyle.textRotation||0} onChange={event=>setText({textRotation:+event.target.value})}/></label>
    <label><T k="editor.textX">Move text horizontally</T><input type="range" min={-40} max={40} step={1} value={textStyle.textX||0} onChange={event=>setText({textX:+event.target.value})}/></label>
    <label><T k="editor.textY">Move text vertically</T><input type="range" min={-40} max={40} step={1} value={textStyle.textY||0} onChange={event=>setText({textY:+event.target.value})}/></label>
   </div></details>
  </div>}

  <div className="actions editor-downloads">
   <button type="button" className="button compact" disabled={busy} onClick={()=>download('preview')}><Download size={15} aria-hidden/> {busy?'Preparing…':'Download preview'}</button>
   <button type="button" className="button outline compact" disabled={busy} onClick={()=>download('print')}><Download size={15} aria-hidden/> Download print artwork</button>
  </div>
  {error&&<p role="alert">{error}</p>}
  {notice&&<p className="notice" role="status">{notice}</p>}
 </div>;
}
