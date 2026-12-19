import {execFileSync} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {release} from 'node:os';
import {projectRoot} from './project-root.js';
import {parseCustomProject} from './custom-card-project.js';
import {parseCustomTemplateProject} from './custom-template-project.js';
import {createCustomAssetStore} from './custom-card-assets.js';
import {createCustomNormalPool} from './custom-normal-pool.js';
import {createCustomTemplatePool} from './custom-template-pool.js';
import {createCustomNormalDeckStore} from './custom-normal-decks.js';
import {createCustomTemplateDeckStore} from './custom-template-decks.js';
export const desktopCases=[
 ['environment','Xác nhận Windows 11 desktop: winver, OS Caption/ProductType, người kiểm, browser/version.'],
 ['source-unicode','Chạy checkout thật từ đường dẫn nguồn có khoảng trắng/Unicode; ghi source commit và dirty flag.'],
 ['start','Mở bốn task; địa chỉ loopback đúng, không lỗi console. Cwd Unicode khác root vẫn đọc đủ frame/data.'],
 ['official-duel','Chọn A/B, giữ kín tay, thao tác chuột/bàn phím, chuyển lượt, Chain đã hỗ trợ và kết thúc trận.'],
 ['deck-save','Sửa/lưu deck A/B trong vùng thử, dừng/mở lại server và đọc lại đúng deck; không dùng deck cá nhân.'],
 ['editor','Tạo/sửa/nhân bản/xóa; Save, reload, import/export và cancel đúng; file PNG/JPEG/WebP thật qua dialog Windows.'],
 ['draft-recovery','Sửa sau lần Save mất phản hồi, Kiểm tra lưu giữ phần mới hơn; writer khác không ghi đè nháp.'],
 ['normal-custom','Mở fixture v1, kiểm ảnh, deck pin, tạo trận normal và quay lại lobby đúng snapshot.'],
 ['templates','Mở fixture v2, chuẩn bị deck, Set/kích hoạt rút 2/gây 800/hồi 1000 ở cả A/B; ghi delta đúng.'],
 ['parallel-apps','Mở normal/template cùng browser; đổi ghế ở app này giữ phiên app kia.'],
 ['display','Kiểm 100/125/150% DPI, cửa sổ rộng/hẹp, nội dung dài, focus, scroll, dialog, frame và mặt sau.'],
 ['shutdown','Ctrl+C trong terminal Windows; cổng được nhả; restart giữ project/deck đã Save, trận RAM tạo mới.'],
 ['port-conflict','Thử cổng đã chiếm: báo lỗi, không báo khởi động thành công và không dừng tiến trình khác.'],
 ['evidence','Lưu quan sát, lỗi và ảnh/video từng ca trong thư mục phiên; chưa kết luận nếu còn ca not-run/blocked.']
] as const;
type Source={commit:string;branch:string;dirty:boolean};
function sourceState(root:string):Source{const git=(args:string[])=>execFileSync('git',args,{cwd:root,encoding:'utf8',windowsHide:true,timeout:5000}).trim();return{commit:git(['rev-parse','HEAD']),branch:git(['branch','--show-current'])||'detached',dirty:!!git(['status','--porcelain'])};}
/** Trusted local preparation only. No server, browser, personal-data copy, or desktop pass marking. */
export async function prepareDesktopKit(options:{outputBase?:string;sessionId?:string;portBase?:number;source?:Source}={}){
 const port=options.portBase??5300,id=options.sessionId??new Date().toISOString().replace(/[:.]/g,'-')+'-'+randomUUID();
 if(!Number.isInteger(port)||port<1024||port>65532)throw Error('Port base phải là số nguyên 1024–65532.');
 if(!/^[A-Za-z0-9][A-Za-z0-9_-]{0,100}$/.test(id))throw Error('Session ID không hợp lệ.');
 const source=options.source??sourceState(projectRoot);if(!/^[a-f0-9]{40}$/.test(source.commit)||!source.branch)throw Error('Không xác định được source Git.');
 const base=resolve(options.outputBase??join(projectRoot,'artifacts','windows-desktop'));await mkdir(base,{recursive:true});const directory=join(base,id);await mkdir(directory); // EEXIST refuses overwrite, including prior evidence.
 const editor=join(directory,'data','editor'),official=join(directory,'data','official-decks'),cwd=join(directory,'Chạy thử Việt 雪');await mkdir(cwd);await mkdir(official,{recursive:true});
 const fixture=async(name:string)=>JSON.parse(await readFile(join(projectRoot,'tools','fixtures',name),'utf8'));
 const normal=await fixture('custom-normal-portable.json'),template=await fixture('custom-template-portable.json'),art=await fixture('custom-editor-portable.json'),assets=createCustomAssetStore(join(editor,'assets'));
 const image=await assets.ingest(Buffer.from(art.images[0].data,'base64'));
 const withArt=(p:any)=>({...p,title:'W1 fixture · '+p.title,assets:[image],cards:p.cards.map((c:any)=>({...c,artwork:{assetId:image.id,rights:'owned'}}))});
 const p1=parseCustomProject(JSON.stringify(withArt(normal.project))),p2=parseCustomTemplateProject(JSON.stringify(withArt(template.project)));
 const nPool=createCustomNormalPool(p1),tPool=createCustomTemplatePool(p2);
 for(const [kind,p]of [['projects',p1],['projects-v2',p2]] as const){const dir=join(editor,kind,p.projectId);await mkdir(dir,{recursive:true});await writeFile(join(dir,'custom-project.json'),JSON.stringify(p,null,2)+'\n',{flag:'wx'});}
 const ids=(file:any)=>({a:file.decks.a.map((p:any)=>p.id),b:file.decks.b.map((p:any)=>p.id)});
 const n=await createCustomNormalDeckStore(nPool,join(editor,'play-decks',p1.projectId,nPool.sha256)).save(0,ids(normal.deckFile));if(!n.ok)throw Error(n.message);
 const t=await createCustomTemplateDeckStore(tPool,join(editor,'play-decks-v2',p2.projectId,tPool.sha256)).save(0,ids(template.deckFile));if(!t.ok)throw Error(t.message);
 const apps=[['beta','beta.js','YGO_BETA_PORT'],['editor','editor.js','YGO_EDITOR_PORT'],['custom','custom-play.js','YGO_CUSTOM_PORT'],['templates','templates.js','YGO_TEMPLATE_PORT']] as const;
 const tasks=[{label:'W1: build',type:'process',command:process.execPath,args:[join(projectRoot,'node_modules','typescript','bin','tsc'),'-p',join(projectRoot,'tsconfig.build.json')],options:{cwd:projectRoot},problemMatcher:[]} as object,...apps.map(([name,script,variable],i)=>({label:'W1: '+name,type:'process',command:process.execPath,args:[join(projectRoot,'dist','tools',script)],dependsOn:'W1: build',options:{cwd,env:{YGO_BETA_DECK_DIR:official,YGO_EDITOR_DIR:editor,[variable]:String(port+i)}},problemMatcher:[],presentation:{reveal:'always',panel:'dedicated'},runOptions:{instanceLimit:1}}))];
 const manifest={schemaVersion:1,kind:'ygo-windows-desktop-session',preparedAt:new Date().toISOString(),source,runtime:{platform:process.platform,arch:process.arch,osRelease:release(),node:process.versions.node},windows11DesktopVerified:false,status:'not-run',tester:null,manualStartedAt:null,sourceRoot:projectRoot,sourcePathHasSpaces:/\s/u.test(projectRoot),sourcePathHasUnicode:/[^\x00-\x7f]/u.test(projectRoot),data:{editor,official},fixtures:{normal:{projectId:p1.projectId,poolSha256:nPool.sha256},template:{projectId:p2.projectId,poolSha256:tPool.sha256}},apps:apps.map(([name],i)=>({name,url:'http://127.0.0.1:'+(port+i)})),cases:desktopCases.map(([id,instruction])=>({id,instruction,status:'not-run',observations:'',evidence:[]}))};
 await writeFile(join(directory,'desktop.code-workspace'),JSON.stringify({folders:[{path:projectRoot}],tasks:{version:'2.0.0',tasks}},null,2)+'\n',{flag:'wx'});
 await writeFile(join(directory,'observations.json'),JSON.stringify(manifest,null,2)+'\n',{flag:'wx'});
 return{directory,manifest};
}
