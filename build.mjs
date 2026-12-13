import { readFileSync as read, writeFileSync as write, mkdirSync } from 'node:fs'
import { build } from 'esbuild'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const qa = process.argv.includes('--qa')
// Resolve every Three subpath from this application, even when the linked
// engine has its own development install. This keeps one TSL node registry.
const runtime = {
  name: 'runtime',
  setup(ctx) {
    ctx.onResolve({ filter: /^three(\/|$)/ }, ({ path }) => ({
      path: require.resolve(path === 'three' ? 'three/webgpu' : path),
    }))
  },
}
const js = await build({
  entryPoints: ['src/game.ts'],
  write: false,
  bundle: true,
  format: 'iife',
  charset: 'utf8',
  target: 'es2022',
  minify: true,
  plugins: [runtime],
  define: { __QA__: String(qa) },
})
const shell = read('src/index.html', 'utf8')
  .replace('@ads', () => 'data:image/png;base64,' + read('assets/ads.png').toString('base64'))
  .replace('@title', () => 'data:image/png;base64,' + read('assets/title.png').toString('base64'))
  .replace('@script', () => js.outputFiles[0].text.replace(/<\/script/gi, '<\\/script'))
  .replace(
    '</head>',
    () =>
      '<!--\n' +
      read('upstream/LICENSE', 'utf8') +
      '\n' +
      read('node_modules/three/LICENSE', 'utf8') +
      '\n-->\n</head>',
  )
mkdirSync('dist', { recursive: true })
write(qa ? 'qa.html' : 'dist/After Closing.html', shell)
console.log('Built offline game', Math.round(shell.length / 1024), 'KiB')
