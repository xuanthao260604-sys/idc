'use strict';
const $ = id => document.getElementById(id);
const catalog = new Map();
let deckRules, deckDraft = null, deckImportPreview = null;
let actionHints = new Set();
let decisionDraft = null;
let handSort = 'received', handContext = null;
let graveyardContext = null;
let activityContext = null;
let newGameContext = null;
let view = null, selected = null, busy = false, message = 'Chọn một lá bài để bắt đầu.';
const names = { a: 'Người chơi A', b: 'Người chơi B' };
const phaseNames = { draw: 'BỐC BÀI', standby: 'CHUẨN BỊ', main1: 'MAIN 1', battle: 'CHIẾN ĐẤU', main2: 'MAIN 2', end: 'KẾT THÚC' };
const resultReasons = { 'life-points': 'Trận kết thúc vì điểm gốc về 0.', 'failed-draw': 'Một người chơi không thể bốc đủ bài theo yêu cầu.', concession: 'Một người chơi đã đầu hàng.', effect: 'Trận kết thúc theo hiệu ứng.', 'simultaneous-loss': 'Hai người chơi cùng đạt điều kiện thua.' };
const reasonNames = { 'stale-state': 'Bàn đấu đã thay đổi. Hãy chọn lại bài.', 'not-your-action': 'Chưa đến quyền thao tác của bạn.', 'illegal-timing': 'Không thể dùng thao tác ở thời điểm này.', 'invalid-target': 'Lá bài hoặc mục tiêu chưa hợp lệ.', 'invalid-choice': 'Hãy chọn đúng số lá được yêu cầu.', 'quota-used': 'Bạn đã Normal Summon hoặc Set trong lượt này.', 'unpayable-cost': 'Cần bỏ một lá khác từ tay của bạn làm chi phí.', 'unpayable-tribute': 'Số bài hiến tế chưa đúng.', 'occupied-zone': 'Ô đã có bài.', 'invalid-position': 'Chưa thể đổi tư thế hoặc tấn công.', 'duel-ended': 'Trận đấu đã kết thúc.', 'invalid-action': 'Thao tác chưa được hỗ trợ trong beta.', 'command-capacity': 'Trận thử đã đạt giới hạn lệnh. Hãy bắt đầu trận mới.' };
function node(tag, text, className) { const n = document.createElement(tag); if (text !== undefined) n.textContent = text; if (className) n.className = className; return n; }
function button(text, action, className) { const b = node('button', text, className); b.type = 'button'; b.addEventListener('click', action); return b; }
async function api(path, body) {
  const response = await fetch(path, body === undefined ? {} : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const data = await response.json(); if (!response.ok) throw new Error(data.error || 'Không kết nối được bàn đấu.'); return data;
}
function def(card) { return card?.visibility === 'known' ? catalog.get(card.definition.id) : null; }
function label(card) { return def(card)?.name || 'Bài úp'; }
function visibleCard(handle) {
  return [...view.selfHand, ...view.players.flatMap(p => [...p.monsters, ...p.spellsTraps, ...p.graveyard])].find(c => c?.handle === handle);
}
function optionLabel(handle) {
  const handIndex = view.selfHand.findIndex(c => c.handle === handle);
  if (handIndex >= 0) return `Tay của bạn · vị trí ${handIndex + 1} theo thứ tự nhận — ${label(view.selfHand[handIndex])}`;
  for (const p of view.players) for (const [zone, cards] of [['Quái', p.monsters], ['Phép / Bẫy', p.spellsTraps], ['Mộ', p.graveyard]]) {
    const slot = cards.findIndex(c => c?.handle === handle);
    if (slot >= 0 && zone === 'Mộ') return `${names[p.playerId]} · Mộ, vị trí ${cards.length - slot} từ trên xuống — ${label(cards[slot])}`;
    if (slot >= 0) return `${names[p.playerId]} · ${zone} ô ${slot + 1} — ${label(cards[slot])}`;
  }
  return 'Lựa chọn';
}
function frontContent(element, d) {
  element.classList.add('front', d.kind === 'spell' ? 'spell' : d.kind === 'trap' ? 'trap' : 'monster');
  const frame = node('span', undefined, 'card-front-art'); frame.setAttribute('aria-hidden', 'true');
  const name = node('span', d.name, `card-name${d.name.length > 24 ? ' long-name' : ''}`); name.title = d.name;
  element.append(frame, name);
  if (d.level) {
    const stars = node('span', undefined, 'card-level'); stars.setAttribute('aria-label', `Cấp ${d.level}`);
    for (let n = 0; n < d.level; n++) stars.append(node('span', '★', 'card-star'));
    const attribute = node('span', d.attribute, 'card-attribute'); attribute.title = d.attribute;
    element.append(stars, attribute);
  }
  const art = node('span', '✧', 'card-art'); art.setAttribute('aria-label', 'Chưa có ảnh minh họa');
  if (typeof d.artworkUrl === 'string' && /^\/custom-assets\/[a-f0-9]{64}\.png$/.test(d.artworkUrl)) { const image = node('img'); image.src = d.artworkUrl; image.alt = ''; image.className = 'custom-card-image'; art.replaceChildren(image); art.setAttribute('aria-label', 'Ảnh custom'); }
  element.append(art, node('span', d.level ? `${d.race} · ${d.kind === 'normal-monster' ? 'Quái thường' : 'Hiệu ứng'}` : d.kind === 'spell' ? 'PHÉP THUẬT' : 'CẠM BẪY', 'card-type'));
  element.append(node('span', d.text, 'card-description'));
  if (d.level) element.append(node('span', `ATK/${d.attack}  DEF/${d.defense}`, 'card-stats'));
}
function cardPreview(d) {
  const preview = node('div', undefined, 'card card-preview'); preview.setAttribute('aria-hidden', 'true');
  frontContent(preview, d); return preview;
}
function cardButton(card, zone, player, slot, onSelect) {
  const d = def(card), b = button('', onSelect || (() => {
    const hadFocus = document.activeElement === b;
    if (!busy && view.decision?.optionIds.includes(card.handle)) {
      const input = [...$('decision-form').querySelectorAll('input[name="option"]')].find(input => input.value === card.handle);
      if (input && !input.disabled) { input.checked = input.type === 'radio' || !input.checked; input.dispatchEvent(new Event('change', { bubbles: true })); }
    }
    selected = { card, zone, player, slot }; render();
    if (hadFocus) document.querySelector('main button.card.selected')?.focus({ preventScroll: true });
  }), `card ${d?.kind === 'spell' ? 'spell' : d?.kind === 'trap' ? 'trap' : ''} ${!d ? 'back' : ''} ${selected?.card.handle === card.handle ? 'selected' : ''}`);
  b.setAttribute('aria-label', `${label(card)}${zone === 'hand' ? ' trên tay' : zone === 'graveyard' ? ` trong Mộ, vị trí ${slot + 1} từ trên xuống` : ` · ${names[player]} · ${zone === 'monster' ? 'Quái' : 'Phép / Bẫy'} ô ${slot + 1}`}`);
  if (zone === 'hand') { b.title = optionLabel(card.handle); b.setAttribute('aria-label', b.title); }
  if (['hand', 'monster', 'spell-trap'].includes(zone) && view.decision?.kind !== 'cleanup-order' && view.decision?.optionIds.includes(card.handle)) {
    b.dataset.decisionHandle = card.handle; b.dataset.decisionLabel = b.getAttribute('aria-label');
    b.classList.add('decision-choice');
    const hint = node('span', 'Chọn cho quyết định', 'decision-card-hint'); hint.setAttribute('aria-hidden', 'true'); b.append(hint);
  }
  if (zone === 'monster' && !view.result && view.battle?.attackerHandle) {
    const role = card.handle === view.battle.attackerHandle ? 'attacker' : card.handle === view.battle.targetHandle ? 'target' : null;
    if (role) {
      b.classList.add('battle-' + role);
      b.setAttribute('aria-label', b.getAttribute('aria-label') + (role === 'attacker' ? ' · Quái đang tấn công' : ' · Mục tiêu đang bị tấn công'));
    }
  }
  if (b.dataset.decisionHandle) b.dataset.decisionLabel = b.getAttribute('aria-label');
  if (!d) { const art = node('span', undefined, 'card-back-art'); art.setAttribute('aria-hidden', 'true'); b.append(art); return b; }
  frontContent(b, d);
  if (player === view.viewerId && ['hand', 'monster', 'spell-trap'].includes(zone)) {
    b.dataset.cardHandle = card.handle;
    if (actionHints.has(card.handle)) {
      b.classList.add('actionable');
      b.setAttribute('aria-label', b.getAttribute('aria-label') + ' · Có thao tác hợp lệ');
      const hint = node('span', '✓ Có thao tác', 'card-action-hint'); hint.setAttribute('aria-hidden', 'true'); b.append(hint);
    }
  }
  if (zone !== 'hand') b.append(node('span', card.position === 'face-down-defense' || card.position === 'face-down' ? 'ÚP' : card.position === 'face-up-defense' ? 'PHÒNG THỦ' : card.position === 'face-up-attack' ? 'TẤN CÔNG' : 'NGỬA', 'card-position'));
  return b;
}
function clearChainCard() {
  $('chain-card-dialog').close();
  $('chain-card-detail').replaceChildren();
  $('chain-card-location').textContent = '';
}
function showChainCard(handle, location) {
  const card = visibleCard(handle);
  if (busy || !card) return;
  cardInfo($('chain-card-detail'), card);
  $('chain-card-location').textContent = location;
  $('chain-card-dialog').showModal();
}
function renderChain() {
  const links = view.result ? [] : view.chain;
  $('chain-panel').hidden = !links.length;
  $('chain-title').textContent = links.length ? `Chain đang xử lý · ${links.length} liên kết` : '';
  $('chain-links').replaceChildren(...links.map((link, index) => {
    const item = node('li');
    item.append(node('strong', `Liên kết ${index + 1} · ${names[link.controllerId]} · ${label(visibleCard(link.sourceHandle))}`));
    item.append(node('p', link.resolved ? 'Hiệu ứng đã xử lý; chờ cleanup.' : `Tốc độ ${link.spellSpeed} · ${link.targetHandles.length ? 'Mục tiêu: ' + link.targetHandles.map(optionLabel).join('; ') : 'Không chọn mục tiêu khi kích hoạt.'}`));
    if (link.respondingToChainHandle) item.append(node('p', `Phản hồi liên kết ${links.findIndex(l => l.chainHandle === link.respondingToChainHandle) + 1} · Không chọn mục tiêu lá bài.`));
    const controls = node('div', undefined, 'chain-card-controls');
    const source = button('Đọc lá nguồn', () => showChainCard(link.sourceHandle, `Liên kết ${index + 1} · Lá nguồn · ${optionLabel(link.sourceHandle)}`));
    source.dataset.chainCard = 'source'; source.disabled = busy;
    controls.append(source);
    link.targetHandles.forEach((handle, targetIndex) => {
      const read = button(`Đọc mục tiêu ${targetIndex + 1}`, () => showChainCard(handle, `Liên kết ${index + 1} · Mục tiêu ${targetIndex + 1} · ${optionLabel(handle)}`));
      read.dataset.chainCard = 'target'; read.disabled = busy;
      controls.append(read);
    });
    item.append(controls);
    return item;
  }).reverse());
}
function renderBattleStatus() {
  const status = $('battle-status'), battle = !view.result && view.battle;
  status.hidden = !battle?.attackerHandle;
  status.textContent = '';
  if (status.hidden) return;
  const describe = handle => {
    for (const p of view.players) {
      const slot = p.monsters.findIndex(card => card?.handle === handle);
      if (slot >= 0) return `${names[p.playerId]} · ${label(p.monsters[slot])} (ô ${slot + 1})`;
    }
    return 'Quái đã rời sân';
  };
  status.textContent = `Đang giao chiến: ${describe(battle.attackerHandle)} → ${battle.targetHandle === 'direct' ? 'Tấn công trực tiếp' : describe(battle.targetHandle)}.`;
}
function renderHand() {
  const context = JSON.stringify([view.duelId, view.viewerId]);
  if (handContext !== context) { handContext = context; handSort = 'received'; }
  const cards = view.selfHand.map((card, index) => ({ card, index }));
  const byName = (a, b) => label(a.card).localeCompare(label(b.card), 'en');
  const kindRank = card => ({ 'normal-monster': 0, 'effect-monster': 0, spell: 1, trap: 2 })[def(card)?.kind] ?? 3;
  if (handSort !== 'received') cards.sort((a, b) => {
    const primary = handSort === 'kind' ? kindRank(a.card) - kindRank(b.card)
      : handSort === 'level' ? (def(b.card)?.level ?? -1) - (def(a.card)?.level ?? -1) : 0;
    return primary || byName(a, b) || a.index - b.index;
  });
  $('hand-sort').value = handSort;
  $('hand-sort').disabled = busy || cards.length < 2;
  $('hand').replaceChildren(...cards.map(({ card }) => cardButton(card, 'hand', view.viewerId, 0)));
  $('hand-count').textContent = `(${cards.length})`;
}
function row(cards, zone, player) {
  const n = node('div', undefined, 'zone-row');
  n.setAttribute('role', 'group'); n.setAttribute('aria-label', `${names[player]} · Hàng ${zone === 'monster' ? 'Quái' : 'Phép / Bẫy'}`);
  n.setAttribute('aria-describedby', 'hand-keyboard-help');
  cards.forEach((c, i) => { const slot = node('div', undefined, 'slot'); slot.append(c ? cardButton(c, zone, player, i) : node('span', `${zone === 'monster' ? 'QUÁI' : 'PHÉP / BẪY'} ${i + 1}`)); n.append(slot); }); return n;
}
function side(p, element, own) {
  const info = node('div', undefined, 'zone-info'); info.append(node('span', `${names[p.playerId]} ${own ? '· BẠN' : ''}`), node('span', `Deck ${p.deckCount} · Tay ${own ? view.selfHand.length : view.opponentHandCount} · Mộ ${p.graveyard.length}`));
  info.append(button('Xem Mộ', () => {
    graveyardContext = { playerId: p.playerId, cards: [...p.graveyard].reverse(), selected: null };
    $('graveyard-search').value = ''; $('graveyard-kind').value = 'all';
    $('graveyard-title').textContent = `Mộ · ${names[p.playerId]} · ${p.graveyard.length} lá`;
    renderGraveyard();
    $('graveyard-dialog').showModal();
  }));
  $(element).replaceChildren(info, ...(own ? [row(p.monsters, 'monster', p.playerId), row(p.spellsTraps, 'spell-trap', p.playerId)] : [row(p.spellsTraps, 'spell-trap', p.playerId), row(p.monsters, 'monster', p.playerId)]));
}
function clearGraveyard() {
  graveyardContext = null; $('graveyard-dialog').close();
  $('graveyard-title').textContent = ''; $('graveyard-detail').replaceChildren();
  $('graveyard-cards').replaceChildren(); $('graveyard-results').textContent = '';
  $('graveyard-search').value = ''; $('graveyard-kind').value = 'all';
}
function renderGraveyard() {
  if (!graveyardContext) return;
  const context = graveyardContext, query = $('graveyard-search').value.trim().toLocaleLowerCase(), kind = $('graveyard-kind').value;
  const filtered = context.cards.map((card, slot) => ({ card, slot })).filter(({ card }) => {
    const d = def(card);
    return d && (!query || (d.name + ' ' + d.text).toLocaleLowerCase().includes(query))
      && (kind === 'all' || (kind === 'monster' ? d.kind.includes('monster') : d.kind === kind));
  });
  const preview = $('graveyard-detail'), list = $('graveyard-cards');
  if (!filtered.some(({ card }) => card.handle === context.selected)) {
    context.selected = null;
    preview.replaceChildren(node('p', !context.cards.length ? 'Mộ đang trống.' : filtered.length ? 'Chọn một lá trong Mộ để đọc nội dung.' : 'Đổi bộ lọc để tìm lá trong Mộ.'));
  }
  list.replaceChildren(...filtered.map(({ card, slot }) => {
    const b = cardButton(card, 'graveyard', context.playerId, slot, () => {
      context.selected = card.handle; cardInfo(preview, card);
      for (const button of list.querySelectorAll('button.card')) button.classList.toggle('selected', button.dataset.graveyardHandle === card.handle);
    });
    b.dataset.graveyardHandle = card.handle; b.dataset.graveyardSlot = String(slot);
    b.classList.toggle('selected', context.selected === card.handle); return b;
  }));
  if (!filtered.length && context.cards.length) list.append(node('p', 'Không có lá phù hợp.'));
  $('graveyard-results').textContent = `Hiển thị ${filtered.length}/${context.cards.length} lá.`;
  $('graveyard-search').disabled = $('graveyard-kind').disabled = !context.cards.length;
}
async function command(action) {
  if (busy || !view) return;
  const context = { seat: view.viewerId, duelId: view.duelId, expectedStateVersion: view.stateVersion };
  busy = true; render();
  try {
    const data = await api('/api/command', { ...context, commandId: crypto.randomUUID(), action });
    if (data.view.viewerId !== context.seat) throw new Error('Người chơi đã thay đổi. Hãy chọn lại người chơi trước khi thao tác.');
    view = data.view; selected = null; const entry = view.activity?.find(e => e.stateVersion === data.outcome.stateVersion);
    const feedback = entry?.resolution?.map(resolutionText).filter(Boolean).join(' · ');
    message = data.outcome.accepted ? (feedback || 'Đã thực hiện.')
      : action.type === 'activate-lp-counter-trap' && data.outcome.reason === 'unpayable-cost' ? 'Cần trên 1000 LP để trả chi phí.'
      : (reasonNames[data.outcome.reason] || 'Thao tác không hợp lệ.');
  } catch (e) { message = action.type === 'answer-decision'
    ? 'Chưa xác nhận lựa chọn. ' + (view.decision?.kind === 'cleanup-order' ? 'Thứ tự đã xếp được giữ lại.' : 'Các ô đã chọn được giữ lại.') + ' Hãy cập nhật bàn đấu nếu không rõ kết quả trước khi thử lại. ' + e.message
    : e.message; }
  finally { busy = false; render(); }
}
function resolutionText(fact) {
  const player = names[fact.playerId] || 'Người chơi';
  if (fact.kind === 'draw') return `${player} bốc ${fact.count} lá`;
  if (fact.kind === 'battle-damage') return `${player} nhận ${fact.amount} sát thương chiến đấu`;
  if (fact.kind === 'lp-cost') return `${player} trả ${fact.amount} LP làm chi phí`;
  if (fact.kind === 'trap-activation-negated') return `Kích hoạt ${fact.count} lá Bẫy của ${player} bị phủ nhận`;
  if (fact.kind === 'trap-destroyed') return `${fact.count} lá Bẫy của ${player} bị phá bởi hiệu ứng`;
  if (fact.kind === 'effect-damage') return `${player} nhận ${fact.amount} sát thương hiệu ứng`;
  if (fact.kind === 'life-points-gained') return `${player} hồi ${fact.amount} LP`;
  if (fact.kind === 'effect-position-changed') return `${fact.count} quái chuyển sang phòng thủ bởi hiệu ứng`;
  if (fact.kind === 'spell-activation-negated') return `Kích hoạt ${fact.count} lá Phép của ${player} bị phủ nhận`;
  if (fact.kind === 'spell-destroyed') return `${fact.count} lá Phép của ${player} bị phá bởi hiệu ứng`;
  if (fact.kind === 'effect-destroyed') return `${fact.count} quái bị phá bởi hiệu ứng`;
  if (fact.kind === 'battle-destroyed') return `${fact.count} quái bị phá bởi chiến đấu`;
  if (fact.kind === 'return-to-hand') return `${fact.count} lá trở về tay ${player}`;
  if (fact.kind === 'discard-cost') return `${player} bỏ ${fact.count} lá làm chi phí`;
  if (fact.kind === 'discard') return `${player} bỏ ${fact.count} lá xuống Mộ`;
  if (fact.kind === 'tribute') return `${player} hiến tế ${fact.count} quái`;
  return '';
}
function matchingActions(base) {
  return (view.availableActions || []).filter(a => Object.entries(base).every(([key, value]) => a[key] === value));
}
function matchesPlan(plan, action) {
  return Object.entries(action).every(([key, value]) => Array.isArray(value)
    ? Array.isArray(plan[key]) && new Set(value).size === value.length && value.length === plan[key].length && value.every(v => plan[key].includes(v))
    : plan[key] === value);
}
let dialogEvents = new AbortController();
function chooseAction(title, base, { slots = false, tributes = false, targets = null, discards = false, note = null } = {}) {
  dialogEvents.abort(); dialogEvents = new AbortController();
  const fields = $('action-fields'); fields.replaceChildren(); $('action-title').textContent = title;
  const plans = matchingActions(base);
  if (!plans.length) { message = 'Chưa có thao tác hợp lệ cho lá này ở thời điểm hiện tại.'; $('status').textContent = message; return; }
  if (note) fields.append(node('p', note));
  let selectSlot, selectTarget, selectDiscard; const checks = [];
  if (slots) {
    const l = node('label', 'Chọn ô đặt bài'); selectSlot = node('select'); selectSlot.name = 'slot';
    const p = view.players.find(p => p.playerId === view.viewerId);
    const board = ['normal-summon', 'set-monster'].includes(base.type) ? p.monsters : p.spellsTraps;
    board.forEach((c, i) => { const o = node('option', `Ô ${i + 1}${c ? ' · đang có bài' : ' · trống'}`); o.value = String(i); o.disabled = !plans.some(a => a.slot === i); selectSlot.append(o); });
    const first = [...selectSlot.options].find(o => !o.disabled); if (first) selectSlot.value = first.value; l.append(selectSlot); fields.append(l);
  }
  if (tributes) {
    fields.append(node('p', plans[0].tributeHandles.length ? `Chọn đúng ${plans[0].tributeHandles.length} lá hiến tế. Ô đang có bài chỉ dùng được nếu lá tại ô đó được hiến tế.` : 'Không cần hiến tế.'));
    (plans[0].tributeHandles.length ? view.players.find(p => p.playerId === view.viewerId).monsters.filter(Boolean) : []).forEach(c => { const l = node('label'), input = node('input'); input.type = 'checkbox'; input.value = c.handle; input.disabled = !plans.some(a => a.tributeHandles.includes(c.handle)); checks.push(input); l.append(input, document.createTextNode(` ${optionLabel(c.handle)}`)); fields.append(l); });
  }
  if (discards) {
    const l = node('label', 'Chọn 1 lá trên tay để bỏ làm chi phí'); selectDiscard = node('select'); selectDiscard.name = 'discard';
    view.selfHand.filter(c => plans.some(p => p.discardHandle === c.handle)).forEach(c => {
      const o = node('option', optionLabel(c.handle)); o.value = c.handle; selectDiscard.append(o);
    });
    l.append(selectDiscard); fields.append(l);
  }
  if (targets) {
    const l = node('label', 'Chọn mục tiêu'); selectTarget = node('select'); selectTarget.name = 'target';
    targets.forEach(t => { const o = node('option', t.label); o.value = t.handle; o.disabled = !plans.some(a => a.targetHandle === t.handle); selectTarget.append(o); }); const first = [...selectTarget.options].find(o => !o.disabled); if (first) selectTarget.value = first.value; l.append(selectTarget); fields.append(l);
  }
  const previews = node('div', undefined, 'choice-previews');
  const previewCard = (select, kind, caption) => {
    if (!select) return () => {};
    const section = node('section', undefined, 'choice-preview'); section.dataset.preview = kind;
    section.setAttribute('aria-label', caption);
    const content = node('div'); content.setAttribute('aria-live', 'polite');
    section.append(node('h3', caption), content); previews.append(section);
    return () => {
      const handle = select.value;
      if (!handle || select.selectedOptions[0]?.disabled) { content.replaceChildren(node('p', 'Chưa có lựa chọn hợp lệ.')); return; }
      if (handle === 'direct') { content.replaceChildren(node('p', 'Tấn công trực tiếp vào đối thủ.')); return; }
      const card = visibleCard(handle);
      if (!card) { content.replaceChildren(node('p', 'Không có thông tin lá trong góc nhìn hiện tại.')); return; }
      cardInfo(content, card);
      content.prepend(node('p', select.selectedOptions[0].textContent, 'choice-location'));
    };
  };
  const showDiscard = previewCard(selectDiscard, 'discard', 'Lá bỏ làm chi phí');
  const showTarget = previewCard(selectTarget, 'target', 'Mục tiêu đang chọn');
  if (previews.children.length) fields.append(previews);
  const requiredTributes = tributes ? plans[0].tributeHandles.length : 0;
  let tributeProgress, tributeCards;
  if (requiredTributes) {
    const section = node('section'); section.dataset.preview = 'tributes';
    tributeProgress = node('p'); tributeProgress.id = 'tribute-progress'; tributeProgress.setAttribute('aria-live', 'polite');
    tributeCards = node('div', undefined, 'choice-previews');
    section.append(node('h3', 'Quái hiến tế đang chọn'), tributeProgress, tributeCards); fields.append(section);
  }
  const showTributes = () => {
    if (!tributeCards) return;
    const chosen = checks.filter(input => input.checked);
    tributeProgress.textContent = `Đã chọn ${chosen.length}/${requiredTributes} quái hiến tế. Chỉ đưa xuống Mộ khi xác nhận hợp lệ.`;
    tributeCards.replaceChildren(...chosen.map(input => {
      const panel = node('section', undefined, 'choice-preview');
      const card = visibleCard(input.value);
      if (card) cardInfo(panel, card); else panel.append(node('p', 'Không có thông tin lá trong góc nhìn hiện tại.'));
      panel.prepend(node('p', optionLabel(input.value), 'choice-location')); return panel;
    }));
    if (!chosen.length) tributeCards.append(node('p', 'Chưa chọn quái hiến tế.'));
  };
  const assemble = () => {
    const a = { ...base };
    if (selectSlot) a.slot = Number(selectSlot.value);
    if (tributes) a.tributeHandles = checks.filter(c => c.checked).map(c => c.value);
    if (selectDiscard) a.discardHandle = selectDiscard.value;
    if (selectTarget) a.targetHandle = selectTarget.value;
    return a;
  };
  const sync = () => {
    if (selectDiscard && selectTarget) {
      const compatible = plans.filter(p => p.discardHandle === selectDiscard.value && (!selectSlot || p.slot === Number(selectSlot.value)));
      for (const o of selectTarget.options) o.disabled = !compatible.some(p => p.targetHandle === o.value);
      if (selectTarget.selectedOptions[0]?.disabled) selectTarget.value = [...selectTarget.options].find(o => !o.disabled)?.value || '';
    }
    showDiscard(); showTarget(); showTributes();
    $('action-form').querySelector('button[type="submit"]').disabled = !plans.some(p => matchesPlan(p, assemble()));
  };
  fields.addEventListener('change', sync, { signal: dialogEvents.signal });
  sync();
  $('action-form').onsubmit = e => {
    e.preventDefault(); const a = assemble();
    if (!plans.some(p => matchesPlan(p, a))) { message = 'Ô, bài hiến tế hoặc mục tiêu chưa hợp lệ.'; $('status').textContent = message; return; }
    $('action-dialog').close(); command(a);
  };
  $('action-dialog').showModal();
}
function cardSupport(d) {
  const section = node('details', undefined, 'card-support');
  section.append(node('summary', 'Trạng thái dữ liệu và hoạt động'));
  const statuses = [
    ['data', 'Đối chiếu dữ liệu', { verified: 'Đã kiểm tra', pending: 'Còn chờ đối chiếu' }[d.support?.dataVerification] || 'Chưa có thông tin'],
    ['text', 'Loại văn bản', { 'current-reference': 'Tham chiếu hiện hành', 'historical-reviewed': 'Đã đối chiếu lịch sử', custom: 'Bài tự tạo' }[d.support?.textBasis] || 'Chưa ghi loại văn bản'],
    ['runtime', 'Khả năng đã mở', { 'normal-monster': 'Quái thường theo luật hiện có', spell: 'Hiệu ứng Phép trong phạm vi thử nghiệm', flip: 'Hiệu ứng FLIP trong phạm vi thử nghiệm', counter: 'Phản hồi và phủ nhận Phép trong phạm vi thử nghiệm', 'lp-counter': 'Phản hồi và phủ nhận Bẫy trong phạm vi thử nghiệm', trap: 'Hiệu ứng Bẫy trong phạm vi thử nghiệm' }[d.support?.runtime] || 'Chưa có thông tin'],
  ];
  const list = node('dl');
  for (const [key, label, value] of statuses) { const description = node('dd', value); description.dataset.support = key; list.append(node('dt', label), description); }
  section.append(list, node('div', 'Dữ liệu và khả năng trong game được theo dõi riêng. Chưa hỗ trợ mọi tương tác trong Yu-Gi-Oh!', 'support-note'));
  if (d.support?.runtime === 'lp-counter') section.append(node('div', d.support.counterContinuation === 'reviewed-bounded-counter-patterns-v6' ? 'Phản hồi trực tiếp Trap Hole, Magic Jammer hoặc Seven Tools trong các chuỗi đã hỗ trợ. Cho phép 1–3 Trap Hole cùng phản hồi một lần triệu hồi hoặc Phép thường → Magic Jammer, rồi tối đa 6 Seven Tools khi còn bản sao và ô hợp lệ. Cần trên 1000 LP và đã úp từ lượt trước.' : 'Phản hồi Trap Hole ở liên kết đầu; Magic Jammer sau một Phép thường đã hỗ trợ; hoặc Seven Tools ở liên kết 2/3 trong chuỗi bắt đầu bằng Trap Hole hay liên kết 3 sau Phép thường → Magic Jammer. Cần trên 1000 LP và đã úp từ lượt trước.', 'support-note'));
  return section;
}
function cardInfo(panel, card) {
  const d = def(card);
  if (!d) { panel.replaceChildren(node('h2', 'Bài úp'), node('p', 'Danh tính lá bài được giữ kín.')); return; }
  panel.replaceChildren(node('h2', d.name), cardPreview(d), node('span', d.level ? `Cấp ${d.level} · ${d.attribute} · ATK ${d.attack} / DEF ${d.defense}` : d.kind === 'spell' ? 'Bài Phép' : 'Bài Bẫy', 'tag'), node('p', d.text));
  panel.append(cardSupport(d));
}
function detail() {
  const panel = $('detail'), actions = $('actions'); actions.replaceChildren();
  if (!selected) { panel.replaceChildren(node('h2', 'Chọn một lá bài'), node('p', 'Chọn bài trên tay hoặc trên sân để xem và thực hiện thao tác.')); return; }
  const { card, zone, player, slot } = selected, d = def(card);
  if (!d) { panel.replaceChildren(node('h2', 'Bài úp'), node('div', '◇', 'large-symbol'), node('p', 'Danh tính lá bài được giữ kín.')); return; }
  panel.replaceChildren(node('h2', d.name), cardPreview(d), node('span', d.level ? `Cấp ${d.level} · ${d.attribute} · ATK ${d.attack} / DEF ${d.defense}` : d.kind === 'spell' ? 'Bài Phép' : 'Bài Bẫy', 'tag'), node('p', d.text));
  panel.append(cardSupport(d));
  if (zone === 'hand') panel.prepend(node('p', optionLabel(card.handle), 'choice-location'));
  if (zone === 'monster' && player === view.viewerId && !view.result) {
    const status = view.ownMonsterActivity?.find(entry => entry.cardHandle === card.handle);
    if (status) {
      const section = node('section', undefined, 'monster-activity'), list = node('dl');
      section.append(node('h3', `Hành động của quái · lượt ${view.turn.number}`));
      for (const [key, label] of [['summonedOrSetThisTurn', 'Triệu hồi / Set trong lượt'], ['positionChangedThisTurn', 'Đổi tư thế thủ công trong lượt'], ['attackDeclaredThisTurn', 'Tuyên bố tấn công trong lượt']]) {
        const value = node('dd', status[key] ? 'Đã ghi nhận' : 'Chưa ghi nhận'); value.dataset.monsterActivity = key;
        list.append(node('dt', label), value);
      }
      section.append(list, node('div', 'Đây là hành động đã ghi nhận. Các nút thao tác vẫn quyết định việc có thể làm lúc này.', 'support-note'));
      panel.append(section);
    }
  }
  if (player !== view.viewerId || view.result) return;
  const canMain = view.turn.activePlayer === view.viewerId && ['main1', 'main2'].includes(view.turn.phase) && view.timing.window === 'open' && !view.decision;
  const canBattle = view.turn.activePlayer === view.viewerId && view.turn.phase === 'battle' && view.timing.window === 'open' && !view.decision;
  const h = card.handle, add = (text, fn, allowed = canMain) => {
    const types = { 'Triệu hồi': 'normal-summon', 'Úp quái': 'set-monster', 'Úp bài': 'set-spell-trap', 'Kích hoạt': 'activate-spell', 'Flip Summon': 'flip-summon', 'Đổi tư thế': 'change-position', 'Tấn công': 'declare-attack', 'Phản hồi Phép': 'activate-counter-trap', 'Phản hồi Bẫy': 'activate-lp-counter-trap', 'Kích hoạt Bẫy': 'activate-trap' };
    const base = text === 'Tấn công' ? { type: types[text], attackerHandle: h } : { type: types[text], cardHandle: h };
    const b = button(text, fn); b.disabled = busy || !allowed || !matchingActions(base).length; actions.append(b);
  };
  if (zone === 'hand') {
    if (d.level) {
      add('Triệu hồi', () => chooseAction('Normal Summon', { type: 'normal-summon', cardHandle: h }, { slots: true, tributes: true }));
      add('Úp quái', () => chooseAction('Set quái thú', { type: 'set-monster', cardHandle: h }, { slots: true, tributes: true }));
    } else {
      add('Úp bài', () => chooseAction('Set Phép / Bẫy', { type: 'set-spell-trap', cardHandle: h, zone: 'spell-trap' }, { slots: true }));
      if (d.kind === 'spell') add('Kích hoạt', () => activateSpell(h));
    }
  }
  if (zone === 'monster') {
    if (card.position === 'face-down-defense') add('Flip Summon', () => command({ type: 'flip-summon', cardHandle: h }));
    else {
      add('Đổi tư thế', () => command({ type: 'change-position', cardHandle: h }));
      add('Tấn công', () => {
        const targets = view.players.find(p => p.playerId !== view.viewerId).monsters.flatMap((c, i) => c ? [{ handle: c.handle, label: `Ô ${i + 1}: ${label(c)}` }] : []);
        chooseAction('Chọn mục tiêu tấn công', { type: 'declare-attack', attackerHandle: h }, { targets: targets.length ? targets : [{ handle: 'direct', label: 'Tấn công trực tiếp' }] });
      }, canBattle);
    }
  }
  if (zone === 'spell-trap' && card.position === 'face-down') {
    if (d.kind === 'spell') add('Kích hoạt', () => activateSpell(h, slot));
    else if (d.subtype === 'counter') add(d.support?.runtime === 'lp-counter' ? 'Phản hồi Bẫy' : 'Phản hồi Phép', () => activateCounter(h, d.support?.runtime === 'lp-counter'), view.timing.priorityPlayer === view.viewerId && view.timing.window === 'chain-response' && !view.decision);
    else add('Kích hoạt Bẫy', () => activateTrap(h), view.timing.priorityPlayer === view.viewerId && ['summon-response', 'chain-response'].includes(view.timing.window) && !view.decision);
  }
}
function activateTrap(handle) {
  const base = { type: 'activate-trap', cardHandle: handle };
  if (!matchingActions(base).length) return;
  chooseAction('Chọn quái vừa triệu hồi', base, { targets: view.players.find(p => p.playerId !== view.viewerId).monsters.flatMap((c, i) => c ? [{ handle: c.handle, label: `Ô ${i + 1}: ${label(c)}` }] : []) });
}
function activateCounter(handle, lp = false) {
  const type = lp ? 'activate-lp-counter-trap' : 'activate-counter-trap';
  const plan = matchingActions({ type, cardHandle: handle })[0];
  if (!plan) return;
  const index = view.chain.findIndex(link => link.chainHandle === plan.chainHandle), link = view.chain[index];
  if (!link) return;
  const beforeLP = view.players.find(p => p.playerId === view.viewerId).lifePoints;
  chooseAction(lp ? 'Phủ nhận kích hoạt Bẫy' : 'Phủ nhận kích hoạt Phép', { type, cardHandle: handle, chainHandle: plan.chainHandle },
    { discards: !lp, note: `Phản hồi liên kết ${index + 1}. Không chọn mục tiêu lá bài. ${lp ? `Trả 1000 LP làm chi phí khi xác nhận: ${beforeLP} → ${beforeLP - 1000} LP.` : 'Bỏ 1 lá làm chi phí khi xác nhận;'} Phủ nhận khi Chain xử lý.` });
  const section = node('section', undefined, 'choice-preview'); section.dataset.preview = 'response';
  section.append(node('h3', lp ? 'Bẫy đang phản hồi' : 'Phép đang phản hồi'));
  const content = node('div'); cardInfo(content, visibleCard(link.sourceHandle)); section.append(content); $('action-fields').append(section);
}
function activateSpell(handle, slot) {
  const base = { type: 'activate-spell', cardHandle: handle, ...(slot === undefined ? {} : { slot }) };
  const plans = matchingActions(base), cost = plans.some(a => a.discardHandle !== undefined);
  const targeted = plans.some(a => a.targetHandle !== undefined);
  if (!targeted && slot !== undefined) return command(base);
  const graveyard = view.players.find(p => p.playerId === view.viewerId).graveyard;
  const recovery = cost && plans.some(a => graveyard.some(c => c.handle === a.targetHandle));
  const targets = targeted ? [...new Set(plans.map(a => a.targetHandle))].map(h => {
    const fromHand = recovery && view.selfHand.find(c => c.handle === h);
    return { handle: h, label: fromHand ? `Lá sẽ bỏ làm chi phí — ${optionLabel(h)}` : optionLabel(h) };
  }) : null;
  chooseAction(recovery ? 'Bỏ 1 lá làm chi phí và chọn quái về tay' : cost ? 'Bỏ 1 lá làm chi phí và chọn quái để phá' : 'Kích hoạt Phép', base,
    { slots: slot === undefined, discards: cost, targets, note: recovery ? 'Mộ phải có quái trước khi kích hoạt. Bạn có thể chọn lại quái vừa bỏ làm chi phí.' : null });
}
function renderResult() {
  const result = view.result, panel = $('result-panel'); panel.hidden = !result;
  $('result-title').textContent = result ? `Kết quả trận · ${result.winner ? names[result.winner] + ' thắng' : 'Hòa'}` : '';
  $('result-reason').textContent = result ? resultReasons[result.reason] || 'Trận đấu đã kết thúc.' : '';
  $('result-turn').textContent = result ? `Lượt ${view.turn.number} · ${phaseNames[view.turn.phase]} · Lượt của ${names[view.turn.activePlayer]}` : '';
  const rows = result ? [
    ['LP', p => p.lifePoints],
    ['Bài trên tay', p => p.playerId === view.viewerId ? view.selfHand.length : view.opponentHandCount],
    ['Bài trong Deck', p => p.deckCount],
    ['Bài trong Mộ', p => p.graveyard.length],
  ] : [];
  $('result-rows').replaceChildren(...rows.map(([label, value]) => {
    const row = node('tr'), heading = node('th', label); heading.scope = 'row'; row.append(heading);
    for (const id of ['a', 'b']) row.append(node('td', String(value(view.players.find(p => p.playerId === id)))));
    return row;
  }));
  $('result-new-game').disabled = busy || !result;
}
function responseCards() {
  if (view.result || view.decision || view.timing.priorityPlayer !== view.viewerId
    || !['summon-response', 'chain-response'].includes(view.timing.window)) return [];
  const plans = (view.availableActions || []).filter(a => ['activate-trap', 'activate-counter-trap', 'activate-lp-counter-trap'].includes(a.type));
  return view.players.find(p => p.playerId === view.viewerId).spellsTraps.flatMap((card, slot) => {
    const plan = card?.visibility === 'known' && plans.find(a => a.cardHandle === card.handle);
    return plan ? [{ card, slot, type: plan.type }] : [];
  });
}
function renderGuide() {
  let title = '', text = '', transfer = null;
  const priority = view.timing.priorityPlayer;
  const responses = responseCards();
  if (view.result) {
    title = view.result.winner ? `${names[view.result.winner]} thắng` : 'Trận đấu hòa';
    text = `${resultReasons[view.result.reason] || 'Trận đấu đã kết thúc.'} Chọn Trận mới nếu muốn chơi tiếp.`;
  } else if (view.decision) {
    title = view.decision.kind === 'cleanup-order' ? 'Bạn cần chọn thứ tự vào Mộ' : view.decision.kind === 'discard' ? 'Bạn cần bỏ bài cuối lượt' : 'Bạn cần chọn bài';
    text = view.decision.kind === 'cleanup-order'
      ? 'Các hiệu ứng đã xử lý xong. Sắp thứ tự những lá của mình trong mục Lựa chọn bắt buộc, rồi xác nhận. Các lá vẫn trên sân cho đến khi hoàn tất lựa chọn.'
      : `Chọn ${view.decision.min === view.decision.max ? view.decision.min : view.decision.min + '–' + view.decision.max} lá trong mục Lựa chọn bắt buộc, rồi xác nhận. Chưa thể chuyển phase hoặc pass lúc này.`;
  } else if (priority && priority !== view.viewerId) {
    title = `Chờ ${names[priority]} phản hồi`;
    text = 'Chuyển máy để người có quyền thao tác xem góc nhìn của mình. Pass là nhường quyền phản hồi, không phải tự kết thúc lượt.'; transfer = priority;
  } else if (!priority) {
    title = 'Người chơi còn lại đang chọn bài'; text = 'Chuyển góc nhìn để trả lời lựa chọn bắt buộc trước khi tiếp tục.';
    transfer = view.players.find(p => p.playerId !== view.viewerId).playerId;
  } else if (view.timing.window === 'phase-exit') {
    title = 'Đang đề nghị chuyển phase'; text = 'Nếu không phản hồi, nhấn Pass để đồng ý chuyển phase. Lượt chơi vẫn tiếp tục theo thứ tự trên sân.';
  } else if (view.timing.window !== 'open') {
    title = view.chain.length ? `Bạn có quyền phản hồi · Chain ${view.chain.length}` : 'Bạn có quyền phản hồi';
    text = ['summon-response', 'chain-response'].includes(view.timing.window)
      ? (responses.length ? `Có ${responses.length} lá có thể phản hồi. Chọn bên dưới để xem lựa chọn và xác nhận, hoặc nhấn Pass. ` : 'Bạn không có lá phản hồi hợp lệ lúc này. Nhấn Pass để nhường quyền. ')
        + 'Khi hai bên nhường quyền liên tiếp, hiệu ứng hoặc bước đang chờ mới được xử lý.'
      : 'Dùng bài phản hồi nếu đúng điều kiện, hoặc nhấn Pass. Khi hai bên nhường quyền liên tiếp, hiệu ứng hoặc bước đang chờ mới được xử lý.';
  } else if (view.turn.phase === 'battle') {
    title = 'Battle Phase · Chọn quái để tấn công'; text = 'Chọn quái ngửa tấn công của mình và mục tiêu. Khi đánh xong, chuyển MAIN 2 trong mục Điều khiển lượt.';
  } else if (['main1', 'main2'].includes(view.turn.phase)) {
    title = `${phaseNames[view.turn.phase]} · Chọn bài để thao tác`; text = 'Có thể triệu hồi hoặc úp quái theo hạn mức, đặt Phép/Bẫy và dùng Phép đủ điều kiện. Chọn phase tiếp theo khi đã xong.';
  } else {
    title = `${phaseNames[view.turn.phase]} · Đến lượt bạn`; text = 'Dùng nút phase trong Điều khiển lượt để tiếp tục. Đối thủ sẽ có cơ hội phản hồi trước khi phase đổi.';
  }
  $('guide-title').textContent = busy ? 'Đang xử lý thao tác…' : title;
  $('guide-text').textContent = text;
  $('response-options').hidden = !responses.length;
  $('response-options').replaceChildren(...responses.map(({ card, slot, type }) => {
    const b = button(`${type === 'activate-counter-trap' ? 'Phản hồi Phép' : type === 'activate-lp-counter-trap' ? 'Phản hồi Bẫy' : 'Phản hồi triệu hồi'} · ${label(card)} · ô ${slot + 1}`, () => {
      if (busy || !responseCards().some(r => r.card.handle === card.handle && r.type === type)) return;
      if (type === 'activate-counter-trap' || type === 'activate-lp-counter-trap') activateCounter(card.handle, type === 'activate-lp-counter-trap'); else activateTrap(card.handle);
    });
    b.disabled = busy; b.dataset.responseHandle = card.handle; return b;
  }));
  $('handoff-next').hidden = !transfer || busy;
  $('handoff-next').textContent = transfer ? `Chuyển cho ${names[transfer]}` : 'Chuyển máy';
  renderActivity();
  $('concede').disabled = busy || !!view.result;
}
function renderActivity() {
  if (!view) return;
  const context = JSON.stringify([view.duelId, view.viewerId]);
  if (activityContext !== context) {
    activityContext = context; $('activity-scope').value = 'all'; $('activity-hide-pass').checked = false;
  }
  const actionNames = { 'normal-summon': 'Triệu hồi quái', 'set-monster': 'Úp quái', 'set-spell-trap': 'Úp Phép / Bẫy', 'change-position': 'Đổi tư thế', 'flip-summon': 'Flip Summon', 'declare-attack': 'Tuyên bố tấn công', 'activate-spell': 'Kích hoạt Phép', 'activate-counter-trap': 'Phản hồi Phép', 'activate-lp-counter-trap': 'Phản hồi Bẫy', 'activate-trap': 'Kích hoạt Bẫy', 'answer-decision': 'Xác nhận lựa chọn', pass: 'Nhường quyền', 'request-phase': 'Đề nghị chuyển phase', concede: 'Đầu hàng' };
  const all = view.activity || [];
  const entries = all.filter(e => ($('activity-scope').value !== 'turn' || e.turn === view.turn.number)
    && (!$('activity-hide-pass').checked || e.action !== 'pass' || e.resolution?.length)).slice().reverse();
  $('activity-results').textContent = `Hiển thị ${entries.length}/${all.length} thao tác đang lưu.`;
  $('activity').replaceChildren(...(entries.length ? entries.map(e => {
    const item = node('li', `#${e.stateVersion} · Lượt ${e.turn} · ${phaseNames[e.phase]} · ${names[e.actorId]}: ${actionNames[e.action] || 'Thao tác'}`);
    item.dataset.stateVersion = String(e.stateVersion);
    if (e.resolution?.length) item.append(node('p', e.resolution.map(resolutionText).filter(Boolean).join(' · '), 'resolution'));
    return item;
  }) : [node('li', all.length ? 'Không có thao tác phù hợp với bộ lọc.' : 'Chưa có thao tác.')]));
}
function render() {
  clearGraveyard();
  clearChainCard();
  $('decision-card-dialog').close(); $('decision-card-detail').replaceChildren(); $('decision-card-location').textContent = '';
  if (!view) return;
  const self = view.players.find(p => p.playerId === view.viewerId), opponent = view.players.find(p => p.playerId !== view.viewerId);
  const ownHandles = new Set([...view.selfHand, ...self.monsters, ...self.spellsTraps].filter(Boolean).map(c => c.handle));
  actionHints = new Set(!busy && !view.result && !view.decision
    ? (view.availableActions || []).flatMap(a => [a.cardHandle, a.attackerHandle]).filter(h => ownHandles.has(h)) : []);
  $('action-hints').textContent = busy ? 'Đang xử lý thao tác…' : view.result ? 'Trận đấu đã kết thúc.'
    : view.decision ? 'Hoàn tất lựa chọn bắt buộc trước khi dùng bài.'
    : actionHints.size ? `✓ ${actionHints.size} lá có thao tác hợp lệ trên tay hoặc sân của bạn. Chọn lá để xem thao tác.`
    : 'Hiện chưa có lá nào có thao tác hợp lệ. Xem hướng dẫn lượt để tiếp tục.';
  $('score').replaceChildren(...[opponent, self].map(p => { const n = node('div', undefined, `score ${view.turn.activePlayer === p.playerId ? 'active' : ''}`); n.append(node('span', names[p.playerId]), node('div', undefined)); n.lastChild.append(node('small', 'LIFE POINTS'), node('strong', String(p.lifePoints))); return n; }));
  const phases = node('div', undefined, 'phases'); for (const [key, text] of Object.entries(phaseNames)) phases.append(node('span', text, `phase ${view.turn.phase === key ? 'current' : ''}`)); $('phases').replaceChildren(phases);
  const quota = view.normalSummonQuota;
  $('summon-quota').hidden = !!view.result;
  $('summon-quota').textContent = view.result ? '' : `${names[quota.playerId]} · Normal Summon/Set còn ${quota.remaining}/${quota.limit} lượt.`;
  side(opponent, 'opponent', false); side(self, 'self', true); renderBattleStatus(); renderChain();
  renderHand();
  $('timing').textContent = view.result ? `Kết thúc · ${view.result.winner ? names[view.result.winner] + ' thắng' : 'Hòa'}` : `Lượt ${view.turn.number} · ${names[view.turn.activePlayer]} · ${view.timing.priorityPlayer ? 'Quyền: ' + names[view.timing.priorityPlayer] : 'Đang chọn bài'}${view.chain.length ? ' · Chain ' + view.chain.length : ''}`;
  renderResult(); renderGuide(); detail(); $('status').textContent = message + (!view.result && view.timing.priorityPlayer && view.timing.priorityPlayer !== view.viewerId ? ' Đổi người chơi để ' + names[view.timing.priorityPlayer] + ' phản hồi.' : ''); $('pass').disabled = busy || !matchingActions({ type: 'pass' }).length;
  const turns = $('turn-actions'); turns.replaceChildren();
  const next = { draw: ['standby'], standby: ['main1'], main1: view.turn.number === 1 ? ['end'] : ['battle', 'end'], battle: ['main2'], main2: ['end'], end: ['draw'] };
  if (!view.result && view.turn.activePlayer === view.viewerId) for (const phase of next[view.turn.phase]) { const b = button(phase === 'draw' ? 'Sang lượt đối thủ' : phaseNames[phase], () => command({ type: 'request-phase', phase })); b.disabled = busy || !matchingActions({ type: 'request-phase', phase }).length; turns.append(b); }
  $('decision-panel').hidden = !view.decision;
  const form = $('decision-form'); form.replaceChildren(); form.onchange = null; form.onsubmit = null;
  // A draft belongs to this exact projection, never a different seat/duel/decision or rotated handles.
  const decisionKey = view.decision ? JSON.stringify([view.duelId, view.viewerId, view.stateVersion, view.decision]) : null;
  if (!decisionKey) decisionDraft = null;
  else if (decisionDraft?.key !== decisionKey) decisionDraft = { key: decisionKey,
    optionIds: view.decision.kind === 'cleanup-order' ? [...view.decision.optionIds] : [] };
  if (view.decision) {
    if (view.decision.kind === 'cleanup-order') { renderCleanupOrder(form, view.decision); return; }
    const d = view.decision; form.append(node('p', `Chọn ${d.min === d.max ? d.min : d.min + '–' + d.max} lá${d.kind === 'discard' ? ' để bỏ xuống Mộ' : ' để xử lý hiệu ứng'}.`));
    if (document.querySelector('main button[data-decision-handle]')) form.append(node('p', 'Có thể nhấn lá được đánh dấu trên tay/sân để chọn. Chỉ gửi lựa chọn khi xác nhận.'));
    d.optionIds.forEach(h => {
      const row = node('div', undefined, 'decision-option'), l = node('label'), input = node('input');
      input.type = d.max === 1 ? 'radio' : 'checkbox'; input.name = 'option'; input.value = h; input.checked = decisionDraft.optionIds.includes(h);
      l.append(input, document.createTextNode(` ${optionLabel(h)}`));
      const read = button('Xem bài', () => {
        if (busy || !view.decision?.optionIds.includes(h)) return;
        const card = visibleCard(h); if (!card) return;
        cardInfo($('decision-card-detail'), card);
        $('decision-card-location').textContent = optionLabel(h);
        $('decision-card-dialog').showModal();
      });
      read.dataset.inspect = h; read.setAttribute('aria-label', `Xem nội dung: ${optionLabel(h)}`);
      row.append(l, read); form.append(row);
    });
    const submit = node('button', 'Xác nhận lựa chọn', 'primary'); submit.type = 'submit'; form.append(submit);
    const progress = node('p'); progress.id = 'decision-progress'; progress.setAttribute('aria-live', 'polite'); form.append(progress);
    const updateSelection = () => {
      decisionDraft.optionIds = [...form.querySelectorAll('input:checked')].map(input => input.value);
      const count = decisionDraft.optionIds.length;
      progress.textContent = `Đã chọn ${count}/${d.min === d.max ? d.min : d.min + '–' + d.max} lá.`;
      submit.disabled = busy || count < d.min || count > d.max;
      for (const input of form.querySelectorAll('input, [data-inspect]')) input.disabled = busy;
      syncDecisionCards();
    };
    form.onchange = updateSelection; updateSelection();
    form.onsubmit = e => { e.preventDefault(); if (busy) return; const optionIds = [...form.querySelectorAll('input:checked')].map(i => i.value); if (optionIds.length < d.min || optionIds.length > d.max) { message = 'Hãy chọn đúng số lá.'; $('status').textContent = message; return; } command({ type: 'answer-decision', decisionId: d.id, optionIds }); };
  }
}
function renderCleanupOrder(form, decision) {
  form.replaceChildren(node('p', 'Chọn thứ tự thêm các lá của mình vào Mộ. Lá cuối danh sách sẽ nằm trên cùng; các lá đã có trong Mộ giữ nguyên vị trí.'));
  form.append(node('p', 'Dùng nút Lên / Xuống, hoặc Alt + ↑ / ↓ khi ở một dòng. Chỉ gửi thứ tự khi nhấn Xác nhận.'));
  const list = node('ol'); list.id = 'cleanup-order-list';
  const move = (handle, delta) => {
    if (busy) return;
    const order = decisionDraft.optionIds, from = order.indexOf(handle), to = from + delta;
    if (from < 0 || to < 0 || to >= order.length) return;
    [order[from], order[to]] = [order[to], order[from]];
    renderCleanupOrder(form, decision);
    [...form.querySelectorAll('[data-order-handle]')].find(row => row.dataset.orderHandle === handle)?.focus({ preventScroll: true });
  };
  decisionDraft.optionIds.forEach((handle, index, order) => {
    const row = node('li', undefined, 'cleanup-order-row'); row.dataset.orderHandle = handle; row.tabIndex = 0;
    row.append(node('span', `${index + 1}. ${optionLabel(handle)}${index === order.length - 1 ? ' · Trên cùng sau khi gửi' : ''}`));
    for (const [delta, text] of [[-1, 'Lên'], [1, 'Xuống']]) {
      const b = button(text, () => move(handle, delta)); b.dataset.orderMove = String(delta);
      b.disabled = busy || index + delta < 0 || index + delta >= order.length;
      b.setAttribute('aria-label', `${text}: ${optionLabel(handle)}`); row.append(b);
    }
    const read = button('Xem bài', () => {
      if (busy) return; const card = visibleCard(handle); if (!card) return;
      cardInfo($('decision-card-detail'), card); $('decision-card-location').textContent = optionLabel(handle);
      $('decision-card-dialog').showModal();
    }); read.dataset.inspect = handle; read.disabled = busy; row.append(read);
    row.onkeydown = event => {
      if (!event.altKey || event.ctrlKey || event.metaKey || !['ArrowUp', 'ArrowDown'].includes(event.key)) return;
      event.preventDefault(); move(handle, event.key === 'ArrowUp' ? -1 : 1);
    };
    list.append(row);
  });
  form.append(list);
  const submit = node('button', 'Xác nhận thứ tự vào Mộ', 'primary'); submit.type = 'submit'; submit.disabled = busy; form.append(submit);
  const progress = node('p', `Đã xếp đủ ${decisionDraft.optionIds.length} lá. Chưa gửi vào Mộ.`);
  progress.id = 'decision-progress'; progress.setAttribute('aria-live', 'polite'); form.append(progress);
  form.onsubmit = event => {
    event.preventDefault(); if (busy) return;
    const order = [...decisionDraft.optionIds];
    if (order.length !== decision.optionIds.length || new Set(order).size !== order.length || !order.every(h => decision.optionIds.includes(h))) return;
    command({ type: 'answer-decision', decisionId: decision.id, optionIds: order });
  };
}
function syncDecisionCards() {
  const chosen = new Set(decisionDraft?.optionIds || []);
  for (const card of document.querySelectorAll('main button[data-decision-handle]')) {
    const selected = chosen.has(card.dataset.decisionHandle);
    card.classList.toggle('decision-chosen', selected); card.disabled = busy;
    card.setAttribute('aria-pressed', String(selected));
    card.setAttribute('aria-label', card.dataset.decisionLabel + (selected ? ' · Đã chọn cho quyết định' : ' · Có thể chọn cho quyết định'));
    card.querySelector('.decision-card-hint').textContent = selected ? '✓ Đã chọn' : 'Chọn cho quyết định';
  }
}
function handoff() {
  if (busy || $('seat-dialog').open) return;
  clearChainCard(); decisionDraft = null; handSort = 'received'; handContext = null;
  document.body.classList.add('concealed'); selected = null;
  $('seat-error').textContent = ''; $('seat-progress').textContent = '';
  $('seat-dialog').showModal();
}
$('hand-sort').addEventListener('change', () => { if (busy || !view) return; handSort = $('hand-sort').value; renderHand(); syncDecisionCards(); });
function navigateCardRow(event, container) {
  if (busy || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  const cards = [...container.querySelectorAll('button.card:not(:disabled)')], index = cards.indexOf(event.target);
  if (index < 0 || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
  const next = event.key === 'Home' ? 0 : event.key === 'End' ? cards.length - 1
    : Math.max(0, Math.min(cards.length - 1, index + (event.key === 'ArrowLeft' ? -1 : 1)));
  event.preventDefault(); cards[next].focus({ preventScroll: true });
  cards[next].scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
$('hand').addEventListener('keydown', event => navigateCardRow(event, $('hand')));
for (const id of ['self', 'opponent']) $(id).addEventListener('keydown', event => {
  const row = event.target.closest('.zone-row');
  if (row) navigateCardRow(event, row);
});
$('seat-dialog').addEventListener('cancel', e => e.preventDefault());
for (const b of document.querySelectorAll('[data-seat]')) b.addEventListener('click', async () => {
  if (busy) return;
  const seat = b.dataset.seat; busy = true;
  $('seat-error').textContent = ''; $('seat-progress').textContent = `Đang mở góc nhìn ${names[seat]}…`;
  $('seat-dialog').setAttribute('aria-busy', 'true');
  for (const button of document.querySelectorAll('[data-seat]')) button.disabled = true;
  try {
    const next = await api('/api/seat', { seat });
    if (next?.viewerId !== seat) throw new Error('Góc nhìn nhận được không khớp người chơi đã chọn.');
    view = next; message = `Bạn đang xem ${names[view.viewerId]}.`; selected = null;
    render(); $('seat-dialog').close(); document.body.classList.remove('concealed');
  } catch (e) {
    const detail = e instanceof TypeError ? 'Không kết nối được bàn đấu.' : e.message;
    $('seat-error').textContent = 'Chưa mở được góc nhìn. Bàn đấu vẫn được che; hãy chọn người chơi để thử lại. ' + detail;
  }
  finally {
    busy = false; $('seat-progress').textContent = ''; $('seat-dialog').setAttribute('aria-busy', 'false');
    for (const button of document.querySelectorAll('[data-seat]')) button.disabled = false;
    render(); if ($('seat-dialog').open) b.focus();
  }
});
$('switch').addEventListener('click', handoff);
$('handoff-next').addEventListener('click', handoff);
$('close-chain-card').addEventListener('click', clearChainCard);
$('chain-card-dialog').addEventListener('close', () => { if (!$('chain-card-dialog').open) { $('chain-card-detail').replaceChildren(); $('chain-card-location').textContent = ''; } });
$('close-graveyard').addEventListener('click', clearGraveyard);
$('graveyard-dialog').addEventListener('cancel', e => { e.preventDefault(); clearGraveyard(); });
$('graveyard-dialog').addEventListener('close', () => { if (!$('graveyard-dialog').open) clearGraveyard(); });
$('graveyard-search').addEventListener('input', renderGraveyard);
$('graveyard-kind').addEventListener('change', renderGraveyard);
$('activity-scope').addEventListener('change', renderActivity);
$('activity-hide-pass').addEventListener('change', renderActivity);
$('close-decision-card').addEventListener('click', () => $('decision-card-dialog').close());
$('decision-card-dialog').addEventListener('close', () => { $('decision-card-detail').replaceChildren(); $('decision-card-location').textContent = ''; });
$('cancel-action').addEventListener('click', () => $('action-dialog').close());
$('pass').addEventListener('click', () => command({ type: 'pass' }));
$('refresh').addEventListener('click', async () => {
  if (busy || !view) return;
  const seat = view.viewerId; busy = true;
  try {
    const next = await api('/api/view?seat=' + seat);
    if (next.viewerId !== seat) throw new Error('Người chơi đã thay đổi. Hãy chọn lại người chơi trước khi thao tác.');
    view = next; selected = null; message = 'Đã cập nhật.';
  } catch (e) { message = e.message; }
  finally { busy = false; render(); }
});
$('concede').addEventListener('click', () => { if (confirm('Đầu hàng trận này?')) command({ type: 'concede' }); });
$('result-new-game').addEventListener('click', () => $('reset').click());
$('reset').addEventListener('click', () => {
  if (busy || !view) return;
  newGameContext = { seat: view.viewerId, duelId: view.duelId, expectedStateVersion: view.stateVersion };
  $('new-game-error').textContent = '';
  $('new-game-warning').textContent = view.result ? 'Kết quả và lịch sử trận trước sẽ được thay bằng trận mới.' : 'Trận đang chơi sẽ bị thay thế khi xác nhận. Chọn Hủy để giữ nguyên trận.';
  $('new-game-dialog').showModal();
});
$('cancel-new-game').addEventListener('click', () => { if (!busy) $('new-game-dialog').close(); });
$('new-game-dialog').addEventListener('cancel', e => { if (busy) e.preventDefault(); });
$('new-game-dialog').addEventListener('close', () => { if (!$('new-game-dialog').open) newGameContext = null; });
$('new-game-check').addEventListener('click', async () => {
  if (busy || !newGameContext) return;
  const context = newGameContext;
  busy = true; $('new-game-error').textContent = '';
  for (const c of $('new-game-form').elements) c.disabled = true;
  try {
    const next = await api('/api/view?seat=' + context.seat);
    if (next.viewerId !== context.seat) throw new Error('Người chơi đã thay đổi. Hãy đóng hộp và chọn lại người chơi.');
    view = next; selected = null; message = 'Đã tải bàn đấu hiện tại. Chọn Trận mới nếu muốn bắt đầu lại.';
    $('new-game-dialog').close();
  } catch (error) { $('new-game-error').textContent = error.message; }
  finally { busy = false; for (const c of $('new-game-form').elements) c.disabled = false; render(); }
});
$('new-game-form').addEventListener('submit', async e => {
  e.preventDefault(); if (busy || !view || !newGameContext) return;
  const context = newGameContext;
  const firstPlayer = $('new-game-form').querySelector('input[name="first-player"]:checked')?.value;
  if (!firstPlayer) return;
  busy = true; $('new-game-error').textContent = '';
  for (const c of $('new-game-form').elements) c.disabled = true;
  try {
    const next = await api('/api/reset', { ...context, firstPlayer });
    view = next; selected = null;
    message = `Trận mới: ${names[view.turn.activePlayer]} đi trước.`;
    $('new-game-dialog').close();
  } catch (error) { $('new-game-error').textContent = 'Chưa xác nhận tạo trận mới. Dùng Kiểm tra bàn đấu nếu chưa rõ kết quả. ' + error.message; }
  finally { busy = false; for (const c of $('new-game-form').elements) c.disabled = false; render(); }
});
(async () => { try { const data = await api('/api/catalog'); data.cards.forEach(c => catalog.set(c.id, c)); deckRules = data.deckRules; $('catalog-count').textContent = `${catalog.size} loại bài thử nghiệm`; if (data.customMode) { $('deck-builder').hidden = true; document.querySelector('.eyebrow').textContent = data.customMode.label ?? 'CUSTOM · QUÁI THƯỜNG'; document.querySelector('.badge').textContent = 'CUSTOM · CÙNG MÁY'; const link = node('a', 'Phòng custom'); link.href = '/'; document.querySelector('.session').append(link); } handoff(); } catch (e) { $('status').textContent = e.message; } })();

function draftIssues() {
  if (!deckDraft) return [];
  const issues = [], cards = deckDraft.cards;
  if (cards.length < deckRules.mainMin) issues.push(`Cần ít nhất ${deckRules.mainMin} lá; còn thiếu ${deckRules.mainMin - cards.length}.`);
  if (deckRules.mainMax !== null && cards.length > deckRules.mainMax) issues.push(`Chỉ được tối đa ${deckRules.mainMax} lá.`);
  for (const c of catalog.values()) if (cards.filter(id => id === c.id).length > c.maxCopies) issues.push(`${c.name}: tối đa ${c.maxCopies} bản sao.`);
  if (cards.some(id => !catalog.has(id))) issues.push('Có bài chưa được hỗ trợ.');
  return issues;
}
function editDeck(cards) {
  if (JSON.stringify(cards) === JSON.stringify(deckDraft.cards)) return;
  deckDraft.undo.push([...deckDraft.cards]);
  if (deckDraft.undo.length > 50) deckDraft.undo.shift();
  deckDraft.redo = [];
  deckDraft.cards = [...cards];
}
function deckHasChanges() {
  return !!deckDraft && JSON.stringify(deckDraft.cards) !== JSON.stringify(deckDraft.savedCards);
}
function deckCopyChanges(before, after) {
  const counts = cards => {
    const result = new Map();
    for (const id of cards) result.set(id, (result.get(id) || 0) + 1);
    return result;
  };
  const saved = counts(before), draft = counts(after);
  return [...catalog.values()].filter(card => (saved.get(card.id) || 0) !== (draft.get(card.id) || 0))
    .sort((a, b) => a.name.localeCompare(b.name, 'en') || a.id.localeCompare(b.id, 'en'))
    .map(card => ({ card, saved: saved.get(card.id) || 0, draft: draft.get(card.id) || 0 }));
}
function renderDeckChanges() {
  const changed = deckCopyChanges(deckDraft.savedCards, deckDraft.cards);
  $('deck-changes').hidden = !deckHasChanges();
  $('deck-changes-title').textContent = `Thay đổi so với bản lưu đã xác nhận${changed.length ? ' · ' + changed.length + ' loại bài' : ''}`;
  $('deck-changes-table').hidden = !changed.length;
  $('deck-changes-rows').replaceChildren(...changed.map(({ card, saved, draft }) => {
    const row = node('tr'); row.dataset.cardId = card.id;
    const name = node('th', card.name); name.scope = 'row';
    row.append(name, node('td', String(saved)), node('td', String(draft)));
    return row;
  }));
  $('deck-changes-order').textContent = !changed.length && deckHasChanges() ? 'Chỉ thay đổi thứ tự bài; số bản sao mỗi lá giữ nguyên.' : '';
}
function clearDeckImportPreview() {
  deckImportPreview = null;
  $('deck-import-dialog').close();
  $('deck-import-file-name').textContent = ''; $('deck-import-summary').textContent = '';
  $('deck-import-rows').replaceChildren();
}
function showDeckImportPreview(cards, fileName) {
  deckImportPreview = { draft: deckDraft, seat: view.viewerId, before: JSON.stringify(deckDraft.cards), cards: [...cards] };
  const changes = deckCopyChanges(deckDraft.cards, cards);
  $('deck-import-file-name').textContent = fileName;
  $('deck-import-summary').textContent = `${deckDraft.cards.length} lá trong bản nháp → ${cards.length} lá trong file. `
    + (changes.length ? `${changes.length} loại bài thay đổi.` : JSON.stringify(cards) === deckImportPreview.before ? 'Danh sách và thứ tự giống bản nháp.' : 'Chỉ thay đổi thứ tự bài.');
  $('deck-import-table').hidden = !changes.length;
  $('deck-import-rows').replaceChildren(...changes.map(({ card, saved, draft }) => {
    const row = node('tr'); row.dataset.cardId = card.id;
    const name = node('th', card.name); name.scope = 'row';
    row.append(name, node('td', String(saved)), node('td', String(draft))); return row;
  }));
  $('deck-import-dialog').showModal();
}
function closeDeckDraft() {
  if (busy || (deckHasChanges() && !confirm('Bản sửa deck chưa được lưu. Đóng và bỏ thay đổi?'))) return;
  $('deck-dialog').close(); deckDraft = null;
}
function navigateDeckHistory(direction) {
  if (busy || !deckDraft || !deckDraft[direction].length) return;
  const opposite = direction === 'undo' ? 'redo' : 'undo';
  deckDraft[opposite].push([...deckDraft.cards]);
  deckDraft.cards = deckDraft[direction].pop();
  $('deck-error').textContent = '';
  renderDeck();
  if ($('deck-' + direction).disabled) $('deck-' + opposite).focus();
}
function renderDeck() {
  if (!deckDraft) return;
  const list = $('deck-catalog'), active = document.activeElement;
  const focusedRow = active?.closest('.deck-row');
  const focus = focusedRow && list.contains(focusedRow) ? {
    cardId: focusedRow.dataset.cardId, change: active.dataset.change,
    index: [...list.children].indexOf(focusedRow),
  } : null;
  const scrollTop = list.scrollTop;
  $('deck-title').textContent = `Xây deck · ${names[deckDraft.seat]}`;
  $('deck-count').textContent = `${deckDraft.cards.length} lá · Tối thiểu ${deckRules.mainMin}${deckRules.mainMax === null ? ' · Không có trần 60 lá hiện đại' : ' · Tối đa ' + deckRules.mainMax}`;
  $('deck-draft-status').textContent = deckHasChanges() ? 'Có thay đổi chưa lưu.' : 'Bản nháp khớp bản lưu đã xác nhận.';
  renderDeckChanges();
  const counts = new Map();
  const composition = { monster: 0, spell: 0, trap: 0 };
  for (const id of deckDraft.cards) {
    counts.set(id, (counts.get(id) || 0) + 1);
    const kind = catalog.get(id)?.kind;
    if (kind?.includes('monster')) composition.monster++;
    else if (kind === 'spell' || kind === 'trap') composition[kind]++;
  }
  $('deck-composition').textContent = `Quái: ${composition.monster} · Phép: ${composition.spell} · Bẫy: ${composition.trap} · ${counts.size} loại bài`;
  const issues = draftIssues(); $('deck-issues').replaceChildren(...issues.map(text => node('li', text)));
  $('deck-save').disabled = busy || !!issues.length;
  $('deck-export').disabled = busy || !!issues.length;
  $('deck-undo').disabled = busy || !deckDraft.undo.length;
  $('deck-redo').disabled = busy || !deckDraft.redo.length;
  for (const id of ['deck-load-saved', 'deck-check-saved', 'deck-default', 'deck-close', 'deck-search', 'deck-kind', 'deck-presence', 'deck-sort', 'deck-import', 'deck-file']) $(id).disabled = busy;
  const query = $('deck-search').value.trim().toLocaleLowerCase(), kind = $('deck-kind').value, included = $('deck-presence').value === 'included';
  const sort = $('deck-sort').value;
  const compareName = (a, b) => a.name.localeCompare(b.name, 'en') || a.id.localeCompare(b.id, 'en');
  const sorted = [...catalog.values()];
  if (sort !== 'catalog') sorted.sort((a, b) => {
    if (sort === 'name') return compareName(a, b);
    const value = card => sort === 'copies' ? (counts.get(card.id) || 0) : (card[sort] ?? -1);
    return value(b) - value(a) || compareName(a, b);
  });
  const rows = sorted.filter(c => (!included || counts.has(c.id)) && (!query || (c.name + ' ' + c.text).toLocaleLowerCase().includes(query)) && (kind === 'all' || (kind === 'monster' ? c.kind.includes('monster') : c.kind === kind))).map(c => {
    const row = node('div', undefined, 'deck-row'); row.dataset.cardId = c.id;
    const count = counts.get(c.id) || 0;
    const read = button(c.name, () => cardInfo($('deck-preview'), { visibility: 'known', definition: { id: c.id } }), 'deck-name');
    read.disabled = busy;
    const minus = button('−', () => { const next = [...deckDraft.cards]; next.splice(next.indexOf(c.id), 1); editDeck(next); $('deck-error').textContent = ''; renderDeck(); });
    minus.dataset.change = 'remove'; minus.disabled = busy || !count; minus.setAttribute('aria-label', `Bớt ${c.name}`);
    const plus = button('+', () => { editDeck([...deckDraft.cards, c.id]); $('deck-error').textContent = ''; renderDeck(); });
    plus.dataset.change = 'add'; plus.disabled = busy || count >= c.maxCopies; plus.setAttribute('aria-label', `Thêm ${c.name}`);
    row.append(read, minus, node('span', `${count}/${c.maxCopies}`, 'deck-copies'), plus); return row;
  });
  $('deck-results').textContent = `Hiển thị ${rows.length} loại bài${included ? ' có trong deck' : ''}.`;
  list.replaceChildren(...(rows.length ? rows : [node('p', 'Không có lá phù hợp.') ]));
  list.scrollTop = scrollTop;
  if (focus) {
    const row = rows.find(row => row.dataset.cardId === focus.cardId) || rows[Math.min(focus.index, rows.length - 1)];
    const matchingControl = focus.change && row?.querySelector(`[data-change="${focus.change}"]`);
    const target = (matchingControl && !matchingControl.disabled ? matchingControl : row?.querySelector('.deck-name')) || $('deck-search');
    target.focus({ preventScroll: true });
    if (row) target.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
}
$('deck-builder').addEventListener('click', async () => {
  if (busy || !view) return; busy = true; render();
  try {
    const saved = await api('/api/deck?seat=' + view.viewerId); if (saved.seat !== view.viewerId) throw new Error('Người chơi đã thay đổi. Hãy chọn lại góc nhìn trước khi sửa deck.'); deckDraft = { ...saved, cards: [...saved.cards], savedCards: [...saved.cards], undo: [], redo: [] };
    $('deck-search').value = ''; $('deck-kind').value = 'all'; $('deck-presence').value = 'all'; $('deck-sort').value = 'catalog'; $('deck-error').textContent = '';
    $('deck-preview').replaceChildren(node('p', 'Chọn tên lá bài để xem nội dung và chỉ số.'));
    $('deck-dialog').showModal();
  } catch (error) { message = error.message; }
  finally { busy = false; render(); renderDeck(); }
});
$('deck-search').addEventListener('keydown', e => { if (e.key === 'Enter') e.preventDefault(); });
$('deck-search').addEventListener('input', renderDeck); $('deck-kind').addEventListener('change', renderDeck); $('deck-presence').addEventListener('change', renderDeck); $('deck-sort').addEventListener('change', renderDeck);
$('deck-close').addEventListener('click', closeDeckDraft);
$('deck-dialog').addEventListener('cancel', e => { e.preventDefault(); closeDeckDraft(); });
$('deck-dialog').addEventListener('close', () => { if (!$('deck-dialog').open) clearDeckImportPreview(); });
$('deck-import-cancel').addEventListener('click', clearDeckImportPreview);
$('deck-import-dialog').addEventListener('cancel', e => { e.preventDefault(); clearDeckImportPreview(); });
$('deck-import-dialog').addEventListener('close', () => { if (!$('deck-import-dialog').open) clearDeckImportPreview(); });
$('deck-import-apply').addEventListener('click', () => {
  if (busy || !deckImportPreview) return;
  const pending = deckImportPreview;
  if (!deckDraft || deckDraft !== pending.draft || view.viewerId !== pending.seat || JSON.stringify(deckDraft.cards) !== pending.before) {
    clearDeckImportPreview(); $('deck-error').textContent = 'Bản nháp hoặc người chơi đã thay đổi. Hãy chọn file lại để xem trước.'; return;
  }
  editDeck(pending.cards); clearDeckImportPreview();
  $('deck-error').textContent = 'Đã nhập vào bản nháp. Kiểm tra rồi bấm Lưu deck để áp dụng cho trận mới.';
  renderDeck();
});
$('deck-undo').addEventListener('click', () => navigateDeckHistory('undo'));
$('deck-redo').addEventListener('click', () => navigateDeckHistory('redo'));
$('deck-dialog').addEventListener('keydown', e => {
  if (!$('deck-dialog').open || busy || !deckDraft || e.defaultPrevented || e.isComposing || !e.ctrlKey || e.altKey || e.metaKey) return;
  if (e.target instanceof HTMLElement && (e.target.closest('input, textarea, select') || e.target.isContentEditable)) return;
  const key = e.key.toLowerCase();
  const direction = key === 'z' ? (e.shiftKey ? 'redo' : 'undo') : key === 'y' && !e.shiftKey ? 'redo' : null;
  if (!direction || !deckDraft[direction].length) return;
  e.preventDefault();
  navigateDeckHistory(direction);
});
$('deck-default').addEventListener('click', () => { if (!busy && deckDraft) { editDeck(deckDraft.defaultCards); $('deck-error').textContent = ''; renderDeck(); } });
$('deck-check-saved').addEventListener('click', async () => {
  if (busy || !deckDraft) return;
  busy = true; renderDeck();
  try {
    const saved = await api('/api/deck?seat=' + deckDraft.seat);
    if (saved.seat !== deckDraft.seat || saved.seat !== view.viewerId) throw new Error('Người chơi đã thay đổi. Hãy chọn lại góc nhìn trước khi kiểm tra deck.');
    if (JSON.stringify(saved.cards) === JSON.stringify(deckDraft.cards)) {
      deckDraft.revision = saved.revision; deckDraft.savedCards = [...saved.cards];
      $('deck-error').textContent = 'Đã xác nhận bản nháp khớp deck đã lưu.';
    } else {
      $('deck-error').textContent = 'Deck đã lưu khác bản đang sửa. Bản nháp và lịch sử được giữ nguyên.';
    }
  } catch (error) { $('deck-error').textContent = 'Chưa kiểm tra được deck đã lưu. Bản nháp và lịch sử được giữ nguyên. ' + error.message; }
  finally { busy = false; renderDeck(); }
});
$('deck-load-saved').addEventListener('click', async () => {
  if (busy || !deckDraft) return;
  busy = true; renderDeck();
  try {
    const saved = await api('/api/deck?seat=' + deckDraft.seat);
    if (saved.seat !== deckDraft.seat || saved.seat !== view.viewerId) throw new Error('Người chơi đã thay đổi. Hãy chọn lại góc nhìn trước khi tải deck.');
    editDeck(saved.cards);
    deckDraft.revision = saved.revision; deckDraft.savedCards = [...saved.cards];
    $('deck-error').textContent = 'Đã tải bản lưu vào bản nháp. Nếu danh sách đã thay đổi, bạn có thể Hoàn tác để lấy lại bản đang sửa. Deck đã lưu không thay đổi.';
  } catch (error) { $('deck-error').textContent = 'Chưa tải được deck đã lưu. Bản nháp và lịch sử được giữ nguyên. ' + error.message; }
  finally { busy = false; renderDeck(); }
});
$('deck-form').addEventListener('submit', async e => {
  e.preventDefault(); if (busy || !deckDraft || draftIssues().length) return;
  busy = true; renderDeck();
  try {
    const saved = await api('/api/deck', { seat: deckDraft.seat, revision: deckDraft.revision, cards: deckDraft.cards });
    message = `Đã lưu deck ${names[saved.seat]} (${saved.cards.length} lá). Deck này sẽ dùng ở trận mới.`;
    $('deck-dialog').close(); deckDraft = null;
  } catch (error) { $('deck-error').textContent = 'Chưa xác nhận lưu deck. ' + error.message + ' Bản đang sửa được giữ lại.'; }
  finally { busy = false; render(); renderDeck(); }
});

$('deck-export').addEventListener('click', async () => {
  if (busy || !deckDraft || draftIssues().length) return;
  busy = true; renderDeck();
  try {
    const data = await api('/api/deck/export', { seat: deckDraft.seat, cards: deckDraft.cards });
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2) + '\n'], { type: 'application/json' }));
    const link = document.createElement('a'); link.href = url; link.download = `classic-duel-deck-${deckDraft.seat}.json`;
    document.body.append(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    $('deck-error').textContent = 'Đã gửi file cho trình duyệt tải xuống. Deck đã lưu không thay đổi.';
  } catch (error) { $('deck-error').textContent = error.message; }
  finally { busy = false; renderDeck(); }
});
$('deck-import').addEventListener('click', () => {
  if (!busy && deckDraft) { $('deck-file').value = ''; $('deck-file').click(); }
});
$('deck-file').addEventListener('change', async () => {
  const file = $('deck-file').files[0]; if (busy || !deckDraft || !file) return;
  clearDeckImportPreview();
  busy = true; renderDeck();
  try {
    if (file.size > 12000) throw new Error('File deck vượt 12.000 byte.');
    const draft = deckDraft;
    const data = await api('/api/deck/import', { seat: deckDraft.seat, text: await file.text() });
    if (deckDraft !== draft || view.viewerId !== draft.seat) throw new Error('Người chơi hoặc bản nháp đã thay đổi; hãy chọn file lại.');
    showDeckImportPreview(data.cards, file.name);
  } catch (error) { $('deck-error').textContent = 'Không nhập được; giữ nguyên bản nháp và deck đã lưu. ' + error.message; }
  finally { $('deck-file').value = ''; busy = false; renderDeck(); }
});
