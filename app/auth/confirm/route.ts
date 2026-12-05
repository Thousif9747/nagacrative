import {NextRequest,NextResponse} from 'next/server';
import {db} from '../../../lib/supabase';
export async function GET(request:NextRequest){
 const code=request.nextUrl.searchParams.get('code'),client=await db();
 if(code&&client){const {error}=await client.auth.exchangeCodeForSession(code);if(!error)return NextResponse.redirect(new URL('/account',request.url));}
 return NextResponse.redirect(new URL('/account?message=Confirmation+link+could+not+be+verified',request.url));
}
