import {neon} from '@neondatabase/serverless';
import {Pool} from 'pg';
import {localStudioDb,localStudioEnabled} from './local-studio-db';

type StudioSql=(strings:TemplateStringsArray,...values:unknown[])=>Promise<any[]>;
let postgresPool:Pool|undefined;

function postgresSql():StudioSql{
 if(!postgresPool)postgresPool=new Pool({
  ...(process.env.PG_LOCAL_SOCKET==='true'?{host:'/var/run/postgresql',user:'nck',database:'nck'}:{connectionString:process.env.PG_CONNECTION_STRING,ssl:process.env.PG_SSL==='require'?{rejectUnauthorized:true}:undefined}),
  max:3,idleTimeoutMillis:20000,connectionTimeoutMillis:10000,
 });
 const pool=postgresPool;
 return async(strings,...values)=>{
  const query=strings.reduce((text,part,index)=>text+part+(index<values.length?'$'+(index+1):''),'');
  const result=await pool.query(query,values);
  return result.rows;
 };
}

export function studioSql(){
 if(localStudioEnabled())return (async(strings:TemplateStringsArray,...values:unknown[])=>{
  const query=strings.reduce((sql,part,index)=>sql+part+(index<values.length?'$'+(index+1):''),'');
  const result=await (await localStudioDb()).query(query,values);
  return result.rows;
 }) as StudioSql;
 if(process.env.PG_CONNECTION_STRING||process.env.PG_LOCAL_SOCKET==='true')return postgresSql();
 if(!process.env.DATABASE_URL)throw new Error('Studio database is not configured.');
 return neon(process.env.DATABASE_URL) as StudioSql;
}
