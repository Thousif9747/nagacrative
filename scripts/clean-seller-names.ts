import {readdir,readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';

const seller=/\s*(?:\||[-–—]\s*)?\b(?:chethu\s*creations|my\s*album\s*zone)\b\s*/gi;

function clean(value:string):string{
 return value
  .replace(/\b(?:from|by)\s+(?:chethu\s*creations|my\s*album\s*zone)\b\.?/gi,'')
  .replace(seller,' ')
  .replace(/\s*\|\s*$/,'')
  .replace(/\s+\./g,'.')
  .replace(/[ \t]{2,}/g,' ')
  .trim();
}

async function main(){
 const docs=join(process.cwd(),'docs');
 const files=(await readdir(docs)).filter(name=>/^chethu-.*\.json$/i.test(name)).sort();
 let changed=0;
 for(const file of files){
  const path=join(docs,file);
  const rows=JSON.parse(await readFile(path,'utf8'));
  if(!Array.isArray(rows))continue;
  let fileChanged=0;
  for(const row of rows){
   for(const key of ['name','description','title'] as const){
    if(typeof row[key]==='string'){
     const next=clean(row[key]);
     if(next!==row[key]){row[key]=next;fileChanged++}
    }
   }
  }
  if(fileChanged){await writeFile(path,JSON.stringify(rows,null,2)+'\n','utf8');changed+=fileChanged;console.log(`${file}: cleaned ${fileChanged} fields`)}
 }
 console.log(`Total fields cleaned: ${changed}`);
}
main();
