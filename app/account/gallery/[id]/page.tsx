import {db} from '../../../../lib/supabase';
import {notFound} from 'next/navigation';
import Link from 'next/link';
import {selectGalleryPhoto,uploadGalleryPhoto} from '../../../actions';
export const metadata={title:'Private Gallery',robots:{index:false,follow:false}};
export default async function Gallery({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<{message?:string}>}){
 const [{id},{message}]=await Promise.all([params,searchParams]);
 const client=await db();if(!client||!(await client.auth.getUser()).data.user)notFound();
 const [gallery,access]=await Promise.all([client.from('galleries').select('*,gallery_photos(id,caption,gallery_selections(photo_id))').eq('id',id).maybeSingle(),client.rpc('studio_owner')]);
 if(!gallery.data)notFound();
 const row=gallery.data,owner=access.data===true;
 const photos=row.gallery_photos as {id:string;caption:string;gallery_selections:unknown}[];
 const selected=(p:(typeof photos)[number])=>Array.isArray(p.gallery_selections)?p.gallery_selections.length>0:Boolean(p.gallery_selections);
 return <main className="wrap"><nav className="crumb"><Link href={owner?'/admin':'/bookings'}>{owner?'Admin':'Bookings'}</Link> / Private gallery</nav><div className="banner"><h1>{row.title}</h1><p>{photos.filter(selected).length} / {row.selection_limit} selected for album printing</p></div>
 {message&&<p role="status" className="notice">{message}</p>}
 {owner&&<form className="fields panel" action={uploadGalleryPhoto}><input type="hidden" name="gallery" value={id}/><label>Gallery photograph<input type="file" name="file" required accept="image/jpeg,image/png,image/webp"/></label><label>Caption<input name="caption" maxLength={200}/></label><button className="button compact">Upload photograph</button></form>}
 <div className="cards">{photos.map(photo=><article key={photo.id} className="card"><a href={'/account/gallery/photo/'+photo.id} className="card-img"><img src={'/account/gallery/photo/'+photo.id} alt={photo.caption||'Studio gallery photograph'} loading="lazy"/></a><div className="card-copy"><p>{photo.caption}</p>{owner?<p>{selected(photo)?'Selected for printing':''}</p>:<form action={selectGalleryPhoto}><input type="hidden" name="id" value={photo.id}/><input type="hidden" name="gallery" value={id}/><input type="hidden" name="selected" value={String(!selected(photo))}/><button className={'button compact '+(selected(photo)?'outline':'')}>{selected(photo)?'Remove from album':'Select for album'}</button></form>}</div></article>)}</div>{!photos.length&&<p className="empty">There are no photographs in this gallery yet.</p>}</main>
}
