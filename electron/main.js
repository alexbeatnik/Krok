import {app,BrowserWindow,ipcMain,Menu,session,protocol} from 'electron'
import {join,extname} from 'node:path'
import {readFile} from 'node:fs/promises'
import {Worker} from 'node:worker_threads'
import {tasks} from './course/index.js'
import {Lab,selectors,actions,checks} from './lab.js'
const root=join(import.meta.dirname,'../app')
protocol.registerSchemesAsPrivileged([{scheme:'krok',privileges:{standard:true,secure:true,supportFetchAPI:true}}])
const testing=!app.isPackaged&&process.env.KROK_MANUL==='yes'
if(testing)app.setPath('userData',process.env.KROK_PROFILE)
let win,lab,worker,busy=false,pending=Promise.resolve()
const reset=site=>pending=pending.catch(()=>{}).then(()=>lab.reset(site))
const clean=s=>s.replace(/\x1b\[[0-9;]*m/g,'').slice(0,1800)
function checkPlan(plan,trace){
 let pos=0
 const rows=plan.map(step=>{
   const i=trace.findIndex((a,i)=>i>=pos&&a.method===step.method&&a.neg===step.neg&&JSON.stringify(a.args)===JSON.stringify(step.args)&&(step.id==='rows'||step.id==='buys'?a.ids.length>0&&a.ids.every(x=>x.startsWith(step.id==='rows'?'row':'buy')):a.ids.length===1&&a.ids[0]===step.id))
   if(i!==-1)pos=i+1
   return {label:step.explain,ok:i!==-1}
 })
 return rows
}
function run(task,code,check,speed){
 return new Promise(resolve=>{
   worker??=new Worker(join(import.meta.dirname,'runtime.js'))
   const w=worker
   const timer=setTimeout(()=>finish({error:'Виконання надто довге. Перевір цикли й очікування.'},true),task.site?23000:6000)
   const fail=e=>finish({error:e.message},true)
   function finish(r,kill=false){
     clearTimeout(timer)
     w.off('error',fail);w.off('message',onMessage)
     if(kill){w.terminate();worker=null}
     if(task.site){
       r.steps=lab.trace.map(x=>x.label)
       if(check)r.rows=checkPlan(task.plan,lab.trace)
     }
     r.ok=!!(check&&!r.error&&r.rows?.length&&r.rows.every(x=>x.ok))
     if(r.error)r.error=clean(r.error)
     resolve(r)
   }
   async function onMessage(msg){
     if(msg.done)return finish(msg.done)
     if(msg.cmd&&task.site){
       try{const result=await lab.command(msg.cmd,speed);w.postMessage({reply:true,result})}
       catch(e){w.postMessage({reply:true,error:clean(e.message)})}
     }
   }
   w.once('error',fail);w.on('message',onMessage)
   w.postMessage({task,code,check,selectors,actions,checks})
 })
}
function open(){
 win=new BrowserWindow({title:'Крок',width:1340,height:900,minWidth:990,minHeight:685,backgroundColor:'#f8f8f5',...(process.platform==='darwin'?{titleBarStyle:'hiddenInset',trafficLightPosition:{x:20,y:27}}:{}),webPreferences:{preload:join(import.meta.dirname,'preload.cjs'),sandbox:true,contextIsolation:true,nodeIntegration:false}})
 win.webContents.setWindowOpenHandler(()=>({action:'deny'}))
 win.webContents.on('will-navigate',e=>{if(!testing)e.preventDefault()})
 if(testing)win.webContents.on('console-message',(_e,d)=>{if(d.level==='error')console.error(d.message)})
 win.on('closed',()=>{worker?.terminate();worker=null;win=null;lab=null})
 win.loadURL('krok://app/')
}
app.whenReady().then(()=>{
 protocol.handle('krok',async req=>{
   const u=new URL(req.url),file=join(root,decodeURIComponent(u.pathname==='/'?'index.html':u.pathname))
   const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.woff2':'font/woff2','.json':'application/json','.svg':'image/svg+xml','.txt':'text/plain'}[extname(file)]
   if(mime&&file.startsWith(root+'/')&&u.host==='app')try{return new Response(await readFile(file),{headers:{'Content-Type':mime}})}catch{}
   return new Response('404',{status:404})
 })
 session.defaultSession.setPermissionRequestHandler((_w,_p,done)=>done(false))
 Menu.setApplicationMenu(Menu.buildFromTemplate([
  {label:'Крок',submenu:[{role:'about',label:'Про «Крок»'},{role:'hide',label:'Сховати'},{role:'quit',label:'Вийти'}]},
  {label:'Редагування',submenu:['undo','redo','cut','copy','paste','selectAll'].map(role=>({role}))},
  {label:'Вигляд',submenu:[{role:'togglefullscreen',label:'На весь екран'}]}
 ]))
 ipcMain.handle('lab',async(e,rect,id)=>{
   if(e.sender!==win.webContents)return
   if(!rect){lab?.bounds(null);return}
   lab??=new Lab(win)
   lab.bounds(rect)
   const site=tasks.get(id)?.site
   if(site&&!busy)await reset(site)
 })
 ipcMain.handle('run',async(e,id,code,check,speed)=>{
   const task=tasks.get(id)
   if(e.sender!==win.webContents||!task||busy||typeof code!=='string'||code.length>24000)return {error:'Перевір обсяг коду й дочекайся завершення запуску.'}
   busy=true
   try{
     if(task.site)await reset(task.site)
     return await run(task,code,!!check,testing?0:[0,350,750].includes(speed)?speed:350)
   }catch(e){return {error:clean(e.message)}}finally{busy=false}
 })
 open()
 app.on('activate',()=>{if(!win)open()})
})
app.on('window-all-closed',()=>{if(process.platform!=='darwin'||testing)app.quit()})
