import { rm, writeFile } from 'node:fs/promises'
import { build } from 'esbuild'

await build({
  entryPoints: ['server/index.ts'],
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node22',
  outfile: 'dist/server/index.js',
})

await writeFile('dist/server/package.json', '{"type":"module"}')
await rm('dist/server/index.mjs', { force: true })
