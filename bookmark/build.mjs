import { build } from 'esbuild'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'

const root = fileURLToPath(new URL('../', import.meta.url))
const dir = join(root, 'bookmark')
const [bundle, html, css, favicon, preview] = await Promise.all([
  build({
    entryPoints: [join(dir, 'play.mjs')],
    bundle: true,
    format: 'iife',
    minify: true,
    write: false,
    target: 'es2020',
    legalComments: 'none'
  }),
  readFile(join(dir, 'install.html'), 'utf8'),
  readFile(join(dir, 'install.css'), 'utf8'),
  readFile(join(dir, 'favicon.svg')),
  build({
    entryPoints: [join(dir, 'preview.mjs')],
    bundle: true,
    format: 'iife',
    minify: true,
    write: false,
    legalComments: 'none'
  })
])
// Encode #, %, quotes, spaces and non-ASCII before putting the URL in HTML.
// A void result keeps the host document intact.
const url =
  'javascript:' +
  encodeURIComponent('void ' + bundle.outputFiles[0].text.trim()).replaceAll("'", '%27')
const bookmarks = `<!DOCTYPE NETSCAPE-Bookmark-file-1>
<META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8">
<TITLE>Page Battle</TITLE>
<H1>Bookmarks</H1>
<DL><p>
    <DT><H3 PERSONAL_TOOLBAR_FOLDER="true">Bookmarks bar</H3>
    <DL><p>
        <DT><A HREF="${url}">Page Battle</A>
    </DL><p>
</DL><p>
`
const installer = html
  .replaceAll('BOOKMARK_URL', () => url)
  .replace('/* INSTALL_STYLES */', () => css)
  .replace('/* PREVIEW */', () => preview.outputFiles[0].text)
  .replace('BOOKMARK_FILE', () => Buffer.from(bookmarks).toString('base64'))
if (!installer.includes(url) || !installer.includes(css))
  throw new Error('Missing bookmark or stylesheet')
for (const [folder, name] of [
  ['docs', 'index.html'],
  ['dist', 'Page Battle.html']
]) {
  const dest = join(root, folder)
  await mkdir(dest, { recursive: true })
  // GitHub Pages serves the icon under /page-battle/. The offline file travels alone.
  const online = folder === 'docs'
  const page = online
    ? installer
    : installer.replace('./favicon.svg', 'data:image/svg+xml;base64,' + favicon.toString('base64'))
  if (online) await writeFile(join(dest, 'favicon.svg'), favicon)
  await Promise.all([
    writeFile(join(dest, name), page),
    writeFile(join(dest, 'Page Battle Bookmarks.html'), bookmarks)
  ])
}
console.log(
  'Page Battle · ' + url.length + ' bytes · dist/Page Battle.html + dist/Page Battle Bookmarks.html'
)
