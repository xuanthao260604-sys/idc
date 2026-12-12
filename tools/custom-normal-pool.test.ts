import {afterEach,describe,expect,it} from 'vitest';
import {mkdtemp,mkdir,readFile,writeFile,rm,readdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
import {createCustomProjectStore} from './custom-card-project.js';
import {createCustomNormalPool,pinCustomNormalDeck,resolveCustomNormalDeck} from './custom-normal-pool.js';
import {createCustomNormalDeckStore} from './custom-normal-decks.js';
import {createDuel,applyAction,assertDuelInvariants} from '../packages/engine/src/duel.js';
import {createPlayerProjection} from '../packages/engine/src/player-view.js';
import {createCommandAdapter} from '../packages/engine/src/command-adapter.js';
import type {DuelAction} from '../packages/protocol/src/commands.js';
import type {EngineAction} from '../packages/engine/src/actions.js';
import type {DuelState} from '../packages/protocol/src/duel.js';
import {createRegistry} from '../packages/engine/src/registry.js';
import {goat200508Format} from '../packages/card-data/src/formats/goat-2005-08-17.js';
import portable from './fixtures/custom-normal-portable.json' with {type:'json'};

const card=(n:number)=>({id:'custom:'+`00000000-0000-4000-8000-${String(n).padStart(12,'0')}`,origin:'custom' as const,kind:'normal-monster' as const,name:`Fixture riêng ${n}`,text:'Dữ liệu kiểm thử tự tạo, không phải bài official hoặc hiệu ứng.',attribute:'EARTH' as const,race:'Warrior',level:4,attack:1000+n,defense:500+n});
async function setup(){const store=createCustomProjectStore();const saved=await store.replace(0,{title:'Pool thử riêng',cards:Array.from({length:14},(_,i)=>card(i+1)),assets:[]});if(!saved.ok)throw Error(saved.message);const project=saved.project,pool=createCustomNormalPool(project),ids=project.cards.map(c=>c.id),deck=[...ids,...ids,...ids].slice(0,40);return{store,project,pool,deck};}
const dirs:string[]=[];async function folder(){const d=await mkdtemp(join(tmpdir(),'idc custom 雪 '));dirs.push(d);return d;}
afterEach(async()=>{for(const d of dirs.splice(0))await rm(d,{recursive:true,force:true});});
describe('custom normal pool opt-in and snapshot pins',()=>{
 it('keeps authoring statuses, official format and empty handler tables separate',async()=>{
  const {project,pool,deck}=await setup(),before=JSON.stringify(project),official=createRegistry([],goat200508Format);
  expect(pool.registry.format.id).toBe('idc-custom-normal-v1');expect(pool.registry.format).not.toEqual(official.format);
  expect(pool.registry.rules).toEqual(official.rules);expect(pool.registry.boundedCounterReview).toBeUndefined();
  for(const key of ['spellHandlers','flipHandlers','trapHandlers','counterTrapHandlers','counterContinuations'] as const)expect(pool.registry[key]).toEqual({});
  expect(Object.values(pool.registry.cards).every(c=>c.verification==='pending'&&c.implementation==='not-started'&&c.testing==='not-run'&&c.legality.status==='unverified'&&c.sources.length===0&&c.effects.length===0&&!c.passcode)).toBe(true);
  expect(resolveCustomNormalDeck(pool,pinCustomNormalDeck(pool,deck))).toEqual(deck);expect(JSON.stringify(project)).toBe(before);expect(Object.isFrozen(pool.registry.cards)).toBe(true);expect(Object.isFrozen(pool.pins[deck[0]!]!)).toBe(true);
 });
 it('requires a saved nonempty project and canonical UUIDs',async()=>{
  const {project}=await setup();expect(()=>createCustomNormalPool({...project,revision:0})).toThrow();expect(()=>createCustomNormalPool({...project,cards:[]})).toThrow();
  expect(()=>createCustomNormalPool({...project,projectId:randomUUID().toUpperCase()})).toThrow();
  const cards=structuredClone(project.cards);cards[0]!.id='custom:'+randomUUID().toUpperCase();expect(()=>createCustomNormalPool({...project,cards})).toThrow();
 });
 it.each(['origin','kind','effects','handler','verification','passcode'])('rejects forged authoring %s before runtime construction',async field=>{
  const {project}=await setup(),p=structuredClone(project);Object.assign(p.cards[0]!,{[field]:field==='origin'?'official':field==='kind'?'spell':field==='effects'?[]:'forged'});expect(()=>createCustomNormalPool(p)).toThrow();
 });
 it('rejects same normalized name under a second ID rather than bypassing copy limits',async()=>{
  const {project}=await setup(),p=structuredClone(project);p.cards[1]!.name=' '+p.cards[0]!.name+' ';expect(()=>createCustomNormalPool(p)).toThrow('cùng tên');
 });
 it('pins actual definition bytes even when an imported revision is unchanged',async()=>{
  const {project,pool,deck}=await setup(),pins=pinCustomNormalDeck(pool,deck),p=structuredClone(project);p.cards[0]!.attack++;
  const changed=createCustomNormalPool(p);expect(changed.sha256).not.toBe(pool.sha256);expect(changed.pins[deck[0]!]!.revision).toBe(pool.pins[deck[0]!]!.revision);expect(()=>resolveCustomNormalDeck(changed,pins)).toThrow('Pin');
 });
 it('pins image metadata without reading or publishing image bytes',async()=>{
  const {project,pool}=await setup(),p=structuredClone(project),assetId=randomUUID();p.assets=[{id:assetId,mime:'image/png',sha256:'a'.repeat(64),bytes:90,width:8,height:6}];p.cards[0]!.artwork={assetId,rights:'owned'};const withArt=createCustomNormalPool(p);
  expect(withArt.sha256).not.toBe(pool.sha256);expect(withArt.registry.cards[p.cards[0]!.id]!.artwork).toBeUndefined();p.assets[0]!.sha256='b'.repeat(64);expect(createCustomNormalPool(p).pins[p.cards[0]!.id]).not.toEqual(withArt.pins[p.cards[0]!.id]);
 });
 it('uses deterministic ordering, freezes an owned copy and invalidates project saves',async()=>{
  const {project,pool}=await setup(),p=structuredClone(project);p.cards.reverse();expect(createCustomNormalPool(p).sha256).toBe(pool.sha256);p.cards[0]!.attack=999;expect((pool.registry.cards[p.cards[0]!.id] as {attack:number}).attack).not.toBe(999);expect(createCustomNormalPool({...project,revision:2}).sha256).not.toBe(pool.sha256);
 });
 it.each(['too-short','four-copies','official','foreign-custom','stale-revision','false-hash'])('rejects invalid/stale deck %s',async mode=>{
  const {pool,deck}=await setup();if(mode==='too-short')expect(()=>pinCustomNormalDeck(pool,deck.slice(1))).toThrow();
  if(mode==='four-copies')expect(()=>pinCustomNormalDeck(pool,[...deck.slice(0,39),deck[0]!])).toThrow('Copy');
  if(mode==='official')expect(()=>pinCustomNormalDeck(pool,['official:123',...deck.slice(1)])).toThrow();
  if(mode==='foreign-custom')expect(()=>pinCustomNormalDeck(pool,['custom:'+randomUUID(),...deck.slice(1)])).toThrow();
  if(mode==='stale-revision'||mode==='false-hash'){const pins=structuredClone(pinCustomNormalDeck(pool,deck));if(mode==='stale-revision')pins[0]!.revision++;else pins[0]!.definitionSha256='0'.repeat(64);expect(()=>resolveCustomNormalDeck(pool,pins)).toThrow('Pin');}
 });
 it('does not invent a modern 60-card maximum',async()=>{const {project}=await setup();const p={...project,cards:Array.from({length:21},(_,i)=>({...card(i+1),revision:1}))};const pool=createCustomNormalPool(p),ids=p.cards.map(c=>c.id);expect(pinCustomNormalDeck(pool,[...ids,...ids,...ids])).toHaveLength(63);});
});
describe('separate custom deck persistence',()=>{
 it('imports the exact project/hash/pins exported on Linux and preserves its portable bytes',async()=>{
  expect(portable.generatedOnPlatform).toBe('linux');const pool=createCustomNormalPool(portable.project),s=createCustomNormalDeckStore(pool);expect(pool.sha256).toBe(portable.deckFile.pool.sha256);expect((await s.importText(0,JSON.stringify(portable.deckFile))).ok).toBe(true);expect(JSON.parse(s.export())).toEqual(portable.deckFile);
 });
 it('saves/reopens/imports with local revisions and leaves adjacent official data intact',async()=>{
  const {pool,deck}=await setup(),d=await folder();await writeFile(join(d,'a.json'),'official A');await writeFile(join(d,'b.json'),'official B');await writeFile(join(d,'custom-project.json'),'project sentinel');const s=createCustomNormalDeckStore(pool,d);
  expect(s.get().revision).toBe(0);expect(s.get().decks).toEqual({a:[],b:[]});expect(()=>s.export()).toThrow();expect(await readdir(d)).not.toContain('custom-decks.json');
  expect((await s.save(0,{a:deck,b:[...deck].reverse()})).ok).toBe(true);const reopened=createCustomNormalDeckStore(pool,d);expect(reopened.export()).toBe(s.export());
  const imported=JSON.parse(s.export());imported.revision=999;const t=createCustomNormalDeckStore(pool);expect((await t.importText(0,JSON.stringify(imported))).ok).toBe(true);expect(t.get().revision).toBe(1);
  expect(await readFile(join(d,'a.json'),'utf8')).toBe('official A');expect(await readFile(join(d,'b.json'),'utf8')).toBe('official B');expect(await readFile(join(d,'custom-project.json'),'utf8')).toBe('project sentinel');expect(Object.isFrozen(t.get().decks.a[0])).toBe(true);
 });
 it('copies caller input before queued save and serializes revision conflicts',async()=>{
  const {pool,deck}=await setup(),s=createCustomNormalDeckStore(pool),input={a:[...deck],b:[...deck]},first=s.save(0,input);input.a[0]='official:bad';const second=s.save(0,{a:deck,b:deck});expect((await first).ok).toBe(true);expect(await second).toMatchObject({ok:false,reason:'conflict'});expect(s.get().decks.a[0]!.id).toBe(deck[0]);
 });
 it.each(['bad-json','official-file','different-project','different-project-revision','different-pool-hash','different-card-pin','extra-handler','oversize'])('failed %s import preserves file and memory',async mode=>{
  const {pool,deck}=await setup(),d=await folder(),s=createCustomNormalDeckStore(pool,d);await s.save(0,{a:deck,b:deck});const before=s.get(),bytes=await readFile(join(d,'custom-decks.json'));let input=JSON.parse(s.export());
  if(mode==='different-project')input.pool.projectId=randomUUID();if(mode==='different-project-revision')input.pool.projectRevision++;if(mode==='different-pool-hash')input.pool.sha256='0'.repeat(64);if(mode==='different-card-pin')input.decks.a[0].definitionSha256='0'.repeat(64);if(mode==='extra-handler')input.handler='draw';if(mode==='official-file')input={schemaVersion:1,format:goat200508Format,cards:deck};
  const raw=mode==='bad-json'?'broken':mode==='oversize'?' '.repeat(2*1024*1024+1):JSON.stringify(input);expect(await s.importText(1,raw)).toMatchObject({ok:false,reason:'invalid-input'});expect(s.get()).toBe(before);expect(await readFile(join(d,'custom-decks.json'))).toEqual(bytes);
 });
 it('detects competing store writes and edits that preserve the revision',async()=>{
  const {pool,deck}=await setup(),d=await folder(),s=createCustomNormalDeckStore(pool,d),other=createCustomNormalDeckStore(pool,d);await s.save(0,{a:deck,b:deck});expect(await other.save(0,{a:deck,b:deck})).toMatchObject({ok:false,reason:'conflict'});
  const f=JSON.parse(s.export());f.decks.a.reverse();await writeFile(join(d,'custom-decks.json'),JSON.stringify(f));expect(await s.save(1,{a:deck,b:deck})).toMatchObject({ok:false,reason:'conflict'});expect(s.get().revision).toBe(1);
 });
 it('never steals a lock and can retry after lock removal',async()=>{
  const {pool,deck}=await setup(),d=await folder(),s=createCustomNormalDeckStore(pool,d),lock=join(d,'custom-decks.json.lock');await writeFile(lock,'writer');expect(await s.save(0,{a:deck,b:deck})).toMatchObject({ok:false,reason:'conflict'});expect(await readFile(lock,'utf8')).toBe('writer');await rm(lock);expect((await s.save(0,{a:deck,b:deck})).ok).toBe(true);
 });
 it('keeps snapshot on IO failure, recovers queue, and never recreates a missing saved file',async()=>{
  const {pool,deck}=await setup(),d=await folder(),path=join(d,'custom-decks.json'),s=createCustomNormalDeckStore(pool,d);await mkdir(path);expect(await s.save(0,{a:deck,b:deck})).toMatchObject({ok:false,reason:'storage-error'});expect(s.get().revision).toBe(0);await rm(path,{recursive:true});expect((await s.save(0,{a:deck,b:deck})).ok).toBe(true);const before=s.get();await rm(path);expect(await s.save(1,{a:deck,b:deck})).toMatchObject({ok:false,reason:'conflict'});expect(s.get()).toBe(before);expect(await readdir(d)).toEqual([]);
 });
 it.each(['json','utf8','revision-zero','wrong-pool','stale-card'])('refuses corrupt/stale startup %s without rewriting bytes',async mode=>{
  const {pool,deck}=await setup(),d=await folder(),s=createCustomNormalDeckStore(pool,d);await s.save(0,{a:deck,b:deck});const f=JSON.parse(s.export());if(mode==='revision-zero')f.revision=0;if(mode==='wrong-pool')f.pool.sha256='0'.repeat(64);if(mode==='stale-card')f.decks.b[0].revision++;
  const bytes=mode==='utf8'?Buffer.from([0xff,0xfe]):Buffer.from(mode==='json'?'broken':JSON.stringify(f));await writeFile(join(d,'custom-decks.json'),bytes);expect(()=>createCustomNormalDeckStore(pool,d)).toThrow('giữ nguyên');expect(await readFile(join(d,'custom-decks.json'))).toEqual(bytes);
 });
 it('reads UTF-8 BOM without rewriting and blocks unsafe revision overflow',async()=>{
  const {pool,deck}=await setup(),d=await folder(),s=createCustomNormalDeckStore(pool,d);await s.save(0,{a:deck,b:deck});const f=JSON.parse(s.export());f.revision=Number.MAX_SAFE_INTEGER;const bytes='\ufeff'+JSON.stringify(f);await writeFile(join(d,'custom-decks.json'),bytes);const t=createCustomNormalDeckStore(pool,d);expect(await t.save(Number.MAX_SAFE_INTEGER,{a:deck,b:deck})).toMatchObject({ok:false,reason:'conflict'});expect(await readFile(join(d,'custom-decks.json'),'utf8')).toBe(bytes);
 });
 it('rejects pool edits on reopen and leaves the pinned file available for explicit migration',async()=>{
  const {project,pool,deck}=await setup(),d=await folder(),s=createCustomNormalDeckStore(pool,d);await s.save(0,{a:deck,b:deck});const before=await readFile(join(d,'custom-decks.json'));const p=structuredClone(project);p.cards[0]!.attack++;expect(()=>createCustomNormalDeckStore(createCustomNormalPool(p),d)).toThrow();expect(await readFile(join(d,'custom-decks.json'))).toEqual(before);
 });
});
describe('custom pool uses real unchanged engine',()=>{
 it.each(['a','b'])('plays a natural new-game sequence with %s starting, no board fixtures',async first=>{
  const {pool,deck}=await setup(),r=pool.registry,saved=createCustomNormalDeckStore(pool);await saved.save(0,{a:deck,b:deck});let state=createDuel(r,{duelId:'custom-normal-real-'+first,players:[{id:'a',deck:[...resolveCustomNormalDeck(pool,saved.get().decks.a)]},{id:'b',deck:[...resolveCustomNormalDeck(pool,saved.get().decks.b)]}],firstPlayerId:first,seedHex:'18'.repeat(32)}).state;
  let commands=0;const step=(actorId:string,action:EngineAction)=>{const before=JSON.stringify(state);const out=applyAction(r,state,{actorId,expectedStateVersion:state.stateVersion,action});expect(JSON.stringify(state)).toBe(before);if(!out.accepted)throw Error(out.code+': '+out.message);state=out.state;assertDuelInvariants(state,r);commands++;};
  const settle=()=>{for(let i=0;state.timing.window!=='open'&&!state.pendingDecision&&!state.result;i++){if(i>5)throw Error('Window stuck');step(state.timing.priorityPlayer!,{type:'pass'});}};
  const phase=(target:DuelState['turn']['phase'])=>{settle();step(state.turn.activePlayer,{type:'request-phase',phase:target});settle();};
  expect(state.players.every(p=>p.lifePoints===8000&&p.monsters.every(v=>v===null))).toBe(true);expect(state.format.id).toBe('idc-custom-normal-v1');phase('standby');phase('main1');const player=state.players.find(p=>p.id===first)!,summoned=player.hand[0]!;step(first,{type:'normal-summon',instanceId:summoned,slot:0,tributeIds:[]});settle();
  const rejected=applyAction(r,state,{actorId:first,expectedStateVersion:state.stateVersion,action:{type:'set-monster',instanceId:state.players.find(p=>p.id===first)!.hand[0]!,slot:1,tributeIds:[]}});expect(rejected.accepted).toBe(false);if(!rejected.accepted)expect(rejected.code).toBe('quota-used');expect(rejected.state).toBe(state);
  phase('end');phase('draw');expect(state.turn.number).toBe(2);phase('standby');phase('main1');phase('battle');phase('main2');phase('end');phase('draw');expect(state.turn.number).toBe(3);phase('standby');phase('main1');phase('battle');const enemy=state.players.find(p=>p.id!==first)!,beforeLP=enemy.lifePoints,attack=r.cards[state.cards[summoned]!.definition.id]!.kind==='normal-monster'?(r.cards[state.cards[summoned]!.definition.id] as {attack:number}).attack:0;step(first,{type:'declare-attack',attackerId:summoned,targetId:'direct'});settle();expect(state.players.find(p=>p.id!==first)!.lifePoints).toBe(beforeLP-attack);expect(state.chain).toEqual([]);
  const view=createPlayerProjection(r,state,first).view;expect(JSON.stringify(view)).not.toContain('definitionSha256');expect(JSON.stringify(view)).not.toContain('sourceSnapshot');expect(view.opponentHandCount).toBe(state.players.find(p=>p.id!==first)!.hand.length);expect(view.selfHand).toHaveLength(state.players.find(p=>p.id===first)!.hand.length);expect(commands).toBeGreaterThan(20);expect(state.cards[summoned]!.definition.revision).toBe(pool.pins[state.cards[summoned]!.definition.id]!.revision);
  step(first,{type:'concede'});expect(state.result).not.toBeNull();expect(saved.get().revision).toBe(1);
 });
 it.each(['a','b'])('routes %s custom Set through handles and keeps opponent face-down identity private',async first=>{
  const {pool,deck}=await setup(),r=pool.registry,room=createCommandAdapter(r,createDuel(r,{duelId:'custom-adapter-'+first,players:[{id:'a',deck},{id:'b',deck}],firstPlayerId:first,seedHex:'18'.repeat(32)}).state);let n=0;
  const command=(actor:string,action:DuelAction)=>{const v=room.getView(actor);return{commandId:'custom-'+(++n),duelId:v.duelId,expectedStateVersion:v.stateVersion,action};};
  const send=(actor:string,action:DuelAction)=>{const result=room.submit(actor,command(actor,action));if(!result.accepted)throw Error(result.reason);return result;};
  const settle=()=>{for(let i=0;room.getView(first).timing.window!=='open';i++){if(i>5)throw Error('Window stuck');send(room.getView(first).timing.priorityPlayer!,{type:'pass'});}};
  for(const phase of ['standby','main1'] as const){settle();send(first,{type:'request-phase',phase});settle();}
  const enemy=first==='a'?'b':'a',foreign=room.getView(enemy).selfHand[0]!.handle;
  expect(room.submit(first,command(first,{type:'set-monster',cardHandle:foreign,slot:0,tributeHandles:[]}))).toMatchObject({accepted:false,reason:'invalid-target'});
  const hand=room.getView(first).selfHand[0]!,cmd=command(first,{type:'set-monster',cardHandle:hand.handle,slot:0,tributeHandles:[]}),receipt=room.submit(first,cmd);expect(receipt.accepted).toBe(true);settle();
  const own=room.getView(first).players.find(p=>p.playerId===first)!.monsters[0]!,other=room.getView(enemy).players.find(p=>p.playerId===first)!.monsters[0]!;expect(own.visibility).toBe('known');expect(other.visibility).toBe('hidden');expect(other).not.toHaveProperty('definition');const before=room.getView(first).stateVersion;expect(room.submit(first,cmd)).toEqual(receipt);expect(room.getView(first).stateVersion).toBe(before);
  const actions=room.getView(first,true).availableActions;expect(JSON.stringify(actions)).not.toContain('activate-spell');expect(JSON.stringify(actions)).not.toContain('activate-trap');
 });
 it('refuses continuing a duel with a changed custom registry even when card revision was forged unchanged',async()=>{
  const {project,pool,deck}=await setup(),state=createDuel(pool.registry,{duelId:'custom-stale',players:[{id:'a',deck},{id:'b',deck}],firstPlayerId:'a',seedHex:'18'.repeat(32)}).state,p=structuredClone(project),before=JSON.stringify(state);p.cards[0]!.defense++;const changed=createCustomNormalPool(p);expect(()=>assertDuelInvariants(state,changed.registry)).toThrow();expect(()=>createCommandAdapter(changed.registry,state)).toThrow();expect(JSON.stringify(state)).toBe(before);
 });
});
