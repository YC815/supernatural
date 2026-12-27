/**
 * 把 src/cli/main.ts 打包成 skill 內自帶的單檔 CLI：skill/supernatural/scripts/cast.mjs
 * 加 --install：再把 skill/supernatural 連結到 ~/.claude/skills/supernatural（已存在就不動）。
 */
import { build } from 'esbuild'
import { existsSync, lstatSync, readlinkSync, symlinkSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))

await build({
  entryPoints: [`${root}src/cli/main.ts`],
  outfile: `${root}skill/supernatural/scripts/cast.mjs`,
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node20',
  alias: { '@': `${root}src` },
  banner: {
    js: [
      '#!/usr/bin/env node',
      '// 由 scripts/build-skill.mjs 產生，勿手改。原始碼：src/cli/。',
      "import { createRequire as __cr } from 'node:module'; const require = __cr(import.meta.url);",
    ].join('\n'),
  },
  legalComments: 'none',
  logLevel: 'info',
})

if (process.argv.includes('--install')) {
  const src = `${root}skill/supernatural`
  const dest = join(homedir(), '.claude', 'skills', 'supernatural')
  if (!existsSync(dest) && !isSymlink(dest)) {
    symlinkSync(src, dest)
    console.log(`已連結 ${dest} → ${src}`)
  } else if (isSymlink(dest) && readlinkSync(dest) === src) {
    console.log(`已安裝：${dest}`)
  } else {
    console.error(`${dest} 已存在且不是指向本專案的連結，未覆蓋`)
    process.exitCode = 1
  }
}

function isSymlink(path) {
  try {
    return lstatSync(path).isSymbolicLink()
  } catch {
    return false
  }
}
