import {z} from 'zod';
import {CardSchema} from '../packages/card-data/src/schema.js';
import {goat200508Format} from '../packages/card-data/src/formats/goat-2005-08-17.js';
import {createRegistry,freeze,validateDeck} from '../packages/engine/src/registry.js';
import type {Registry,SpellHandler} from '../packages/engine/src/registry.js';
import {definitionFingerprint} from '../packages/engine/src/spell-review.js';
import {parseCustomTemplateProject} from './custom-template-project.js';
import {CUSTOM_TEMPLATE_POLICY as policy,CUSTOM_TEMPLATE_POLICY_SHA256,TEMPLATE_FORMAT,templateHash,verifyCustomTemplateSources} from './custom-template-policy.js';

const id=z.string().refine(v=>v.startsWith('custom:')&&z.uuid().safeParse(v.slice(7)).success&&v===v.toLowerCase());
export const TemplatePinSchema=z.strictObject({id,revision:z.number().int().positive().safe(),definitionSha256:z.string().regex(/^[a-f0-9]{64}$/),bindingSha256:z.string().regex(/^[a-f0-9]{64}$/)});
export type TemplatePin=z.infer<typeof TemplatePinSchema>;
/** Explicit trusted backend compiler, not connected to editor/custom UI until U1c.3c.
 * No caller policy, handler, review or status override; asset metadata only here.
 */
export function createCustomTemplatePool(input:unknown,sourceRoot?:string){
 verifyCustomTemplateSources(sourceRoot);
 const p=parseCustomTemplateProject(JSON.stringify(input));if(!p.revision||!p.cards.length)throw Error('Pool cần project v2 đã lưu và có bài.');
 const source={...p,cards:[...p.cards].sort((a,b)=>a.id<b.id?-1:1),assets:[...p.assets].sort((a,b)=>a.id<b.id?-1:1),retiredIds:[...p.retiredIds].sort()},authoringSha256=templateHash(source),base=createRegistry([],goat200508Format);
 const names=new Set<string>(),cards:Record<string,Registry['cards'][string]>={},spellHandlers:Record<string,SpellHandler>={},bindings:Record<string,unknown>={},pins:Record<string,TemplatePin>={};
 for(const c of source.cards){const name=c.name.trim().normalize('NFC');if(names.has(name))throw Error('Tên chuẩn trùng trong pool.');names.add(name);const t=c.kind==='spell'?policy.templates.find(t=>t.id===c.template.id&&t.revision===c.template.revision):undefined;if(c.kind==='spell'&&!t)throw Error('Thiếu capability template.');
  const common={schemaVersion:1,id:c.id,origin:'custom',revision:c.revision,name,text:t?t.text+(c.text?'\n\nGhi chú riêng (không đổi hiệu ứng): '+c.text:''):c.text,textBasis:'custom',sources:[],verification:'pending',implementation:'not-started',testing:'not-run',effects:t?[t.effect]:[],legality:{formatId:TEMPLATE_FORMAT.id,status:'unverified',maxCopies:3,evidence:[]}};
  const definition=CardSchema.parse(c.kind==='spell'?{...common,kind:'spell',subtype:'normal'}:{...common,kind:'normal-monster',attribute:c.attribute,race:c.race,level:c.level,attack:c.attack,defense:c.defense});cards[c.id]=definition as Registry['cards'][string];if(t)spellHandlers[c.id]=structuredClone(t.handler);
  const definitionSha256=definitionFingerprint(definition),binding={projectId:p.projectId,projectRevision:p.revision,cardId:c.id,cardRevision:c.revision,authoringCardSha256:templateHash({card:c,asset:c.artwork?source.assets.find(a=>a.id===c.artwork!.assetId)??null:null}),definitionSha256,template:t?{id:t.id,revision:t.revision}:null,handler:t?t.handler:null,capability:t?policy.capabilityVersion:'custom-normal-monster-v1',policySha256:CUSTOM_TEMPLATE_POLICY_SHA256,format:TEMPLATE_FORMAT,coreRegistryRevision:base.revision,coreFormat:base.format};
  bindings[c.id]=binding;pins[c.id]={id:c.id,revision:c.revision,definitionSha256,bindingSha256:templateHash(binding)};
 }
 const sha256=templateHash({authoringSha256,policy,policySha256:CUSTOM_TEMPLATE_POLICY_SHA256,coreRegistryRevision:base.revision,rules:base.rules,cards,spellHandlers,bindings});const registry:Registry={...base,format:TEMPLATE_FORMAT,revision:sha256,cards,spellHandlers};
 return freeze({projectId:p.projectId,projectRevision:p.revision,sha256,authoringSha256,policy:{id:policy.id,revision:policy.revision,sha256:CUSTOM_TEMPLATE_POLICY_SHA256},capability:policy.capabilityVersion,pins,bindings,registry});
}
export type CustomTemplatePool=ReturnType<typeof createCustomTemplatePool>;
export function pinCustomTemplateDeck(pool:CustomTemplatePool,input:unknown){const ids=z.array(id).parse(input);validateDeck(pool.registry,ids);return freeze(ids.map(id=>({...pool.pins[id]!})));}
export function resolveCustomTemplateDeck(pool:CustomTemplatePool,input:unknown){const pins=z.array(TemplatePinSchema).parse(input);for(const pin of pins){const current=pool.pins[pin.id];if(!current||current.revision!==pin.revision||current.definitionSha256!==pin.definitionSha256||current.bindingSha256!==pin.bindingSha256)throw Error('Pin/binding custom đã cũ hoặc không khớp.');}const ids=pins.map(p=>p.id);validateDeck(pool.registry,ids);return freeze(ids);}
