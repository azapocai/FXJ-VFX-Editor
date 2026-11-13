'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
function createMockCanvas(){
  const calls=[];
  const ctx={
    save(){calls.push(['save']);},restore(){calls.push(['restore']);},
    clearRect(...a){calls.push(['clearRect',...a]);},
    beginPath(){calls.push(['beginPath']);},closePath(){calls.push(['closePath']);},
    moveTo(...a){calls.push(['moveTo',...a]);},lineTo(...a){calls.push(['lineTo',...a]);},
    bezierCurveTo(...a){calls.push(['bezierCurveTo',...a]);},
    ellipse(...a){calls.push(['ellipse',...a]);},arc(...a){calls.push(['arc',...a]);},
    fill(){calls.push(['fill']);},stroke(){calls.push(['stroke']);},
    createLinearGradient(...a){
      calls.push(['linearGradient',...a]);
      return {addColorStop(...stop){calls.push(['linearStop',...stop]);}};
    },
    createRadialGradient(...a){
      calls.push(['radialGradient',...a]);
      return {addColorStop(...stop){calls.push(['radialStop',...stop]);}};
    }
  };
  return {width:512,height:512,calls,getContext(){return ctx;}};
}
function bezierCount(calls){return calls.filter(call=>call[0]==='bezierCurveTo').length;}
(async()=>{
  const root=path.resolve(__dirname,'../src');
  const [rendererModule,definitionModule,registryModule,panelModule]=await Promise.all([
    import(pathToFileURL(path.join(root,'effects/ui-outline-fx/renderer.mjs'))),
    import(pathToFileURL(path.join(root,'effects/ui-outline-fx/definition.mjs'))),
    import(pathToFileURL(path.join(root,'core/effect-registry.mjs'))),
    import(pathToFileURL(path.join(root,'ui/parameter-panel-model.mjs')))
  ]);
  const registry=registryModule.createEffectRegistry();
  const definition=registry.register(definitionModule.uiEdgeDefinition);
  const defaults=registry.createParameters('ui.edge-fx');
  assert.equal(defaults['flame-count'],22);
  assert.equal(defaults['flame-height'],26);
  assert.equal(defaults['flame-width'],12);
  assert.equal(defaults['flame-curl'],52);
  assert.equal(defaults['flame-attachment'],82);
  assert.equal(defaults['particle-count'],38);
  assert.throws(()=>registry.createParameters('ui.edge-fx',{...defaults,'flame-count':100}),/invalid value/);
  const firePanels=panelModule.buildParameterPanels(definition,{mode:'fire'}).groups.flatMap(group=>group.fields);
  const fireIds=firePanels.map(field=>field.id);
  for(const id of ['flame-count','flame-height','flame-width','flame-curl','flame-attachment','particle-count'])assert(fireIds.includes(id),'missing fire control '+id);
  const nonFireIds=panelModule.buildParameterPanels(definition,{mode:'glow'}).groups.flatMap(group=>group.fields).map(field=>field.id);
  for(const id of ['flame-count','flame-height','flame-width','flame-curl','flame-attachment','particle-count'])assert(!nonFireIds.includes(id),'fire control leaked into glow mode '+id);

  const points=[{x:128,y:18},{x:238,y:128},{x:128,y:238},{x:18,y:128}];
  const renderer=rendererModule.createUiEdgeRenderer(points,{offsetX:0,offsetY:0});
  const params={...defaults,mode:'fire',flameCount:22,flameHeight:26,flameWidth:12,flameCurl:52,flameAttachment:82,particleCount:38};
  const first=createMockCanvas();
  renderer.renderAt(first,0,params);
  const atZero=first.calls;
  assert(bezierCount(atZero)>=24,'fire mode must draw tapered Bezier flame tongues');
  assert(atZero.filter(call=>call[0]==='linearGradient').length>=10,'flames need layered directional gradients');
  assert(atZero.filter(call=>call[0]==='radialGradient').length>0,'flame roots need contour-attached hot cores');
  const pathCalls=atZero.filter(call=>['moveTo','lineTo','bezierCurveTo'].includes(call[0]));
  const pathCoordinates=pathCalls.flatMap(call=>call.slice(1));
  assert(pathCoordinates.every(value=>Number.isFinite(value)&&Math.abs(value)<320),
    'flame geometry must remain bounded around the source contour, not scale by absolute point coordinates');
  const roots=atZero.filter(call=>call[0]==='ellipse');
  assert(roots.length>=4,'flame roots must be rendered as distinct contour-attached hot spots');
  assert(roots.reduce((sum,call)=>sum+call[2],0)/roots.length<128,
    'flame roots must be visibly biased toward the upper contour');
  const end=createMockCanvas();
  renderer.renderAt(end,3,params);
  assert.deepEqual(end.calls,atZero,'3s endpoint must be command-identical to 0s');
  const replay=createMockCanvas();
  renderer.renderAt(replay,1.125,params);
  const replayAgain=createMockCanvas();
  renderer.renderAt(replayAgain,1.125,params);
  assert.deepEqual(replayAgain.calls,replay.calls,'same timestamp must replay deterministically');
  const moving=createMockCanvas();
  renderer.renderAt(moving,.75,params);
  assert.notDeepEqual(moving.calls,atZero,'flame tongues must animate between timestamps');

  const few=createMockCanvas();
  renderer.renderAt(few,0,{...params,flameCount:4,particleCount:0});
  const many=createMockCanvas();
  renderer.renderAt(many,0,{...params,flameCount:48,particleCount:0});
  assert(bezierCount(many.calls)>bezierCount(few.calls),'flame-count control must change tongue geometry');
  const noSparks=createMockCanvas();
  renderer.renderAt(noSparks,0,{...params,particleCount:0});
  const withSparks=createMockCanvas();
  renderer.renderAt(withSparks,0,{...params,particleCount:38});
  assert(withSparks.calls.filter(call=>call[0]==='stroke').length>noSparks.calls.filter(call=>call[0]==='stroke').length,
    'spark-count control must add visible spark strokes');
  const taller=createMockCanvas();
  renderer.renderAt(taller,0,{...params,flameHeight:60});
  assert.notDeepEqual(taller.calls,atZero,'flame-height must alter flame geometry');
  const wider=createMockCanvas();
  renderer.renderAt(wider,0,{...params,flameWidth:24});
  assert.notDeepEqual(wider.calls,atZero,'flame-width must alter flame geometry');
  const curled=createMockCanvas();
  renderer.renderAt(curled,.75,{...params,flameCurl:100});
  const straight=createMockCanvas();
  renderer.renderAt(straight,.75,{...params,flameCurl:0});
  assert.notDeepEqual(curled.calls,straight.calls,'curl control must alter flame curvature');
  const loose=createMockCanvas();
  renderer.renderAt(loose,0,{...params,flameAttachment:0});
  const attached=createMockCanvas();
  renderer.renderAt(attached,0,{...params,flameAttachment:100});
  assert.notDeepEqual(loose.calls,attached.calls,'attachment control must alter contour adherence');

  for(const mode of ['glow','flow']){
    const canvas=createMockCanvas();
    renderer.renderAt(canvas,.75,{...params,mode});
    assert.equal(bezierCount(canvas.calls),0,mode+' must not invoke flame tongue geometry');
  }
  console.log('PASS UI edge flame: tapered Bezier tongues, top-biased contour roots, controls visibility, sparks, deterministic replay and exact loop endpoint');
})().catch(error=>{console.error(error);process.exitCode=1;});
