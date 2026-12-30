// Terminal mở ở "d:\" thay vì "D:\" làm vitest bị nạp hai lần và báo "no tests".
// Chạy vitest trong một tiến trình mới, với thư mục viết đúng một cách.
import { spawnSync } from 'node:child_process'
import { realpathSync } from 'node:fs'
import { join } from 'node:path'

const cwd = realpathSync.native('.').replace(/^[a-z]:/, (drive) => drive.toUpperCase())
const { status } = spawnSync(process.execPath, [join(cwd, 'node_modules/vitest/vitest.mjs'), ...process.argv.slice(2)], { cwd, stdio: 'inherit' })
process.exit(status ?? 1)
