import {join,resolve} from 'node:path';
import {projectRoot} from './project-root.js';
import {createCustomPlayServer} from './custom-play-server.js';
const port=Number(process.env.YGO_CUSTOM_PORT??3002);if(!Number.isInteger(port)||port<1||port>65535)throw Error('YGO_CUSTOM_PORT phải từ 1 đến 65535.');
const server=await createCustomPlayServer(process.env.YGO_EDITOR_DIR?resolve(process.env.YGO_EDITOR_DIR):join(projectRoot,'.ygo-local/editor'));
server.on('error',e=>{console.error('Không mở được custom: '+e.message);process.exitCode=1;});
server.listen(port,'127.0.0.1',()=>console.log(`YGO custom quái thường: http://127.0.0.1:${port}\nChọn project đã lưu từ editor; deck custom riêng, chưa có hiệu ứng custom.`));
