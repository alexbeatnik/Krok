/**
 * @param {string[]} selectors
 * @param {string[]} actions
 * @param {string[]} checks
 * @returns {string} JavaScript evaluated inside the exercise VM.
 */
export function browserGlobals(selectors, actions, checks) {
  const json = JSON.stringify
  return `
 let phase='test';
 const console={log(...args){__print(args.map(a=>typeof a==="string"?a:JSON.stringify(a)??"undefined").join(" "))}};
 function locator(path){
   const l={path};
   for(const k of ${json(selectors)}) l[k]=(...a)=>locator([...path,[k,a]]);
   for(const k of ${json(actions)}) l[k]=async(...a)=>JSON.parse(await __run(JSON.stringify([path,k,a,false,phase])));
   return l;
 }
 const page=locator([]);
 page.keyboard={press:async key=>{await __run(JSON.stringify(["keyboard","press",[key],false,phase]))}};
 const softErrors=[]
 const methods=["toBe","toEqual","toContain","toMatchObject","toHaveLength"];
 // JSON turns undefined and NaN into null. Mark them, so they never equal a real null.
 function plain(_k,v){
   if(v===undefined&&Array.isArray(this))return {"⟨undefined⟩":true};
   return typeof v==="number"&&!Number.isFinite(v)?{"⟨number⟩":String(v)}:v;
 }
 const show=v=>v===undefined?"undefined":typeof v==="number"?String(v):JSON.stringify(v);
 function compare(kind,got,want,neg,soft,poll=false){
   if(!__compare(JSON.stringify([kind,got,want,phase,soft,neg,poll],plain),Object.is(got,want)))
     throw Error((neg?"Не очікується ":"Очікується ")+show(want)+", отримано "+show(got));
 }
 const pause=ms=>__run(JSON.stringify(["timer","wait",[ms],false,phase]));
 // Repeats the attempt until it passes. The last failure explains the timeout.
 async function retry(attempt,{timeout=5000,intervals=[100,250,500,1000]}={}){
   const end=Date.now()+Math.min(timeout||8000,8000);
   for(let i=0;;i++){
     const error=await attempt();
     if(!error)return;
     const wait=intervals[Math.min(i,intervals.length-1)]??1000;
     if(Date.now()+wait>end)throw Error("Умова не виконалася за відведений час. "+error.message);
     await pause(wait);
   }
 }
 const both=make=>({...make(false),not:make(true)});
 function expect(l,soft=false){
   if(l===page)return Object.fromEntries(["toHaveTitle","toHaveURL"].map(method=>[method,async value=>{await __run(JSON.stringify(["page",method,[value],false,phase]))}]))

   if(!Array.isArray(l?.path)){
      const value=both(neg=>Object.fromEntries(methods.map(k=>[k,v=>{try{compare(k,l,v,neg,soft)}catch(e){if(!soft)throw e;softErrors.push(String(e))}}])));
      if(typeof l==="function")value.toPass=async options=>{
        await retry(async()=>{try{await l()}catch(e){return e instanceof Error?e:Error(String(e))}},options);
        compare("toPass",true,true,false,soft,true);
      }
      return value;
   }
   const obj={not:{}};
   for(const k of ${json(checks)})for(const neg of [false,true])
     (neg?obj.not:obj)[k]=async(...a)=>{try{await __run(JSON.stringify([l.path,k,a,neg,phase]))}catch(e){if(!soft)throw e;softErrors.push(String(e))}};
   return obj;
 }
 expect.soft=l=>expect(l,true);
 expect.poll=(read,options)=>both(neg=>Object.fromEntries(methods.map(k=>[k,want=>retry(async()=>{
   const got=await read();
   try{compare(k,got,want,neg,false,true)}catch(e){return e}
 },options)])));`
}
