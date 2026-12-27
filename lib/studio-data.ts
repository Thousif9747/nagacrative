import type {Entry} from './catalog';
import {localStudioEnabled} from './local-studio-db';

export type StudioSql=(strings:TemplateStringsArray,...values:unknown[])=>Promise<any[]>;
export type StudioOwner={email:string};
export type StudioCatalogRow=Entry&{created_at?:string;updated_at?:string};

/** Admin data never uses the Neon serverless driver. Explicit Postgres config is required. */
export function studioDataConfigured():boolean{
 return localStudioEnabled()||Boolean(process.env.PG_CONNECTION_STRING||process.env.PG_LOCAL_SOCKET==='true');
}
export async function requireStudioSql():Promise<StudioSql>{
 if(!studioDataConfigured())throw new Error('Studio admin database is not configured. Set PG_CONNECTION_STRING or PG_LOCAL_SOCKET=true for the AWS PostgreSQL backend.');
 const {studioSql}=await import('./neon');
 return studioSql() as StudioSql;
}

export function createStudioData(getSql:()=>Promise<StudioSql>){
 const sql=async(strings:TemplateStringsArray,...values:unknown[])=>{
  const run=()=>getSql().then(fn=>fn(strings,...values));
  try{return await run()}
  catch(error){
   const message=error instanceof Error?error.message:String(error);
   if(!/ECONNRESET|ETIMEDOUT|ECONNREFUSED|Connection terminated|timeout expired|connection is closed/i.test(message))throw error;
   await new Promise(resolve=>setTimeout(resolve,250));
   return run();
  }
 };
 return {
  async ownerByEmail(email:string):Promise<StudioOwner|null>{
   const rows=await sql`select email from studio_owners where lower(email)=lower(${email})`;
   return rows.length?{email:String(rows[0].email)}:null;
  },
  async stats():Promise<{kind:string;total:number;live:number}[]>{
   return (await sql`select kind,count(*)::int as total,count(*) filter(where published)::int as live from studio_catalog where kind<>'media' group by kind`).map(row=>({kind:String(row.kind),total:Number(row.total),live:Number(row.live)}));
  },
  async categories():Promise<string[]>{
   return (await sql`select title from studio_catalog where kind='category' order by position,title`).map(row=>String(row.title));
  },
  async rows(kind:string,term:string,page:number):Promise<StudioCatalogRow[]>{
   const like='%'+term+'%';
   return (await sql`select * from studio_catalog where kind=${kind} and (title ilike ${like} or slug ilike ${like}) order by position,created_at desc limit 24 offset ${(page-1)*24}`) as StudioCatalogRow[];
  },
  async count(kind:string,term:string):Promise<number>{
   const like='%'+term+'%';
   const rows=await sql`select count(*)::int as count from studio_catalog where kind=${kind} and (title ilike ${like} or slug ilike ${like})`;
   return Number(rows[0]?.count||0);
  },
  async row(id:string,kind:string):Promise<StudioCatalogRow|undefined>{
   const rows=await sql`select * from studio_catalog where id=${id} and kind=${kind}`;
   return rows[0] as StudioCatalogRow|undefined;
  },
  async rowById(id:string):Promise<StudioCatalogRow|undefined>{
   const rows=await sql`select * from studio_catalog where id=${id}`;
   return rows[0] as StudioCatalogRow|undefined;
  },
  async activity():Promise<{id:number;action:string;record_id:string;owner_email:string;created_at:string}[]>{
   return (await sql`select * from studio_audit order by created_at desc limit 8`) as any[];
  },
  async audit(ownerEmail:string,action:string,recordId:string):Promise<void>{
   await sql`insert into studio_audit(owner_email,action,record_id) values(${ownerEmail},${action},${recordId})`;
  },
  async orders():Promise<any[]>{
   return await sql`select * from studio_orders order by created_at desc limit 100`;
  },
  async advanceOrder(id:string,status:string):Promise<boolean>{
   const rows=await sql`update studio_orders set status=${status} where id=${id} and ((status='placed' and ${status} in ('processing','cancelled')) or (status='processing' and ${status} in ('ready','cancelled')) or (status='ready' and ${status}='completed')) returning id`;
   return rows.length>0;
  },
  async upsertRecord(record:{id:string;kind:string;slug:string;title:string;description:string;image:string;price:number|null;position:number;published:boolean;data:Record<string,unknown>}):Promise<void>{
   await sql`insert into studio_catalog(id,kind,slug,title,description,image,price,position,published,data) values(${record.id},${record.kind},${record.slug},${record.title},${record.description},${record.image},${record.price},${record.position},${record.published},${JSON.stringify(record.data)}::jsonb) on conflict(id) do update set slug=excluded.slug,title=excluded.title,description=excluded.description,image=excluded.image,price=excluded.price,position=excluded.position,published=excluded.published,data=excluded.data,updated_at=now()`;
  },
  async togglePublication(id:string):Promise<string|undefined>{
   const rows=await sql`update studio_catalog set published=not published,updated_at=now() where id=${id} returning kind`;
   return rows[0]?.kind?String(rows[0].kind):undefined;
  },
 };
}
export const studioData=createStudioData(requireStudioSql);
