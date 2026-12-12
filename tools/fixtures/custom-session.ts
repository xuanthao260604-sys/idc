/** Temporary persisted inputs and genuine app servers for cross-port session audits. */
import {mkdtemp,mkdir,readFile,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import type {Server} from 'node:http';
import {createCustomPlayServer} from '../custom-play-server.js';
import {createCustomTemplateBackend} from '../custom-template-backend.js';
import {createCustomNormalPool} from '../custom-normal-pool.js';
import {createCustomNormalDeckStore} from '../custom-normal-decks.js';
import {createCustomTemplateDeckStore} from '../custom-template-decks.js';
import {templateFixture} from './custom-template.js';
import {projectRoot} from '../project-root.js';
import normal from './custom-normal-portable.json' with {type:'json'};
/** Fresh HTTP connections avoid reusing an Undici idle socket after a hard restart.
 * Browser coverage keeps the browser's actual connection/cookie behavior. */
export function sessionFixtureFetch(url:string,init:RequestInit={}){const headers=new Headers(init.headers);headers.set('Connection','close');return fetch(url,{...init,headers});}
export async function customSessionFixture(){
 const root=await mkdtemp(join(tmpdir(),'YGO phiên ghế Việt 雪 '));
 const paths=[join(root,'projects',normal.project.projectId,'custom-project.json')];
 await mkdir(join(root,'projects',normal.project.projectId),{recursive:true});await writeFile(paths[0]!,JSON.stringify(normal.project));
 const pool=createCustomNormalPool(normal.project),normalDir=join(root,'play-decks',pool.projectId,pool.sha256),nd=createCustomNormalDeckStore(pool,normalDir),ids=normal.project.cards.map(c=>c.id),cards=[...ids,...ids,...ids].slice(0,40);const ns=await nd.save(0,{a:cards,b:cards});if(!ns.ok)throw Error(ns.message);paths.push(join(normalDir,'custom-decks.json'));
 const f=await templateFixture(true),tdir=join(root,'projects-v2',f.project.projectId);await mkdir(tdir,{recursive:true});paths.push(join(tdir,'custom-project.json'));await writeFile(paths[2]!,JSON.stringify(f.project));const deckDir=join(root,'play-decks-v2',f.pool.projectId,f.pool.sha256),ts=await createCustomTemplateDeckStore(f.pool,deckDir).save(0,{a:f.deck,b:f.deck});if(!ts.ok)throw Error(ts.message);paths.push(join(deckDir,'custom-decks.json'));
 for(const seat of ['a','b']){const path=join(root,seat+'.json');await writeFile(path,'untouched official '+seat);paths.push(path);}
 const apps:Record<string,{server:Server;url:string}>={};
 const listen=async(name:string,server:Server,port=0)=>{await new Promise<void>(r=>server.listen(port,'127.0.0.1',r));apps[name]={server,url:'http://127.0.0.1:'+(server.address() as {port:number}).port};};
 const close=async(server:Server)=>{await new Promise<void>((r,j)=>{server.close(e=>e?j(e):r());server.closeAllConnections();});};
 const start=async(name:string)=>{const url=apps[name]!.url,isTemplate=name==='template';let state=await(await sessionFixtureFetch(url+(isTemplate?'/api/template/session':'/api/custom/state'))).json();const post=async(path:string,body:object)=>{const res=await sessionFixtureFetch(url+(isTemplate?'/api/template/':'/api/custom/')+path,{method:'POST',headers:{'Content-Type':'application/json',[isTemplate?'X-Template-Token':'X-Custom-Token']:state.token},body:JSON.stringify({version:state.version,...body})});const data=await res.json();if(!res.ok)throw Error(JSON.stringify(data));state={...state,...data};};if(isTemplate){await post('open',{projectId:f.project.projectId});await post('compile',{projectId:f.project.projectId,projectRevision:1});await post('start',{projectId:f.project.projectId,projectRevision:1,poolSha256:f.pool.sha256,deckRevision:1,gameVersion:state.gameVersion});}else{await post('open',{projectId:normal.project.projectId});await post('start',{revision:1});}};
 const snapshot=async()=>Promise.all(paths.map(p=>readFile(p,'utf8')));
 const cleanup=async()=>{for(const a of Object.values(apps))await close(a.server);await rm(root,{recursive:true,force:true,maxRetries:5,retryDelay:100});};
 try{await listen('normal',await createCustomPlayServer(root));await listen('template',await createCustomTemplateBackend(root,projectRoot,true));await start('normal');await start('template');}catch(e){await cleanup();throw e;}
 return{root,apps,snapshot,cleanup,async restartTemplate(){const port=Number(new URL(apps.template!.url).port);await close(apps.template!.server);await listen('template',await createCustomTemplateBackend(root,projectRoot,true),port);await start('template');}};
}
