import sharp from 'sharp';
import {createHash,randomUUID} from 'node:crypto';
import {mkdir,readFile,open,link,rm} from 'node:fs/promises';
import {join} from 'node:path';
import type {CustomProject} from './custom-card-project.js';
export type CustomAsset=CustomProject['assets'][number];
export const IMAGE_LIMIT=8*1024*1024,PIXEL_LIMIT=16*1024*1024,TOTAL_IMAGE_LIMIT=24*1024*1024;
const sha=(b:Buffer)=>createHash('sha256').update(b).digest('hex');
const id=(s:string)=>`${s.slice(0,8)}-${s.slice(8,12)}-5${s.slice(13,16)}-8${s.slice(17,20)}-${s.slice(20,32)}`;
const inspect=async(bytes:Buffer)=>{if(!bytes.length||bytes.length>IMAGE_LIMIT)throw Error('Ảnh phải từ 1 byte đến 8 MiB.');const image=sharp(bytes,{limitInputPixels:PIXEL_LIMIT,failOn:'warning'}),m=await image.metadata();if(!['png','jpeg','webp'].includes(m.format??'')||(m.pages??1)>1||!m.width||!m.height||m.width>8192||m.height>8192)throw Error('Chỉ nhận PNG/JPEG/WebP tĩnh, tối đa 16 triệu pixel và cạnh 8192.');return{image,m};};
const metadata=(bytes:Buffer,width:number,height:number):CustomAsset=>{const digest=sha(bytes);return{id:id(digest),mime:'image/png',sha256:digest,bytes:bytes.length,width,height};};
/** Immutable content-addressed PNG cache. User filenames/paths are never used. */
export function createCustomAssetStore(directory:string){
 const file=(digest:string)=>{if(!/^[a-f0-9]{64}$/.test(digest))throw Error('Hash ảnh không hợp lệ.');return join(directory,digest+'.png');};
 let queue=Promise.resolve();
 const prepare=async(input:Buffer)=>{const{image}=await inspect(input);const{data,info}=await image.rotate().png({compressionLevel:9}).toBuffer({resolveWithObject:true});if(data.length>IMAGE_LIMIT)throw Error('PNG chuẩn hóa vượt 8 MiB.');return{bytes:data,asset:metadata(data,info.width,info.height)};};
 const validate=async(asset:CustomAsset,bytes:Buffer)=>{const{image,m}=await inspect(bytes);if(m.format!=='png'||JSON.stringify(metadata(bytes,m.width!,m.height!))!==JSON.stringify(asset))throw Error('Nội dung ảnh không khớp metadata/hash.');await image.raw().toBuffer();};
 const publish=(asset:CustomAsset,bytes:Buffer)=>{const owned=Buffer.from(bytes),meta=structuredClone(asset);const task=queue.then(async()=>{await validate(meta,owned);await mkdir(directory,{recursive:true});const target=file(meta.sha256),temp=target+'.tmp-'+randomUUID();let created=false;try{const h=await open(temp,'wx');created=true;try{await h.writeFile(owned);await h.sync();}finally{await h.close();}try{await link(temp,target);}catch(e){if((e as NodeJS.ErrnoException).code!=='EEXIST')throw e;const old=await readFile(target);if(!old.equals(owned))throw Error('Cache ảnh đã đổi; giữ file để kiểm tra.');}}finally{if(created)await rm(temp,{force:true});}return meta;});queue=task.then(()=>{},()=>{});return task;};
 const read=async(asset:CustomAsset)=>{const bytes=await readFile(file(asset.sha256));await validate(asset,bytes);return bytes;};
 return{prepare,validate,publish,read,async ingest(bytes:Buffer){const p=await prepare(Buffer.from(bytes));await publish(p.asset,p.bytes);return p.asset;},async byHash(digest:string){const bytes=await readFile(file(digest));const{m}=await inspect(bytes);const asset=metadata(bytes,m.width!,m.height!);if(asset.sha256!==digest)throw Error('Hash cache không khớp.');await validate(asset,bytes);return{asset,bytes};}};
}
