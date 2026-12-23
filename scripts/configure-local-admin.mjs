import {randomBytes,scryptSync} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';

const file='.env.local';
const owner='nagacreatingking123@gmail.com';
const password=randomBytes(18).toString('base64url');
const salt=randomBytes(16);
const hash=scryptSync(password,salt,64).toString('hex');
const values={
 NAGA_ADMIN_PREVIEW:'true',
 STUDIO_LOCAL_ADMIN_EMAIL:owner,
 STUDIO_LOCAL_ADMIN_PASSWORD_HASH:`${salt.toString('hex')}:${hash}`,
 STUDIO_LOCAL_ADMIN_SECRET:randomBytes(48).toString('base64url'),
};
let contents='';try{contents=readFileSync(file,'utf8')}catch{}
for(const [key,value] of Object.entries(values)){
 const line=`${key}=${value}`;
 const pattern=new RegExp(`^${key}=.*$`,'m');
 contents=pattern.test(contents)?contents.replace(pattern,line):contents.trimEnd()+`\n${line}\n`;
}
writeFileSync(file,contents);
console.log(`Local admin email: ${owner}`);
console.log(`Local admin password: ${password}`);
console.log('The password is stored only as a scrypt hash in .env.local.');
