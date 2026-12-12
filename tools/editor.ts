import {resolve,join} from 'node:path';
import {projectRoot} from './project-root.js';
import {createCustomEditorServer} from './custom-card-editor.js';
const port=Number(process.env.YGO_EDITOR_PORT??3001);if(!Number.isInteger(port)||port<1||port>65535)throw Error('YGO_EDITOR_PORT phải từ 1 đến 65535.');
const server=await createCustomEditorServer(process.env.YGO_EDITOR_DIR?resolve(process.env.YGO_EDITOR_DIR):join(projectRoot,'.ygo-local','editor'));
server.on('error',e=>{console.error('Không mở được editor: '+e.message);process.exitCode=1;});server.listen(port,'127.0.0.1',()=>console.log(`Bộ tạo bài riêng: http://127.0.0.1:${port}\nBản nháp quái thường; chưa dùng trong trận đấu. Ctrl+C để dừng.`));
