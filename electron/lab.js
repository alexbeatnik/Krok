import {WebContentsView, session} from 'electron'
import {chromium} from 'playwright-core'
import {expect} from 'playwright/test'
import {sites} from './sites.js'

// Connect only the exercise view to Playwright. No debugging port in the installed app.
async function connect(wc) {
  const debug = wc.debugger
  debug.attach('1.3')
  const {targetInfo} = await debug.sendCommand('Target.getTargetInfo')
  const sid='krok-view'
  const transport={
    async send({id,method,params,sessionId}){
      await Promise.resolve()
      try{
        let result
        if (!sessionId && method==='Target.setAutoAttach') {
          transport.onmessage({method:'Target.attachedToTarget',params:{
            sessionId:sid,waitingForDebugger:false,targetInfo:{...targetInfo,type:'page',browserContextId:'lab'}
          }})
          result={}
        } else {
          result=await debug.sendCommand(method,params,sessionId===sid?undefined:sessionId)
        }
        transport.onmessage?.({id,sessionId,result})
      } catch(e) {transport.onmessage?.({id,sessionId,error:{message:e.message,code:-32000}})}
    },
    close(){ if(!wc.isDestroyed() && debug.isAttached())debug.detach() }
  }
  debug.on('message',(_e,method,params,sessionId)=>transport.onmessage?.({method,params,sessionId:sessionId||sid}))
  debug.once('detach',()=>transport.onclose?.())
  const browser=await chromium.connectOverCDP(transport,{noDefaults:true,timeout:5000})
  const page=browser.contexts()[0].pages()[0]
  if(!page) throw Error('Не вдалося приєднати вікно до Playwright.')
  page.setDefaultTimeout(2200)
  return page
}
export const selectors=['getByRole','getByText','getByLabel','getByPlaceholder','getByTestId','getByTitle','getByAltText','locator','first','last','nth','filter']
export const actions=['click','fill','check','uncheck','selectOption','press','hover','focus','clear','dblclick','count','innerText','inputValue','isVisible','isChecked','getAttribute','allTextContents']
export const checks=['toBeVisible','toBeHidden','toBeEnabled','toBeDisabled','toBeChecked','toBeFocused','toHaveText','toContainText','toHaveValue','toHaveCount','toHaveAttribute']
const delay=ms=>new Promise(r=>setTimeout(r,ms))
export class Lab {
  constructor(win) {
    this.win=win
    const ses=session.fromPartition('krok-lab')
    ses.setPermissionRequestHandler((_w,_p,done)=>done(false))
    ses.webRequest.onBeforeRequest({urls:['<all_urls>']},(d,cb)=>cb({cancel:!d.url.startsWith('data:') && d.url!=='about:blank'}))
    this.view=new WebContentsView({webPreferences:{session:ses,sandbox:true,contextIsolation:true,nodeIntegration:false,backgroundThrottling:false}})
    const wc=this.view.webContents
    wc.setWindowOpenHandler(()=>({action:'deny'}))
    wc.on('will-navigate',e=>e.preventDefault())
    this.view.setVisible(false)
    win.contentView.addChildView(this.view)
    this.ready=wc.loadURL('about:blank').then(()=>connect(wc)).then(p=>this.page=p)
    this.ready.catch(e=>console.error(e))
    win.on('closed',()=>{if(!wc.isDestroyed())wc.close()})
  }
  bounds(rect){
    if(!rect){this.view.setVisible(false);return}
    const z=this.win.webContents.getZoomFactor()
    const b=Object.fromEntries(['x','y','width','height'].map(k=>[k,Math.round(rect[k]*z)]))
    this.view.setBounds(b)
    this.view.setVisible(true)
  }
  async reset(site) {
    await this.ready
    if(!Object.hasOwn(sites,site))throw Error('Невідомий сайт')
    await this.view.webContents.loadURL('data:text/html;charset=utf-8,'+encodeURIComponent(sites[site]))
    await this.page.locator('main').waitFor()
    this.trace=[]
  }
  async command([path,method,args,neg],speed) {
    if(!Array.isArray(path)||!path.length||path.length>15||!Array.isArray(args))throw Error('Перевір локатор.')
    let l=this.page
    for(const [key,a] of path){
      if(!selectors.includes(key)||!Array.isArray(a)||typeof l[key]!=='function')throw Error('Перевір назву локатора.')
      if(key==='locator' && (typeof a[0]!=='string' || !/^[.#\w\-\[\] ="':>]+$/.test(a[0])))throw Error('Використай простий CSS-селектор або getByRole.')
      l=l[key](...a)
    }
    if(!actions.includes(method)&&!checks.includes(method))throw Error('Цей метод недоступний у тренажері.')
    if(args.some(v=>typeof v!=='string'&&typeof v!=='number'))throw Error('Перевір аргументи методу.')
    const label=path.map(([k,a])=>k+'('+a.map(x=>JSON.stringify(x)).join(', ')+')').join('.')+' → '+(neg?'not.':'')+method
    this.win.webContents.send('step',label)
    if(speed){
      await l.evaluateAll(els=>els.forEach(el=>{el.animate([{outline:'3px solid #ff9845',outlineOffset:'3px'},{outline:'3px solid #ff984500',outlineOffset:'6px'}],{duration:800})}))
      await delay(speed)
    }
    let result
    if(checks.includes(method)){
      const assertion=expect(l,{timeout:2000})
      await (neg?assertion.not:assertion)[method](...args)
    }else result=await l[method](...args)
    const ids=await l.evaluateAll(els=>els.map(el=>el.id))
    this.trace.push({method,ids,args,neg,result,label})
    return result
  }
}
