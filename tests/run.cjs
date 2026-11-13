'use strict';
// Dedicated new-repository gate; never operates on the user's FXJ working tree.
const {spawnSync}=require('node:child_process');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const targets=[
  'workshop/test-workflow.cjs',
  'workshop/test-runtime.cjs',
  'workshop/test-bake-contract.cjs',
  'tests/standalone-contract.cjs',
  'tests/module-contract.cjs',
  'tests/ui-edge-core.cjs',
  'tests/ui-edge-flame.cjs'
];
let failed=0;
for(const script of targets){
 console.log('\n--- '+script+' ---');
 const p=spawnSync(process.execPath,[path.join(root,script)],{cwd:root,stdio:'inherit',timeout:120000,env:process.env});
 if(p.status!==0||p.error||p.signal){failed++;console.error('FAIL '+script+' (status='+p.status+' signal='+p.signal+' error='+(p.error||'none')+')');}
 else console.log('PASS '+script);
}
console.log('\nFXJ-VFX M0 + modular/UI-edge Node checks: '+(targets.length-failed)+' PASS / '+failed+' FAIL');
if(failed)process.exitCode=1;
else console.log('BROWSER WEBGL2 / REAL FXJ / COCOS 2.4 / SPINE / LOCAL OWNER PROFILE: UNVERIFIED');
