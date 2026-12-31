// Chép giao diện web ở ../app vào www/app. Chạy trước mỗi lần build (build.ps1 tự gọi).
import { cpSync, existsSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const path = (relative) => fileURLToPath(new URL(relative, import.meta.url));

rmSync(path('../www/app'), { recursive: true, force: true });
cpSync(path('../../app'), path('../www/app'), { recursive: true });
if (!existsSync(path('../www/js/api-keys.js'))) console.warn('Chưa có www/js/api-keys.js: app mở được nhưng không định vị được.');
