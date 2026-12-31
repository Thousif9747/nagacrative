'use client';
import {useEffect,useRef,useState} from 'react';
import type {KeyboardEvent,PointerEvent} from 'react';
import {newPrintView} from '../lib/personalisation';
import type {PersonalisationConfig,PrintView} from '../lib/personalisation';
import {applyPrintDrag,clamp} from '../lib/print-area-math';
import {printAreaClipPath} from '../lib/print-shape';
import type {Area,Handle} from '../lib/print-area-math';

type Drag={mode:'move'|Handle;x:number;y:number;area:Area};
const handles:Handle[]=['nw','n','ne','e','se','s','sw','w'];

export function PrintAreaEditor({initial}:{initial?:PersonalisationConfig}){
 const [config,setConfig]=useState<PersonalisationConfig>(initial||{version:1,views:[newPrintView()],photoEnabled:true,textEnabled:true,maxPhotos:1,maxTextLayers:3,maxTextLength:160,minimumImageWidth:1200,charge:0,templates:[]});
 const [index,setIndex]=useState(0),[sample,setSample]=useState('');
 const [zoom,setZoom]=useState(1),[lockAspect,setLockAspect]=useState(false),[snap,setSnap]=useState({x:false,y:false});
 const canvas=useRef<HTMLDivElement>(null);const drag=useRef<Drag|null>(null);
 const view=config.views[index];
 const [localPreviews,setLocalPreviews]=useState<Record<string,string>>({});const previewUrls=useRef<string[]>([]);
 useEffect(()=>()=>previewUrls.current.forEach(url=>URL.revokeObjectURL(url)),[]);
 const showFile=(file:File|undefined,key:string)=>{if(!file)return;const url=URL.createObjectURL(file);previewUrls.current.push(url);setLocalPreviews(v=>({...v,[key]:url}));};
 const update=(patch:Partial<PrintView>)=>setConfig(c=>({...c,views:c.views.map((v,i)=>i===index?{...v,...patch}:v)}));
 const area=(patch:Partial<Area>)=>update({area:{...view.area,...patch}});

 function start(e:PointerEvent<HTMLElement>,mode:'move'|Handle){
  e.preventDefault();e.stopPropagation();
  drag.current={mode,x:e.clientX,y:e.clientY,area:{...view.area}};
  e.currentTarget.setPointerCapture(e.pointerId);
 }
 function move(e:PointerEvent<HTMLElement>){
  const state=drag.current;if(!state||!canvas.current)return;
  const rect=canvas.current.getBoundingClientRect();
  const dx=(e.clientX-state.x)*100/rect.width,dy=(e.clientY-state.y)*100/rect.height;
  const result=applyPrintDrag(state.area,state.mode,dx,dy,{ratio:view.printWidth/view.printHeight,lockAspect});
  setSnap(result.snap);area(result.area);
 }
 function nudge(e:KeyboardEvent<HTMLButtonElement>){
  const step=e.shiftKey?5:1,a=view.area;let patch:Partial<Area>|null=null;
  if(e.key==='ArrowLeft')patch={x:clamp(a.x-step,0,100-a.width)};
  else if(e.key==='ArrowRight')patch={x:clamp(a.x+step,0,100-a.width)};
  else if(e.key==='ArrowUp')patch={y:clamp(a.y-step,0,100-a.height)};
  else if(e.key==='ArrowDown')patch={y:clamp(a.y+step,0,100-a.height)};
  else if(e.key==='+'||e.key==='=')patch={width:clamp(a.width+step,2,100-a.x),height:clamp(a.height+step,2,100-a.y)};
  else if(e.key==='-')patch={width:clamp(a.width-step,2,100-a.x),height:clamp(a.height-step,2,100-a.y)};
  else if(e.key==='Home')patch={x:clamp(50-a.width/2,0,100-a.width),y:clamp(50-a.height/2,0,100-a.height)};
  if(patch){e.preventDefault();area(patch)}
 }
 const end=()=>{drag.current=null;setSnap({x:false,y:false})};
 return <fieldset className="print-config fields"><legend>Product mockup &amp; printable area</legend><input type="hidden" name="personalisation" value={JSON.stringify(config)}/><p>Drag the highlighted box to position it. Use any of its 8 handles to resize; arrow keys nudge by 1% (Shift for 5%). Check the print size in inches before saving.</p>
 <div className="actions">{config.views.map((v,i)=><button type="button" className="button outline compact" key={v.id} aria-pressed={index===i} onClick={()=>setIndex(i)}>{v.label}</button>)}<button type="button" className="button outline compact" disabled={config.views.length>=6} onClick={()=>{setConfig(c=>({...c,views:[...c.views,newPrintView(c.views.length)]}));setIndex(config.views.length);}}>Add view</button>{config.views.length>1&&<button type="button" className="text-action" onClick={()=>{setConfig(c=>({...c,views:c.views.filter((_,i)=>i!==index)}));setIndex(0);}}>Remove view</button>}</div>
 <label>View name<input value={view.label} onChange={e=>update({label:e.target.value})}/></label>
 <label>Variant for this view (optional)<input value={view.variant} onChange={e=>update({variant:e.target.value})}/></label>
 <label>Upload blank mockup<input type="file" name={'mockup-'+index} accept="image/jpeg,image/png,image/webp" onChange={e=>showFile(e.target.files?.[0],view.id)}/></label>
 <label>Blank mockup URL<input value={view.mockup} onChange={e=>update({mockup:e.target.value})} placeholder="/studio/blank-mug.png or uploaded media URL"/></label>
 <label>Upload transparent overlay<input type="file" name={'overlay-'+index} accept="image/png,image/webp"/></label>
 <label>Transparent foreground overlay URL<input value={view.overlay} onChange={e=>update({overlay:e.target.value})}/></label>
 <label>Upload transparent mask<input type="file" name={'mask-'+index} accept="image/png,image/webp"/></label>
 <label>Print mask URL (transparent PNG/WebP)<input value={view.mask} onChange={e=>update({mask:e.target.value})}/></label>
 <div className="print-area-toolbar"><div className="actions"><button type="button" className="button outline compact" onClick={()=>area({x:clamp(50-view.area.width/2,0,100-view.area.width),y:clamp(50-view.area.height/2,0,100-view.area.height)})}>Centre</button><button type="button" className="button outline compact" onClick={()=>area({x:10,y:10,width:80,height:80})}>Safe area</button><button type="button" className="button outline compact" onClick={()=>area({x:25,y:25,width:50,height:50,rotation:0})}>Reset</button><label className="admin-check"><input type="checkbox" checked={lockAspect} onChange={e=>setLockAspect(e.target.checked)}/> Lock ratio</label></div><div className="actions"><button type="button" className="button outline compact" aria-label="Zoom out" onClick={()=>setZoom(z=>Math.max(1,z-.25))}>−</button><span>{Math.round(zoom*100)}%</span><button type="button" className="button outline compact" aria-label="Zoom in" onClick={()=>setZoom(z=>Math.min(2,z+.25))}>+</button></div></div>
 <div className="print-shape-bar" role="group" aria-label="Print area shape">
  {([['ellipse','Round'],['rectangle','Rectangular'],['rounded','Box'],['heart','Heart']] as const).map(([shape,label])=><button type="button" key={shape} className={'shape-option'+(view.area.shape===shape?' active':'')} aria-pressed={view.area.shape===shape} onClick={()=>area({shape})}><span className={'shape-icon shape-icon-'+shape} aria-hidden="true"/><strong>{label}</strong></button>)}
 </div>
 <div className="print-area-viewport"><div className="print-area-canvas" ref={canvas} style={{transform:'scale('+zoom+')',transformOrigin:'top left'}}>{(localPreviews[view.id]||view.mockup)?<img src={localPreviews[view.id]||view.mockup} alt="Blank product mockup"/>:<div className="print-area-empty">Add a blank mockup to position its print area.</div>}
  {snap.x&&<span className="print-guide print-guide-v" aria-hidden="true"/>}{snap.y&&<span className="print-guide print-guide-h" aria-hidden="true"/>}
  <button type="button" className="print-area-box" tabIndex={0} aria-label="Drag or nudge printable area" onKeyDown={nudge} onPointerDown={e=>start(e,'move')} onPointerMove={move} onPointerUp={end} onPointerCancel={end} style={{left:view.area.x+'%',top:view.area.y+'%',width:view.area.width+'%',height:view.area.height+'%',borderRadius:view.area.shape==='ellipse'?'50%':view.area.shape==='rounded'?'12%':0,clipPath:printAreaClipPath(view.area.shape),transform:'rotate('+view.area.rotation+'deg)',backgroundImage:sample?'url("'+sample+'")':undefined}}><span>{sample?'Sample preview':'Printable area'}</span></button>
  {handles.map(h=><button type="button" key={h} className={'print-handle print-handle-'+h} aria-label={'Resize printable area '+h} onPointerDown={e=>start(e,h)} onPointerMove={move} onPointerUp={end} onPointerCancel={end}/>)}
 </div></div>
 <label>Sample artwork URL · preview only<input value={sample} onChange={e=>setSample(e.target.value)} placeholder="Paste an image URL to check placement"/></label>
 <div className="admin-field-pair"><label>Shape<select value={view.area.shape} onChange={e=>area({shape:e.target.value as Area['shape']})}><option value="ellipse">Round</option><option value="rectangle">Rectangular</option><option value="rounded">Box</option><option value="heart">Heart</option></select></label><label>Angle<input type="number" min={-45} max={45} value={view.area.rotation} onChange={e=>area({rotation:Number(e.target.value)})}/></label><label>Print width (inches)<input type="number" min="0.5" max="60" step="0.01" value={view.printWidth} onChange={e=>update({printWidth:Number(e.target.value)})}/></label><label>Print height (inches)<input type="number" min="0.5" max="60" step="0.01" value={view.printHeight} onChange={e=>update({printHeight:Number(e.target.value)})}/></label><label>Output DPI<input type="number" min={72} max={600} value={view.dpi} onChange={e=>update({dpi:Number(e.target.value)})}/></label><label>Personalisation charge (₹)<input type="number" min="0" step="0.01" value={config.charge/100} onChange={e=>setConfig(c=>({...c,charge:Math.round(Number(e.target.value)*100)}))}/></label></div>
 <div className="admin-field-pair"><label>X (%)<input type="number" min="0" max="99" step="0.1" value={view.area.x} onChange={e=>area({x:clamp(Number(e.target.value),0,100-view.area.width)})}/></label><label>Y (%)<input type="number" min="0" max="99" step="0.1" value={view.area.y} onChange={e=>area({y:clamp(Number(e.target.value),0,100-view.area.height)})}/></label><label>Width (%)<input type="number" min="1" max="100" step="0.1" value={view.area.width} onChange={e=>area({width:clamp(Number(e.target.value),1,100-view.area.x)})}/></label><label>Height (%)<input type="number" min="1" max="100" step="0.1" value={view.area.height} onChange={e=>area({height:clamp(Number(e.target.value),1,100-view.area.y)})}/></label></div>
 <label className="admin-check"><input type="checkbox" checked={config.photoEnabled} onChange={e=>setConfig(c=>({...c,photoEnabled:e.target.checked}))}/> Enable photo tools</label>
 <label className="admin-check"><input type="checkbox" checked={config.textEnabled} onChange={e=>setConfig(c=>({...c,textEnabled:e.target.checked}))}/> Enable text tools</label>
 <div className="admin-field-pair">{(['maxPhotos','maxTextLayers','maxTextLength','minimumImageWidth'] as const).map(key=><label key={key}>{({maxPhotos:'Maximum photos',maxTextLayers:'Maximum text layers',maxTextLength:'Maximum characters per layer',minimumImageWidth:'Minimum photo width (pixels)'})[key]}<input type="number" min={key==='maxTextLength'?1:0} max={key==='maxPhotos'?12:key==='maxTextLayers'?8:key==='maxTextLength'?500:10000} value={config[key]} onChange={e=>setConfig(c=>({...c,[key]:Number(e.target.value)}))}/></label>)}</div>
 <details><summary>Product design templates</summary><div className="fields">{config.templates.map((t,i)=><div className="panel fields" key={t.id}><label>Template name<input value={t.label} onChange={e=>setConfig(c=>({...c,templates:c.templates.map((v,k)=>k===i?{...v,label:e.target.value}:v)}))}/></label><label>Suggested message<input value={t.message} onChange={e=>setConfig(c=>({...c,templates:c.templates.map((v,k)=>k===i?{...v,message:e.target.value}:v)}))}/></label><label>Text colour<input type="color" value={t.color} onChange={e=>setConfig(c=>({...c,templates:c.templates.map((v,k)=>k===i?{...v,color:e.target.value}:v)}))}/></label><button type="button" onClick={()=>setConfig(c=>({...c,templates:c.templates.filter((_,k)=>k!==i)}))}>Remove template</button></div>)}<button type="button" className="button outline compact" disabled={config.templates.length>=24} onClick={()=>setConfig(c=>({...c,templates:[...c.templates,{id:crypto.randomUUID(),label:'New template',message:'',color:'#171717'}]}))}>Add template</button></div></details>
 </fieldset>;
}
