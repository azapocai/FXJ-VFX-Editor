'use strict';
// FXJ-001 VFX-only release gate. Run in a dedicated worktree; never writes game assets.
const {spawnSync}=require('node:child_process');
const fs=require('node:fs');
const path=require('node:path');
const root=__dirname;
const tests=['test-workflow.cjs','test-runtime.cjs','test-build.cjs'];
if(fs.existsSync(path.join(root,'test-bake-contract.cjs')))tests.push('test-bake-contract.cjs');
let failed=0;
for(const name of tests){
  console.log('\n=== FXJ VFX check: '+name+' ===');
  const proc=spawnSync(process.execPath,[path.join(root,name)],{
    cwd:root,stdio:'inherit',timeout:120000,env:process.env
  });
  if(proc.error||proc.signal||proc.status!==0){
    failed++;
    console.error('FAIL '+name+' (exit '+proc.status+' / '+(proc.signal||proc.error||'')+')');
  }else console.log('PASS '+name);
}
console.log('\nFXJ VFX local Node checks: '+(tests.length-failed)+' PASS / '+failed+' FAIL ('+tests.length+' total)');
if(failed)process.exitCode=1;
else console.log('NOTE: Browser WebGL2, real local profile recovery, Cocos 2.4.11 and mobile performance are separate gates; do not claim production ready.');
