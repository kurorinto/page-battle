import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'

const root = fileURLToPath(new URL('../', import.meta.url))
const sources = [
  'index.html',
  'style.css',
  'ship.mjs',
  'art.mjs',
  'game.mjs',
  'view.mjs',
  'main.mjs'
]
const [html, css, ...modules] = await Promise.all(
  sources.map((name) => readFile(join(root, 'web', name), 'utf8'))
)
// All game modules use local, named imports. Inline in dependency order for file://.
const js = modules.join('\n').replace(/^import\s*\{[^}]+\}\s*from\s*['"]\.\/.*?['"];?\s*$/gm, '')
const output = html
  .replace('<link rel="stylesheet" href="style.css" />', () => '<style>\n' + css + '</style>')
  .replace(
    '<script type="module" src="main.mjs"></script>',
    () => '<script type="module">\n' + js + '</script>'
  )
if (
  output.includes('href="style.css"') ||
  output.includes('src="main.mjs"') ||
  /^import\s/m.test(js)
) {
  throw new Error('Expected a self-contained HTML file')
}
const dest = join(root, 'dist', 'arcade')
await mkdir(dest, { recursive: true })
await writeFile(join(dest, 'index.html'), output)
