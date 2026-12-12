import {z} from 'zod';
import {randomUUID} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {mkdir,open,rename,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {parseCustomProject} from './custom-card-project.js';

export const TemplateIdSchema=z.enum(['draw-two','damage-800','gain-1000']);
export type CustomTemplateId=z.infer<typeof TemplateIdSchema>;
export const TemplateRefSchema=z.strictObject({id:TemplateIdSchema,revision:z.literal(1)});
const revision=z.number().int().nonnegative().safe(),positive=revision.refine(n=>n>0);
const uuid=z.uuid().refine(s=>s===s.toLowerCase());
const customId=z.string().refine(s=>s.startsWith('custom:')&&uuid.safeParse(s.slice(7)).success);
const label=z.string().max(120).refine(s=>s.trim().length>0);
const asset=z.strictObject({id:uuid,mime:z.enum(['image/png','image/jpeg','image/webp']),sha256:z.string().regex(/^[a-f0-9]{64}$/),bytes:z.number().int().positive().max(8*1024*1024),width:z.number().int().positive().max(8192),height:z.number().int().positive().max(8192)});
const common={id:customId,origin:z.literal('custom'),name:label,text:z.string().max(10000),artwork:z.strictObject({assetId:uuid,rights:z.enum(['owned','permission','licensed'])}).optional()};
const normal={...common,kind:z.literal('normal-monster'),attribute:z.enum(['DARK','LIGHT','EARTH','WATER','FIRE','WIND','DIVINE']),race:label,level:z.number().int().min(1).max(12),attack:z.number().int().min(0).max(99999),defense:z.number().int().min(0).max(99999)};
const spell={...common,kind:z.literal('spell'),subtype:z.literal('normal'),template:TemplateRefSchema};
const inputCard=z.discriminatedUnion('kind',[z.strictObject(normal),z.strictObject(spell)]);
const storedCard=z.discriminatedUnion('kind',[z.strictObject({...normal,revision:positive}),z.strictObject({...spell,revision:positive})]);
function checkReferences(p:{cards:readonly {id:string;artwork?:{assetId:string}|undefined}[];assets:readonly {id:string}[]},ctx:z.RefinementCtx){
 if(new Set(p.cards.map(c=>c.id)).size!==p.cards.length)ctx.addIssue({code:'custom',message:'ID bài trùng.'});
 if(new Set(p.assets.map(a=>a.id)).size!==p.assets.length)ctx.addIssue({code:'custom',message:'ID ảnh trùng.'});
 for(const c of p.cards)if(c.artwork&&!p.assets.some(a=>a.id===c.artwork!.assetId))ctx.addIssue({code:'custom',message:'Thiếu metadata ảnh.'});
}
const inputSchema=z.strictObject({title:label,cards:z.array(inputCard).max(500),assets:z.array(asset).max(500)}).superRefine(checkReferences);
export const CustomTemplateProjectSchema=z.strictObject({schemaVersion:z.literal(2),projectId:uuid,revision,retiredIds:z.array(customId).max(5000),title:label,cards:z.array(storedCard).max(500),assets:z.array(asset).max(500)}).superRefine(checkReferences).superRefine((p,ctx)=>{if(new Set(p.retiredIds).size!==p.retiredIds.length||p.cards.some(c=>p.retiredIds.includes(c.id)))ctx.addIssue({code:'custom',message:'Không được dùng lại ID đã retire.'});});
export type CustomTemplateProject=z.infer<typeof CustomTemplateProjectSchema>;
export type CustomTemplateProjectInput=z.infer<typeof inputSchema>;
type Result={ok:true;project:CustomTemplateProject}|{ok:false;reason:'invalid-input'|'conflict'|'storage-error';message:string};
const ownFrozen=<T>(value:T):T=>{if(value&&typeof value==='object'){for(const v of Object.values(value))ownFrozen(v);Object.freeze(value);}return value;};
export const CUSTOM_TEMPLATE_PROJECT_LIMIT=2*1024*1024;
/** V2 metadata only, isolated from v1. Image bytes and runtime capability are checked separately. */
export function parseCustomTemplateProject(text:string):CustomTemplateProject {
 if(typeof text!=='string'||Buffer.byteLength(text,'utf8')>CUSTOM_TEMPLATE_PROJECT_LIMIT)throw Error('File dự án vượt 2 MiB.');
 return ownFrozen(CustomTemplateProjectSchema.parse(JSON.parse(text)));
}
export function exportCustomTemplateProject(project:unknown):string {return JSON.stringify(CustomTemplateProjectSchema.parse(project),null,2)+'\n';}
const content=(c:z.infer<typeof storedCard>)=>{const{revision:ignored,...rest}=c;return rest;};
/** Directory is trusted local startup configuration, never an imported/HTTP path.
 * Separate file from deck A/B. One writer lock, temp+sync+rename, then memory commit.
 */
export function createCustomTemplateProjectStore(directory?:string,expectedProjectId?:string){
 if(expectedProjectId!==undefined)uuid.parse(expectedProjectId);
 const path=directory?join(directory,'custom-project.json'):undefined;
 const read=()=>{try{const bytes=readFileSync(path!);if(bytes.byteLength>CUSTOM_TEMPLATE_PROJECT_LIMIT)throw Error('File too large');const p=parseCustomTemplateProject(new TextDecoder('utf-8',{fatal:true}).decode(bytes));if(p.revision===0)throw Error('Invalid persisted revision');return p;}catch(e){if((e as NodeJS.ErrnoException).code==='ENOENT')return null;throw Error('Không đọc được dự án đã lưu; giữ nguyên file để kiểm tra.');}};
 let current:CustomTemplateProject=path?(read()??ownFrozen({schemaVersion:2,projectId:expectedProjectId??randomUUID(),revision:0,retiredIds:[],title:'Bộ bài riêng',cards:[],assets:[]})):ownFrozen({schemaVersion:2,projectId:expectedProjectId??randomUUID(),revision:0,retiredIds:[],title:'Bộ bài riêng',cards:[],assets:[]});
 if(expectedProjectId!==undefined&&current.projectId!==expectedProjectId)throw Error('Sai projectId; giữ nguyên dự án.');
 let queue=Promise.resolve();
 const commit=(expectedRevision:number,input:unknown,projectId?:string,importedRetired:readonly string[]=[]):Promise<Result>=>{
  // Parse/copy before enqueue: later caller mutation cannot change a pending save.
  const parsed=inputSchema.safeParse(input);const validRevision=revision.safeParse(expectedRevision);
  if(!parsed.success||!validRevision.success)return Promise.resolve({ok:false,reason:'invalid-input',message:'Dữ liệu dự án không hợp lệ; giữ bản đã lưu.'});
  const candidate=parsed.data;
  const operation=queue.then(async():Promise<Result>=>{
   if(expectedRevision!==current.revision||(projectId!==undefined&&projectId!==current.projectId))return{ok:false,reason:'conflict',message:'Dự án đã đổi hoặc khác projectId; tải lại trước khi lưu.'};
   if(current.revision===Number.MAX_SAFE_INTEGER)return{ok:false,reason:'conflict',message:'Revision đã hết miền số an toàn.'};
   const retiredIds=[...new Set([...current.retiredIds,...importedRetired,...current.cards.filter(c=>!candidate.cards.some(n=>n.id===c.id)).map(c=>c.id)])];
   if(retiredIds.length>5000||candidate.cards.some(c=>retiredIds.includes(c.id)))return{ok:false,reason:'conflict',message:'ID bài đã xóa không được dùng lại; tạo bản sao với ID mới.'};
   if(candidate.cards.some(c=>{const previous=current.cards.find(p=>p.id===c.id);return previous&&previous.kind!==c.kind;}))return{ok:false,reason:'conflict',message:'Đổi loại lá cần ID mới; giữ lá cũ hoặc retire trước.'};
   const cards=candidate.cards.map(c=>{const previous=current.cards.find(p=>p.id===c.id);const same=previous&&JSON.stringify(content(previous))===JSON.stringify(c);return{...c,revision:previous?(same?previous.revision:previous.revision+1):1};});
   if(cards.some(c=>!Number.isSafeInteger(c.revision)))return{ok:false,reason:'conflict',message:'Revision bài đã hết miền số an toàn.'};
   const next=ownFrozen(CustomTemplateProjectSchema.parse({schemaVersion:2,projectId:current.projectId,revision:current.revision+1,retiredIds,...candidate,cards}));
   // Enforce the same envelope limit for local save and exported/imported snapshots.
   const serialized=exportCustomTemplateProject(next);if(Buffer.byteLength(serialized,'utf8')>CUSTOM_TEMPLATE_PROJECT_LIMIT)return{ok:false,reason:'invalid-input',message:'Dự án vượt 2 MiB; giữ bản đã lưu.'};
   if(path){
    let lock:Awaited<ReturnType<typeof open>>|undefined;const lockPath=path+'.lock',temp=path+'.tmp-'+randomUUID();
    try{
     await mkdir(directory!,{recursive:true});
     try{lock=await open(lockPath,'wx');}catch(e){if((e as NodeJS.ErrnoException).code==='EEXIST')return{ok:false,reason:'conflict',message:'Dự án đang được ghi; thử lại sau.'};throw e;}
     const disk=read();if((disk?.revision??0)!==current.revision||(disk&&JSON.stringify(disk)!==JSON.stringify(current)))return{ok:false,reason:'conflict',message:'File đã đổi ngoài cửa sổ này; mở lại dự án.'};
     const handle=await open(temp,'wx');try{await handle.writeFile(serialized,'utf8');await handle.sync();}finally{await handle.close();}
     await rename(temp,path);
    }catch{return{ok:false,reason:'storage-error',message:'Không lưu được dự án; bản cũ được giữ nguyên.'};}
    finally{await rm(temp,{force:true}).catch(()=>{});if(lock){await lock.close().catch(()=>{});await rm(lockPath,{force:true}).catch(()=>{});}}
   }
   current=next;return{ok:true,project:current};
  });
  queue=operation.then(()=>{},()=>{});return operation;
 };
 return{
  get:()=>current,
  export:()=>exportCustomTemplateProject(current),
  replace:(expectedRevision:number,input:unknown)=>commit(expectedRevision,input),
  importText(expectedRevision:number,text:string):Promise<Result>{
   let imported:CustomTemplateProject;try{imported=parseCustomTemplateProject(text);}catch{return Promise.resolve({ok:false,reason:'invalid-input',message:'File nhập lỗi; giữ nguyên dự án và deck.'});}
   return commit(expectedRevision,{title:imported.title,cards:imported.cards.map(content),assets:imported.assets},imported.projectId,imported.retiredIds);
  },
 };
}

/** Pure staged fork. Never writes source project or deck; caller must explicitly Save. */
export function forkCustomTemplateProject(input:unknown):CustomTemplateProject {
 const source=parseCustomProject(JSON.stringify(input));if(!source.revision)throw Error('Chỉ fork project v1 đã lưu.');
 const used=new Set([...source.cards.map(c=>c.id),...source.retiredIds]);
 const cards=source.cards.map(c=>{let id:string;do{id='custom:'+randomUUID();}while(used.has(id));used.add(id);return{...c,id,revision:1};});
 return ownFrozen(CustomTemplateProjectSchema.parse({schemaVersion:2,projectId:randomUUID(),revision:0,retiredIds:[],title:source.title,cards,assets:source.assets}));
}
