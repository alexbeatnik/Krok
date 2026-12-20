import {spawn} from 'node:child_process'
import {mkdtemp,rm,writeFile,mkdir} from 'node:fs/promises'
import {tmpdir,homedir} from 'node:os'
import {existsSync} from 'node:fs'
import {join} from 'node:path'
import {once} from 'node:events'
import electron from 'electron'
import {tasks} from '../../electron/course/index.js'
const args=process.argv.slice(2),cwd=import.meta.dirname,profile=await mkdtemp(join(tmpdir(),'krok-test-'))
const port=Number(process.env.KROK_PORT||9437),url='http://127.0.0.1:'+port
const bin=join(homedir(),'.local/bin/manul')
const manul=process.env.MANUL||(existsSync(bin)?bin:'manul')
if(args.includes('--course')){
 await mkdir(join(cwd,'generated'),{recursive:true})
 for(const track of ['ts','pw']){
   const steps=[...tasks.values()].filter(t=>t.track===track).map((t,i)=>`STEP ${i+1}: ${t.title}
    NAVIGATE to krok://app/#/task/${t.id}
    WAIT FOR '${t.title}' to be visible
    CLICK the 'Розв’язок' button
    CLICK the 'Вставити в редактор' button
    CLICK the 'Перевірити' button
    WAIT FOR 'Усе правильно!' to be visible`)
   await writeFile(join(cwd,'generated',track+'.hunt'),'@title: '+track+' курс\n@context: Перевірка всіх прикладів у редакторі\n\n'+steps.join('\n\n')+'\n\nDONE.\n')
 }
}
const app=spawn(process.env.KROK_APP||electron,[process.env.KROK_APP?'--user-data-dir='+profile:'.', '--remote-debugging-port='+port],{env:{...process.env,KROK_MANUL:'yes',KROK_PROFILE:profile},stdio:'inherit'})
try{
 let ready=false
 for(let i=0;i<120;i++){
   try{const pages=await (await fetch(url+'/json/list')).json();if(pages.some(p=>p.url.startsWith('krok://'))){ready=true;break}}catch{}
   await new Promise(r=>setTimeout(r,100))
 }
 if(!ready)throw Error('Electron не відкрився')
 const targets=args.filter(a=>a!=='--course')
 if(!targets.some(a=>a.endsWith('.hunt')||a.endsWith('/')))targets.unshift(args.includes('--course')?'generated/':'tests/')
 const test=spawn(manul,['run',...targets,'--cdp',url,'--isolate=false','--timeout','10s'],{cwd,stdio:'inherit'})
 const [status]=await once(test,'exit')
 process.exitCode=status??1
}finally{
 if(app.exitCode===null){app.kill('SIGTERM');await once(app,'exit')}
 await rm(profile,{recursive:true,force:true})
}
