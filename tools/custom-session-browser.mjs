import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {customSessionFixture} from '../dist/tools/fixtures/custom-session.js';
import {resolveBrowser,browserLaunchArgs} from '../dist/tools/browser-executable.js';
const fixture=await customSessionFixture(),profile=await mkdtemp(join(tmpdir(),'YGO sessions Chrome Việt 雪 '));
let ws,chrome,serial=0,answer=true;const pending=new Map(),errors=[],sockets=[],delay=ms=>new Promise(r=>setTimeout(r,ms));
const timeout=setTimeout(()=>{chrome?.kill();console.error('Session browser timed out');process.exit(1);},180000);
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

try{
 const browser=resolveBrowser();chrome=spawn(browser.path,browserLaunchArgs(process.platform,profile),{stdio:'ignore',windowsHide:true});let port;for(let i=0;i<100&&!port;i++){try{port=(await readFile(join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0];}catch{await delay(100);}}if(!port)throw Error('No browser CDP');
 async function page(url){const target=await(await fetch(`http://127.0.0.1:${port}/json/new?about:blank`,{method:'PUT'})).json(),socket=new WebSocket(target.webSocketDebuggerUrl);await new Promise((r,j)=>{socket.onopen=r;socket.onerror=j;});sockets.push(socket);socket.onmessage=e=>{const m=JSON.parse(e.data);if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.text);if(m.method==='Page.javascriptDialogOpening')socket.send(JSON.stringify({id:++serial,method:'Page.handleJavaScriptDialog',params:{accept:true}}));if(m.id){const p=pending.get(m.id);if(!p)return;pending.delete(m.id);m.error?p.reject(Error(m.error.message)):p.resolve(m.result);}};ws=socket;await send('Runtime.enable');await send('Page.enable');await send('Page.navigate',{url:url+'/play'});await wait("document.getElementById('seat-dialog')?.open");return socket;}
 const disk=await fixture.snapshot(),normal=await page(fixture.apps.normal.url);await seat('a');const browserVersion=(await send('Browser.getVersion')).product;const original=await evaluate('view');
 const template=await page(fixture.apps.template.url);await seat('b');const t=await evaluate('view');
 async function use(socket){ws=socket;await send('Page.bringToFront');}
 async function read(actor){return evaluate(`fetch('/api/view?seat=${actor}').then(async r=>({status:r.status,view:await r.json()}))`);}
 await use(normal);assert.deepEqual(await read('a'),{status:200,view:original});await seat('b');const normalB=await evaluate('view');await use(template);assert.deepEqual(await read('b'),{status:200,view:t});await seat('a');const templateA=await evaluate('view');await use(normal);assert.deepEqual(await read('b'),{status:200,view:normalB});
 const cookies=await send('Network.getCookies',{urls:[fixture.apps.normal.url,fixture.apps.template.url]});assert.deepEqual(cookies.cookies.filter(c=>c.name.startsWith('ygo_')).map(c=>c.name).sort(),['ygo_custom','ygo_template']);assert.ok(cookies.cookies.every(c=>c.httpOnly&&c.sameSite==='Strict'));
 await fixture.restartTemplate();assert.deepEqual(await read('b'),{status:200,view:normalB});await use(template);assert.equal((await read('a')).status,401);await click('switch');await seat('b');assert.notEqual(await evaluate('view.duelId'),templateA.duelId);await click('concede');await wait('view.result');await use(normal);assert.deepEqual(await read('b'),{status:200,view:normalB});assert.deepEqual(await fixture.snapshot(),disk);assert.equal(errors.length,0);
 console.log(JSON.stringify({platform:process.platform,browserVersion,mode:'custom-session-isolation',sameBrowserContextTwoPorts:true,normalSeatSurvivesTemplateSelection:true,templateSeatSurvivesNormalSwitch:true,independentCookieNames:true,httpOnlySameSiteStrict:true,restartedTemplateRejectsOldCookie:true,normalLiveSnapshotSurvivesOtherRestart:true,templateRestartCreatesNewRamGame:true,templateConcedeDoesNotChangeNormal:true,persistedProjectsDecksAndSentinelsUnchanged:true,runtimeExceptions:0}));
}finally{clearTimeout(timeout);if(ws?.readyState===1)try{await send('Browser.close');}catch{}for(const socket of sockets)socket.close();chrome?.kill();await fixture.cleanup();await rm(profile,{recursive:true,force:true,maxRetries:5,retryDelay:100});}
