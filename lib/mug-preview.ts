import type {PrintView} from './personalisation';

const importedMugArea={x:28,y:31,width:40,height:49,shape:'rectangle' as const,rotation:0};

/** Imported mug photos contain sample artwork, so use a clean mug for customer previews. */
export function mugPreviewView(view:PrintView,layout:string):PrintView{
 if(layout!=='mug'||!view.mockup.startsWith('/product-photos/chethu-mugs/'))return view;
 const importedArea=view.area.x===10&&view.area.y===12&&view.area.width===60&&view.area.height===76;
 return {...view,mockup:'/studio/ceramic-photo-mug.jpg',area:importedArea?importedMugArea:{...view.area,shape:'rectangle'}};
}
