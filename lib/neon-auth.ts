import {createNeonAuth} from '@neon/auth/next/server';
/** Customer-facing auth only. Admin uses lib/studio-auth.ts and never imports this. */
export function studioAuth(){
 if(!process.env.NEON_AUTH_BASE_URL||!process.env.NEON_AUTH_COOKIE_SECRET)throw new Error('Customer authentication is not configured.');
 return createNeonAuth({baseUrl:process.env.NEON_AUTH_BASE_URL,cookies:{secret:process.env.NEON_AUTH_COOKIE_SECRET}});
}
