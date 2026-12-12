import {createServer} from 'node:http';
import {randomBytes} from 'node:crypto';
import {readFile,readdir} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {z} from 'zod';
import {projectRoot} from './project-root.js';
import {parseCustomProject} from './custom-card-project.js';
import {createCustomNormalPool,resolveCustomNormalDeck} from './custom-normal-pool.js';
import {createCustomNormalDeckStore,CUSTOM_NORMAL_DECK_LIMIT} from './custom-normal-decks.js';
import {createCustomAssetStore,TOTAL_IMAGE_LIMIT} from './custom-card-assets.js';
import {createBetaServer} from './beta-server.js';
import type {DeckStore} from './deck-store.js';
const uuid=z.uuid().refine(s=>s===s.toLowerCase());
const version=z.number().int().nonnegative().safe();
const limit=CUSTOM_NORMAL_DECK_LIMIT+16384;
/** Separate loopback application. Only fixed UUID/hash paths from trusted startup root.
 * The existing beta server is reused for a frozen, explicitly started normal-only game.
 */
export async function createCustomPlayServer(directory:string){
 const root=resolve(directory),assets=createCustomAssetStore(join(root,'assets')),token=randomBytes(24).toString('hex');let epoch=0,queue=Promise.resolve();
 const project=async(id:string)=>{uuid.parse(id);const bytes=await readFile(join(root,'projects',id,'custom-project.json'));if(bytes.length>CUSTOM_NORMAL_DECK_LIMIT)throw Error('Project vượt 2 MiB.');const p=parseCustomProject(new TextDecoder('utf-8',{fatal:true}).decode(bytes));if(p.projectId!==id)throw Error('Sai projectId; giữ file.');return p;};
 const prepare=async(id:string)=>{const p=await project(id),pool=createCustomNormalPool(p),images=new Map<string,Buffer>();if(p.assets.reduce((n,a)=>n+a.bytes,0)>TOTAL_IMAGE_LIMIT)throw Error('Ảnh vượt 24 MiB.');for(const a of p.assets)images.set(a.sha256,await assets.read(a));const catalog=Object.values(pool.registry.cards).map(c=>{const original=p.cards.find(v=>v.id===c.id)!,asset=original.artwork&&p.assets.find(a=>a.id===original.artwork!.assetId);return{...c,maxCopies:3,support:{dataVerification:c.verification,textBasis:'custom',runtime:'normal-monster'},...(asset?{artworkUrl:'/custom-assets/'+asset.sha256+'.png'}:{})};});const deckDirectory=join(root,'play-decks',id,pool.sha256),store=createCustomNormalDeckStore(pool,deckDirectory);return{p,pool,images,catalog,deckDirectory,store};};
 type Context=Awaited<ReturnType<typeof prepare>>;let current:Context|undefined,game:{server:ReturnType<typeof createBetaServer>;context:Context}|undefined;
 const fileIds=(c:Context)=>{const f=c.store.get();return{a:f.decks.a.map(p=>p.id),b:f.decks.b.map(p=>p.id)};};
 const snapshot=()=>({version:epoch,hasGame:!!game,active:current?{projectId:current.p.projectId,title:current.p.title,projectRevision:current.p.revision,poolSha256:current.pool.sha256,cards:current.catalog,revision:current.store.get().revision,decks:fileIds(current)}:null});
 const freshSource=async(c:Context)=>{if(createCustomNormalPool(await project(c.p.projectId)).sha256!==c.pool.sha256)throw Error('Project đã đổi; mở snapshot mới, deck cũ được giữ.');};
 const freshDeck=(c:Context)=>{const next=createCustomNormalDeckStore(c.pool,c.deckDirectory);if(c.store.get().revision>0&&next.get().revision===0)throw Error('File deck đã lưu bị thiếu; giữ phiên để kiểm tra.');return next;};
 const publicRoot=join(projectRoot,'apps/custom-play/public');await Promise.all(['index.html','lobby.js','lobby.css'].map(f=>readFile(join(publicRoot,f))));
 await Promise.all(['index.html','app.js','style.css','assets/card-frames/monster-and-back.png','assets/card-frames/spell-and-trap.png'].map(f=>readFile(join(projectRoot,'apps/beta/public',f))));
 const routes:Record<string,[string,string]>={'/':['index.html','text/html'],'/lobby.js':['lobby.js','text/javascript'],'/lobby.css':['lobby.css','text/css']};
 return createServer(async(req,res)=>{
  const json=(status:number,value:unknown)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(value));};
  res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Content-Security-Policy',"default-src 'self'; img-src 'self' data:; script-src 'self'; style-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'");
  const host=req.headers.host;if(!host||!/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host)||req.headers.origin&&req.headers.origin!==`http://${host}`){json(403,{error:'Chỉ dùng custom trên máy này.'});return;}
  let release:(()=>void)|undefined;
  try{
   const url=new URL(req.url??'/',`http://${host}`),path=url.pathname;
   if(path.startsWith('/api/custom/')){const previous=queue;queue=new Promise<void>(r=>{release=r;});await previous;}
   if(req.method==='GET'&&routes[path]){const[f,mime]=routes[path]!;res.writeHead(200,{'Content-Type':mime+'; charset=utf-8'});res.end(await readFile(join(publicRoot,f)));return;}
   if(req.method==='GET'&&path==='/api/custom/state'){
    if(url.searchParams.get('fresh')==='1'&&current){await freshSource(current);const next=freshDeck(current);if(JSON.stringify(next.get())!==JSON.stringify(current.store.get())){current.store=next;epoch++;}}
    let entries:string[]=[];try{entries=await readdir(join(root,'projects'));}catch(e){if((e as NodeJS.ErrnoException).code!=='ENOENT')throw e;}
    const projects=[],issues=[];for(const id of entries.filter(v=>uuid.safeParse(v).success)){try{const p=await project(id);if(!p.revision)throw Error('Project chưa lưu.');projects.push({projectId:id,title:p.title,revision:p.revision});}catch{issues.push({projectId:id,error:'Không đọc được project; giữ file để kiểm tra.'});}}
    json(200,{token,projects,issues,...snapshot()});return;
   }
   if(req.method==='GET'&&path==='/api/custom/export'){
    if(!current||String(epoch)!==url.searchParams.get('version')){json(409,{error:'Phiên pool đã đổi.'});return;}await freshSource(current);const disk=freshDeck(current);if(JSON.stringify(disk.get())!==JSON.stringify(current.store.get())){json(409,{error:'File deck đã đổi; kiểm tra bản lưu trước.'});return;}
    res.writeHead(200,{'Content-Type':'application/json; charset=utf-8'});res.end(current.store.export());return;
   }
   if(req.method==='GET'&&path.startsWith('/custom-assets/')){const hash=path.slice(15,-4);if(!/^\/custom-assets\/[a-f0-9]{64}\.png$/.test(path)){json(404,{error:'Không có ảnh.'});return;}const bytes=(game?.context??current)?.images.get(hash);if(!bytes){json(404,{error:'Ảnh không thuộc pool đang mở.'});return;}res.writeHead(200,{'Content-Type':'image/png'});res.end(bytes);return;}
   if(path.startsWith('/api/custom/')){
    if(req.method!=='POST'||!['/api/custom/open','/api/custom/save','/api/custom/import','/api/custom/start'].includes(path)){json(404,{error:'Không tìm thấy.'});return;}
    if(req.headers['x-custom-token']!==token){json(403,{error:'Phiên server đã đổi; kiểm tra/tải lại trước.'});return;}
    if(!req.headers['content-type']?.startsWith('application/json')){json(415,{error:'Cần JSON.'});return;}
    let size=0;const chunks:Buffer[]=[];for await(const part of req){size+=part.length;if(size>limit){json(413,{error:'File quá lớn.'});return;}chunks.push(part);}const b:unknown=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks)));
    const guard=(v:number)=>{if(v!==epoch)throw Error('Phiên pool đã đổi ở cửa sổ khác; kiểm tra bản lưu.');};
    if(path==='/api/custom/open'){const v=z.strictObject({version,projectId:uuid}).parse(b);guard(v.version);const next=await prepare(v.projectId);guard(v.version);current=next;game=undefined;epoch++;json(200,snapshot());return;}
    if(!current){json(409,{error:'Hãy mở pool trước.'});return;}const c=current;
    if(path==='/api/custom/save'){const v=z.strictObject({version,revision:version,decks:z.unknown()}).parse(b);guard(v.version);await freshSource(c);guard(v.version);const saved=await c.store.save(v.revision,v.decks);if(!saved.ok){json(saved.reason==='conflict'?409:saved.reason==='storage-error'?500:422,{error:saved.message});return;}epoch++;json(200,snapshot());return;}
    if(path==='/api/custom/import'){const v=z.strictObject({version,text:z.string().max(CUSTOM_NORMAL_DECK_LIMIT)}).parse(b);guard(v.version);const preview=createCustomNormalDeckStore(c.pool),result=await preview.importText(0,v.text);guard(v.version);if(!result.ok)throw Error(result.message);json(200,{decks:{a:result.file.decks.a.map(p=>p.id),b:result.file.decks.b.map(p=>p.id)}});return;}
    const v=z.strictObject({version,revision:version}).parse(b);guard(v.version);await freshSource(c);const next=await prepare(c.p.projectId);guard(v.version);if(next.pool.sha256!==c.pool.sha256||JSON.stringify(next.store.get())!==JSON.stringify(c.store.get())||v.revision!==c.store.get().revision||!v.revision)throw Error('Pool/deck đã đổi hoặc chưa lưu; kiểm tra trước khi tạo trận.');
    const f=c.store.get(),get=(seat:'a'|'b')=>({seat,revision:f.revision,cards:[...resolveCustomNormalDeck(c.pool,f.decks[seat])]});
    const decks:DeckStore={get,defaults:[],async save(){return{ok:false,status:403,error:'Sửa deck ở phòng custom.'};}};
    const server=createBetaServer(c.pool.registry,undefined,undefined,decks,'ygo_custom');game={server,context:next};epoch++;json(200,{...snapshot(),playUrl:'/play'});return;
   }
   if(path.startsWith('/api/deck')){json(403,{error:'Sửa/nhập/xuất deck ở phòng custom, không dùng file deck official.'});return;}
   if(!game){json(409,{error:'Hãy mở pool, lưu deck và tạo trận ở phòng custom.'});return;}
   if(req.method==='GET'&&path==='/api/catalog'){json(200,{cards:game.context.catalog,deckRules:game.context.pool.registry.rules.deck,customMode:{title:game.context.p.title,lobbyPath:'/'}});return;}
   if(path==='/play'&&req.method==='GET'){req.url='/';game.server.emit('request',req,res);return;}
   if(['/app.js','/style.css','/assets/card-frames/monster-and-back.png','/assets/card-frames/spell-and-trap.png','/api/view','/api/seat','/api/command','/api/reset'].includes(path)){game.server.emit('request',req,res);return;}
   json(404,{error:'Không tìm thấy.'});
  }catch(e){const message=e instanceof z.ZodError?'Dữ liệu không hợp lệ; giữ bản nháp.':(e as Error).message;json(message.includes('đã đổi')||message.includes('bị thiếu')?409:422,{error:message.startsWith('ENO')?'Thiếu project/ảnh; giữ file để kiểm tra.':message});}finally{release?.();}
 });
}
