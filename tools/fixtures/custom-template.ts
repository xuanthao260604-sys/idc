import {createCustomTemplateProjectStore} from '../custom-template-project.js';
import type {CustomTemplateProjectInput} from '../custom-template-project.js';
import {createCustomTemplatePool} from '../custom-template-pool.js';
import portable from './custom-normal-portable.json' with {type:'json'};
export const fixtureId=(n:number)=>'custom:60000000-0000-4000-8000-'+String(n).padStart(12,'0');
export function templateInput(allSpells=false):CustomTemplateProjectInput {
 const normal=portable.project.cards.map((c,i)=>{const{revision,...rest}=c;return{...rest,id:fixtureId(i+1),origin:'custom' as const,kind:'normal-monster' as const,attribute:'LIGHT' as const};});
 const spell=(i:number)=>({id:fixtureId(15+i),origin:'custom' as const,kind:'spell' as const,subtype:'normal' as const,name:'Fixture template '+i,text:'Chỉ là dữ liệu kiểm thử tự tạo, không phải bài official.',template:{id:(['draw-two','damage-800','gain-1000'] as const)[i%3]!,revision:1 as const}});
 return{title:'Fixture template v2 Việt 雪',cards:allSpells?Array.from({length:14},(_,i)=>spell(i)):[...normal,...Array.from({length:3},(_,i)=>spell(i))],assets:[]};
}
export async function templateFixture(allSpells=false){const store=createCustomTemplateProjectStore(undefined,'70000000-0000-4000-8000-000000000001'),saved=await store.replace(0,templateInput(allSpells));if(!saved.ok)throw Error(saved.message);const project=saved.project,pool=createCustomTemplatePool(project),ids=project.cards.map(c=>c.id),deck=[...ids,...ids,...ids].slice(0,40);return{store,project,pool,deck};}
