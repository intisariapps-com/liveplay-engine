import {build} from 'esbuild'
import {copyFile,writeFile} from 'node:fs/promises'
await build({
  entryPoints:{
    dashboard:'apps/dashboard/index.tsx',
    game:'apps/renderer-warung-bakso/index.ts',
    'game-panjat-pinang':'apps/renderer-panjat-pinang/index.ts'
  },
  bundle:true, minify:true, outdir:'dist', target:'es2022', jsx:'automatic',
  define:{'process.env.NODE_ENV':'"production"'}
})
const pages = [
  {name:'dashboard', title:'Dashboard'},
  {name:'game', title:'Warung Bakso Nusantara'},
  {name:'game-panjat-pinang', title:'Panjat Pinang 3D'}
]
for(const {name, title} of pages){
  await writeFile('dist/'+name+'.html',`<!doctype html>
<html lang="id"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
${name==='dashboard'?'<link rel="icon" href="/favicon.ico">':''}
<title>LivePlay · ${title}</title>
<link rel="stylesheet" href="/${name}.css"><script defer src="/${name}.js"></script>
</head><body><div id="root"></div></body></html>`)
}
await copyFile('apps/dashboard/favicon.ico','dist/favicon.ico')
