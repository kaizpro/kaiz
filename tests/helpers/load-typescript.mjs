import {readFileSync,existsSync} from 'node:fs';
import {createRequire} from 'node:module';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import vm from 'node:vm';
import ts from 'typescript';
const native=createRequire(import.meta.url);
export function loadTypescript(overrides={}){
 const cache=new Map();
 const root=fileURLToPath(new URL('../..',import.meta.url));
 function load(file){
  const full=resolve(root,file); if(cache.has(full))return cache.get(full);
  const exports={};cache.set(full,exports);
  const source=readFileSync(full,'utf8');
  const compiled=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText;
  vm.runInNewContext(compiled,{exports,AbortSignal,URL,URLSearchParams,FormData,Date,Uint8Array,Buffer,TextDecoder,require(name){
   if(name==='next/link' && name in overrides)return {useLinkStatus:()=>({pending:false}),...overrides[name]};
   if(name in overrides)return overrides[name];
   if(name==='server-only')return {};
   if(name.endsWith('.module.css'))return {default:new Proxy({},{get:(_,key)=>String(key)})};
   if(name==='next/link')return {useLinkStatus:()=>({pending:false}),default:({children,scroll,prefetch,...props})=>{void scroll;void prefetch;return native('react').createElement('a',props,children);}};
   if(name.startsWith('@/')||name.startsWith('./')||name.startsWith('../')){
    const base=name.startsWith('@/')?resolve(root,name.slice(2)):resolve(dirname(full),name);
    if(name.endsWith('.json'))return {default:JSON.parse(readFileSync(base,'utf8'))};
    const target=[base+'.ts',base+'.tsx',resolve(base,'index.ts')].find(existsSync);
    return load(target??base);
   }
   return native(name);
  }});
  return exports;
 }
 return load;
}
