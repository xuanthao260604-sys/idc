import {createHash} from 'node:crypto';
import {z} from 'zod';
import {CardSchema} from '../packages/card-data/src/schema.js';
import {goat200508Format} from '../packages/card-data/src/formats/goat-2005-08-17.js';
import {createRegistry,freeze,validateDeck} from '../packages/engine/src/registry.js';
import type {Registry,NormalCard} from '../packages/engine/src/registry.js';
import {parseCustomProject} from './custom-card-project.js';

export const CUSTOM_NORMAL_FORMAT=freeze({id:'idc-custom-normal-v1',revision:1} as const);
const sha=(v:unknown)=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
const uuid=z.uuid().refine(s=>s===s.toLowerCase());
const id=z.string().refine(s=>s.startsWith('custom:')&&uuid.safeParse(s.slice(7)).success);
const positive=z.number().int().positive().safe();
export const CustomNormalPinSchema=z.strictObject({id,revision:positive,definitionSha256:z.string().regex(/^[a-f0-9]{64}$/)});
export type CustomNormalPin=z.infer<typeof CustomNormalPinSchema>;
export interface CustomNormalPool {
 readonly projectId:string;
 readonly projectRevision:number;
 readonly sha256:string;
 readonly pins:Readonly<Record<string,CustomNormalPin>>;
 readonly registry:Registry;
 readonly capability:'custom-normal-monster-v1';
}

/** Trusted opt-in constructor, separate from official loading/reviews. Metadata only:
 * no image IO, text interpretation, effect bindings, or publication into the beta UI.
 */
export function createCustomNormalPool(input:unknown):CustomNormalPool {
 const project=parseCustomProject(JSON.stringify(input));
 uuid.parse(project.projectId);
 if(project.revision===0||project.cards.length===0)throw Error('Pool cần dự án đã lưu và ít nhất một quái thường.');
 for(const c of project.cards)id.parse(c.id);
 for(const c of project.retiredIds)id.parse(c);
 for(const a of project.assets)uuid.parse(a.id);
 const names=new Set<string>(),cards:Record<string,NormalCard>={},pins:Record<string,CustomNormalPin>={};
 const source={...project,cards:[...project.cards].sort((a,b)=>a.id<b.id?-1:1),assets:[...project.assets].sort((a,b)=>a.id<b.id?-1:1),retiredIds:[...project.retiredIds].sort()};
 for(const card of source.cards){
  const name=card.name.trim().normalize('NFC');
  if(names.has(name))throw Error('Pool không nhận hai định nghĩa cùng tên chuẩn; dùng nhiều bản sao của một ID.');
  names.add(name);
  const {artwork, ...fields}=card;
  // Keep authored data separate from engine capability. No invented source/review
  // evidence or per-card passing/verified status is created by compilation.
  cards[card.id]=CardSchema.parse({...fields,name,schemaVersion:1,textBasis:'custom',sources:[],verification:'pending',implementation:'not-started',testing:'not-run',effects:[],legality:{formatId:CUSTOM_NORMAL_FORMAT.id,status:'unverified',maxCopies:3,evidence:[]}}) as NormalCard;
  pins[card.id]={id:card.id,revision:card.revision,definitionSha256:sha({card,asset:artwork?source.assets.find(a=>a.id===artwork.assetId):null})};
 }
 const base=createRegistry([],goat200508Format);
 const policy={capability:'custom-normal-monster-v1' as const,format:CUSTOM_NORMAL_FORMAT,coreFormat:base.format,coreRegistryRevision:base.revision,rules:base.rules,source};
 const digest=sha(policy);
 const registry:Registry={...base,format:CUSTOM_NORMAL_FORMAT,revision:digest,cards};
 return freeze({projectId:project.projectId,projectRevision:project.revision,sha256:digest,pins,registry,capability:policy.capability});
}

/** Builds a deck for this exact saved snapshot; never silently migrates old pins. */
export function pinCustomNormalDeck(pool:CustomNormalPool,input:unknown):readonly CustomNormalPin[]{
 const ids=z.array(id).parse(input);
 validateDeck(pool.registry,ids);
 return freeze(ids.map(value=>({...pool.pins[value]!})));
}
export function resolveCustomNormalDeck(pool:CustomNormalPool,input:unknown):readonly string[]{
 const pins=z.array(CustomNormalPinSchema).parse(input);
 for(const p of pins){const current=pool.pins[p.id];if(!current||current.revision!==p.revision||current.definitionSha256!==p.definitionSha256)throw Error('Pin bài custom đã cũ hoặc khác định nghĩa; giữ deck để kiểm tra.');}
 const ids=pins.map(p=>p.id);validateDeck(pool.registry,ids);return freeze(ids);
}
