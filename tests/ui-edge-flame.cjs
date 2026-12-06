'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
function createMockCanvas(){
  const calls=[],webglCanvases=[];
  const canvas={width:512,height:512,calls,webglCanvases};
  const ctx={
    canvas,
    save(){calls.push(['save']);},restore(){calls.push(['restore']);},
    clearRect(...a){calls.push(['clearRect',...a]);},
    beginPath(){calls.push(['beginPath']);},closePath(){calls.push(['closePath']);},
    moveTo(...a){calls.push(['moveTo',...a]);},lineTo(...a){calls.push(['lineTo',...a]);},
    bezierCurveTo(...a){calls.push(['bezierCurveTo',...a]);},
    ellipse(...a){calls.push(['ellipse',...a]);},arc(...a){calls.push(['arc',...a]);},
    setTransform(...a){calls.push(['setTransform',...a]);},
    drawImage(...a){calls.push(['drawImage',...a]);},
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
  let lineWidth=1;Object.defineProperty(ctx,'lineWidth',{get(){return lineWidth;},set(value){lineWidth=value;calls.push(['lineWidth',value]);}});
  canvas.getContext=()=>ctx;
  canvas.ownerDocument={
    createElement(tag){
      assert.equal(tag,'canvas');
      const glCalls=[];
      const gl={
        VERTEX_SHADER:1,FRAGMENT_SHADER:2,COMPILE_STATUS:3,LINK_STATUS:4,
        TEXTURE0:5,TEXTURE1:25,TEXTURE_2D:6,UNPACK_ALIGNMENT:7,RGBA8:8,RGBA:9,UNSIGNED_BYTE:10,
        TEXTURE_MIN_FILTER:11,TEXTURE_MAG_FILTER:12,TEXTURE_WRAP_S:13,TEXTURE_WRAP_T:14,
        LINEAR:15,CLAMP_TO_EDGE:16,DEPTH_TEST:17,CULL_FACE:18,BLEND:19,FUNC_ADD:20,
        SRC_ALPHA:21,ONE_MINUS_SRC_ALPHA:22,COLOR_BUFFER_BIT:23,TRIANGLES:24,
        createShader(type){return {type};},shaderSource(shader,source){shader.source=source;},
        compileShader(){},getShaderParameter(){return true;},getShaderInfoLog(){return '';},deleteShader(){},
        createProgram(){return {};},attachShader(){},linkProgram(){},getProgramParameter(){return true;},
        getProgramInfoLog(){return '';},deleteProgram(){},createVertexArray(){return {};},bindVertexArray(){},
        createTexture(){return {};},activeTexture(){},bindTexture(){},pixelStorei(){},
        texImage2D(...a){glCalls.push(['texImage2D',...a]);},texParameteri(){},
        useProgram(){},getUniformLocation(program,name){return name;},
        uniform1i(...a){glCalls.push(['uniform1i',...a]);},uniform1f(...a){glCalls.push(['uniform1f',...a]);},
        disable(){},enable(){},blendEquation(){},blendFunc(){},clearColor(){},viewport(){},clear(){},
        drawArrays(...a){glCalls.push(['drawArrays',...a]);},flush(){}
      };
      const offscreen={width:0,height:0,glCalls,getContext(type){return type==='webgl2'?gl:null;}};
      webglCanvases.push(offscreen);
      return offscreen;
    }
  };
  return canvas;
}
function count(calls,name){return calls.filter(call=>call[0]===name).length;}
function comparable(calls){return calls.map(call=>call[0]==='drawImage'?[call[0],'shader-canvas',...call.slice(2)]:call);}
function uniform(canvas,name){
  return canvas.webglCanvases[0].glCalls.find(call=>call[0]==='uniform1f'&&call[1]===name)?.[2];
}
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
  assert.equal(defaults['flame-count'],5);
  assert.equal(defaults['flame-height'],80);
  assert.equal(defaults['flame-width'],16);
  assert.equal(defaults['flame-curl'],64);
  assert.equal(defaults['flame-attachment'],82);
  assert.equal(defaults['flame-flow'],78);
  assert.equal(defaults['particle-count'],14);
  assert.throws(()=>registry.createParameters('ui.edge-fx',{...defaults,'flame-count':6}),/invalid value/);
  const firePanels=panelModule.buildParameterPanels(definition,{mode:'fire'}).groups.flatMap(group=>group.fields);
  const fireIds=firePanels.map(field=>field.id);
  for(const id of ['flame-count','flame-height','flame-width','flame-curl','flame-attachment','flame-flow','particle-count'])assert(fireIds.includes(id),'missing fire control '+id);
  const nonFireIds=panelModule.buildParameterPanels(definition,{mode:'glow'}).groups.flatMap(group=>group.fields).map(field=>field.id);
  for(const id of ['flame-count','flame-height','flame-width','flame-curl','flame-attachment','flame-flow','particle-count'])assert(!nonFireIds.includes(id),'fire control leaked into glow mode '+id);

  const points=[{x:128,y:18},{x:238,y:128},{x:128,y:238},{x:18,y:128}];
  const renderer=rendererModule.createUiEdgeRenderer(points,{offsetX:0,offsetY:0});
  const params={...defaults,mode:'fire',flameCount:5,flameHeight:80,flameWidth:16,flameCurl:64,flameAttachment:82,flameFlow:78,particleCount:14};
  const first=createMockCanvas();
  renderer.renderAt(first,0,params);
  const atZero=first.calls;
  assert.equal(first.webglCanvases.length,1,'fire mode should create one reusable WebGL2 flame surface');
  assert.equal(first.webglCanvases[0].width,512);
  assert.equal(first.webglCanvases[0].height,512);
  assert.equal(count(first.webglCanvases[0].glCalls,'drawArrays'),1,'shader should render one full-screen fire field');
  assert.equal(count(atZero,'drawImage'),1,'shader surface should composite once into the transparent 2D target');
  const uploads=first.webglCanvases[0].glCalls.filter(call=>call[0]==='texImage2D');
  const edgeUpload=uploads.find(call=>call[5]===1);
  const alphaUpload=uploads.find(call=>call[5]===512);
  assert(edgeUpload&&edgeUpload[9] instanceof Uint8Array,'shader should upload an RGBA upper-contour edge map');
  const edgeData=edgeUpload[9];let minContourU=255,maxContourU=0;
  for(let i=0;i<edgeData.length;i+=4)if(edgeData[i+1]>8){minContourU=Math.min(minContourU,edgeData[i+2]);maxContourU=Math.max(maxContourU,edgeData[i+2]);}
  assert(minContourU<16&&maxContourU>239,'flame coordinates should span the actual contour width, not the full canvas');
  assert(alphaUpload&&alphaUpload[9] instanceof Uint8Array,'shader should upload a full 2D Alpha mask');
  assert.equal(alphaUpload[4],512);assert.equal(alphaUpload[5],512);
  const mask=alphaUpload[9];
  const maskAlpha=(x,y)=>mask[((511-y)*512+x)*4+3];
  assert(maskAlpha(128,128)>240,'2D mask should mark the icon interior as opaque');
  assert(maskAlpha(12,12)<8,'2D mask should preserve transparent exterior pixels');
  assert(first.webglCanvases[0].glCalls.some(call=>call[0]==='uniform1i'&&call[1]==='uAlphaMask'&&call[2]===1),
    'shader should bind the full Alpha mask on texture unit 1');
  assert(count(atZero,'linearGradient')>=1,'continuous edge flow should retain a directional gold gradient');
  assert(count(atZero,'lineTo')>=80,'base flow should follow the actual upper contour');
  const pathCalls=atZero.filter(call=>['moveTo','lineTo','bezierCurveTo'].includes(call[0]));
  const pathCoordinates=pathCalls.flatMap(call=>call.slice(1));
  assert(pathCoordinates.every(value=>Number.isFinite(value)&&Math.abs(value)<320),
    'flow and ember geometry must remain bounded around the source contour');
  const moves=atZero.filter(call=>call[0]==='moveTo');
  const moveYs=moves.map(call=>call[2]).filter(Number.isFinite);
  assert(moveYs.reduce((sum,y)=>sum+y,0)/moveYs.length<128,'edge flow and sparks must be attached to the upper contour');
  assert(moveYs.every(y=>y<190),'flow and sparks must not continue around the lower badge edge');
  const end=createMockCanvas();
  renderer.renderAt(end,3,params);
  assert.deepEqual(comparable(end.calls),comparable(atZero),'3s endpoint must be command-identical to 0s');
  assert.deepEqual(end.webglCanvases[0].glCalls,first.webglCanvases[0].glCalls,'shader uniforms must repeat exactly at loop endpoint');
  const replay=createMockCanvas();
  renderer.renderAt(replay,1.125,params);
  const replayAgain=createMockCanvas();
  renderer.renderAt(replayAgain,1.125,params);
  assert.deepEqual(comparable(replayAgain.calls),comparable(replay.calls),'same timestamp must replay deterministically');
  assert.deepEqual(replayAgain.webglCanvases[0].glCalls,replay.webglCanvases[0].glCalls,'same timestamp must set identical shader uniforms');
  const moving=createMockCanvas();
  renderer.renderAt(moving,.75,params);
  assert.notEqual(uniform(moving,'uPhase'),uniform(first,'uPhase'),'shader phase must animate over time');

  const many=createMockCanvas();
  renderer.renderAt(many,0,{...params,flameCount:3,particleCount:0});
  assert.equal(uniform(many,'uCount'),3,'flame-count must control the shader crest count');
  assert.notEqual(uniform(many,'uCount'),uniform(first,'uCount'));
  const noSparks=createMockCanvas();
  renderer.renderAt(noSparks,0,{...params,particleCount:0});
  const withSparks=createMockCanvas();
  renderer.renderAt(withSparks,0,{...params,particleCount:14});
  assert(count(withSparks.calls,'stroke')>count(noSparks.calls,'stroke'),
    'spark-count control must add visible spark strokes');
  const noFlow=createMockCanvas();
  renderer.renderAt(noFlow,0,{...params,flameFlow:0,particleCount:0});
  assert.equal(noFlow.webglCanvases.length,0,'zero flow should skip shader allocation and rendering');
  const taller=createMockCanvas();
  renderer.renderAt(taller,0,{...params,flameHeight:60});
  assert.notEqual(uniform(taller,'uHeight'),uniform(first,'uHeight'),'flame-height must change shader field height');
  const wider=createMockCanvas();
  renderer.renderAt(wider,0,{...params,flameWidth:24});
  assert.notDeepEqual(wider.calls.filter(call=>call[0]==='lineWidth'),first.calls.filter(call=>call[0]==='lineWidth'),
    'flame-width must alter the connected edge flow');
  const curled=createMockCanvas();
  renderer.renderAt(curled,.75,{...params,flameCurl:100});
  assert.equal(uniform(curled,'uCurl'),1,'curl control must reach the shader');
  const loose=createMockCanvas();
  renderer.renderAt(loose,0,{...params,flameAttachment:0});
  assert.equal(uniform(loose,'uAttachment'),0,'attachment control must reach the shader');
  for(const mode of ['glow','flow']){
    const canvas=createMockCanvas();
    renderer.renderAt(canvas,.75,{...params,mode});
    assert.equal(canvas.webglCanvases.length,0,mode+' must not initialize the flame shader');
  }
  console.log('PASS UI edge flame P2: WebGL2 noise-field flame, Alpha-edge attachment, contour base flow, embers, shader controls, deterministic replay and exact loop endpoint');
})().catch(error=>{console.error(error);process.exitCode=1;});
