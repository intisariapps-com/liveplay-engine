import {build} from 'esbuild'
import {writeFile} from 'node:fs/promises'
await build({
  entryPoints:{dashboard:'apps/dashboard/index.tsx',game:'apps/renderer/index.ts'},
  bundle:true, minify:true, outdir:'dist', target:'es2022', jsx:'automatic',
  define:{'process.env.NODE_ENV':'"production"'}
})
for(const page of ['dashboard','game']){
  await writeFile('dist/'+page+'.html',`<!doctype html>
<html lang="id"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>LivePlay · ${page==='game'?'Warung Bakso Nusantara':'Dashboard'}</title>
<link rel="stylesheet" href="/${page}.css"><script defer src="/${page}.js"></script>
</head><body><div id="root"></div></body></html>`)
}
