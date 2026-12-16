import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {spawn} from 'node:child_process';
import {mkdtemp,readFile,writeFile,readdir,rm,mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {customSessionFixture,sessionFixtureFetch} from '../dist/tools/fixtures/custom-session.js';
import {createCustomPlayServer} from '../dist/tools/custom-play-server.js';
import {createCustomEditorServer} from '../dist/tools/custom-card-editor.js';
import {createCustomTemplateBackend} from '../dist/tools/custom-template-backend.js';
import {createCustomProjectStore} from '../dist/tools/custom-card-project.js';
import {createCustomTemplateProjectStore} from '../dist/tools/custom-template-project.js';
import {createCustomTemplatePool} from '../dist/tools/custom-template-pool.js';
import {createCustomTemplateDeckStore} from '../dist/tools/custom-template-decks.js';
import {createCustomNormalPool} from '../dist/tools/custom-normal-pool.js';
import {createCustomNormalDeckStore} from '../dist/tools/custom-normal-decks.js';
import {resolveBrowser,browserLaunchArgs} from '../dist/tools/browser-executable.js';
import {projectRoot} from '../dist/tools/project-root.js';
const fixture=await customSessionFixture(),dir=await mkdtemp(join(tmpdir(),'YGO authoring Việt 雪 ')),downloads=join(dir,'downloads');await mkdir(downloads);
let editor=await createCustomEditorServer(fixture.root);await new Promise(r=>editor.listen(0,'127.0.0.1',r));const editorPort=editor.address().port;
let ws,chrome,serial=0,answer=true;const pending=new Map(),errors=[],delay=ms=>new Promise(r=>setTimeout(r,ms));
const timeout=setTimeout(()=>{console.error('Authoring audit timed out');chrome?.kill();process.exit(1);},240000);
const close=server=>new Promise((r,j)=>{server.close(e=>e?j(e):r());server.closeAllConnections();});
async function freshJson(url,init){const r=await sessionFixtureFetch(url,init);assert.equal(r.status,200);return r.json();}
function send(method, params = {}) { const id = ++serial; return new Promise((resolve, reject) => { pending.set(id, { resolve, reject }); ws.send(JSON.stringify({ id, method, params })); }); }
async function evaluate(expression) { const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails)
    throw Error(JSON.stringify(r.exceptionDetails)); return r.result.value; }
async function wait(expression) { for (let i = 0; i < 150; i++) {
    try {
        if (await evaluate(expression))
            return;
    }
    catch (e) {
        if (!/Inspected target navigated or closed|Execution context was destroyed|Cannot find context/.test(e.message))
            throw e;
    }
    await delay(40);
} throw Error('Wait failed: ' + expression + ' ' + await evaluate('document.getElementById("status")?.textContent')); }
async function click(id) { const point = await evaluate(`(async()=>{const e=document.getElementById(${JSON.stringify(id)});if(!e||e.disabled)throw Error('Disabled '+${JSON.stringify(id)});e.scrollIntoView({block:'center'});await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));const b=e.getBoundingClientRect();return{x:b.x+b.width/2,y:b.y+b.height/2};})()`); await send('Input.dispatchMouseEvent', { type: 'mousePressed', ...point, button: 'left', clickCount: 1 }); await send('Input.dispatchMouseEvent', { type: 'mouseReleased', ...point, button: 'left', clickCount: 1 }); }
async function fill(id, value) { await evaluate(`(()=>{const e=document.getElementById(${JSON.stringify(id)});e.value=${JSON.stringify(String(value))};e.dispatchEvent(new Event('input',{bubbles:true}));})()`); }
async function file(id, path) { await evaluate(`document.getElementById(${JSON.stringify(id)}).value=''`); const doc = await send('DOM.getDocument'), node = await send('DOM.querySelector', { nodeId: doc.root.nodeId, selector: '#' + id }); await send('DOM.setFileInputFiles', { nodeId: node.nodeId, files: [path] }); }
async function tap(selector, text) { const point = await evaluate(`(async()=>{const e=[...document.querySelectorAll(${JSON.stringify(selector)})].find(e=>!e.disabled&&${text === undefined ? 'true' : `e.textContent.trim()===${JSON.stringify(text)}`});if(!e)throw Error('Missing '+${JSON.stringify(selector + ' ' + text)});e.scrollIntoView({block:'center'});await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));const b=e.getBoundingClientRect();return{x:b.x+b.width/2,y:b.y+b.height/2};})()`); await send('Input.dispatchMouseEvent', { type: 'mousePressed', ...point, button: 'left', clickCount: 1 }); await send('Input.dispatchMouseEvent', { type: 'mouseReleased', ...point, button: 'left', clickCount: 1 }); }

