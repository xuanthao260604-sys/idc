import {prepareDesktopKit} from './windows-desktop-kit.js';
const args=process.argv.slice(2);if(args.length&&!(args.length===2&&args[0]==='--port-base'))throw Error('Dùng: npm run desktop:prepare -- --port-base 5300');
const result=await prepareDesktopKit(args.length?{portBase:Number(args[1])}:{});
console.log(`Đã chuẩn bị: ${result.directory}\nMở desktop.code-workspace trong VS Code, chạy task W1: beta/editor/custom/templates.\nKết quả thủ công: observations.json (tất cả chưa chạy).\nPlatform chuẩn bị: ${result.manifest.runtime.platform}; chưa xác minh Windows 11 desktop.`);
