import {readFileSync} from 'node:fs';
import {mkdir,open,rename,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
import {z} from 'zod';
import {freeze} from '../packages/engine/src/registry.js';
import {TemplatePinSchema,pinCustomTemplateDeck,resolveCustomTemplateDeck} from './custom-template-pool.js';
import {TEMPLATE_FORMAT} from './custom-template-policy.js';
import type {CustomTemplatePool} from './custom-template-pool.js';

export const CUSTOM_TEMPLATE_DECK_LIMIT=2*1024*1024;
const revision=z.number().int().nonnegative().safe();
const FileSchema=z.strictObject({schemaVersion:z.literal(2),kind:z.literal('idc-custom-template-decks'),format:z.strictObject({id:z.literal(TEMPLATE_FORMAT.id),revision:z.literal(1)}),pool:z.strictObject({projectId:z.uuid(),projectRevision:z.number().int().positive().safe(),sha256:z.string().regex(/^[a-f0-9]{64}$/)}),policy:z.strictObject({id:z.string(),revision:z.number().int().positive().safe(),sha256:z.string().regex(/^[a-f0-9]{64}$/)}),revision,decks:z.strictObject({a:z.array(TemplatePinSchema),b:z.array(TemplatePinSchema)})});
export type CustomTemplateDeckFile=z.infer<typeof FileSchema>;
type Result={ok:true;file:CustomTemplateDeckFile}|{ok:false;reason:'invalid-input'|'conflict'|'storage-error';message:string};
const text=(value:CustomTemplateDeckFile)=>JSON.stringify(value,null,2)+'\n';
function parse(pool:CustomTemplatePool,input:string){
 if(typeof input!=='string'||Buffer.byteLength(input,'utf8')>CUSTOM_TEMPLATE_DECK_LIMIT)throw Error('Deck custom vượt 2 MiB.');
 const f=FileSchema.parse(JSON.parse(input));
 if(f.pool.projectId!==pool.projectId||f.pool.projectRevision!==pool.projectRevision||f.pool.sha256!==pool.sha256||JSON.stringify(f.policy)!==JSON.stringify(pool.policy))throw Error('Deck khác snapshot pool; giữ file cũ, không tự rebase.');
 resolveCustomTemplateDeck(pool,f.decks.a);resolveCustomTemplateDeck(pool,f.decks.b);
 return freeze(f);
}
/** Directory is trusted local configuration. This file is never a.json/b.json.
 * Empty revision 0 is an unsaved draft, not an invented playable starter deck.
 */
export function createCustomTemplateDeckStore(pool:CustomTemplatePool,directory?:string){
 const path=directory?join(directory,'custom-decks.json'):undefined;
 const read=()=>{try{const bytes=readFileSync(path!);if(bytes.length>CUSTOM_TEMPLATE_DECK_LIMIT)throw Error('Oversize');const f=parse(pool,new TextDecoder('utf-8',{fatal:true}).decode(bytes));if(!f.revision)throw Error('Unsaved file');return f;}catch(e){if((e as NodeJS.ErrnoException).code==='ENOENT')return null;throw Error('Không đọc được deck custom; giữ nguyên file để kiểm tra.');}};
 let current:CustomTemplateDeckFile=path?read()??freeze({schemaVersion:2,kind:'idc-custom-template-decks',format:TEMPLATE_FORMAT,pool:{projectId:pool.projectId,projectRevision:pool.projectRevision,sha256:pool.sha256},policy:pool.policy,revision:0,decks:{a:[],b:[]}}):freeze({schemaVersion:2,kind:'idc-custom-template-decks',format:TEMPLATE_FORMAT,pool:{projectId:pool.projectId,projectRevision:pool.projectRevision,sha256:pool.sha256},policy:pool.policy,revision:0,decks:{a:[],b:[]}});
 let queue=Promise.resolve();
 const save=(expectedRevision:number,input:unknown):Promise<Result>=>{
  let candidate:CustomTemplateDeckFile['decks'];
  try{revision.parse(expectedRevision);const v=z.strictObject({a:z.unknown(),b:z.unknown()}).parse(input);candidate={a:[...pinCustomTemplateDeck(pool,v.a)],b:[...pinCustomTemplateDeck(pool,v.b)]};}catch{return Promise.resolve({ok:false,reason:'invalid-input',message:'Deck custom không hợp lệ; giữ bản đã lưu.'});}
  const operation=queue.then(async():Promise<Result>=>{
   if(expectedRevision!==current.revision||current.revision===Number.MAX_SAFE_INTEGER)return{ok:false,reason:'conflict',message:'Revision deck custom đã đổi hoặc hết miền số an toàn.'};
   const next=freeze({...current,revision:current.revision+1,decks:candidate});const serialized=text(next);
   if(Buffer.byteLength(serialized,'utf8')>CUSTOM_TEMPLATE_DECK_LIMIT)return{ok:false,reason:'invalid-input',message:'Deck custom vượt 2 MiB; giữ bản cũ.'};
   if(path){const lockPath=path+'.lock',temporary=path+'.tmp-'+randomUUID();let lock:Awaited<ReturnType<typeof open>>|undefined;
    try{
     await mkdir(directory!,{recursive:true});
     try{lock=await open(lockPath,'wx');}catch(e){if((e as NodeJS.ErrnoException).code==='EEXIST')return{ok:false,reason:'conflict',message:'Deck custom đang được ghi.'};throw e;}
     const disk=read();if((disk?.revision??0)!==current.revision||(disk&&JSON.stringify(disk)!==JSON.stringify(current)))return{ok:false,reason:'conflict',message:'File deck custom đã đổi; mở lại trước khi lưu.'};
     const handle=await open(temporary,'wx');try{await handle.writeFile(serialized,'utf8');await handle.sync();}finally{await handle.close();}await rename(temporary,path);
    }catch{return{ok:false,reason:'storage-error',message:'Không lưu được deck custom; giữ bản cũ.'};}
    finally{await rm(temporary,{force:true}).catch(()=>{});if(lock){await lock.close().catch(()=>{});await rm(lockPath,{force:true}).catch(()=>{});}}
   }
   current=next;return{ok:true,file:current};
  });queue=operation.then(()=>{},()=>{});return operation;
 };
 return{get:()=>current,save,export:()=>{if(!current.revision)throw Error('Deck custom chưa lưu.');return text(current);},importText(expectedRevision:number,input:string):Promise<Result>{let f:CustomTemplateDeckFile;try{f=parse(pool,input);}catch{return Promise.resolve({ok:false,reason:'invalid-input',message:'File nhập không khớp pool hoặc pin; giữ deck cũ.'});}return save(expectedRevision,{a:f.decks.a.map(c=>c.id),b:f.decks.b.map(c=>c.id)});}};
}
