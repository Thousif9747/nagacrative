'use client';
export function AdminLogin({local,oidc,error}:{local:boolean;oidc:boolean;error?:string}){
 return <>
  {local&&<form className="fields" method="post" action="/api/admin/auth/local-login"><label>Owner email<input type="email" name="email" autoComplete="username" required/></label><label>Password<input type="password" name="password" autoComplete="current-password" required/></label><button className="button compact" type="submit">Sign in to studio</button><small>Restricted to the approved owner email in the studio database.</small></form>}
  {oidc&&<a className="button compact" href="/api/admin/auth/login">Sign in with approved studio identity</a>}
  {!local&&!oidc&&<div className="notice" role="status">Studio admin authentication is not configured. Set the PostgreSQL connection and either owner password credentials or an OIDC identity provider before signing in; access stays closed until then.</div>}
  {error&&<p role="alert" className="notice">{error}</p>}
 </>;
}
