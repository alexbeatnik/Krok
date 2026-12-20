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
 const softErrors=[]
 function expect(l,soft=false){
   if(l===page)return Object.fromEntries(["toHaveTitle","toHaveURL"].map(method=>[method,async value=>{await __run(JSON.stringify(["page",method,[value],false,phase]))}]))

   if(!Array.isArray(l?.path)){
      const compare=(kind,want)=>{
        if(!__compare(JSON.stringify([kind,l,want,phase,soft]),Object.is(l,want)))throw Error("Очікується "+JSON.stringify(want)+", отримано "+JSON.stringify(l))
      }
      return Object.fromEntries(["toBe","toEqual","toContain","toMatchObject","toHaveLength"].map(k=>[k,v=>{try{compare(k,v)}catch(e){if(!soft)throw e;softErrors.push(String(e))}}]))
   }
   const obj={not:{}};
   for(const k of ${json(checks)})for(const neg of [false,true])
     (neg?obj.not:obj)[k]=async(...a)=>{try{await __run(JSON.stringify([l.path,k,a,neg,phase]))}catch(e){if(!soft)throw e;softErrors.push(String(e))}};
   return obj;
 }
 expect.soft=l=>expect(l,true);`
}
