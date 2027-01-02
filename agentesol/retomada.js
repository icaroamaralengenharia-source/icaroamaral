/* Importação da chave: confirmar acesso antes de substituir qualquer contexto. */
(()=>{'use strict';
 const UUID=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;
 const UFS=new Set('AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(' '));
 const abort=()=>Object.assign(Error('Importação cancelada.'),{name:'AbortError'});
 function current(options){if(options.signal?.aborted||options.isCurrent?.()===false)throw abort()}
 function validate(value){
  if(!value||typeof value!=='object'||Array.isArray(value)||value.tipo!=='agente-sol-retomada-3.0'||typeof value.chave!=='string'||!/^[a-f0-9]{64}$/i.test(value.chave)||typeof value.investigacao!=='string'||!UUID.test(value.investigacao))throw Error('Arquivo de retomada inválido. Selecione o JSON baixado pelo Agente Sol.');
  const city=value.municipio,code=String(city?.codigo_ibge||'');
  if(!city||typeof city!=='object'||Array.isArray(city)||!/^\d{7}$/.test(code)||typeof city.nome!=='string'||!city.nome.trim()||city.nome.length>160||!UFS.has(city.uf))throw Error('O arquivo não contém um município válido.');
  if(value.dossie!=null&&(typeof value.dossie!=='string'||!UUID.test(value.dossie)))throw Error('O arquivo não contém um identificador de dossiê válido.');
  return {key:value.chave,id:value.investigacao,code,dossier:value.dossie||null};
 }
 async function confirmRequest(value,options){
  const candidate=validate(value);current(options);
  const path='/investigacoes/'+candidate.id+'/retomada'+(candidate.dossier?'?dossie='+encodeURIComponent(candidate.dossier):'');
  const response=await options.fetch(options.api+path,{method:'GET',signal:options.signal,cache:'no-store',redirect:'error',headers:{Authorization:'Bearer '+candidate.key,Accept:'application/json'}});current(options);
  if(!response.ok){if(response.status===401||response.status===404)throw Error('A chave não dá acesso a esta investigação ou ao dossiê informado.');if([429,503].includes(response.status))throw Error('O serviço está ocupado. Tente importar novamente em alguns instantes.');throw Error('Não foi possível confirmar a chave no servidor (HTTP '+response.status+').')}
  let data;try{data=await response.json()}catch{throw Error('O servidor não retornou uma confirmação válida.')}current(options);
  const city=data?.municipality,code=String(data?.codigo_ibge||'');
  if(data?.id!==candidate.id||code!==candidate.code||String(city?.codigo)!==code||typeof city?.nome!=='string'||!city.nome.trim()||!UFS.has(city?.uf)||candidate.dossier!==(data?.dossie_id||null)||!Number.isInteger(data?.exercicio)||!['MUNICIPAL','TODOS_IDENTIFICADOS'].includes(data?.escopo_institucional))throw Error('A confirmação da investigação não corresponde ao arquivo. Nenhum contexto foi alterado.');
  return {key:candidate.key,saved:{id:data.id,city:{codigo_ibge:code,nome:city.nome,uf:city.uf},dossier:data.dossie_id||null,year:data.exercicio,scope:data.escopo_institucional,at:Date.now()}};
 }
 async function confirm(value,options){
  current(options);const pending=new AbortController(),cancel=()=>pending.abort();let timedOut=false;
  options.signal?.addEventListener('abort',cancel,{once:true});
  const timer=setTimeout(()=>{timedOut=true;pending.abort()},Math.min(60000,Math.max(1,Number(options.timeoutMs)||20000)));
  try{return await confirmRequest(value,{...options,signal:pending.signal})}
  catch(e){if(options.signal?.aborted||options.isCurrent?.()===false)throw abort();if(timedOut)throw Error('O servidor demorou para confirmar a chave. Tente importar novamente.');if(e instanceof TypeError)throw Error('Não foi possível conectar ao servidor. Confira a conexão e tente importar novamente.');throw e}
  finally{clearTimeout(timer);options.signal?.removeEventListener('abort',cancel)}
 }
 async function prepareFile(file,options){
  if(!file)throw Error('Selecione um arquivo de chave de retomada.');
  if(!Number.isFinite(file.size)||file.size<=0||file.size>10000)throw Error('Arquivo de chave vazio ou maior que 10 KB.');
  current(options);const text=await file.text();current(options);
  if(new TextEncoder().encode(text).byteLength>10000)throw Error('O arquivo de chave excede 10 KB.');
  let value;try{value=JSON.parse(text)}catch{throw Error('O arquivo não é um JSON válido. Selecione a chave baixada pelo Agente Sol.')}
  return confirm(value,options);
 }
 function commit(prepared,{local,session}){
  const entries=[[local,'sol3-chave',prepared.key],[local,'sol3-retomada',JSON.stringify(prepared.saved)],[session,'sol3-retomada',null]],prior=[];
  try{for(const [store,key]of entries)prior.push([store,key,store.getItem(key)]);for(const [store,key,value]of entries)value===null?store.removeItem(key):store.setItem(key,value)}
  catch{for(const [store,key,value]of [...prior].reverse())try{value===null?store.removeItem(key):store.setItem(key,value)}catch{}let restored=true;for(const [store,key,value]of prior)try{if(store.getItem(key)!==value)restored=false}catch{restored=false}throw Object.assign(Error('O navegador não conseguiu salvar a chave. Libere espaço ou permita o armazenamento deste site e tente novamente.'+(restored?' A importação não foi aplicada.':' Guarde seu arquivo de retomada; não foi possível confirmar a restauração do armazenamento anterior.')),{storageRestored:restored})}
 }
 globalThis.SolResume=Object.freeze({validate,confirm,prepareFile,commit});
})();
