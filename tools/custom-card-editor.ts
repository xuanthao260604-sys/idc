import {createServer} from 'node:http';
import {randomBytes,randomUUID} from 'node:crypto';
import {readdir,readFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {z} from 'zod';
import {projectRoot} from './project-root.js';
import {createCustomProjectStore,parseCustomProject,CUSTOM_PROJECT_IMPORT_LIMIT} from './custom-card-project.js';
import type {CustomProject} from './custom-card-project.js';
import {createCustomAssetStore,IMAGE_LIMIT,TOTAL_IMAGE_LIMIT} from './custom-card-assets.js';
const uuid=z.uuid().refine(s=>s===s.toLowerCase()),hash=z.string().regex(/^[a-f0-9]{64}$/);
const bundle=z.strictObject({schemaVersion:z.literal(1),kind:z.literal('ygo-custom-project'),project:z.unknown(),images:z.array(z.strictObject({sha256:hash,data:z.string().max(Math.ceil(IMAGE_LIMIT/3)*4)})).max(500)});
export const CUSTOM_BUNDLE_LIMIT=40*1024*1024;
const canonical=(p:CustomProject)=>{uuid.parse(p.projectId);for(const c of p.cards)uuid.parse(c.id.slice(7));for(const id of p.retiredIds)uuid.parse(id.slice(7));for(const a of p.assets)uuid.parse(a.id);if(p.assets.reduce((n,a)=>n+a.bytes,0)>TOTAL_IMAGE_LIMIT)throw Error('Tổng ảnh của dự án vượt 24 MiB.');};
/** Standalone loopback authoring service; never changes game registry or deck A/B. */
export async function createCustomEditorServer(directory:string){
 const root=resolve(directory),assets=createCustomAssetStore(join(root,'assets')),stores=new Map<string,ReturnType<typeof createCustomProjectStore>>(),token=randomBytes(24).toString('hex');
 const load=(id:string,fresh=false)=>{uuid.parse(id);if(!stores.has(id)||fresh){const previous=stores.get(id),next=createCustomProjectStore(join(root,'projects',id),id);if(previous&&previous.get().revision>0&&next.get().revision===0)throw Error('File dự án đã lưu không còn; giữ phiên đang mở để kiểm tra.');stores.set(id,next);}return stores.get(id)!;};
 let entries:string[]=[];try{entries=await readdir(join(root,'projects'));}catch(e){if((e as NodeJS.ErrnoException).code!=='ENOENT')throw e;}
 for(const name of entries){if(!uuid.safeParse(name).success)continue;const s=load(name);canonical(s.get());for(const a of s.get().assets)await assets.read(a);}
 if(!stores.size){const id=randomUUID();load(id);}
 const verify=async(p:CustomProject)=>{canonical(p);for(const a of p.assets)await assets.read(a);};
 await Promise.all(['index.html','editor.js','editor.css'].map(name=>readFile(join(projectRoot,'apps/editor/public',name))));await readFile(join(projectRoot,'apps/beta/public/assets/card-frames/monster-and-back.png'));
 const routes:Record<string,[string,string]>={'/':['index.html','text/html'],'/editor.js':['editor.js','text/javascript'],'/editor.css':['editor.css','text/css']};
 return createServer(async(req,res)=>{
  const json=(status:number,value:unknown)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(value));};
  res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
  const host=req.headers.host;if(!host||!/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host)||req.headers.origin&&req.headers.origin!==`http://${host}`){json(403,{error:'Editor chỉ dùng trên máy này.'});return;}
  try{
   const url=new URL(req.url??'/',`http://${host}`);
   if(req.method==='GET'&&routes[url.pathname]){const[file,mime]=routes[url.pathname]!;const data=await readFile(join(projectRoot,'apps/editor/public',file));res.writeHead(200,{'Content-Type':mime+'; charset=utf-8'});res.end(data);return;}
   if(req.method==='GET'&&url.pathname==='/frame.png'){const data=await readFile(join(projectRoot,'apps/beta/public/assets/card-frames/monster-and-back.png'));res.writeHead(200,{'Content-Type':'image/png'});res.end(data);return;}
   if(req.method==='GET'&&url.pathname==='/api/session'){json(200,{token,projects:[...stores.values()].map(s=>({projectId:s.get().projectId,title:s.get().title,revision:s.get().revision})),initialProjectId:stores.keys().next().value});return;}
   if(req.method==='GET'&&url.pathname==='/api/project'){const id=uuid.parse(url.searchParams.get('projectId'));if(!stores.has(id)){json(404,{error:'Hãy mở dự án trước.'});return;}json(200,load(id,url.searchParams.get('fresh')==='1').get());return;}
   if(req.method==='GET'&&url.pathname.startsWith('/api/assets/')){const a=await assets.byHash(hash.parse(url.pathname.slice(12)));res.writeHead(200,{'Content-Type':'image/png','Content-Length':a.bytes.length});res.end(a.bytes);return;}
   if(req.method==='GET'&&url.pathname==='/api/export'){const id=uuid.parse(url.searchParams.get('projectId'));if(!stores.has(id)){json(404,{error:'Hãy mở dự án trước.'});return;}const p=load(id,true).get();if(!p.revision){json(409,{error:'Dự án chưa được lưu.'});return;}await verify(p);const images=[];for(const a of p.assets)images.push({sha256:a.sha256,data:(await assets.read(a)).toString('base64')});json(200,{schemaVersion:1,kind:'ygo-custom-project',project:p,images});return;}
   if(req.method!=='POST'||!['/api/new','/api/open','/api/save','/api/import','/api/image'].includes(url.pathname)){json(404,{error:'Không tìm thấy.'});return;}
   if(req.headers['x-editor-token']!==token){json(403,{error:'Phiên editor đã đổi; tải lại để tiếp tục.'});return;}
   const image=url.pathname==='/api/image';if(!(req.headers['content-type']??'').startsWith(image?'application/octet-stream':'application/json')){json(415,{error:'Kiểu dữ liệu không hợp lệ.'});return;}
   const limit=image?IMAGE_LIMIT:url.pathname==='/api/import'?CUSTOM_BUNDLE_LIMIT:CUSTOM_PROJECT_IMPORT_LIMIT+8192;let size=0;const chunks:Buffer[]=[];for await(const part of req){size+=part.length;if(size>limit){json(413,{error:'File vượt giới hạn dung lượng.'});return;}chunks.push(part);}const bytes=Buffer.concat(chunks);
   if(image){json(200,await assets.ingest(bytes));return;}
   const body:unknown=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
   if(url.pathname==='/api/new'){z.strictObject({}).parse(body);const id=randomUUID();json(200,load(id).get());return;}
   if(url.pathname==='/api/open'){const b=z.strictObject({projectId:uuid}).parse(body);json(200,load(b.projectId,true).get());return;}
   if(url.pathname==='/api/save'){
    const b=z.strictObject({expectedRevision:z.number().int().nonnegative().safe(),project:z.unknown()}).parse(body),p=parseCustomProject(JSON.stringify(b.project));await verify(p);if(!stores.has(p.projectId))throw Error('Hãy mở dự án trước.');const s=load(p.projectId),result=await s.importText(b.expectedRevision,JSON.stringify(p));if(!result.ok){json(result.reason==='conflict'?409:result.reason==='storage-error'?500:422,{error:result.message});return;}json(200,result.project);return;
   }
   const b=bundle.parse(body),p=parseCustomProject(JSON.stringify(b.project));canonical(p);if(new Set(b.images.map(i=>i.sha256)).size!==b.images.length||b.images.length!==p.assets.length)throw Error('Thiếu hoặc trùng ảnh trong gói dự án.');
   const prepared=[];for(const a of p.assets){const entry=b.images.find(i=>i.sha256===a.sha256);if(!entry||entry.data.length%4!==0||!/^[A-Za-z0-9+/]*={0,2}$/.test(entry.data))throw Error('Ảnh đóng kèm không hợp lệ.');const image=Buffer.from(entry.data,'base64');if(image.toString('base64')!==entry.data)throw Error('Base64 ảnh không hợp lệ.');await assets.validate(a,image);prepared.push({asset:a,bytes:image});}for(const a of prepared)await assets.publish(a.asset,a.bytes);
   json(200,{project:p}); // Staged draft only; no project JSON is saved here.
  }catch(e){json(422,{error:e instanceof z.ZodError?'Dữ liệu dự án không hợp lệ; giữ bản nháp.':(e as Error).message.startsWith('ENO')?'Thiếu dữ liệu ảnh hoặc dự án; giữ file để kiểm tra.':(e as Error).message});}
 });
}
