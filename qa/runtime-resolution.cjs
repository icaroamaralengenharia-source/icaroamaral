const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {registerHooks}=require('node:module');
const workspace=path.resolve(__dirname,'../..');
const localRuntime=path.join(workspace,'elo-web-fix-20261017/backend/node_modules');
const parentURL=pathToFileURL(path.join(localRuntime,'..','__a91_local_qa__.mjs')).href;
registerHooks({resolve(specifier,context,nextResolve){
  try{return nextResolve(specifier,context);}catch(error){
    if(!['ERR_MODULE_NOT_FOUND','MODULE_NOT_FOUND'].includes(error.code)||specifier.startsWith('.')||specifier.startsWith('/')||/^[a-z]+:/i.test(specifier)) throw error;
    return nextResolve(specifier,{...context,parentURL});
  }
}});
const localFetch=globalThis.fetch;
globalThis.fetch=async(input,options)=>{
  const url=new URL(typeof input==='string'||input instanceof URL?input:input.url);
  if(!['127.0.0.1','localhost','[::1]'].includes(url.hostname)) throw new Error('A91 QA: chamadas externas bloqueadas.');
  return localFetch(input,options);
};
