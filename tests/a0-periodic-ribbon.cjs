'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const A0=require('../experiments/a0-periodic-ribbon/core.js');
const route={name:'rear-breath',seed:1.6,kind:'orbit',hue:[.28,.71,1],width:46,
  knots:[[146,776],[164,730],[196,673],[238,630],[293,610],[352,619],[419,647],
    [482,669],[534,659],[578,633],[619,663],[644,716]]};
const clone=x=>JSON.parse(JSON.stringify(x));
test('A0: geometry endpoints use the existing FXJ route coordinates',()=>{
  assert.deepEqual(A0.pointAt(route,0),{x:146,y:776});
  assert.deepEqual(A0.pointAt(route,1),{x:644,y:716});
});
test('A0: exact state closure F(0) = F(T) = F(2T), including moving particles',()=>{
  const p=A0.profile({durationSec:4,fps:15});
  const first=A0.sample(route,0,p);
  assert.deepEqual(A0.sample(route,4,p),first);
  assert.deepEqual(A0.sample(route,8,p),first);
  assert.equal(p.durationSec*p.fps,60);
  for(const t of [0,.4,1.75,3.99,4,5.3]){
    const a=A0.sample(route,t,p),b=A0.sample(route,t+4,p);
    assert(Math.abs(a.headX-b.headX)<1e-8);
    assert(Math.abs(a.headY-b.headY)<1e-8);
    assert(Math.abs(a.noise-b.noise)<1e-8);
  }
});
test('A0: timeline specification rejects unbounded workloads and non-integer harmonics',()=>{
  assert.throws(()=>A0.profile({durationSec:12,fps:30}),/240/);
  assert.throws(()=>A0.profile({headCycles:1.5}),/integer/);
  assert.throws(()=>A0.sample({...route,knots:[[1,2]]},0),/>=4/);
  assert.throws(()=>A0.sample(route,Infinity),/finite/);
});
test('A0: crossfade is gamma-correct, premultiplied alpha and no transparent red halo',()=>{
  const transparentRed=Uint8ClampedArray.from([255,0,0,0]);
  const opaqueBlue=Uint8ClampedArray.from([0,0,255,255]);
  const mix=A0.crossfadeLinearPremult(transparentRed,opaqueBlue,.5);
  assert.equal(mix[0],0);
  assert.equal(mix[1],0);
  assert.equal(mix[2],255);
  assert(Math.abs(mix[3]-128)<=1);
  assert.deepEqual(A0.crossfadeLinearPremult(transparentRed,opaqueBlue,0),transparentRed);
  assert.deepEqual(A0.crossfadeLinearPremult(transparentRed,opaqueBlue,1),opaqueBlue);
  assert.throws(()=>A0.crossfadeLinearPremult(transparentRed,opaqueBlue,-.2));
});
test('A0: seam report rejects obvious boundary jumps; never claims production seamless',()=>{
  const p=x=>Uint8ClampedArray.from([255,255,255,x]);
  const good=A0.seamReport([p(0),p(120),p(0)],p(0));
  assert.equal(good.candidateWithinExploratoryThreshold,true);
  assert.equal(good.visuallyVerified,false);
  assert.equal(good.seamless,false);
  const bad=A0.seamReport([p(0),p(64),p(255)],p(0));
  assert.equal(bad.candidateWithinExploratoryThreshold,false);
  assert(bad.seamToAdjacentRatio>1.25);
  const closure=A0.seamReport([p(0),p(120),p(0)],p(255));
  assert.equal(closure.candidateWithinExploratoryThreshold,false);
});
test('A0: no API changes Owner config or requires editor WebGL2 globals',()=>{
  const before=clone(route);
  for(let k=0;k<100;k++)A0.sample(route,k*.053);
  assert.deepEqual(route,before);
  assert.equal(typeof A0.drawPeriodic,'function');
});
