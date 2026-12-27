import {readdir,readFile,writeFile,mkdir} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {join} from 'node:path';

type Row={slug:string;name:string;price:number;originalPrice?:number;image:string;category?:string;description?:string};
const docs=join(process.cwd(),'docs');
const pub=join(process.cwd(),'public');

async function main(){
 const download=process.argv.includes('--download');
 const files=(await readdir(docs)).filter(f=>/^chethu-.*\.json$/i.test(f)).sort();
 let total=0,ok=0,missing=0;
 const summary:string[]=[];
 for(const file of files){
  const rows:Row[]=JSON.parse(await readFile(join(docs,file),'utf8'));
  if(!Array.isArray(rows)){summary.push(`${file}: skipped (not an array)`);continue}
  const folder=file.replace(/\.json$/i,'').replace(/^chethu-/,'');
  let fileOk=0,fileMissing=0;
  for(const [i,row] of rows.entries()){
   total++;
   const problems:string[]=[];
   if(!row.slug)problems.push('missing slug');
   if(!row.name)problems.push('missing name');
   if(!Number.isFinite(row.price)||row.price<0)problems.push('invalid price');
   if(!row.image)problems.push('missing image');
   if(problems.length){console.error(`  ${file}[${i}]: ${problems.join(', ')}`);missing++;fileMissing++;continue}
   const ext=(new URL(row.image).pathname.split('.').at(-1)||'png').toLowerCase();
   const safeExt=['jpg','jpeg','png','webp'].includes(ext)?(ext==='jpeg'?'jpg':ext):'png';
   const base=folder==='mugs'&&file==='chethu-mugs.json'
    ?`/product-photos/chethu-mugs/${row.slug}`
    :`/product-photos/chethu/${folder}/${row.slug}`;
   const candidates=[safeExt,...['webp','png','jpg'].filter(candidate=>candidate!==safeExt)].map(candidate=>`${base}.${candidate}`);
   let localRel=candidates.find(candidate=>existsSync(join(pub,candidate)));
   if(!localRel){
    if(download&&/^https?:\/\//.test(row.image)){
     await mkdir(join(pub,'product-photos',folder==='mugs'&&file==='chethu-mugs.json'?'chethu-mugs':'chethu/'+folder),{recursive:true});
     const res=await fetch(row.image);
     if(res.ok){
      const bytes=Buffer.from(await res.arrayBuffer());
      const contentType=res.headers.get('content-type')||'';
      const actual=contentType.includes('webp')||bytes.subarray(0,4).toString()==='RIFF'?'webp':safeExt;
      localRel=`${base}.${actual}`;
      await writeFile(join(pub,localRel),bytes);
      console.log(`  downloaded ${row.slug} (${actual})`);
     }else{console.error(`  ${row.slug}: image download failed (${res.status})`);missing++;fileMissing++;continue}
    }else{console.error(`  ${row.slug}: missing local image ${base}.(${candidates.join('|')})`);missing++;fileMissing++;continue}
   }
   ok++;fileOk++;
  }
  summary.push(`${file}: ${fileOk}/${rows.length} ready (category folder: ${folder})`);
 }
 console.log('\n=== CHETHU IMPORT CHECK ===');
 console.log(summary.join('\n'));
 console.log(`TOTAL: ${ok}/${total} products ready${missing?`, ${missing} issues`:''}`);
 if(missing)process.exitCode=1;
}
main();
