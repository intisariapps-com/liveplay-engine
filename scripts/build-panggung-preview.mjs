import {build} from 'esbuild'
import {mkdir, writeFile} from 'node:fs/promises'

const outdir = 'recordings/panggung-tanya/stage-preview'
await mkdir(outdir, {recursive: true})
await build({
  entryPoints: {'panggung-preview': 'apps/renderer-panggung-tanya/preview.ts'},
  bundle: true,
  minify: true,
  outdir,
  target: 'es2022',
  define: {'process.env.NODE_ENV': '"production"'}
})
await writeFile(`${outdir}/index.html`, `<!doctype html>
<html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Panggung Tanya · Latar Awal</title><link rel="stylesheet" href="./panggung-preview.css">
<script defer src="./panggung-preview.js"></script></head>
<body><main id="root"><div class="title">PANGGUNG TANYA</div><div class="subtitle">Ruang tanya sedang bersiap</div>
<div class="question">Pertanyaan terpilih akan tampil di sini.</div><div class="footer">Cerita baru akan dimulai sebentar lagi.</div></main></body></html>`)
console.log(`Pratinjau latar: ${outdir}/index.html`)
