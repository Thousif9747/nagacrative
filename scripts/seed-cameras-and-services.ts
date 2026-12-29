import {readFileSync,readdirSync} from 'node:fs';

if(!process.env.PG_CONNECTION_STRING){
 const match=readFileSync('.env.local','utf8').match(/^PG_CONNECTION_STRING=(.+)$/m);
 if(match?.[1])process.env.PG_CONNECTION_STRING=match[1].trim();
}

const cameras=[
 {id:'camera-canon-1200d',slug:'canon-eos-1200d',title:'Canon EOS 1200D',image:'/studio/cameras/canon-eos-1200d.jpg',description:'Canon EOS 1200D DSLR with EF-S 18-55mm kit lens. Available for studio pickup and daily rental.'},
 {id:'camera-canon-1300d',slug:'canon-eos-1300d',title:'Canon EOS 1300D',image:'/studio/cameras/canon-eos-1300d.jpg',description:'Canon EOS 1300D DSLR with EF-S 18-55mm II kit lens. Available for studio pickup and daily rental.'},
 {id:'camera-canon-60d',slug:'canon-eos-60d',title:'Canon EOS 60D',image:'/studio/cameras/canon-eos-60d.jpg',description:'Canon EOS 60D DSLR with EF-S 18-135mm lens. Available for studio pickup and daily rental.'},
 {id:'camera-nikon-d750',slug:'nikon-d750',title:'Nikon D750',image:'/studio/cameras/nikon-d750.jpg',description:'Nikon D750 DSLR with AF-S 24-120mm f/4 G ED VR lens. Available for studio pickup and daily rental.'},
 {id:'camera-canon-2000d-kit',slug:'canon-eos-2000d-55-250mm-kit',title:'Canon EOS 2000D + 55-250mm Kit',image:'/studio/cameras/canon-eos-2000d-55-250mm.jpg',description:'Canon EOS 2000D with 18-55mm STM and EF-S 55-250mm IS II telephoto lens. Available for studio pickup and daily rental.'},
];

const serviceFolders:Record<string,string>={
 'Maternity':'maternity',
 'Wedding':'wedding',
 'Pre-Wedding':'pre-wedding',
 'Baby Shoot':'baby-shoot',
 'Birthday':'birthday-events',
 'Events':'birthday-events',
};
const shootFolders:Record<string,string>={
 'Wedding':'wedding',
 'Pre-Wedding':'pre-wedding',
 'Baby Shoot':'baby',
};
const galleries:Record<string,string[]>={};
for(const [title,folder] of Object.entries(serviceFolders)){
 const servicePhotos=readdirSync('public/studio/services/'+folder).sort().map(file=>'/studio/services/'+folder+'/'+file);
 const shoot=shootFolders[title];
 const shootPhotos=shoot?readdirSync('public/studio/shoots/'+shoot).sort().map(file=>'/studio/shoots/'+shoot+'/'+file):[];
 galleries[title]=[...shootPhotos,...servicePhotos];
}

async function main(){
 const {studioSql}=await import('../lib/neon');
 const sql=studioSql();
 // Replace the old generic rental equipment with the exact camera models supplied by the studio
 await sql`delete from studio_catalog where kind='equipment'`;
 for(const [position,camera] of cameras.entries()){
  const data={category:'Cameras',sku:'NCK-RENT-'+String(position+1).padStart(3,'0'),reference:true,enquiryOnly:true,features:['Aadhaar verification required','Pickup from Malur studio','10% off for bookings over 2 days']};
  await sql`
   INSERT INTO studio_catalog (id,kind,slug,title,description,image,price,position,published,data)
   VALUES (${camera.id},'equipment',${camera.slug},${camera.title},${camera.description},${camera.image},null,${position},true,${JSON.stringify(data)}::jsonb)
  `;
 }
 // Attach real service photos to matching portfolio & photography entries
 const entries=await sql`select id,title,kind,data from studio_catalog where kind in ('portfolio','photo') and published`;
 let attached=0;
 for(const row of entries){
  const gallery=galleries[String(row.title)];
  if(!gallery?.length)continue;
  const existing=Array.isArray(row.data?.gallery)?row.data.gallery.filter((value:unknown):value is string=>typeof value==='string'):[];
  const merged=[...new Set([...existing,...gallery])];
  await sql`update studio_catalog set image=${existing[0]||gallery[0]}, data = data || ${JSON.stringify({category:String(row.title),gallery:merged})}::jsonb where id=${String(row.id)}`;
  attached++;
 }
 // Update category chip images to real service photos
 const categoryImages:Record<string,string>={
  'Wedding':galleries['Wedding'][0],
  'Pre-Wedding Shoot':galleries['Pre-Wedding'][0],
  'Baby Shoot':galleries['Baby Shoot'][0],
  'Maternity':galleries['Maternity'][0],
  'Birthday Events':galleries['Birthday'][0],
 };
 for(const [title,image] of Object.entries(categoryImages)){
  const slug='category-'+title.toLowerCase().replace(/[^a-z0-9]+/g,'-');
  await sql`update studio_catalog set image=${image} where id=${slug} and kind='category'`;
 }
 console.log(`Cameras: ${cameras.length}; service galleries attached to ${attached} entries`);
}
main().catch(error=>{console.error(error);process.exitCode=1});
