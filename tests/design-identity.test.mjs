import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFile} from 'node:fs/promises';
const require=createRequire(import.meta.url);require('tsx/cjs');
const identity=require('../lib/design-identity.ts');

test('design-identity preserves customer Neon auth separation and trusted origin checks',async()=>{
 const source=await readFile(new URL('../lib/design-identity.ts',import.meta.url),'utf8');
 assert.ok(source.includes("from './neon-auth'"),'customer auth must come from neon-auth');
 assert.equal(source.includes("from './studio-auth'"),false,'admin auth module must not be imported');
 assert.ok(source.includes("scope:'neon:'"),'existing Neon customer session scope preserved');
 assert.ok(source.includes("scope:'supabase:'"),'existing Supabase customer session scope preserved');
 assert.ok(source.includes("scope:'guest:'"),'existing guest design scope preserved');
 assert.equal(identity.trustedMutation(new Request('https://studio.example.invalid/api',{method:'POST',headers:{origin:'https://studio.example.invalid'}})),true);
 assert.equal(identity.trustedMutation(new Request('https://studio.example.invalid/api',{method:'POST',headers:{origin:'https://evil.invalid'}})),false);
 assert.equal(identity.trustedMutation(new Request('https://studio.example.invalid/api',{method:'POST'})),false);
});
