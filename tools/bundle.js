import {build} from 'esbuild'
import {mkdirSync,copyFileSync} from 'node:fs'
mkdirSync('app/fonts',{recursive:true})
for(const font of ['onest','unbounded','jetbrains-mono']){
 const p='node_modules/@fontsource-variable/'+font+'/'
 for(const range of ['latin','cyrillic'])copyFileSync(p+'files/'+font+'-'+range+'-wght-normal.woff2','app/fonts/'+font+'-'+range+'.woff2')
 copyFileSync(p+'LICENSE','app/fonts/'+font+'.txt')
}
await build({entryPoints:['src/ui.js'],bundle:true,minify:true,outfile:'app/ui.js',target:'chrome130',legalComments:'eof'})
