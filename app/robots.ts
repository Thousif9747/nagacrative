import type {MetadataRoute} from 'next';
export default function robots():MetadataRoute.Robots {const url=process.env.NEXT_PUBLIC_SITE_URL;if(process.env.NAGA_DEMO==='true')return {rules:{userAgent:'*',disallow:'/'}};return {rules:{userAgent:'*',allow:'/',disallow:['/admin','/cart','/orders','/account','/bookings','/search']},sitemap:url?new URL('/sitemap.xml',url).toString():undefined}}
