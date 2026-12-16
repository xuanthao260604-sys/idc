import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { mkdtemp, readFile, writeFile, readdir, rm, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { resolveBrowser, browserLaunchArgs } from '../dist/tools/browser-executable.js';
import { projectRoot } from '../dist/tools/project-root.js';
import { createCustomAssetStore } from '../dist/tools/custom-card-assets.js';
const dir = await mkdtemp(join(tmpdir(), 'YGO custom UI Việt 雪 ')), data = join(dir, 'editor-root'), downloads = join(dir, 'downloads');
await mkdir(data);
await mkdir(downloads);
await writeFile(join(data, 'a.json'), 'keep A');
await writeFile(join(data, 'b.json'), 'keep B');
const fixture = JSON.parse(await readFile(join(projectRoot, 'tools/fixtures/custom-normal-portable.json'), 'utf8')), art = JSON.parse(await readFile(join(projectRoot, 'tools/fixtures/custom-editor-portable.json'), 'utf8')), project = fixture.project;
project.assets = art.project.assets;
for (const c of project.cards)
    c.artwork = { assetId: project.assets[0].id, rights: 'owned' };
await createCustomAssetStore(join(data, 'assets')).publish(project.assets[0], Buffer.from(art.images[0].data, 'base64'));
const projectDir = join(data, 'projects', project.projectId);
await mkdir(projectDir, { recursive: true });
await writeFile(join(projectDir, 'custom-project.json'), JSON.stringify(project));
const probe = createServer();
await new Promise(r => probe.listen(0, '127.0.0.1', r));
const port = probe.address().port;
await new Promise(r => probe.close(r));
let child, chrome, ws;
let serial = 0;
const pending = new Map(), errors = [];
let answer = true;
const delay = ms => new Promise(r => setTimeout(r, ms));
const timeout = setTimeout(() => { console.error('Template workshop browser timed out'); child?.kill(); chrome?.kill(); process.exit(1); }, 240000);
async function start() { child = spawn(process.execPath, [join(projectRoot, 'dist/tools/templates.js')], { cwd: dir, env: { ...process.env, YGO_EDITOR_DIR: data, YGO_TEMPLATE_PORT: String(port) }, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true }); let output = ''; child.stdout.on('data', b => output += b); child.stderr.on('data', b => output += b); for (let i = 0; i < 100; i++) {
    if (child.exitCode !== null)
        throw Error(output);
    try {
        const r = await fetch(`http://127.0.0.1:${port}/api/template/session`);
        if (r.ok)
            return;
    }
    catch { }
    await delay(80);
} throw Error('Custom CLI did not start: ' + output); }
async function stop() { if (child?.exitCode === null) {
    const done = new Promise(r => child.once('exit', r));
    child.kill();
    await done;
} }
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

try {
    await start();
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
    const bootstrap = await send('Page.addScriptToEvaluateOnNewDocument', { source: `(()=>{const original=window.fetch;window.fetch=(...args)=>{if(args[0]==='/api/template/session'){window.fetch=original;return Promise.reject(Error('Lỗi bootstrap thử nghiệm'));}return original(...args);};})()` });
    await send('Page.navigate', { url: `http://127.0.0.1:${port}` });
    await wait("typeof busy!=='undefined'&&!busy&&document.getElementById('status').textContent.includes('Lỗi bootstrap')");
    assert.equal(await evaluate("document.getElementById('new').disabled"), true);
    await send('Page.removeScriptToEvaluateOnNewDocument', { identifier: bootstrap.identifier });
    await click('retry');
    await wait("session&&!busy");
    assert.equal(await evaluate('draft'), null);
    await click('fork');
    await wait('!busy&&draft?.cards.length===14');
    const forkId = await evaluate('draft.projectId');
    assert.notEqual(forkId, project.projectId);
    const path = join(data, 'projects-v2', forkId, 'custom-project.json');
    await assert.rejects(readFile(path));
    // Keep one forked normal card as an editing/preview check, then author a spell-only game pool.
    await fill('name', 'Quái riêng Việt 雪');
    assert.equal(await evaluate('card().name'), 'Quái riêng Việt 雪');
    await wait("document.getElementById('preview-image').complete&&document.getElementById('preview-image').naturalWidth===8");
    for (let i = 0; i < 14; i++) {
        await click('delete');
        await wait(`draft.cards.length===${13 - i}`);
    }
    for (let i = 0; i < 14; i++) {
        if (i === 0) {
            await evaluate("document.getElementById('spell').focus()");
            await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', text: '\r', unmodifiedText: '\r', windowsVirtualKeyCode: 13 });
            await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
            await wait('draft.cards.length===1');
        }
        else
            await click('spell');
        await fill('name', 'Phép riêng ' + String(i + 1).padStart(2, '0'));
        await fill('text', 'Ghi chú tự tạo — không đổi hiệu ứng');
        await evaluate(`(()=>{const e=document.getElementById('template');e.value=${JSON.stringify('PLACEHOLDER')};})()`.replace('PLACEHOLDER', ['draw-two', 'damage-800', 'gain-1000'][i % 3]));
        await evaluate("document.getElementById('template').dispatchEvent(new Event('change',{bubbles:true}))");
    }
    // The portable fixture contains the real eight-pixel PNG, not a filename-only mock.
    const imagePath = join(dir, 'image.png');
    await writeFile(imagePath, Buffer.from(art.images[0].data, 'base64'));
    await file('image', imagePath);
    await wait('!busy&&card().artwork');
    await fill('title', 'Xưởng riêng Việt 雪');
    await evaluate(`(()=>{const original=window.fetch;window.fetch=async(...args)=>{if(args[0]==='/api/template/save'){window.fetch=original;await original(...args);throw Error('Mất phản hồi lưu thử nghiệm');}return original(...args);};})()`);
    await click('save');
    await wait('!busy&&projectDirty()');
    assert.equal(await evaluate('baseline.revision'), 0);
    await fill('text', 'Sửa thêm sau mất phản hồi');
    await click('retry');
    await wait('!busy&&projectDirty()&&baseline.revision===1');
    assert.equal(await evaluate('card().text'), 'Sửa thêm sau mất phản hồi');
    await click('reload');
    await wait('!busy&&!projectDirty()&&baseline.revision===1');
    await click('export');
    await wait('!busy');
    let bundlePath;
    for (let i = 0; i < 100; i++) {
        const names = (await readdir(downloads)).filter(n => n.endsWith('.json'));
        if (names.length) {
            bundlePath = join(downloads, names[0]);
            break;
        }
        await delay(50);
    }
    assert.ok(bundlePath);
    const exported = JSON.parse(await readFile(bundlePath, 'utf8'));
    assert.equal(exported.images.length, 1);
    assert.equal(exported.project.schemaVersion, 2);
    await file('import', bundlePath);
    await wait("!busy&&document.getElementById('import-dialog').open");
    await click('cancel-import');
    assert.equal(await evaluate('projectDirty()'), false);
    await file('import', bundlePath);
    await wait("!busy&&document.getElementById('import-dialog').open");
    await click('apply-import');
    await wait('!busy&&draft');
    assert.equal(await evaluate('baseline.revision'), 1);
    await click('compile');
    await wait('!busy&&pool&&savedDecks.revision===0');
    await click('fill');
    assert.equal(await evaluate('deckDraft.a.length'), 42);
    await evaluate(`(()=>{const e=document.querySelector('#deck-cards input');e.value=4;e.dispatchEvent(new Event('input',{bubbles:true}));})()`);
    assert.equal(await evaluate("document.getElementById('save-decks').disabled"), true);
    await evaluate(`(()=>{const e=document.querySelector('#deck-cards input');e.value=3;e.dispatchEvent(new Event('input',{bubbles:true}));})()`);
    await evaluate(`(()=>{const original=window.fetch;window.fetch=async(...args)=>{if(args[0]==='/api/template/decks/save'){window.fetch=original;await original(...args);throw Error('Mất phản hồi deck thử nghiệm');}return original(...args);};})()`);
    await click('save-decks');
    await wait('!busy&&deckDirty()');
    await click('check-decks');
    await wait('!busy&&!deckDirty()&&savedDecks.revision===1');
    await click('export-decks');
    await wait('!busy');
    let deckExport;
    for (let i = 0; i < 100; i++) {
        const names = (await readdir(downloads)).filter(n => n.includes('decks') && n.endsWith('.json'));
        if (names.length) {
            deckExport = join(downloads, names[0]);
            break;
        }
        await delay(50);
    }
    assert.ok(deckExport);
    const deckFile = JSON.parse(await readFile(deckExport, 'utf8'));
    assert.equal(deckFile.schemaVersion, 2);
    assert.ok(deckFile.decks.a[0].bindingSha256);
    const deckPath = join(data, 'play-decks-v2', forkId, await evaluate('pool.sha256'), 'custom-decks.json');
    let diskDeck = await readFile(deckPath);
    await file('import-decks', deckExport);
    await wait("!busy&&document.getElementById('import-dialog').open");
    await click('cancel-import');
    assert.equal((await readFile(deckPath)).equals(diskDeck), true);
    const alternate = structuredClone(deckFile);
    alternate.decks.a.reverse();
    const alternatePath = join(dir, 'alternate-deck.json');
    await writeFile(alternatePath, JSON.stringify(alternate));
    await file('import-decks', alternatePath);
    await wait("!busy&&document.getElementById('import-dialog').open");
    await click('apply-import');
    await wait('!busy&&deckDirty()&&savedDecks.revision===1');
    assert.equal((await readFile(deckPath)).equals(diskDeck), true);
    await click('save-decks');
    await wait('!busy&&!deckDirty()&&savedDecks.revision===2');
    diskDeck = await readFile(deckPath);
    await fill('text', 'Nháp chưa lưu');
    answer = false;
    await click('new');
    await wait('!busy');
    assert.equal(await evaluate('draft.projectId'), forkId);
    assert.equal(await evaluate('projectDirty()'), true);
    answer = true;
    await click('reload');
    await wait('!busy&&!dirty()');
    await click('compile');
    await wait('!busy&&pool&&savedDecks.revision===2');
    await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
    assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth+1'), true);
    await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
    await click('start');
    await wait("location.pathname==='/play'&&document.getElementById('seat-dialog')?.open");
    await seat('a');
    assert.equal(await evaluate('catalog.size'), 14);
    assert.equal(await evaluate("document.querySelector('.eyebrow').textContent"), 'CUSTOM · BA MẪU PHÉP');
    assert.equal(await evaluate("document.getElementById('deck-builder').hidden"), true);
    await phase('standby');
    await phase('main1');
    const seen = {a:new Set(),b:new Set()}, complete=()=>seen.a.size===3&&seen.b.size===3;
    let setPlayed = false, turns = 0;
    for (; turns < 12 && (!complete()||turns<2); turns++) {
        const actor=await evaluate('view.turn.activePlayer');await seat(actor);
        for (let n = 0; n < 20 && seen[actor].size < 3; n++) {
            const hand = await evaluate('view.selfHand.map(c=>({handle:c.handle,id:c.definition.id,text:catalog.get(c.definition.id).text}))');
            if (!hand.length)
                break;
            const before = await evaluate('({players:view.players.map(p=>({id:p.playerId,lp:p.lifePoints,deck:p.deckCount})),hand:view.selfHand.length,actor:view.viewerId})');
            const kind=c=>c.text.startsWith('Rút 2')?'draw-two':c.text.startsWith('Gây 800')?'damage-800':'gain-1000';
            const chosen=hand.find(c=>!seen[actor].has(kind(c)))??(hand.length>5?hand.find(c=>kind(c)!=='draw-two'):null)??hand[0];
            await tap('#hand button.card[data-card-handle="'+chosen.handle+'"]');
            const selectedId=chosen.id,text=chosen.text;

            {
                await tap('#actions button', 'Úp bài');
                let v = await evaluate('view.stateVersion');
                await tap('#action-form button[type="submit"]');
                await wait(`!busy&&view.stateVersion>${v}`);
                await settle();
                await seat(before.actor === 'a' ? 'b' : 'a');
                assert.equal(await evaluate(`view.players.find(p=>p.playerId===${JSON.stringify(before.actor)}).spellsTraps.filter(Boolean).every(c=>c.visibility!=='known'&&!c.definition)`), true);
                await seat(before.actor);
                await tap('#self button.card');
                setPlayed = true;
            }
            await tap('#actions button', 'Kích hoạt');
            const v = await evaluate('view.stateVersion');
            await tap('#action-form button[type="submit"]');
            await wait(`!busy&&view.stateVersion>${v}`);
            assert.equal(await evaluate('view.chain.length'), 1);
            await settle();
            await seat(before.actor);
            const after = await evaluate('({players:view.players.map(p=>({id:p.playerId,lp:p.lifePoints,deck:p.deckCount})),hand:view.selfHand.length})');
            if (text?.startsWith('Rút 2 lá.')) {
                assert.equal(after.players.find(p => p.id === before.actor).deck, before.players.find(p => p.id === before.actor).deck - 2);
                assert.equal(after.hand, before.hand + 1);
                seen[before.actor].add('draw-two');
            }
            else if (text?.startsWith('Gây 800')) {
                const other = before.players.find(p => p.id !== before.actor);
                assert.equal(after.players.find(p => p.id === other.id).lp, other.lp - 800);
                seen[before.actor].add('damage-800');
            }
            else if (text?.startsWith('Hồi 1000')) {
                assert.equal(after.players.find(p => p.id === before.actor).lp, before.players.find(p => p.id === before.actor).lp + 1000);
                seen[before.actor].add('gain-1000');
            }
            else
                throw Error('Unknown generated spell ' + JSON.stringify({ selectedId, hand, text }));
            if (seen[actor].size === 3)
                break;
        }
        if (!complete()||turns<2) {
            await phase('end');
            await phase('draw');
            await phase('standby');
            await phase('main1');
        }
    }
    assert.equal(complete(),true);assert.ok(await evaluate('view.turn.number>=3'));
    assert.equal(setPlayed, true);
    const frozen = await evaluate('({id:view.duelId,v:view.stateVersion})');
    await send('Page.navigate', { url: `http://127.0.0.1:${port}` });
    await wait("typeof draft!=='undefined'&&draft&&!busy");
    await fill('text', 'Nháp trong khi trận còn chơi');
    answer = false;
    await click('resume');
    await delay(80);
    assert.equal(await evaluate('location.pathname'), '/');
    answer = true;
    await click('resume');
    await wait("location.pathname==='/play'&&document.getElementById('seat-dialog')?.open");
    await seat('a');
    assert.deepEqual(await evaluate('({id:view.duelId,v:view.stateVersion})'), frozen);
    await click('concede');
    await wait('view.result');
    await send('Page.navigate', { url: `http://127.0.0.1:${port}` });
    await wait("typeof draft!=='undefined'&&draft&&!busy");
    assert.equal(await evaluate('draft.projectId'), forkId);
    await stop();
    await start();
    await evaluate('window.__preReload=true');
    await send('Page.reload');
    await wait("!window.__preReload&&typeof session!=='undefined'&&session&&!busy&&draft");
    assert.equal(await evaluate('baseline.revision'), 1);
    await click('compile');
    await wait('!busy&&savedDecks?.revision===2');
    assert.equal(await evaluate('session.hasGame'), false);
    assert.equal((await readFile(deckPath)).equals(diskDeck), true);
    assert.deepEqual(JSON.parse(await readFile(join(projectDir, 'custom-project.json'), 'utf8')), project);
    assert.equal(await readFile(join(data, 'a.json'), 'utf8'), 'keep A');
    assert.equal(await readFile(join(data, 'b.json'), 'utf8'), 'keep B');
    assert.equal(errors.length, 0);
    const shot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true });
    await mkdir(join(projectRoot, 'artifacts'), { recursive: true });
    await writeFile(join(projectRoot, 'artifacts/template-workshop-preview.png'), Buffer.from(shot.data, 'base64'));
    console.log(JSON.stringify({ platform: process.platform, browserVersion: version.product, mode: 'template-workshop', viewports: [1440, 390], bootstrapFailureRetry: true, forkPreviewWithFreshIds: true, v1SourceAndOfficialDecksUnchanged: true, authoringThreeClosedTemplates: true, keyboardEnterCreatesSpell: true, realImageAndGeneratedPreview: true, lostProjectResponseRecovered: true, newerEditsSurviveRecovery: true, bundleDownloadWithActualImage: true, importPreviewCancelAndApply: true, invalidDeckQuantityBlocked: true, lostDeckResponseRecovered: true, pinnedDeckDownload: true, deckImportCancelAndApplyReadOnlyUntilSave: true, nativeDiscardCancel: true, customCatalogOnly: true, resumePreservesLiveSnapshot: true, setAndActivateAllThreeViaUi: true, opponentSetIdentityHidden: true, drawTwoDeckDelta: 2, damageOpponentDelta: 800, gainActorDelta: 1000, allThreeResolvedThroughPasses: true,bothSeatsAllThreeTemplates:true,naturalAtLeastThreeTurns:true, cliRestartReopensProjectAndPinnedDeck: true, runtimeExceptions: 0 }));
}
catch (e) {
    try {
        console.error(await evaluate(`({url:location.href,status:document.getElementById('status')?.textContent,view:typeof view==='undefined'?null:view,self:document.getElementById('self')?.innerHTML})`));
    }
    catch { }
    throw e;
}
finally {
    clearTimeout(timeout);
    if (ws?.readyState === 1)
        try {
            await send('Browser.close');
        }
        catch { }
    chrome?.kill();
    await stop();
    await rm(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
}
