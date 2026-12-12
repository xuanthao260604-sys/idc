import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {CardBatchSchema,EffectSchema} from '../packages/card-data/src/schema.js';
import {SpellHandlerSchema,SpellReviewsSchema,definitionFingerprint} from '../packages/engine/src/spell-review.js';
import {freeze} from '../packages/engine/src/registry.js';
import {projectRoot} from './project-root.js';

export const TEMPLATE_FORMAT=freeze({id:'idc-custom-basic-spells-v1',revision:1} as const);
/** Canonical JSON only; no locale, path or timestamp dependence. */
export function canonicalTemplateJson(v:unknown):string {
 if(v===null||typeof v==='string'||typeof v==='boolean'||typeof v==='number'&&Number.isFinite(v))return JSON.stringify(v);
 if(Array.isArray(v))return '['+v.map(canonicalTemplateJson).join(',')+']';
 if(v&&typeof v==='object'&&Object.getPrototypeOf(v)===Object.prototype)return '{'+Object.entries(v).sort(([a],[b])=>a<b?-1:a>b?1:0).map(([k,value])=>JSON.stringify(k)+':'+canonicalTemplateJson(value)).join(',')+'}';
 throw Error('Chỉ nhận canonical JSON.');
}
export const templateHash=(value:unknown)=>createHash('sha256').update(canonicalTemplateJson(value)).digest('hex');
const entries=[
 {id:'draw-two' as const,text:'Rút 2 lá.',handler:{handler:'draw' as const,count:2},source:{file:'data/reviews/pilot.spell-effects.json',fileSha256:'32789a501e28de0dce707c9789bbf6ef246a3599a76b91c0b999e3d660cb5430',bundle:'data/generated/pilot.json',cardId:'official:55144522',definitionSha256:'e267b070ff9477b340042761d189b221e471910a10cf9571ce4a770db22e7909'}},
 {id:'damage-800' as const,text:'Gây 800 sát thương hiệu ứng cho đối thủ.',handler:{handler:'inflict-damage' as const,amount:800},source:{file:'data/reviews/ookazi.effects.json',fileSha256:'0da12c7b1b50c82fd8cf0664d95fa3d6064a4ca15bf86852efb8553e28027938',bundle:'data/generated/ookazi.json',cardId:'official:19523799',definitionSha256:'834b4eee8335d5e15da679820bd89d728327b5b7f2dee1dd9be895a7e0180bac'}},
 {id:'gain-1000' as const,text:'Hồi 1000 LP cho người kích hoạt.',handler:{handler:'gain-life-points' as const,amount:1000},source:{file:'data/reviews/life-point-spells.effects.json',fileSha256:'8345ed573f8883806368fd85c6b7e627151a53d9552b3fbce48535bcd425d0fa',bundle:'data/generated/lp-spells.json',cardId:'official:84257639',definitionSha256:'e9fafe2761bde56cd0a75bd820de9bbcbe173a944e92254cf6380e8fbf97fdbb'}},
];
/** Trusted code-owned catalogue. Not user-provided review or per-card data verification. */
export const CUSTOM_TEMPLATE_POLICY=freeze({id:'idc-custom-basic-spells-policy',revision:1,scope:'custom-basic-normal-spells-single-link-v1',capabilityVersion:'custom-basic-normal-spells-runtime-v1',format:TEMPLATE_FORMAT,authoringSchemaVersion:2,cardKinds:['normal-monster','spell'],templateIds:['draw-two','damage-800','gain-1000'],templateRevision:1,maxChainLinks:1,
 templates:entries.map(e=>({...e,revision:1,handler:SpellHandlerSchema.parse(e.handler),effect:EffectSchema.parse({id:'custom-template:'+e.id+':1',kind:'activation',spellSpeed:1,condition:'Own open Main Phase',cost:'none',target:'none',resolution:e.text,parameters:e.id==='draw-two'?{count:2}:{amount:e.id==='damage-800'?800:1000}})}))});
export const CUSTOM_TEMPLATE_POLICY_SHA256=templateHash(CUSTOM_TEMPLATE_POLICY);
export function assertCustomTemplatePolicy(input:unknown){if(canonicalTemplateJson(input)!==canonicalTemplateJson(CUSTOM_TEMPLATE_POLICY))throw Error('Policy/handler/capability không khớp bản được triển khai.');}
/** Offline dependency preflight, trusted root only; never supplied through HTTP.
 * Normalize checkout CRLF to LF for the frozen review-file pin across platforms.
 */
export function verifyCustomTemplateSources(root=projectRoot){
 for(const t of CUSTOM_TEMPLATE_POLICY.templates){const text=readFileSync(join(root,t.source.file),'utf8').replace(/\r\n/g,'\n');if(createHash('sha256').update(text).digest('hex')!==t.source.fileSha256)throw Error('Review nguồn đã đổi; giữ review và rà lại policy.');
  const r=SpellReviewsSchema.parse(JSON.parse(text)).find(r=>r.cardId===t.source.cardId),bundle=JSON.parse(readFileSync(join(root,t.source.bundle),'utf8')) as {cards:unknown};const card=CardBatchSchema.parse(bundle.cards).find(c=>c.id===t.source.cardId);
  if(!r||!card||r.revision!==1||r.format.id!=='goat-2005-08-17'||r.format.revision!==4||r.definitionSha256!==t.source.definitionSha256||definitionFingerprint(card)!==r.definitionSha256||canonicalTemplateJson(r.handler)!==canonicalTemplateJson(t.handler))throw Error('Definition/review/handler nguồn không khớp policy.');
 }
}
