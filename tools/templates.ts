import { join, resolve } from 'node:path';
import { projectRoot } from './project-root.js';
import { createCustomTemplateBackend } from './custom-template-backend.js';
const port = Number(process.env.YGO_TEMPLATE_PORT ?? 3003);
if (!Number.isInteger(port) || port < 1 || port > 65535)
    throw Error('YGO_TEMPLATE_PORT phải từ 1 đến 65535.');
const server = await createCustomTemplateBackend(process.env.YGO_EDITOR_DIR ? resolve(process.env.YGO_EDITOR_DIR) : join(projectRoot, '.ygo-local/editor'), projectRoot, true);
server.on('error', e => { console.error(e.message); process.exitCode = 1; });
server.listen(port, '127.0.0.1', () => console.log(`Xưởng bài và ba mẫu Phép: http://127.0.0.1:${port}`));
