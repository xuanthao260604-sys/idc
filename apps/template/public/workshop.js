'use strict';
const $ = id => document.getElementById(id), copy = x => structuredClone(x);
const canonical = x => Array.isArray(x) ? x.map(canonical) : x && typeof x === 'object' ? Object.fromEntries(Object.keys(x).sort().map(k => [k, canonical(x[k])])) : x;
const same = (a, b) => JSON.stringify(canonical(a)) === JSON.stringify(canonical(b));
let navigationApproved = false;
let session = null, version = 0, busy = false, baseline = null, draft = null, selected = null, pool = null, savedDecks = null, deckDraft = { a: [], b: [] }, invalidDeck = false, deckRaw = {}, pending = null, lastSave = null;
const card = () => draft?.cards.find(c => c.id === selected);
const content = p => p && ({ ...p, revision: 0, cards: p.cards.map(({ revision, ...c }) => c) });
const projectDirty = () => !same(content(draft), content(baseline));
const savedIds = () => ({ a: savedDecks?.decks.a.map(c => c.id) ?? [], b: savedDecks?.decks.b.map(c => c.id) ?? [] });
const deckDirty = () => invalidDeck || !same(deckDraft, savedIds());
const dirty = () => projectDirty() || deckDirty();
const discard = () => !dirty() || confirm('Bỏ các thay đổi chưa lưu?');
function status(t) { $('status').textContent = t; }
async function api(path, data) { const r = await fetch('/api/template/' + path, data === undefined ? {} : { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Template-Token': session.token }, body: JSON.stringify({ version, ...data }) }); const v = await r.json(); if (!r.ok)
    throw Error(v.error ?? 'Không đọc được dữ liệu.'); if (typeof v.version === 'number')
    version = v.version; return v; }
async function refresh() { session = await api('session'); version = session.version; for (const [id, items] of [['projects', session.projects], ['sources', session.sources]]) {
    const old = $(id).value;
    $(id).replaceChildren(...items.map(p => { const o = document.createElement('option'); o.value = p.projectId; o.textContent = p.title + ' · r' + p.revision; return o; }));
    if ([...$(id).options].some(o => o.value === old))
        $(id).value = old;
} $('template').replaceChildren(...session.templates.map(t => { const o = document.createElement('option'); o.value = t.id; o.textContent = t.text; return o; })); $('resume').hidden = !session.hasGame; if (session.issues.length)
    status(session.issues.map(i => i.error).join(' ')); }
async function task(fn) { if (busy)
    return; busy = true; controls(); try {
    await fn();
}
catch (e) {
    status(e.message + ' Bản nháp và trận cũ được giữ.');
}
finally {
    busy = false;
    render();
} }
function adopt(v) { baseline = copy(v.baseline ?? v.project); draft = copy(v.project); pool = v.pool ?? null; savedDecks = v.decks ?? null; deckDraft = savedIds(); invalidDeck = false; deckRaw = {}; selected = draft.cards[0]?.id ?? null; sessionStorage.setItem('template-project', draft.projectId); render(); }
function controls() { document.querySelectorAll('button,input,select,textarea').forEach(e => e.disabled = busy || !session); $('retry').disabled = busy; if (!draft) {
    document.querySelectorAll('main button,main input,main select,main textarea').forEach(e => e.disabled = true);
} for (const id of ['save', 'reload', 'export', 'compile'])
    $(id).disabled = busy || !draft; for (const id of ['compile', 'export'])
    $(id).disabled ||= projectDirty() || !baseline?.revision; for (const id of ['save-decks', 'start', 'export-decks', 'check-decks', 'fill', 'import-decks'])
    $(id).disabled = busy || !pool || projectDirty(); $('save-decks').disabled ||= invalidDeck; $('start').disabled ||= deckDirty() || !savedDecks?.revision; $('export-decks').disabled ||= deckDirty() || !savedDecks?.revision; $('fields').disabled = busy || !card(); for (const id of ['attribute', 'race', 'level', 'attack', 'defense'])
    $(id).disabled = busy || !card() || card().kind === 'spell'; $('save-state').textContent = !draft ? 'Chọn hoặc tạo dự án' : projectDirty() ? 'Dự án chưa lưu' : deckDirty() ? 'Deck chưa lưu' : 'Đã đồng bộ bản lưu'; }
function render() { controls(); $('save-state').textContent = !draft ? 'Chọn hoặc tạo dự án' : projectDirty() ? 'Dự án chưa lưu' : deckDirty() ? 'Deck chưa lưu' : 'Đã đồng bộ bản lưu'; $('title').value = draft?.title ?? ''; const q = $('search').value.toLocaleLowerCase(); $('card-list').replaceChildren(...(draft?.cards ?? []).filter(c => (c.name + ' ' + c.text).toLocaleLowerCase().includes(q)).map(c => { const b = document.createElement('button'); b.textContent = c.name + (c.kind === 'spell' ? ' · Phép' : ' · Quái'); b.setAttribute('aria-current', String(c.id === selected)); b.onclick = () => { selected = c.id; render(); }; const li = document.createElement('li'); li.append(b); return li; })); const c = card(); $('monster').hidden = c?.kind === 'spell'; $('template-label').hidden = c?.kind !== 'spell'; for (const k of ['name', 'attribute', 'race', 'level', 'attack', 'defense', 'text']) {
    $(k).value = c?.[k] ?? '';
    if (['attribute', 'race', 'level', 'attack', 'defense'].includes(k))
        $(k).disabled = busy || !c || c.kind === 'spell';
} if (c?.kind === 'spell')
    $('template').value = c.template.id; preview(c); $('decks').hidden = !pool; if (pool) {
    $('pool-info').textContent = `${draft.title} · project r${baseline.revision} · deck r${savedDecks.revision} · ${pool.sha256}`;
    renderDecks();
} }
function preview(c) { const effect = c?.kind === 'spell' ? session.templates.find(t => t.id === c.template.id)?.text ?? '' : ''; $('effect').textContent = effect; $('rights').value = c?.artwork?.rights ?? 'owned'; $('preview').classList.toggle('spell', c?.kind === 'spell'); $('preview-name').textContent = c?.name ?? ''; $('preview-attribute').textContent = c?.kind === 'spell' ? 'SPELL' : c?.attribute ?? ''; $('preview-stars').textContent = c?.kind === 'normal-monster' ? '★'.repeat(Math.max(0, Math.min(12, c.level || 0))) : ''; $('preview-race').textContent = c?.kind === 'spell' ? 'Phép thường' : c?.race ?? ''; $('preview-text').textContent = [effect, c?.text].filter(Boolean).join('\n\n'); $('preview-stats').textContent = c?.kind === 'normal-monster' ? `ATK/${c.attack} DEF/${c.defense}` : ''; const a = draft?.assets.find(a => a.id === c?.artwork?.assetId); $('preview-image').hidden = !a; $('image-placeholder').hidden = !!a; if (a)
    $('preview-image').src = '/api/template/asset/' + a.sha256 + '.png';
else
    $('preview-image').removeAttribute('src'); }
function renderDecks() { if (!pool)
    return; $('deck-count').textContent = `A: ${deckDraft.a.length} · B: ${deckDraft.b.length}${invalidDeck ? ' · Số lượng không hợp lệ' : ''}`; $('deck-cards').replaceChildren(...pool.cards.map(c => { const row = document.createElement('div'), name = document.createElement('span'); name.textContent = c.name; row.append(name); for (const seat of ['a', 'b']) {
    const label = document.createElement('label');
    label.textContent = seat.toUpperCase();
    const i = document.createElement('input');
    i.type = 'number';
    i.min = 0;
    i.max = 3;
    i.step = 1;
    i.value = deckRaw[seat + ':' + c.id] ?? deckDraft[seat].filter(id => id === c.id).length;
    i.setAttribute('aria-label', seat.toUpperCase() + ': ' + c.name);
    i.dataset.seat = seat;
    i.dataset.card = c.id;
    i.disabled = busy || projectDirty();
    i.oninput = () => { deckRaw[seat + ':' + c.id] = i.value; invalidDeck = [...$('deck-cards').querySelectorAll('input')].some(e => !e.validity.valid || e.value === ''); if (!invalidDeck) {
        deckRaw = {};
        for (const s of ['a', 'b'])
            deckDraft[s] = [...$('deck-cards').querySelectorAll(`input[data-seat="${s}"]`)].flatMap(e => Array(Number(e.value)).fill(e.dataset.card));
    } controls(); $('deck-count').textContent = invalidDeck ? 'Số lượng phải là số nguyên 0–3' : `A: ${deckDraft.a.length} · B: ${deckDraft.b.length}`; };
    label.append(i);
    row.append(label);
} return row; })); }
function prune() { draft.assets = draft.assets.filter(a => draft.cards.some(c => c.artwork?.assetId === a.id)); }
$('form').onsubmit = e => e.preventDefault();
$('title').oninput = () => { draft.title = $('title').value; controls(); };
$('search').oninput = render;
for (const k of ['name', 'attribute', 'race', 'level', 'attack', 'defense', 'text'])
    $(k).oninput = () => { const c = card(); if (!c)
        return; c[k] = ['level', 'attack', 'defense'].includes(k) ? ($(k).value === '' ? null : Number($(k).value)) : $(k).value; controls(); preview(c); };
$('template').onchange = () => { card().template = { id: $('template').value, revision: 1 }; render(); };
$('rights').onchange = () => { if (card()?.artwork) {
    card().artwork.rights = $('rights').value;
    controls();
} };
function add(kind) { const c = { id: 'custom:' + crypto.randomUUID(), origin: 'custom', revision: 1, kind, name: 'Lá mới ' + (draft.cards.length + 1), text: '', ...(kind === 'spell' ? { subtype: 'normal', template: { id: 'draw-two', revision: 1 } } : { attribute: 'LIGHT', race: 'Warrior', level: 4, attack: 1000, defense: 1000 }) }; draft.cards.push(c); selected = c.id; render(); }
$('normal').onclick = () => add('normal-monster');
$('spell').onclick = () => add('spell');
$('duplicate').onclick = () => { if (!card())
    return; const c = copy(card()); c.id = 'custom:' + crypto.randomUUID(); c.revision = 1; c.name += ' (bản sao)'; draft.cards.push(c); selected = c.id; render(); };
$('delete').onclick = () => { if (!card() || !confirm('Xóa lá đang chọn khỏi bản nháp?'))
    return; draft.cards = draft.cards.filter(c => c.id !== selected); selected = draft.cards[0]?.id ?? null; prune(); render(); };
$('remove-image').onclick = () => { if (card())
    delete card().artwork; prune(); render(); };
$('image').onchange = () => task(async () => { const f = $('image').files[0]; if (!f || !card())
    return; if (f.size > 8 * 1024 * 1024)
    throw Error('Ảnh vượt 8 MiB.'); const id = selected, r = await fetch('/api/template/image', { method: 'POST', headers: { 'Content-Type': 'application/octet-stream', 'X-Template-Token': session.token, 'X-Template-Version': String(version) }, body: f }); const v = await r.json(); if (!r.ok)
    throw Error(v.error); if (!draft.assets.some(a => a.id === v.asset.id))
    draft.assets.push(v.asset); draft.cards.find(c => c.id === id).artwork = { assetId: v.asset.id, rights: $('rights').value }; prune(); $('image').value = ''; });
$('new').onclick = () => task(async () => { if (discard())
    adopt(await api('new', {})); });
$('open').onclick = () => task(async () => { if (discard() && $('projects').value)
    adopt(await api('open', { projectId: $('projects').value })); });
$('fork').onclick = () => task(async () => { if (!discard() || !$('sources').value)
    return; const v = await api('source?projectId=' + $('sources').value); if (confirm(`Fork “${v.project.title}” (${v.project.cards.length} lá) thành project v2 với ID mới? Nguồn v1 giữ nguyên; chưa lưu.`))
    adopt(await api('fork', { sourceProjectId: v.project.projectId, expectedSourceSha256: v.sha256 })); });
$('save').onclick = () => { if (!$('form').reportValidity() || !$('title').reportValidity())
    return; task(async () => { if (deckDirty() && !confirm('Lưu project sẽ bỏ bản nháp deck hiện tại và cần chuẩn bị pool mới. Tiếp tục?'))
    return; lastSave = copy(draft); const v = await api('save', { expectedRevision: baseline.revision, project: draft }); adopt(v); lastSave = null; await refresh(); status('Đã lưu project. Chuẩn bị deck để dùng bản mới.'); }); };
async function diskProject() { try {
    return await api('project?projectId=' + draft.projectId + '&fresh=1');
}
catch (e) {
    if (!session.projects.some(p => p.projectId === draft.projectId))
        throw e;
    return api('open', { projectId: draft.projectId });
} }
$('reload').onclick = () => task(async () => { if (!discard())
    return; await refresh(); adopt(await diskProject()); status('Đã tải bản lưu.'); });
$('retry').onclick = () => task(async () => { await refresh(); if (draft) {
    const v = await diskProject();
    const a = lastSave;
    if (a && same({ ...content(a), retiredIds: v.project.retiredIds }, content(v.project)) && a.retiredIds.every(id => v.project.retiredIds.includes(id))) {
        if (same(content(draft), content(a)))
            adopt(v);
        else {
            baseline = copy(v.project);
            pool = null;
            savedDecks = null;
        }
        lastSave = null;
        status('Đã xác nhận lần lưu trước; giữ các sửa đổi mới hơn.');
    }
    else
        status('Đã kết nối lại; giữ bản nháp. Tải bản lưu nếu muốn bỏ nháp.');
}
else {
    const id = sessionStorage.getItem('template-project');
    if (session.projects.some(p => p.projectId === id))
        adopt(await api('open', { projectId: id }));
} });
$('compile').onclick = () => task(async () => { if (deckDirty() && !confirm('Bỏ bản nháp deck và chuẩn bị lại?'))
    return; adopt(await api('compile', { projectId: draft.projectId, projectRevision: baseline.revision })); status('Pool đã pin. Chọn và lưu hai deck.'); });
$('fill').onclick = () => { if (deckDirty() && !confirm('Thay bản nháp A/B bằng 3 bản mỗi lá?'))
    return; deckDraft = { a: pool.cards.flatMap(c => [c.id, c.id, c.id]), b: pool.cards.flatMap(c => [c.id, c.id, c.id]) }; invalidDeck = false; deckRaw = {}; render(); };
const deckArgs = () => ({ projectId: draft.projectId, poolSha256: pool.sha256, expectedRevision: savedDecks.revision });
$('save-decks').onclick = () => task(async () => { if (projectDirty() || !pool)
    throw Error('Lưu và chuẩn bị project trước.'); if (invalidDeck)
    throw Error('Sửa số lượng deck trước.'); const v = await api('decks/save', { ...deckArgs(), decks: deckDraft }); adopt(v); status('Đã lưu hai deck.'); });
$('check-decks').onclick = () => task(async () => { const wanted = copy(deckDraft), oldHash = pool.sha256; await refresh(); const v = await api('compile', { projectId: draft.projectId, projectRevision: baseline.revision }); if (v.pool.sha256 !== oldHash)
    throw Error('Pool đã đổi; giữ nháp để kiểm tra.'); pool = v.pool; savedDecks = v.decks; deckDraft = wanted; status(same(wanted, savedIds()) ? 'Đã xác nhận deck khớp bản lưu.' : 'Deck nháp khác bản lưu; chưa ghi đè.'); });
function download(v, name) { const u = URL.createObjectURL(new Blob([JSON.stringify(v, null, 2) + '\n'], { type: 'application/json' })), a = document.createElement('a'); a.href = u; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 1000); }
$('export').onclick = () => task(async () => download(await api(`export?projectId=${draft.projectId}&version=${version}`), 'custom-project-v2.json'));
$('export-decks').onclick = () => task(async () => download(await api(`decks/export?projectId=${draft.projectId}&version=${version}`), 'custom-template-decks.json'));
$('import').onchange = () => task(async () => { const f = $('import').files[0]; $('import').value = ''; if (!f)
    return; if (f.size > 40 * 1024 * 1024)
    throw Error('Bundle vượt 40 MiB.'); const v = await api('import', { bundle: JSON.parse(await f.text()) }); pending = { kind: 'project', value: v.project }; $('import-summary').textContent = v.project.title + ' · ' + v.project.cards.length + ' lá'; $('import-dialog').showModal(); });
$('import-decks').onchange = () => task(async () => { const f = $('import-decks').files[0]; $('import-decks').value = ''; if (!f)
    return; if (f.size > 2 * 1024 * 1024)
    throw Error('File vượt 2 MiB.'); const v = await api('decks/import', { ...deckArgs(), text: await f.text() }); pending = { kind: 'decks', value: v.decks }; $('import-summary').textContent = `Deck A: ${v.decks.a.length}, B: ${v.decks.b.length}`; $('import-dialog').showModal(); });
$('cancel-import').onclick = () => { pending = null; $('import-dialog').close(); };
$('import-dialog').onclose = () => { pending = null; };
$('apply-import').onclick = () => task(async () => { if (!pending)
    return; if (!discard())
    return; if (pending.kind === 'decks') {
    deckDraft = copy(pending.value);
    invalidDeck = false;
    deckRaw = {};
}
else {
    const p = copy(pending.value), v = await api('open', { projectId: p.projectId });
    adopt(v);
    draft = p;
    selected = p.cards[0]?.id ?? null;
} pending = null; $('import-dialog').close(); status('Đã mở bản nháp; chưa lưu.'); });
$('start').onclick = () => task(async () => { if (projectDirty() || deckDirty() || !savedDecks?.revision)
    throw Error('Cần project và hai deck đã lưu.'); await refresh(); if (session.hasGame && !confirm('Thay trận hiện tại bằng hai deck đã lưu?'))
    return; await api('start', { projectId: draft.projectId, projectRevision: baseline.revision, poolSha256: pool.sha256, deckRevision: savedDecks.revision, gameVersion: session.gameVersion }); location.href = '/play'; });
$('resume').onclick = e => { if (!discard())
    e.preventDefault();
else
    navigationApproved = true; };
window.addEventListener('beforeunload', e => { if (!navigationApproved && dirty()) {
    e.preventDefault();
    e.returnValue = '';
} });
task(async () => { await refresh(); const id = sessionStorage.getItem('template-project'); if (session.projects.some(p => p.projectId === id))
    adopt(await api('open', { projectId: id }));
else
    status('Tạo project v2, fork nguồn v1 hoặc nhập bundle để bắt đầu.'); });
