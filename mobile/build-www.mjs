// Chép giao diện ở ../frontend vào www/app và nạp Cordova + API key cho các màn cần tự định vị.
import { cpSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const path = (relative) => fileURLToPath(new URL(relative, import.meta.url));
const screens = path('./www/app/screens/');
const marker = '<script src="../locator.js"></script>';
const native = '<script src="../../cordova.js"></script>\n<script src="../../js/api-keys.js"></script>\n';

rmSync(path('./www/app'), { recursive: true, force: true });
cpSync(path('../frontend'), path('./www/app'), { recursive: true });

let count = 0;
for (const name of readdirSync(screens).filter((file) => file.endsWith('.html'))) {
  const html = readFileSync(screens + name, 'utf8');
  if (!html.includes(marker)) continue;
  writeFileSync(screens + name, html.replace(marker, native + marker));
  count += 1;
}
if (!count) throw new Error('Không còn màn nào nạp locator.js');
