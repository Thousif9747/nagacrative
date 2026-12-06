import {readFile} from 'node:fs/promises';
import {neon} from '@neondatabase/serverless';
import {getCatalog} from '../lib/catalog';
async function main(){
 const connection=process.env.DATABASE_URL;if(!connection)throw new Error('DATABASE_URL required');
 const sql=neon(connection);const schema=await readFile('db/001_studio.sql','utf8');
 for(const statement of schema.split(';').map(s=>s.trim()).filter(Boolean))await sql.query(statement);
 delete process.env.DATABASE_URL;
 const {entries}=await getCatalog();process.env.DATABASE_URL=connection;
 const categories=[...new Set(entries.filter(e=>e.kind==='product').map(e=>String(e.data.category)))];
 const additions=categories.map((category,i)=>({id:'category-'+i,kind:'category',slug:category.toLowerCase().replace(/[^a-z0-9]+/g,'-'),title:category,description:'',image:'',price:null,position:i,published:true,data:{}}));
 const heroes=[['Gifts with a personal touch','Your memories. Your everyday favourites.','/studio/product-views/photo-mug-front.jpg','/gifts'],['Photography & Films','Your people. Your story. Beautifully captured.','/studio/wedding.jpg','/photography'],['Graphic Design','Fresh ideas for brands and big occasions.','/studio/logo-design.jpg','/design'],['Camera Rentals','The gear for your next great idea.','/studio/camera.jpg','/rentals']].map(([title,caption,image,href],i)=>({id:'hero-'+i,kind:'hero',slug:'studio-hero-'+i,title,description:caption,image,price:null,position:i,published:true,data:{caption,href}}));
 const settings={id:'studio-settings',kind:'settings',slug:'studio',title:'NAGA Creative Studio',description:'Gifts & Graphic Studio · Malur, Karnataka',image:'',price:null,position:0,published:true,data:{phone:'+91 7676100579',whatsapp:'+91 7676100579',address:'Municipal Office, Nehru Extension, Malur, Karnataka 563130, India',location:'Malur, Karnataka'}};
 const rows=[...entries.filter(e=>e.kind!=='hero').map(e=>({...e,published:true})),...additions,...heroes,settings];
 for(let i=0;i<rows.length;i+=100){const batch=rows.slice(i,i+100);await sql`insert into studio_catalog(id,kind,slug,title,description,image,price,position,published,data) select x.id,x.kind,x.slug,x.title,x.description,x.image,x.price,x.position,x.published,x.data from jsonb_to_recordset(${JSON.stringify(batch)}::jsonb) as x(id text,kind text,slug text,title text,description text,image text,price bigint,position integer,published boolean,data jsonb) on conflict(id) do nothing`;}
 await sql`insert into studio_owners(email) values('nagacreatingking123@gmail.com') on conflict do nothing`;
 const counts=await sql`select kind,count(*)::int as total from studio_catalog group by kind order by kind`;console.log(counts);
}
main().catch(()=>{console.error('Catalogue migration failed. Check the database connection and schema.');process.exitCode=1;});
