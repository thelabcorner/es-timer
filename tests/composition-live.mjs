import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {dirname,resolve} from 'node:path';import {fileURLToPath,pathToFileURL} from 'node:url';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..'),pkg=JSON.parse(readFileSync(resolve(root,'package.json'))),global=pkg.name.toUpperCase(),manifest=JSON.parse(readFileSync(resolve(root,'dist',global+'.manifest.json'))),spec=manifest.libraries[0];
const bundle=resolve(root,'dist',global+'.bundle.jsx').replace(/\\/g,'/');
const {createComToolRunner}=await import(pathToFileURL(process.env.ES_COMPOSITION_COMTOOL_COMPAT||resolve(root,'../extendscript-toolchain/src/comtool-compat.mjs')).href);
const COM=createComToolRunner({leaseWaitMs:5000});
const checks={esenv:'fresh.snapshot().schemaVersion===1',espath:'fresh.posix.normalize("/a//b/../c/")==="/a/c/"',estimer:'typeof fresh.now()==="number"'};
const names=[global,'ESPAK','ESPACK','__ESPAK_LIBRARIES__','__'+global+'_ENTRY__','__ESENV_PERSISTENCE_PROBE_V1__'];
const code=[
'var g=$.global,names='+JSON.stringify(names)+',saved=[],i;for(i=0;i<names.length;i++)saved[i]=[Object.prototype.hasOwnProperty.call(g,names[i]),g[names[i]]];var old={},contract='+JSON.stringify(spec.activation.contract)+',path='+JSON.stringify(bundle)+';',
'try{for(i=0;i<names.length;i++)g[names[i]]=void 0;for(i=0;i<contract.length;i++)old[contract[i].name]=contract[i].type==="function"?function(){}:{};g[names[0]]=old;',
'$.evalFile(new File(path));var fresh=g[names[0]],p=g.ESPAK,info=p.libraryInfo('+JSON.stringify(pkg.name)+');',
'var o={host:app.version,replaced:fresh!==old,behavior:'+checks[pkg.name]+',registered:info.version==='+JSON.stringify(pkg.version)+'&&info.sha256==='+JSON.stringify(spec.artifact.sha256)+'};',
'$.evalFile(new File(path));o.dedup=g[names[0]]===fresh;g[names[0]]=void 0;$.evalFile(new File(path));o.reactivated=g[names[0]]!==fresh&&g[names[0]]!==void 0;return o;',
'}finally{for(i=names.length-1;i>=0;i--){try{if(saved[i][0])g[names[i]]=saved[i][1];else delete g[names[i]];}catch(e){}}}'
].join('\n');
try{const r=await COM.run(['eval','--code',code],{timeoutMs:60000});console.log(JSON.stringify(r));assert.ok(r.ok);for(const k of ['replaced','behavior','registered','dedup','reactivated'])assert.equal(r.result[k],true,k);}finally{await COM.close()}
