import {createServerClient} from '@supabase/ssr';
import {NextRequest,NextResponse} from 'next/server';
export async function proxy(request:NextRequest){
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
 let response=NextResponse.next({request});
 if(!url||!key)return response;
 const client=createServerClient(url,key,{cookies:{
  getAll:()=>request.cookies.getAll(),
  setAll:values=>{
   for(const {name,value} of values)request.cookies.set(name,value);
   response=NextResponse.next({request});
   for(const {name,value,options} of values)response.cookies.set(name,value,options);
  }
 }});
 await client.auth.getUser();
 return response;
}
export const config={matcher:['/admin/:path*','/account/:path*','/orders/:path*','/bookings/:path*','/cart/:path*']};
