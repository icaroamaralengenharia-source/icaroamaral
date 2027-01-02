import { mkdir, readFile, writeFile, realpath, lstat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
import { commercialPages, commercialAssetPaths, reviewMarkup, commercialSitemap } from './public-routes.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
export async function exportReview() {
  const stamp=new Date().toISOString().replace(/[:.]/g,'-');
  const target=path.resolve(root,'qa','review-public-'+stamp);
  if(!target.startsWith(path.resolve(root,'qa')+path.sep)) throw new Error('Destino de revisão inválido.');
  await mkdir(target,{recursive:true});
  const files=[];
  const sources=[...commercialPages.map(page=>({pathname:page.route,relative:page.file,html:true})),...commercialAssetPaths.map(pathname=>({pathname,relative:pathname.slice(1),html:false}))];
  const actualRoot=await realpath(root);
  for(const source of sources) {
    const original=path.resolve(root,source.relative);
    if(!(await realpath(original)).startsWith(actualRoot+path.sep)||(await lstat(original)).isSymbolicLink()) throw new Error('Arquivo fora da distribuição aprovada.');
    let bytes=await readFile(original);
    if(source.html) bytes=Buffer.from(reviewMarkup(bytes.toString('utf8'),source.pathname));
    const destination=path.resolve(target,source.relative);
    if(!destination.startsWith(target+path.sep)) throw new Error('Destino fora da revisão.');
    await mkdir(path.dirname(destination),{recursive:true});
    await writeFile(destination,bytes);
    files.push({file:source.relative,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')});
  }
  for(const [relative,body] of [['robots.txt','User-agent: *\nDisallow: /\n'],['sitemap.xml',commercialSitemap()],['empresa/sitemap.xml',commercialSitemap()]]) {
    await mkdir(path.dirname(path.join(target,relative)),{recursive:true});
    await writeFile(path.join(target,relative),body);
    files.push({file:relative,bytes:Buffer.byteLength(body),sha256:createHash('sha256').update(body).digest('hex')});
  }
  const result={purpose:'Prévia comercial; noindex; não é publicação em produção',directory:path.relative(root,target).replaceAll('\\','/'),pages:commercialPages.length,files};
  const receipt=path.join(root,'qa','review-export.json');
  await writeFile(receipt,JSON.stringify(result,null,2)+'\n');
  console.log(JSON.stringify({directory:result.directory,pages:result.pages,files:files.length,privateFilesIncluded:false}));
  return result;
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url) await exportReview();
