import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {PGlite} from '@electric-sql/pglite';

type LocalGlobal=typeof globalThis&{__nckLocalStudioDb?:Promise<PGlite>};

export function localStudioEnabled(){
 return process.env.NODE_ENV==='development'&&process.env.NAGA_ADMIN_PREVIEW==='true';
}

export function localStudioDb():Promise<PGlite>{
 if(!localStudioEnabled())throw new Error('Local studio database is disabled.');
 const scope=globalThis as LocalGlobal;
 scope.__nckLocalStudioDb??=(async()=>{
  const db=new PGlite(join(process.cwd(),'.naga-local-db'));
  await db.exec(await readFile(join(process.cwd(),'db','001_studio.sql'),'utf8'));
  await db.exec(await readFile(join(process.cwd(),'db','002_customer_designs.sql'),'utf8'));
  const owner=(process.env.STUDIO_LOCAL_ADMIN_EMAIL||'').trim().toLowerCase();
  if(owner)await db.query('insert into studio_owners(email) values($1) on conflict do nothing',[owner]);
  const existing=await db.query<{count:number}>('select count(*)::int as count from studio_catalog');
  if(existing.rows[0]?.count===0){
   const [{sample},{loadReferenceEntries}]=await Promise.all([import('./catalog'),import('./reference-catalogue')]);
   const entries=[...sample.filter(entry=>entry.kind!=='product'),...await loadReferenceEntries()];
   for(const entry of entries){
    await db.query('insert into studio_catalog(id,kind,slug,title,description,image,price,position,published,data) values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10::jsonb) on conflict (kind,slug) do nothing',
     [entry.kind+'-'+entry.slug,entry.kind,entry.slug,entry.title,entry.description,entry.image,entry.price,entry.position,entry.published,JSON.stringify(entry.data)]);
   }
  }
  return db;
 })();
 return scope.__nckLocalStudioDb;
}
