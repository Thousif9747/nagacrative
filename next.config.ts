import type {NextConfig} from 'next';
const supabaseUrl=process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseHost=supabaseUrl&&/^https?:\/\//.test(supabaseUrl)?new URL(supabaseUrl):null;
const config:NextConfig={
 outputFileTracingIncludes:{'/*':['./docs/local-product-catalogue-full.json','./public/product-photos/**/*']},
 distDir:process.env.NAGA_BUILD_DIR||'.next',
 output:process.env.NAGA_PORTABLE==='true'?'standalone':undefined,
 env:{NAGA_DEMO:process.env.NAGA_DEMO||'false'},
 images:{remotePatterns:supabaseHost?[{protocol:supabaseHost.protocol.slice(0,-1) as 'http'|'https',hostname:supabaseHost.hostname,pathname:'/storage/v1/object/public/**'}]:[]},
 experimental:{serverActions:{bodySizeLimit:'11mb'}},
 async headers(){return [{source:'/:path*',headers:[{key:'X-Content-Type-Options',value:'nosniff'},{key:'Referrer-Policy',value:'strict-origin-when-cross-origin'},{key:'X-Frame-Options',value:'DENY'},...(process.env.NAGA_DEMO==='true'?[{key:'X-Robots-Tag',value:'noindex, nofollow'}]:[])]}]}
};
export default config;
