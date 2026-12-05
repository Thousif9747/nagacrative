import {createNeonAuth} from '@neon/auth/next/server';
import {studioSql} from './neon';
export function studioAuth(){
 if(!process.env.NEON_AUTH_BASE_URL||!process.env.NEON_AUTH_COOKIE_SECRET)throw new Error('Studio authentication is not configured.');
 return createNeonAuth({baseUrl:process.env.NEON_AUTH_BASE_URL,cookies:{secret:process.env.NEON_AUTH_COOKIE_SECRET}});
}
export async function studioOwner(){
 const {data:session}=await studioAuth().getSession();
 if(!session?.user||!session.user.emailVerified)return null;
 const rows=await studioSql()`select email from studio_owners where lower(email)=lower(${session.user.email})`;
 return rows.length?session.user:null;
}
export async function requireStudioOwner(){const user=await studioOwner();if(!user)throw new Error('Owner access required.');return user;}
