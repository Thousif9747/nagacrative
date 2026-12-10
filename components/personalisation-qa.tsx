'use client';
import {useState} from 'react';
import {DesignEditor} from './design-editor';
import {PrintAreaEditor} from './print-area-editor';
import {blankSlot} from '../lib/design-draft';
import type {Draft} from '../lib/design-draft';
import {newPrintView} from '../lib/personalisation';
import type {PersonalisationConfig} from '../lib/personalisation';
const config:PersonalisationConfig={version:1,views:[{...newPrintView(),mockup:'/qa/mockup',area:{x:24,y:29,width:40,height:43,shape:'rounded',rotation:0}}],photoEnabled:true,textEnabled:true,maxPhotos:1,maxTextLayers:3,maxTextLength:160,minimumImageWidth:1200,charge:0,templates:[{id:'test',label:'Birthday',message:'Happy Birthday',color:'#007c83'}]};
export function PersonalisationQa(){const [draft,setDraft]=useState<Draft>({layout:'mug',slots:[{...blankSlot(),viewId:'view-1'}],message:'',variant:'Standard',personalisation:config,activeView:'view-1'});return <div className="fields"><section className="panel"><h2>Customer editor test</h2><DesignEditor draft={draft} change={setDraft} image="/qa/mockup"/></section><form className="panel fields" onSubmit={e=>e.preventDefault()}><h2>Admin area editor test</h2><PrintAreaEditor initial={config}/></form></div>;}
