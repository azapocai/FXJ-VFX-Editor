'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
  const dir=path.resolve(__dirname,'../src');
  const [contour,definition,registry,zip,renderer]=await Promise.all([
    import(pathToFileURL(path.join(dir,'effects/ui-outline-fx/contours.mjs'))),
    import(pathToFileURL(path.join(dir,'effects/ui-outline-fx/definition.mjs'))),
    import(pathToFileURL(path.join(dir,'core/effect-registry.mjs'))),
    import(pathToFileURL(path.join(dir,'export/zip-store.mjs'))),
    import(pathToFileURL(path.join(dir,'effects/ui-outline-fx/renderer.mjs')))
  ]);
  const reg=registry.createEffectRegistry();
  const d=reg.register(definition.uiEdgeDefinition);
  assert.equal(d.typeId,'ui.edge-fx');
  assert.equal(d.adapterKey,'hybrid.canvas2d-webgl2.ui.edge-fx.v1');
  assert.equal(d.parameterGroups.length,2);
  const values=reg.createParameters('ui.edge-fx');
  assert.equal(values.mode,'flow');
  assert.equal(values['particle-count'],14);
  assert.equal(values['flame-height'],80);
  assert.throws(()=>reg.createParameters('ui.edge-fx',{...values,width:200}),/invalid value/);
  assert.throws(()=>reg.createParameters('ui.edge-fx',{...values,mode:'unknown'}),/invalid value/);
  const width=64,height=64,data=new Uint8ClampedArray(width*height*4);
  const set=(x,y,a=255)=>{data[(y*width+x)*4+3]=a;};
  for(let y=0;y<height;y++)for(let x=0;x<width;x++)
    if(Math.abs(x-32)+Math.abs(y-32)<23)set(x,y);
  const raw={width,height,data};
  const found=contour.extractAlphaContours(raw,96);
  assert.equal(found.contours.length,1,'diamond should yield one main contour');
  assert(found.visiblePixels>600&&found.visiblePixels<1100,'diamond area expected');
  assert(found.primary.length>16,'must be a geometric contour, not a rectangle approximation');
  const arc=contour.createArcSampler(found.primary);
  assert(arc.length>100&&arc.length<170,'diamond perimeter expected');
  assert(Math.hypot(arc.at(0).x-arc.at(1).x,arc.at(0).y-arc.at(1).y)<.00001,'closed sampling seam');
  const sampleAngles=Array.from({length:32},(_,i)=>arc.at(i/32));
  assert(new Set(sampleAngles.map(p=>p.x.toFixed(1))).size>5,'diamond should not collapse to a square');
  // Hole and outer boundary should be distinct loops.
  const ring=new Uint8ClampedArray(width*height*4);
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const r=Math.hypot(x-32,y-32);
    if(r<26&&r>11)ring[(y*width+x)*4+3]=255;
  }
  const donut=contour.extractAlphaContours({width,height,data:ring},96);
  assert(donut.contours.length>=2,'preserve outer boundary and hole');
  assert.throws(()=>contour.extractAlphaContours({width,height,data:new Uint8ClampedArray(width*height*4)},96),/visible pixels/);
  const opaque=new Uint8ClampedArray(width*height*4);
  for(let i=3;i<opaque.length;i+=4)opaque[i]=255;
  assert.throws(()=>contour.extractAlphaContours({width,height,data:opaque},96),/opaque/);
  assert.equal(renderer.LOOP_SECONDS,3);
  const sample=new TextEncoder().encode('hello');
  assert.equal(zip.crc32(sample),0x3610a686);
  const blob=zip.createStoredZip([
    {name:'frames/fx_000.png',data:sample},
    {name:'manifest.json',data:'{"schema":"FXJ_UI_EDGE_FX_V1"}'}
  ]);
  const bytes=new Uint8Array(await blob.arrayBuffer());
  const view=new DataView(bytes.buffer);
  assert.equal(view.getUint32(0,true),0x04034b50);
  assert.equal(view.getUint32(bytes.length-22,true),0x06054b50);
  assert.equal(view.getUint16(bytes.length-22+10,true),2);
  assert.throws(()=>zip.createStoredZip([{name:'../secret.txt',data:sample}]),/Unsafe/);
  console.log('PASS UI edge geometry: alpha silhouette, outer+hole contours, arc seam, schema and browser-safe ZIP');
})().catch(e=>{console.error(e);process.exitCode=1;});
