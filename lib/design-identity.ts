import {cookies} from 'next/headers';
import {createHash,randomBytes} from 'node:crypto';
import {db} from './supabase';
import {studioAuth} from './studio-auth';
export async function designIdentity(createGuest=false){
 const supabase=await db();if(supabase){const {data:{user}}=await supabase.auth.getUser();if(user)return {scope:'supabase:'+user.id,email:user.email||'',authenticated:true};}
 if(process.env.NEON_AUTH_BASE_URL&&process.env.NEON_AUTH_COOKIE_SECRET){const {data:session}=await studioAuth().getSession();if(session?.user&&session.user.emailVerified)return {scope:'neon:'+session.user.id,email:session.user.email,authenticated:true};}
 const jar=await cookies();let token=jar.get('naga-design-session')?.value;
 if(!token&&createGuest){token=randomBytes(32).toString('hex');jar.set('naga-design-session',token,{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax',path:'/',maxAge:60*60*24*30});}
 return token&&/^[0-9a-f]{64}$/.test(token)?{scope:'guest:'+createHash('sha256').update(token).digest('hex'),email:'',authenticated:false}:null;
}
export function trustedMutation(request:Request){const origin=request.headers.get('origin');return !!origin&&origin===new URL(request.url).origin;}
