import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { build } from 'vite'

// A single local file for exploring the city and its landmark collections
// without starting a server. Pages still uses the normal multi-chunk build.
const bundle=await build({
  configFile:false,
  publicDir:false,
  logLevel:'error',
  base:'./',
  define:{'import.meta.env.PROD':'false'},
  build:{
    write:false,
    assetsInlineLimit:1_000_000,
    cssCodeSplit:false,
    modulePreload:false,
    rolldownOptions:{input:'src/main.ts',output:{codeSplitting:false}},
  },
})
const chunks=bundle.output.filter(part=>part.type==='chunk')
assert.equal(chunks.length,1)
const styles=bundle.output.find(part=>part.fileName.endsWith('.css')).source
assert(styles.includes('data:font/woff2'))
const icon='data:image/svg+xml;base64,'+(await readFile('public/mark.svg')).toString('base64')
const code=chunks[0].code.replaceAll('./mark.svg',icon).replace(/<\/script/gi,'<\\/script')
const page=(await readFile('index.html','utf8'))
  .replace(/^<meta (property="og:|name="twitter:).*$/gm,'')
  .replaceAll('./mark.svg',icon)
  .replace('</head>',()=>'<style>'+styles+'</style></head>')
  .replace('<script type="module" src="/src/main.ts"></script>',()=>'<script type="module">'+code+'</script>')
assert(!page.includes('__OG_IMAGE__')&&page.includes('Eiffel Tower'))
assert(!/\p{Script=Han}/u.test(page))
await mkdir('output',{recursive:true})
await writeFile('output/RepoCity.html',page)
console.log('Wrote output/RepoCity.html ('+Buffer.byteLength(page)+' bytes)')
