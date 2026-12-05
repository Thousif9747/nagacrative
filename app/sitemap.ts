import type {MetadataRoute} from 'next';
import {getCatalog} from '../lib/catalog';
import {paths} from '../components/store';
export default async function sitemap():Promise<MetadataRoute.Sitemap>{
 const origin=process.env.NEXT_PUBLIC_SITE_URL;if(!origin)return [];
 const {entries,demo}=await getCatalog();if(demo)return [];
 return ['/',...Object.entries(paths).filter(([k])=>!['division','occasion'].includes(k)).map(([,path])=>path),'/contact',...entries.filter(e=>paths[e.kind]&&e.kind!=='occasion'||e.kind==='page').map(e=>(paths[e.kind]||'/pages')+'/'+e.slug)].map(path=>({url:new URL(path,origin).toString()}));
}
