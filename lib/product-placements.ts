import type {Layout} from './design-draft';
import type {PrintView} from './personalisation';

type Area=PrintView['area'];
const area=(x:number,y:number,width:number,height:number,shape:Area['shape']='rectangle'):Area=>({x,y,width,height,shape,rotation:0});

/** Product-photo coordinates are percentages of the shipped mockup image. */
export function productPlacement(name:string,layout:Layout):Area|undefined{
 const title=name.toLowerCase();
 if(layout==='mug')return undefined; // Mug previews use a clean, measured mockup.
 if(/\bpen\b/.test(title)&&!title.includes('gift set'))return area(25,45,27,10);
 if(title.includes('pink heart magic mirror'))return area(37,23,58,58,'ellipse');
 if(title.includes('flower-shaped magic mirror'))return area(27,17,44,48,'ellipse');
 if(title.includes('heart-shaped magic mirror'))return area(28,20,46,48,'ellipse');
 if(title.includes('round magic mirror')||title.includes('gold-rim circle photo frame'))return area(14,10,72,72,'ellipse');
 if(title.includes('rectangular magic mirror'))return area(39.5,20.5,31,53);
 if(title.includes('photo wall clock'))return area(30,31,40,40,'ellipse');
 if(title.includes('photo keychain')||title.includes('photo keyring'))return area(12,31,48,42,title.includes('circle')||title.includes('round')?'ellipse':'rounded');
 if(title.includes('teddy bear pillow'))return area(33,42,34,30,'rounded');
 if(title.includes('fur pillow'))return area(33,25,45,46);
 if(title.includes('photo frame')&&title.includes('acrylic'))return area(23,7,54,85);
 if(title.includes('photo frame')&&title.includes('20x30'))return area(25,10,50,80);
 if(title.includes('photo frame'))return area(24,14,52,72);
 if(title.includes('rotating photo cube'))return area(30,25,39,44);
 if(title.includes('photo lamp'))return area(29,23,43,50,title.includes('heart')?'ellipse':'rounded');
 if(title.includes('mobile back cover'))return area(50,30,30,60,'rounded');
 if(title.includes('t-shirt')||title.includes('jersey'))return area(35,28,30,37);
 if(title.includes('corporate gift set')||title.includes('gift combo'))return area(18,18,42,52);
 if(title.includes('water bottle')||title.includes('smart cup'))return area(39,38,22,36,'rounded');
 if(title.includes('photo album'))return area(24,20,52,58);
 if(layout==='cushion')return area(30,28,40,42);
 if(layout==='bottle')return area(39,38,22,36,'rounded');
 if(layout==='tee')return area(35,28,30,37);
 if(layout==='phone')return area(50,30,30,60,'rounded');
 if(layout==='keyring')return area(20,25,50,50,'ellipse');
 if(layout==='round')return area(18,14,64,64,'ellipse');
 if(layout==='frame'||layout==='acrylic')return area(24,14,52,72);
 return area(20,20,60,60);
}
