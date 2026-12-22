// Public surface of the exercise VM. Student modules cannot load Node packages.
export const projectTypes = `
interface ApiResponse {status():number;ok():boolean;json():Promise<any>}
interface Client {
  get(url:string):Promise<ApiResponse>
  post(url:string,o:{data:unknown}):Promise<ApiResponse>
  patch(url:string,o:{data:unknown}):Promise<ApiResponse>
  delete(url:string):Promise<ApiResponse>
}
interface Route {fetch():Promise<ApiResponse>;fulfill(o:{response?:ApiResponse,status?:number,json:unknown}):Promise<void>;abort():Promise<void>;continue():Promise<void>}
interface BrowserPage extends Find {
  keyboard:Keyboard
  context():{storageState():Promise<{cookies:unknown[],origins:{origin:string,localStorage:{name:string,value:string}[]}[]}>}
  waitForEvent(event:'download'):Promise<{suggestedFilename():string}>
  goto(url:string):Promise<void>
  waitForURL(url:string):Promise<void>
  waitForLoadState(state?:"load"|"domcontentloaded"):Promise<void>
  reload():Promise<void>
  route(pattern:string,handler:(r:Route)=>Promise<void>):Promise<void>
  unroute(pattern:string):Promise<void>
  waitForResponse(pattern:string):Promise<ApiResponse>
  waitForRequest(pattern:string):Promise<{method():string;url():string}>
}
type Context={page:BrowserPage;request:Client}
type Fn<T>=(f:Context & T)=>Promise<void>
interface Runner<T={}> {
 (name:string,fn:Fn<T>):void
 beforeEach(fn:Fn<T>):void
 afterEach(fn:Fn<T>):void
 step<S>(label:string,fn:()=>Promise<S>):Promise<S>
 describe(name:string,fn:()=>void):void
 extend<U>(fixtures:{[K in keyof U]:(context:Context & T,use:(value:U[K])=>Promise<void>)=>Promise<void>}):Runner<T & U>
}
interface PlainMatchers {toBe(expected:unknown):void;toEqual(expected:unknown):void;toContain(expected:unknown):void;toHaveLength(n:number):void;toMatchObject(o:object):void}
interface Matchers extends PlainMatchers {not:PlainMatchers}
type Waiting<T>={[K in keyof T]:T[K] extends (...a:infer A)=>void?(...a:A)=>Promise<void>:never}
interface Retry {timeout?:number;intervals?:number[]}
interface Assertions {
 (l:BrowserPage):{toHaveURL(url:string):Promise<void>;toHaveTitle(title:string):Promise<void>} & Matchers
 (l:Loc):Checks & Matchers
 (fn:()=>unknown):{toPass(options?:Retry):Promise<void>} & Matchers
 (x:unknown):Matchers
 soft:Assertions
 poll(read:()=>unknown,options?:Retry & {message?:string}):Waiting<PlainMatchers> & {not:Waiting<PlainMatchers>}
}
declare module '@playwright/test' {
 export function defineConfig(options:{
   testDir?:string; timeout?:number; retries?:number; reporter?:string; workers?:number;
   expect?:{timeout:number};
   projects?:{name:string;use:{browserName:'chromium'|'firefox'|'webkit'}}[];
   use?:{baseURL?:string; trace?:'on'|'off'|'on-first-retry'|'retain-on-failure'; screenshot?:'off'|'on'|'only-on-failure'; video?:'retain-on-failure'|'on'|'off'}
 }):unknown
 export type Page=BrowserPage
 export type Locator=Loc
 export type APIRequestContext=Client
 export const test:Runner
 export const expect:Assertions
}`
export const projectRuntime = `
const before=[],after=[],specs=[]
let group=""
const makeTest=(fixtures={})=>{
 const test=(name,fn)=>specs.push({name:group+name,fn,fixtures})
 test.extend=extra=>makeTest({...fixtures,...extra})
 test.describe=(name,define)=>{const prior=group;group+=name+" · ";try{define()}finally{group=prior}}
test.beforeEach=fn=>before.push(fn)
test.afterEach=fn=>after.push(fn)
test.step=async(name,fn)=>{console.log(name);return await fn()}
return test
}
const test=makeTest()
const request={}
const response=r=>({status:()=>r.status,ok:()=>r.status>=200&&r.status<300,json:async()=>r.body})
const command=async(kind,method,args=[])=>JSON.parse(await __run(JSON.stringify([kind,method,args,false,phase])))
for(const method of ["get","post","patch","delete"])request[method]=async(url,options)=>response(await command("api",method,[url,options?.data]))
for(const method of ["goto","waitForURL","waitForLoadState"])page[method]=async(...args)=>{await command("page",method,args)}
page.context=()=>({storageState:()=>command('page','storageState')})
page.waitForEvent=event=>{
  const start=command('page','waitForEvent',[event])
  return {then(resolve,reject){return start.then(i=>command('page','download',[i])).then(name=>({suggestedFilename:()=>name})).then(resolve,reject)}}
}
page.reload=async()=>{await command("page","reload")}
const waits=[]
globalThis.__receive=(i,data)=>waits[i](response(data))
page.route=async(pattern,handler)=>{
  let action
  const idx=waits.length
  const job=handler({fetch:()=>new Promise(resolve=>{action=["fetch",idx];waits.push(resolve)}),fulfill:async opt=>{if(waits[idx])__patch(JSON.stringify([idx,opt.json,opt.status]));else action=["fulfill",opt]},continue:async()=>{action=["continue"]},abort:async()=>{action=["abort"]}})
  if(!waits[idx])await job
  else job.catch(e=>__patch(JSON.stringify([idx,null,null,String(e)])))
  if(!action)throw Error("Обери fulfill, abort або continue.")
  await command("page","route",[pattern,...action])
}
page.unroute=async pattern=>{await command("page","unroute",[pattern])}
for(const method of ["waitForResponse","waitForRequest"])page[method]=pattern=>{
 const id=command("page",method,[pattern])
 return {then(resolve,reject){return id.then(i=>command("page","event",[i])).then(r=>method==="waitForResponse"?response(r):{method:()=>r.method,url:()=>r.url}).then(resolve,reject)}}
}
${moduleLoader('if(name==="@playwright/test")return {test,expect}')}
async function start(){
 require("./test.spec")
 if(!specs.length)throw Error("Додай хоча б один test у test.spec.ts")
 for(const {name,fn,fixtures} of specs){
   const ctx={page,request}
   console.log(name)
   const setup=Object.entries(fixtures)
   async function stage(index){
    if(index<setup.length){
      const [key,provide]=setup[index]
      let used=false
      phase="fixture"
      await provide(ctx,async value=>{
        if(used)throw Error("Повторний use")
        used=true
        ctx[key]=value
        try{await stage(index+1)}finally{phase="teardown"}
      })
      if(!used)throw Error("Пропущено await use для "+key)
      return
    }
   try{
     phase="beforeEach"
     for(const hook of before)await hook(ctx)
     phase="test"
     await fn(ctx)
   }finally{
     phase="afterEach"
     for(const hook of after)await hook(ctx)
   }
   }
   await stage(0)
 }
 if(softErrors.length)throw Error(softErrors.join(" | "))
}
`

export function moduleLoader(binding = '') {
  return `const modules=Object.create(null),cache=Object.create(null)
function require(name){
 ${binding}
 if(!modules[name])throw Error("Немає модуля "+name)
 if(!cache[name]){const exports=cache[name]={};modules[name](exports,require)}
 return cache[name]
}
`
}
