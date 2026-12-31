// Chép giao diện ở ../frontend vào www/app và nạp Cordova + API key cho màn bản đồ.
import { cpSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const path = (relative) => fileURLToPath(new URL(relative, import.meta.url));
const screen = path('./www/app/screens/M01a.html');
const marker = '<script src="../positioning.js"></script>';
const native = '<script src="../../cordova.js"></script>\n<script src="../../js/api-keys.js"></script>\n';

rmSync(path('./www/app'), { recursive: true, force: true });
cpSync(path('../frontend'), path('./www/app'), { recursive: true });

const html = readFileSync(screen, 'utf8');
if (!html.includes(marker)) throw new Error('M01a.html không còn nạp positioning.js');
writeFileSync(screen, html.replace(marker, native + marker));
