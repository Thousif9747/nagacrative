/** Normalised heart outline used by CSS clip-path and Canvas2D exports. */
export const heartPoints:[number,number][]=[
 [.5,.97],[.43,.91],[.33,.82],[.22,.71],[.12,.59],[.05,.47],[.02,.36],[.03,.25],
 [.09,.15],[.18,.09],[.28,.07],[.36,.11],[.43,.18],[.5,.27],[.57,.18],[.64,.11],
 [.72,.07],[.82,.09],[.91,.15],[.97,.25],[.98,.36],[.95,.47],[.88,.59],[.78,.71],
 [.67,.82],[.57,.91],
];

export function heartClipPath():string{
 return 'polygon('+heartPoints.map(([x,y])=>(x*100).toFixed(1)+'% '+(y*100).toFixed(1)+'%').join(',')+')';
}

export function printAreaClipPath(shape?:string):string|undefined{
 if(shape==='ellipse')return 'ellipse(50% 50% at 50% 50%)';
 if(shape==='rounded')return 'inset(0 round 12%)';
 if(shape==='heart')return heartClipPath();
 return undefined;
}

export function heartCanvasPath(width:number,height:number):Path2D{
 const path=new Path2D();
 heartPoints.forEach(([x,y],index)=>{if(index===0)path.moveTo(x*width,y*height);else path.lineTo(x*width,y*height)});
 path.closePath();
 return path;
}
