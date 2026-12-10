import Image from 'next/image';

type Props={
 src:string;
 alt:string;
 className?:string;
 sizes?:string;
 priority?:boolean;
 fit?:'cover'|'contain';
 position?:string;
};

/** Image with reserved space, responsive sources and lazy loading.
 * Remote catalogue images are passed through unoptimized when their host is not configured. */
export function OptimizedImage({src,alt,className,sizes='(max-width: 650px) 50vw, 25vw',priority=false,fit='cover',position}:Props){
 if(!src)return null;
 const external=/^https?:\/\//.test(src);
 return <Image src={src} alt={alt} fill sizes={sizes} className={className} priority={priority} loading={priority?undefined:'lazy'} unoptimized={external} style={{objectFit:fit,...(position?{objectPosition:position}:{})}}/>;
}