async function seat(actor) { if (await evaluate(`view?.viewerId===${JSON.stringify(actor)}&&!document.getElementById('seat-dialog').open`))
    return; if (!await evaluate("document.getElementById('seat-dialog').open"))
    await click('switch'); await tap(`[data-seat="${actor}"]`); await wait(`!busy&&view?.viewerId===${JSON.stringify(actor)}&&!document.getElementById('seat-dialog').open`); }
async function settle() { for (let i = 0; await evaluate("!view.result&&(view.timing.window!=='open'||!view.timing.priorityPlayer||view.decision)"); i++) {
    if (i > 25)
        throw Error('Game window stuck');
    const actor = await evaluate('view.timing.priorityPlayer');
    if (!actor){await seat(await evaluate('view.turn.activePlayer'));const d=await evaluate('view.decision');if(d?.kind!=='discard')throw Error('Unexpected mandatory decision');for(let j=0;j<d.min;j++)await tap('#decision-form input:not(:checked)');const v=await evaluate('view.stateVersion');await tap('#decision-form button[type="submit"]');await wait(`!busy&&view.stateVersion>${v}`);continue;}
    await seat(actor);
    const v = await evaluate('view.stateVersion');
    await click('pass');
    await wait(`!busy&&view.stateVersion>${v}`);
} }
async function phase(name) { const labels = { standby: 'CHUẨN BỊ', main1: 'MAIN 1', battle: 'CHIẾN ĐẤU', main2: 'MAIN 2', end: 'KẾT THÚC', draw: 'Sang lượt đối thủ' }; await settle(); await seat(await evaluate('view.turn.activePlayer')); const v = await evaluate('view.stateVersion'); await tap('#turn-actions button', labels[name]); await wait(`!busy&&view.stateVersion>${v}`); await settle(); }

