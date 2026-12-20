import ts from 'typescript'
import {getQuickJS} from 'quickjs-emscripten'
import {parentPort} from 'node:worker_threads'
import {readFileSync,readdirSync} from 'node:fs'
import {createRequire} from 'node:module'
import {dirname,join} from 'node:path'
import {isDeepStrictEqual} from 'node:util'
const lib=dirname(createRequire(import.meta.url).resolve('typescript'))
const files=new Map()
for(const f of readdirSync(lib))if(/^lib\.es.*\.d\.ts$/.test(f))files.set('/'+f,ts.ScriptSnapshot.fromString(readFileSync(join(lib,f),'utf8')))
let version=0
const service=ts.createLanguageService({
 getScriptFileNames:()=>['/lesson.ts','/api.d.ts','/lib.es2022.d.ts'],
 getScriptVersion:f=>f.startsWith('/lib.')?'0':String(version),
 getScriptSnapshot:f=>files.get(f),getCurrentDirectory:()=>'/',
 getCompilationSettings:()=>({target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,strict:true,skipLibCheck:true,noResolve:true,types:[],moduleDetection:ts.ModuleDetectionKind.Force}),
 getDefaultLibFileName:()=>'/lib.es2022.d.ts',fileExists:f=>files.has(f),readFile:f=>files.get(f)?.getText(0,files.get(f).getLength()),readDirectory:()=>[]
})
const declarations=`
interface Find {
 getByRole(role:string, options?:{name?:string,exact?:boolean}):Loc
 getByText(text:string, options?:{exact?:boolean}):Loc
 getByLabel(text:string, options?:{exact?:boolean}):Loc
 getByPlaceholder(text:string):Loc
 getByTitle(text:string):Loc
 getByAltText(text:string):Loc
 getByTestId(id:string):Loc
 locator(css:string):Loc
}
interface Loc extends Find {
 first():Loc; last():Loc; nth(index:number):Loc; filter(o:{hasText?:string,hasNotText?:string,visible?:boolean}):Loc
 click():Promise<void>;dblclick():Promise<void>;fill(text:string):Promise<void>;clear():Promise<void>
 press(key:string):Promise<void>;focus():Promise<void>;hover():Promise<void>;selectOption(value:string):Promise<string[]>
 check():Promise<void>;uncheck():Promise<void>;isChecked():Promise<boolean>;isVisible():Promise<boolean>
 count():Promise<number>;innerText():Promise<string>;inputValue():Promise<string>;getAttribute(key:string):Promise<string|null>
 allTextContents():Promise<string[]>
}
interface Checks {
 not:Checks;toHaveCount(n:number):Promise<void>;toHaveText(text:string):Promise<void>;toContainText(text:string):Promise<void>
 toHaveValue(s:string):Promise<void>;toHaveAttribute(name:string,value:string):Promise<void>
 toBeVisible():Promise<void>;toBeHidden():Promise<void>;toBeEnabled():Promise<void>;toBeDisabled():Promise<void>
 toBeChecked():Promise<void>;toBeFocused():Promise<void>
}
declare const page:Find
declare function expect(l:Loc):Checks
`
function compile(code,pw){
  version++
  files.set('/api.d.ts',ts.ScriptSnapshot.fromString('declare const console:{log(...args:unknown[]):void};'+(pw?declarations:'')))
  files.set('/lesson.ts',ts.ScriptSnapshot.fromString(code))
  const diag=[...service.getSyntacticDiagnostics('/lesson.ts'),...service.getSemanticDiagnostics('/lesson.ts')]
  if(diag.length){
    const d=diag[0],p=d.file.getLineAndCharacterOfPosition(d.start)
    const coach={2322:'Значення не відповідає оголошеному типу. Перевір лапки й тип після двокрапки.',2304:'Такого імені немає. Перевір регістр, оголошення й область видимості.',2339:'Перевір назву властивості та тип значення ліворуч від крапки.',2355:'Функція має повернути результат. Додай return перед обчисленим виразом.',2366:'Перевір, чи всі шляхи функції повертають значення.',2345:'Тип аргументу не підходить до параметра. Перевір порядок і типи.',2554:'Перевір кількість аргументів у дужках.',2588:'Значення const не можна перепризначити. Для змінної, яка змінюється, використай let.',1005:'Перевір дужки, лапки й розділові знаки.',1109:'На цьому місці потрібне значення або вираз.',7006:'Вкажи тип параметра після двокрапки.',1064:'Асинхронна функція має повертати Promise<T>.'}
    throw Error('Рядок '+(p.line+1)+', позиція '+(p.character+1)+' · TS'+d.code+'\n'+(coach[d.code]||'Перевір цей рядок і попередній. У довіднику є розбір помилок.')+'\n'+ts.flattenDiagnosticMessageText(d.messageText,'\n'))
  }
  return service.getEmitOutput('/lesson.ts').outputFiles[0].text.replace(/export \{\};\s*$/,'')
}
const json=v=>JSON.stringify(v)??'undefined'
let respond
const call=msg=>new Promise((resolve,reject)=>{
 respond=({error,result})=>error?reject(Error(error)):resolve(result)
 parentPort.postMessage({cmd:msg})
})
async function execute({code,task,check,selectors,actions,checks}){
 const js=compile(code,task.site)
 const Quick=await getQuickJS(),vm=Quick.newContext()
 const logs=[],results=[],queue=[]
 const start=Date.now(), deadline=start+(task.site?18000:1600)
 vm.runtime.setMemoryLimit(24*1024*1024)
 vm.runtime.setMaxStackSize(512*1024)
 vm.runtime.setInterruptHandler(()=>Date.now()>deadline)
 const expose=(name,fn)=>vm.newFunction(name,fn).consume(h=>vm.setProp(vm.global,name,h))
 let finished=false, failure='',steps=0
 expose('__print',s=>{if(logs.length<50)logs.push(vm.getString(s).slice(0,1500))})
 expose('__answer',s=>{results.push(vm.getString(s).slice(0,5000))})
 expose('__finish',s=>{finished=true;failure=vm.getString(s).slice(0,1800)})
 if(task.site)expose('__run',s=>{
   const promise=vm.newPromise()
   queue.push([promise,vm.getString(s)])
   return promise.handle
 })
 const bootstrap=`
 const console={log(...args){__print(args.map(a=>typeof a==="string"?a:JSON.stringify(a)??"undefined").join(" "))}};
 function locator(path){
   const l={path};
   for(const k of ${json(selectors)}) l[k]=(...a)=>locator([...path,[k,a]]);
   for(const k of ${json(actions)}) l[k]=async(...a)=>JSON.parse(await __run(JSON.stringify([path,k,a,false])));
   return l;
 }
 const page=locator([]);
 function expect(l){
   const obj={not:{}};
   for(const k of ${json(checks)})for(const neg of [false,true])
     (neg?obj.not:obj)[k]=async(...a)=>{await __run(JSON.stringify([l.path,k,a,neg]))};
   return obj;
 }`
 const tests=task.tests?.slice(0,check?undefined:1)||[]
 const program=bootstrap+'\n(async()=>{\n'+js+'\n'+tests.map(([expr])=>'__answer(JSON.stringify(await ('+expr+')) ?? "undefined");').join('\n')+'\n})().then(()=>__finish(""),e=>__finish(String(e)))'
 try{
   vm.unwrapResult(vm.evalCode(program)).dispose()
   while(!finished||queue.length){
     vm.unwrapResult(vm.runtime.executePendingJobs())
     if(queue.length){
       const [p,request]=queue.shift()
       try{
         if(finished)throw Error('Додай await перед кожною дією та перевіркою.')
         if(++steps>45||Date.now()>deadline||request.length>8000)throw Error('Перевищено ліміт дій для однієї вправи.')
         const result=await call(JSON.parse(request))
         vm.newString(json(result??null)).consume(h=>p.resolve(h))
       }finally{p.dispose()}
     } else if(!finished)throw Error('Promise не завершився. Перевір виклики async і await.')
   }
   if(failure)throw Error(failure)
   const rows=tests.map(([expr,want],i)=>{
     let ok=false
     try{ok=isDeepStrictEqual(JSON.parse(results[i]),want)}catch{}
     return {label:expr,want:json(want),got:results[i]??'undefined',ok}
   })
   return {logs,rows}
 }catch(e){
   return {logs,error:/interrupt/i.test(e.message)?'Час вичерпано. Перевір умову виходу з циклу.':e.message}
 }finally{ for(const [p] of queue)p.dispose();vm.dispose() }
}
parentPort.on('message',async msg=>{
 if(msg.reply){respond(msg);return}
 try{ parentPort.postMessage({done:await execute(msg)}) }
 catch(e){parentPort.postMessage({done:{error:e.message}})}
})
