'use strict';
// Source parity + data-driven plug-in contract only. No FXJ runtime/editor mutation.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const root=path.resolve(__dirname,'..');
function blobSha(buffer){
  return crypto.createHash('sha1').update('blob '+buffer.length+'\0').update(buffer).digest('hex');
}
const frozen={
  'renderer-v2.2.1.html':'1c5373dcf537231192bc44b1ddca278f7e388490',
  'profile-store.cjs':'fca6819a2ff18937ab39ac12d7e83fee84a4b159',
  'game-vfx-runtime.js':'df60778377993c4e932fb01d1855d311ec291ea1',
  'vfx-bake-export.js':'604fff72901e4289a0a9f8b9a85a4c0eefbf34df',
  'BAKE_EXPORT.md':'a5592736314729a3b941ea5a13829d9474e621ed',
  'test-bake-contract.cjs':'c7e153fec8e5164f899cf6e4a63f96df34bc20e4',
  'editor-publish.js':'52a80f7db91acb428e6995b4764229adbd6ff221',
  'bundle.cjs':'6ca9a6bac597117bf4e014304d11236a775295d1'
};
for(const [name,expected] of Object.entries(frozen)){
  const actual=blobSha(fs.readFileSync(path.join(root,'workshop',name)));
  assert.equal(actual,expected,'M0 original-source parity failed: '+name);
}
(async()=>{
  const [{createEffectRegistry},{createParameterValues,validateParameterGroups},{buildParameterPanels},{fxjFlowRibbonDefinition},{createStatusRegistry}]=await Promise.all([
    import('../src/core/effect-registry.mjs'),
    import('../src/core/parameter-schema.mjs'),
    import('../src/ui/parameter-panel-model.mjs'),
    import('../src/effects/fxj-flow-ribbon/definition.mjs'),
    import('../src/ui/status-registry.mjs')
  ]);
  const registry=createEffectRegistry(),legacy=registry.register(fxjFlowRibbonDefinition);
  assert.equal(legacy.availability,'legacy-frozen');
  assert.equal(legacy.parameterGroups.length,0,'M0 must not manufacture legacy defaults');
  assert.deepEqual(registry.createParameters('fxj.flow-ribbon'),{});
  const candidate={
    typeId:'examples.pulse',
    label:'Test-only Pulse',
    schemaVersion:1,
    adapterKey:'test.no-render',
    parameterGroups:[
      {id:'appearance',label:'Appearance',fields:[
        {id:'enabled',label:'Enabled',kind:'toggle',default:true},
        {id:'speed',label:'Speed',kind:'number',default:1,min:0,max:4,step:.1},
        {id:'mode',label:'Mode',kind:'select',default:'soft',options:['soft','hard']},
        {id:'glow',label:'Glow',kind:'color',default:'#99aaff',visibleWhen:{field:'enabled',equals:true}},
      ]}
    ]
  };
  registry.register(candidate);
  assert.equal(registry.list().length,2);
  assert.throws(()=>registry.register(candidate),/already registered/);
  assert.throws(()=>registry.createParameters('unknown'),/unregistered/);
  assert.throws(()=>createParameterValues(candidate.parameterGroups,{speed:5}),/invalid value/);
  assert.throws(()=>createParameterValues(candidate.parameterGroups,{unknown:5}),/unknown parameter/);
  assert.throws(()=>validateParameterGroups([{id:'g',label:'G',fields:[
    {id:'x',label:'X',kind:'number',default:1,min:2,max:3,step:1}
  ]}]),/invalid numeric range/);
  assert.throws(()=>validateParameterGroups([{id:'g',label:'G',fields:[
    {id:'x',label:'X',kind:'toggle',default:true,visibleWhen:{field:'absent',equals:true}}
  ]}]),/unknown visibility dependency/);
  const a=buildParameterPanels(registry.get('examples.pulse'),{speed:2.5});
  assert.equal(a.effectType,'examples.pulse');
  assert.equal(a.values.speed,2.5);
  assert.deepEqual(a.groups[0].fields.map(f=>f.id),['enabled','speed','mode','glow']);
  const b=buildParameterPanels(registry.get('examples.pulse'),{enabled:false});
  assert.deepEqual(b.groups[0].fields.map(f=>f.id),['enabled','speed','mode']);
  assert.equal(b.values.glow,'#99aaff','hidden controls retain value');
  assert.equal(registry.get('examples.pulse').parameterGroups[0].fields[0].default,true);
  const status=createStatusRegistry();
  status.register({id:'editor.selection',label:'Selected',slot:'top',priority:10,read:c=>c.selected??null});
  status.register({id:'export.progress',label:'Export',slot:'bottom',priority:0,read:c=>c.exportProgress??null});
  assert.equal(status.count(),2);
  assert.deepEqual(status.snapshot({selected:'flow-ribbon',exportProgress:42}).map(x=>x.id),['export.progress','editor.selection']);
  assert.equal(status.snapshot({selected:'flow-ribbon'}).length,1,'empty statuses must be suppressed');
  assert.throws(()=>status.register({id:'export.progress',label:'Duplicate',read:()=>0}),/duplicate/);
  status.remove('export.progress');assert.equal(status.count(),1);
  console.log('PASS M0 source blobs (8/8), effect registry, typed parameter schema, panel and status widget contracts');
})().catch(e=>{console.error(e);process.exitCode=1;});