try{
    const browser = resolveBrowser(), profile = join(dir, 'browser');
    chrome = spawn(browser.path, browserLaunchArgs(process.platform, profile), { stdio: 'ignore', windowsHide: true });
    let cdp;
    for (let i = 0; i < 100 && !cdp; i++) {
        try {
            cdp = (await readFile(join(profile, 'DevToolsActivePort'), 'utf8')).split('\n')[0];
        }
        catch {
            await delay(100);
        }
    }
    if (!cdp)
        throw Error('No DevTools');
    const page = await (await fetch(`http://127.0.0.1:${cdp}/json/new?about:blank`, { method: 'PUT' })).json();
    ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
    ws.onmessage = event => { const m = JSON.parse(event.data); if (m.method === 'Runtime.exceptionThrown')
        errors.push(m.params.exceptionDetails.text); if (m.method === 'Page.javascriptDialogOpening')
        send('Page.handleJavaScriptDialog', { accept: answer }).catch(e => errors.push(e.message)); if (m.id) {
        const p = pending.get(m.id);
        pending.delete(m.id);
        m.error ? p.reject(Error(m.error.message)) : p.resolve(m.result);
    } };
    ws.onclose = () => { for (const p of pending.values())
        p.reject(Error('Browser closed')); pending.clear(); };
    await send('Runtime.enable');
    await send('Page.enable');
    const version = await send('Browser.getVersion');
    await send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: downloads });
    await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });

 const seatResponse=await sessionFixtureFetch(fixture.apps.normal.url+'/api/seat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({seat:'a'})}),normalCookie=seatResponse.headers.get('set-cookie').split(';')[0];const game=await freshJson(fixture.apps.normal.url+'/api/view?seat=a',{headers:{Cookie:normalCookie}}),gameCatalog=await freshJson(fixture.apps.normal.url+'/api/catalog');
 const originalSentinels=(await fixture.snapshot()).slice(-2),normalProject=JSON.parse((await fixture.snapshot())[0]),templateProject=JSON.parse((await fixture.snapshot())[2]);
 for(const mode of ['v1','v2']){
  const v2=mode==='v2',url=v2?fixture.apps.template.url:'http://127.0.0.1:'+editorPort,id=v2?templateProject.projectId:normalProject.projectId,pdir=join(fixture.root,v2?'projects-v2':'projects',id),projectPath=join(pdir,'custom-project.json');
  const save=v2?'save':'save-project',check=v2?'retry':'check-save',reload=v2?'reload':'reload-project',title=v2?'title':'project-title',importFile=v2?'import':'import-file';
  await send('Page.navigate',{url});await wait(v2?"typeof session!=='undefined'&&session&&!busy":"typeof draft!=='undefined'&&draft&&!busy");
  if(v2){await click('open');await wait('!busy&&baseline?.revision===1');}else await wait('baseline?.revision===1');
  await fill('name','Lưu bị gián đoạn '+mode);await evaluate(`(()=>{const original=fetch;window.fetch=async(...a)=>{if(a[0]===${JSON.stringify(v2?'/api/template/save':'/api/save')}){window.fetch=original;await original(...a);throw Error('Mất phản hồi audit');}return original(...a);};})()`);await click(save);await wait('!busy&&baseline.revision===1');assert.equal(JSON.parse(await readFile(projectPath,'utf8')).revision,2);
  await fill('name','Sửa mới hơn '+mode);await click(check);await wait('!busy');assert.equal(await evaluate("document.getElementById('name').value"),'Sửa mới hơn '+mode);assert.equal(await evaluate('baseline.revision'),2);assert.equal(await evaluate(v2?'projectDirty()':'dirty()'),true);await click(save);await wait('!busy&&baseline.revision===3');
  await fill('name','Nháp trước writer '+mode);const store=v2?createCustomTemplateProjectStore(pdir,id):createCustomProjectStore(pdir,id),remote=structuredClone(store.get());remote.title='Writer ngoài phiên '+mode;const written=await store.importText(3,JSON.stringify(remote));assert.equal(written.ok,true);const disk4=await readFile(projectPath);await click(save);await wait('!busy');assert.equal(await evaluate("document.getElementById('name').value"),'Nháp trước writer '+mode);assert.equal((await readFile(projectPath)).equals(disk4),true);await click(check);await wait('!busy');assert.equal(await evaluate("document.getElementById('name').value"),'Nháp trước writer '+mode);
  answer=false;await click(reload);await wait('!busy');assert.equal(await evaluate(v2?'projectDirty()':'dirty()'),true);answer=true;await click(reload);await wait('!busy&&baseline.revision===4');assert.equal(await evaluate(`document.getElementById(${JSON.stringify(title)}).value`),'Writer ngoài phiên '+mode);
  await click(v2?'export':'export-project');await wait('!busy');let downloaded;for(let i=0;i<100&&!downloaded;i++){const name=(await readdir(downloads)).find(n=>n.endsWith('.json')&&(v2?n==='custom-project-v2.json':n.includes(id)));if(name)downloaded=JSON.parse(await readFile(join(downloads,name),'utf8'));else await delay(50);}assert.equal(downloaded.project.revision,4);assert.equal(downloaded.project.projectId,id);
  await fill('name','Nháp nhập '+mode);const before=await evaluate('JSON.stringify(draft)'),bad=join(dir,mode+'-bad.json');await writeFile(bad,'{bad');await file(importFile,bad);await wait('!busy');assert.equal(await evaluate('JSON.stringify(draft)'),before);assert.equal((await readFile(projectPath)).equals(disk4),true);
  const cross=join(dir,mode+'-cross.json');await writeFile(cross,JSON.stringify({schemaVersion:v2?1:2,kind:'ygo-custom-project',project:JSON.parse(disk4.toString()),images:[]}));await file(importFile,cross);await wait('!busy');assert.equal(await evaluate('JSON.stringify(draft)'),before);assert.equal((await readFile(projectPath)).equals(disk4),true);
  const session=await freshJson(url+(v2?'/api/template/session':'/api/session')),bundle=await freshJson(url+(v2?'/api/template/export?projectId='+id+'&version='+session.version:'/api/export?projectId='+id));bundle.project.title='Nhập có xem trước '+mode;bundle.project.revision=99;const good=join(dir,mode+'-good.json');await writeFile(good,JSON.stringify(bundle));
  await file(importFile,good);await wait("!busy&&document.getElementById('import-dialog').open");await click('cancel-import');assert.equal(await evaluate('JSON.stringify(draft)'),before);await file(importFile,good);await wait("!busy&&document.getElementById('import-dialog').open");answer=false;await click('apply-import');await wait('!busy');assert.equal(await evaluate('JSON.stringify(draft)'),before);answer=true;await click('apply-import');await wait("!busy&&!document.getElementById('import-dialog').open");assert.equal(await evaluate('baseline.revision'),4);assert.equal((await readFile(projectPath)).equals(disk4),true);await click(save);await wait('!busy&&baseline.revision===5');
  await fill('name','Nháp giữ qua restart '+mode);
  if(v2){const port=Number(new URL(url).port);await close(fixture.apps.template.server);const next=await createCustomTemplateBackend(fixture.root,projectRoot,true);await new Promise(r=>next.listen(port,'127.0.0.1',r));fixture.apps.template.server=next;}else{await close(editor);editor=await createCustomEditorServer(fixture.root);await new Promise(r=>editor.listen(editorPort,'127.0.0.1',r));}
  await click(save);await wait('!busy');assert.equal(await evaluate("document.getElementById('name').value"),'Nháp giữ qua restart '+mode);assert.equal(JSON.parse(await readFile(projectPath,'utf8')).revision,5);await click(check);await wait('!busy');assert.equal(await evaluate("document.getElementById('name').value"),'Nháp giữ qua restart '+mode);await click(save);await wait('!busy&&baseline.revision===6');assert.equal(JSON.parse(await readFile(projectPath,'utf8')).cards[0].name,'Nháp giữ qua restart '+mode);
  if(v2){
   await click('compile');await wait('!busy&&pool');await click('fill');await click('save-decks');await wait('!busy&&savedDecks.revision===1');const tp=createCustomTemplatePool(JSON.parse(await readFile(projectPath,'utf8'))),tdir=join(fixture.root,'play-decks-v2',id,tp.sha256),tdpath=join(tdir,'custom-decks.json'),td=createCustomTemplateDeckStore(tp,tdir),df=td.get();assert.equal((await td.save(1,{a:df.decks.a.map(p=>p.id).reverse(),b:df.decks.b.map(p=>p.id)})).ok,true);const d2=await readFile(tdpath);
   async function qty(){await evaluate(`(()=>{const e=document.querySelector('#deck-cards input');e.value=1;e.dispatchEvent(new Event('input',{bubbles:true}));})()`);}
   await qty();const wanted=await evaluate('JSON.stringify(deckDraft)');await click('save-decks');await wait('!busy');assert.equal(await evaluate('JSON.stringify(deckDraft)'),wanted);assert.equal((await readFile(tdpath)).equals(d2),true);await click('check-decks');await wait('!busy&&savedDecks.revision===2');assert.equal(await evaluate('JSON.stringify(deckDraft)'),wanted);answer=false;await click('compile');await wait('!busy');assert.equal(await evaluate('JSON.stringify(deckDraft)'),wanted);answer=true;await click('compile');await wait('!busy&&!deckDirty()');await qty();const beforeImport=await evaluate('JSON.stringify(deckDraft)'),wrong=join(dir,'template-wrong-deck.json');await writeFile(wrong,(await fixture.snapshot())[1]);await file('import-decks',wrong);await wait('!busy');assert.equal(await evaluate('JSON.stringify(deckDraft)'),beforeImport);const preview=JSON.parse(d2.toString());preview.decks.a.reverse();const valid=join(dir,'template-valid-deck.json');await writeFile(valid,JSON.stringify(preview));await file('import-decks',valid);await wait("!busy&&document.getElementById('import-dialog').open");await click('cancel-import');assert.equal(await evaluate('JSON.stringify(deckDraft)'),beforeImport);await file('import-decks',valid);await wait("!busy&&document.getElementById('import-dialog').open");answer=false;await click('apply-import');await wait('!busy');assert.equal(await evaluate('JSON.stringify(deckDraft)'),beforeImport);answer=true;await click('apply-import');await wait("!busy&&!document.getElementById('import-dialog').open");assert.equal((await readFile(tdpath)).equals(d2),true);await click('save-decks');await wait('!busy&&savedDecks.revision===3');await click('export-decks');await wait('!busy');let exported;for(let i=0;i<100&&!exported;i++){const name=(await readdir(downloads)).find(n=>n==='custom-template-decks.json');if(name)exported=JSON.parse(await readFile(join(downloads,name),'utf8'));else await delay(50);}assert.equal(exported.revision,3);assert.equal(exported.pool.sha256,tp.sha256);
   const d3=await readFile(tdpath);await qty();const retained=await evaluate('JSON.stringify(deckDraft)'),port=Number(new URL(url).port);await close(fixture.apps.template.server);const next=await createCustomTemplateBackend(fixture.root,projectRoot,true);await new Promise(r=>next.listen(port,'127.0.0.1',r));fixture.apps.template.server=next;await click('save-decks');await wait('!busy');assert.equal(await evaluate('JSON.stringify(deckDraft)'),retained);await click('retry');await wait('!busy');assert.equal(await evaluate('JSON.stringify(deckDraft)'),retained);await click('check-decks');await wait('!busy');assert.equal(await evaluate('JSON.stringify(deckDraft)'),retained);assert.equal((await readFile(tdpath)).equals(d3),true);await click('save-decks');await wait('!busy&&savedDecks.revision===4');
  }

 }

 assert.deepEqual(await freshJson(fixture.apps.normal.url+'/api/view?seat=a',{headers:{Cookie:normalCookie}}),game);assert.deepEqual(await freshJson(fixture.apps.normal.url+'/api/catalog'),gameCatalog);
 const oldDeck=(await fixture.snapshot())[1],lobby=fixture.apps.normal.url;await send('Page.navigate',{url:lobby});await wait("typeof state!=='undefined'&&state&&!busy&&draft");
 async function quantity(n){await evaluate(`(()=>{const e=document.querySelector('#cards input');e.value=${JSON.stringify(String(n))};e.dispatchEvent(new Event('input',{bubbles:true}));})()`);}
 await quantity(2);const oldDraft=await evaluate('JSON.stringify(draft)');answer=false;await click('open');await wait('!busy');assert.equal(await evaluate('JSON.stringify(draft)'),oldDraft);assert.deepEqual(await freshJson(lobby+'/api/view?seat=a',{headers:{Cookie:normalCookie}}),game);answer=true;await click('open');await wait('!busy&&baseline?.projectRevision===6');assert.equal((await fixture.snapshot())[1],oldDeck);await click('fill-a');await click('fill-b');await click('save');await wait('!busy&&baseline.revision===1');
 const project6=JSON.parse((await fixture.snapshot())[0]),np=createCustomNormalPool(project6),deckDir=join(fixture.root,'play-decks',np.projectId,np.sha256),deckPath=join(deckDir,'custom-decks.json'),remoteDeck=createCustomNormalDeckStore(np,deckDir),df=remoteDeck.get(),reversed={a:df.decks.a.map(p=>p.id).reverse(),b:df.decks.b.map(p=>p.id)};assert.equal((await remoteDeck.save(1,reversed)).ok,true);const disk2=await readFile(deckPath);await quantity(1);const localDeck=await evaluate('JSON.stringify(draft)');await click('save');await wait('!busy');assert.equal(await evaluate('JSON.stringify(draft)'),localDeck);assert.equal((await readFile(deckPath)).equals(disk2),true);await click('check');await wait('!busy');assert.equal(await evaluate('JSON.stringify(draft)'),localDeck);answer=false;await click('reload');await wait('!busy');assert.equal(await evaluate('JSON.stringify(draft)'),localDeck);answer=true;await click('reload');await wait('!busy&&baseline.revision===2');
 await quantity(1);const importDraft=await evaluate('JSON.stringify(draft)'),oldPool=join(dir,'old-pool.json');await writeFile(oldPool,oldDeck);await file('file',oldPool);await wait('!busy');assert.equal(await evaluate('JSON.stringify(draft)'),importDraft);assert.equal((await readFile(deckPath)).equals(disk2),true);const preview=JSON.parse(disk2.toString());preview.decks.a.reverse();const validDeck=join(dir,'valid-deck.json');await writeFile(validDeck,JSON.stringify(preview));answer=false;await file('file',validDeck);await wait('!busy');assert.equal(await evaluate('JSON.stringify(draft)'),importDraft);answer=true;await file('file',validDeck);await wait('!busy&&dirty()');assert.equal((await readFile(deckPath)).equals(disk2),true);await click('save');await wait('!busy&&baseline.revision===3');await click('export');await wait('!busy');let exportedDeck;for(let i=0;i<100&&!exportedDeck;i++){const name=(await readdir(downloads)).find(n=>n==='custom-normal-decks.json');if(name)exportedDeck=JSON.parse(await readFile(join(downloads,name),'utf8'));else await delay(50);}assert.equal(exportedDeck.revision,3);assert.equal(exportedDeck.pool.sha256,np.sha256);
 const disk3=await readFile(deckPath);await quantity(1);const restartDraft=await evaluate('JSON.stringify(draft)'),port=Number(new URL(lobby).port);await close(fixture.apps.normal.server);const next=await createCustomPlayServer(fixture.root);await new Promise(r=>next.listen(port,'127.0.0.1',r));fixture.apps.normal.server=next;await click('save');await wait('!busy');assert.equal(await evaluate('JSON.stringify(draft)'),restartDraft);await click('check');await wait('!busy');assert.equal(await evaluate('JSON.stringify(draft)'),restartDraft);assert.equal((await readFile(deckPath)).equals(disk3),true);answer=false;await click('reload');await wait('!busy');assert.equal(await evaluate('JSON.stringify(draft)'),restartDraft);answer=true;await click('reload');await wait('!busy&&!draft');await click('open');await wait('!busy&&baseline?.revision===3');assert.equal((await readFile(deckPath)).equals(disk3),true);assert.equal((await fixture.snapshot())[1],oldDeck);

 // A separate pre-game fixture guarantees a real mandatory discard on every platform.
 const drawId=randomUUID(),drawStore=createCustomTemplateProjectStore(join(fixture.root,'projects-v2',drawId),drawId),sourceCards=JSON.parse((await fixture.snapshot())[2]).cards.map(({revision,...c})=>({...c,template:{id:'draw-two',revision:1}}));const drawSaved=await drawStore.replace(0,{title:'Fixture draw/discard UI',cards:sourceCards,assets:[]});assert.equal(drawSaved.ok,true);const dp=createCustomTemplatePool(drawSaved.project),drawDeckDir=join(fixture.root,'play-decks-v2',drawId,dp.sha256),drawIds=drawSaved.project.cards.map(c=>c.id),drawDeck=[...drawIds,...drawIds,...drawIds].slice(0,40);assert.equal((await createCustomTemplateDeckStore(dp,drawDeckDir).save(0,{a:drawDeck,b:drawDeck})).ok,true);
 const templateUrl=fixture.apps.template.url;let ds=await freshJson(templateUrl+'/api/template/session');async function setupPost(path,body){const result=await freshJson(templateUrl+'/api/template/'+path,{method:'POST',headers:{'Content-Type':'application/json','X-Template-Token':ds.token},body:JSON.stringify({version:ds.version,...body})});ds={...ds,...result};}await setupPost('open',{projectId:drawId});await setupPost('compile',{projectId:drawId,projectRevision:1});await setupPost('start',{projectId:drawId,projectRevision:1,poolSha256:dp.sha256,deckRevision:1,gameVersion:ds.gameVersion});
 await send('Page.navigate',{url:templateUrl+'/play'});await wait("document.getElementById('seat-dialog')?.open");await seat('a');await phase('standby');await phase('main1');await seat('a');assert.equal(await evaluate('view.selfHand.length'),6);await tap('#hand button.card');await tap('#actions button','Kích hoạt');let gv=await evaluate('view.stateVersion');await tap('#action-form button[type="submit"]');await wait(`!busy&&view.stateVersion>${gv}`);await settle();await seat('a');assert.equal(await evaluate('view.selfHand.length'),7);
 // Inspect the pending decision before asking the helper to resolve it.
 gv=await evaluate('view.stateVersion');await tap('#turn-actions button','KẾT THÚC');await wait(`!busy&&view.stateVersion>${gv}`);for(let i=0;await evaluate("view.timing.window!=='open'");i++){assert.ok(i<5);await seat(await evaluate('view.timing.priorityPlayer'));const pv=await evaluate('view.stateVersion');await click('pass');await wait(`!busy&&view.stateVersion>${pv}`);}await seat('a');assert.equal(await evaluate('view.decision?.kind'),'discard');assert.equal(await evaluate('view.decision.min'),1);assert.equal(await evaluate('view.timing.window'),'open');await settle();await seat('a');assert.equal(await evaluate('view.selfHand.length'),6);assert.equal(await evaluate('view.decision'),null);await phase('draw');assert.equal(await evaluate('view.turn.number'),2);await seat('a');assert.equal(await evaluate('view.selfHand.length'),6);
 assert.equal(errors.length,0);assert.deepEqual((await fixture.snapshot()).slice(-2),originalSentinels);
 console.log(JSON.stringify({platform:process.platform,browserVersion:version.product,mode:'custom-authoring-audit',schemas:[1,2],lostResponseNewerDraftPreserved:true,externalWriterConflictPreservesDraftAndFile:true,reloadCancelAndExplicitDiscard:true,malformedImportPreservesDraftAndFile:true,importPreviewCancelAndDiscardCancel:true,importApplyReadOnlyUntilSave:true,importedClockNotAdopted:true,crossSchemaImportRejected:true,savedProjectDownloads:true,normalGameFrozenAcrossProjectEdits:true,explicitPoolChangeKeepsOldDeckFile:true,deckWriterConflictPreservesDraftAndFile:true,templateDeckWriterConflict:true,templateWrongProfileRejected:true,templateDeckPreviewCancelAndApply:true,templateDirtyDeckSurvivesRestartAndReconnect:true,templateSavedDeckDownload:true,wrongPoolImportRejected:true,deckImportCancelAndReadOnlyPreview:true,savedDeckDownload:true,dirtyLobbyPreservedAcrossRestartCheck:true,explicitReopenRestoresSavedDeck:true,dirtyDraftSurvivesRestart:true,reauthenticatedSaveAfterRestart:true,finalProjectRevision:6,mandatoryEndDiscardObserved:true,openWindowDecisionResolvedViaUi:true,nextTurnAfterDiscard:true,adjacentSentinelsUnchanged:true,runtimeExceptions:errors.length}));
}finally{clearTimeout(timeout);if(ws?.readyState===1)try{await send('Browser.close');}catch{}chrome?.kill();await close(editor);await fixture.cleanup();await rm(dir,{recursive:true,force:true,maxRetries:5,retryDelay:100});}
