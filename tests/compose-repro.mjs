import assert from 'node:assert/strict';import {execFileSync} from 'node:child_process';import {createHash} from 'node:crypto';import {mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';import {dirname,join} from 'node:path';import {fileURLToPath} from 'node:url';
const root=dirname(dirname(fileURLToPath(import.meta.url))),pkg=JSON.parse(readFileSync(join(root,'package.json'))),g=pkg.name.toUpperCase(),dir=mkdtempSync(join(tmpdir(),pkg.name+'-repro-'));
const npm=process.env.npm_execpath||join(dirname(process.execPath),'node_modules','npm','bin','npm-cli.js');
const run=(a,cwd=root,env=process.env)=>execFileSync(process.execPath,[npm,...a],{cwd,env,stdio:'inherit'});
const digest=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
const files=[g+'.jsx',g+'.facade.jsx',g+'.bundle.jsx',g+'.manifest.json'];
if(pkg.name==='estimer')files.push('vendor-estimer.js','estimer-core.esm.mjs');
if(pkg.name==='espath')files.push('espath-core.esm.mjs');
try{
 const commit=execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim();
 const archive=join(dir,'source.tar');
 writeFileSync(archive,execFileSync('git',['archive','--format=tar',commit],{cwd:root,maxBuffer:64*1024*1024}));
 execFileSync('tar',['-xf',archive,'-C',dir],{stdio:'inherit'});
 run(['ci','--ignore-scripts'],dir);
 const env={...process.env,ES_COMPOSITION_COMMIT:commit};
 run(['run','verify'],dir,env);run(['run','compose:manifest'],dir,env);run(['run','compose:test'],dir,env);
 for(const f of files)assert.equal(digest(join(dir,'dist',f)),digest(join(root,'dist',f)),f);
 console.log(pkg.name+' source archive reproducibility: '+files.length+'/'+files.length+' byte-identical artifacts');
}finally{rmSync(dir,{recursive:true,force:true})}
