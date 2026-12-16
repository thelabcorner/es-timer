import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {libraryFromFile} from './node_modules/espack/espack-libraries.mjs';
import {makeManifest} from './node_modules/espack/espack-build.mjs';
import {merge} from './node_modules/espack/espack-merge.mjs';
const root=dirname(fileURLToPath(import.meta.url)),pkg=JSON.parse(readFileSync(join(root,'package.json'))),dist=join(root,'dist');
const id=pkg.name,global="ESTIMER",commit=process.env.ES_COMPOSITION_COMMIT || execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim();
if(!/^[0-9a-f]{40}$/.test(commit))throw Error('Composition requires a full source commit');
let facade=readFileSync(join(dist,global+'.jsx'),'utf8');
// Standalone ESTIMER deliberately preserves a compatible existing facade.
// ESPACK first activation must bind the exact artifact, not an unpinned prior global.
facade='(function(){var g=$.global,had=Object.prototype.hasOwnProperty.call(g,"ESTIMER"),prior=g.ESTIMER;try{g.ESTIMER=void 0;\n'+facade+'\n}catch(e){if(had)g.ESTIMER=prior;else delete g.ESTIMER;throw e;}}());\n';
const file=join(dist,global+'.facade.jsx');writeFileSync(file,facade,'utf8');
const contract=[{"name":"prime","type":"function"},{"name":"now","type":"function"},{"name":"measureUs","type":"function"},{"name":"stats","type":"function"},{"name":"samples","type":"function"},{"name":"describe","type":"function"},{"name":"constants","type":"function"}];
const library=libraryFromFile({id,version:pkg.version,global,path:file,contract,provenance:{package:id,repository:pkg.repository.url,commit,artifact:'dist/'+global+'.facade.jsx'}});
const manifest=makeManifest({bundleName:id,cacheDir:'',payloads:[],accel:null,libraries:[library],entries:[{id,range:'='+pkg.version}]});
const result=merge({manifests:[manifest],out:join(dist,global+'.bundle.jsx'),manifestOut:join(dist,global+'.manifest.json'),name:id});
if(result.payloads.length!==0||result.accel!==null)throw Error('Pure composition contains native payload');
