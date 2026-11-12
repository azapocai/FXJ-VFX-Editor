'use strict';
// Executes the host bridge against detached game snapshots. No pixel/WebGL claim.
const test=require('node:test'), assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
function boot(){
  const elements=new Map();
  class Element{
    constructor(id){this.id=id;this.style={};this.children=[];this.handlers={};this.nodes=new Map();this.complete=false;this.disabled=false;const names=new Set();this.classList={contains:x=>names.has(x),toggle:(x,on)=>on?names.add(x):names.delete(x),add:x=>names.add(x),remove:x=>names.delete(x)};}
    getBoundingClientRect(){return {left:0,top:0,width:390,height:694};}
    setAttribute(){} appendChild(e){this.children.push(e);elements.set(e.id,e);}
    getContext(){return {clearRect(){},drawImage(){}};}
    querySelector(id){if(!this.nodes.has(id))this.nodes.set(id,new Element(id));return this.nodes.get(id);}
    querySelectorAll(){return [];}
    addEventListener(type,fn){this.handlers[type]=fn;}
  }
  for(const id of ['stage','spirit-character','meditation-cushion','dantian-primary','bg','screen-view','demo-modal','break-btn'])elements.set(id,new Element(id));
  for(const id of ['screen-view','demo-modal'])elements.get(id).classList.add('hidden');
  let snapshot={player:{realm:13},activity:{type:'cultivation',mode:'qi'},clock:{paused:false},simulation:{pending:null},lifeControl:{ended:false}},raf;
  const calls=[];const bridge={setCore(){},setActor(){},refreshBase(){},setPausedForBenchmark(){},setIdle(){calls.push('idle');},setMode(m){calls.push(m);},getStatus(){return {ended:false};},startBreakthrough(success){calls.push(['burst',success]);}};
  const sources=new Map(['fxBehind','fxActorLight','fxFront','fxCore'].map(id=>[id,new Element(id)]));
  const body=new Element('body');const document={getElementById:id=>elements.get(id),createElement:tag=>new Element(tag),body};
  const context={document,performance,location:{search:''},URLSearchParams,console:{warn(){},info(){},error(){}},requestAnimationFrame:fn=>{raf=fn;},setTimeout:fn=>fn(),FXJDemo:{getState:()=>JSON.parse(JSON.stringify(snapshot))}};context.window=context;
  const host=fs.readFileSync(__dirname+'/game-vfx-runtime.js','utf8').replace('__FXJ_INLINE_RENDERER_MARKUP__',JSON.stringify('<html></html>'));
  vm.runInNewContext(host,context);
  const iframe=elements.get('fxj-vfx-render-worker');iframe.contentWindow={__FXJ_VFX_BRIDGE:bridge,__FXJ_VFX_EDITOR:{getConfig(){return {settings:{}};}}};iframe.contentDocument={getElementById:id=>sources.get(id)};iframe.handlers.load();
  let time=0;return {context,elements,calls,get state(){return snapshot;},set state(x){snapshot=x;},poll(){time+=300;raf(time);},visible(){return elements.get('fxj-game-front').style.display==='block';}};
}
test('VFX host follows v9 cultivation, pending, crisis, production and page visibility without mutating game state',()=>{
  const b=boot();assert(b.visible());
  for(const change of [s=>s.simulation.pending={id:'foundationDecision'},s=>s.clock.paused=true,s=>s.lifeControl.ended=true,s=>s.activity.type='production']){
    const original=JSON.parse(JSON.stringify(b.state));change(b.state);const before=JSON.stringify(b.state);b.poll();assert(!b.visible());assert.equal(JSON.stringify(b.state),before);b.state=original;b.poll();assert(b.visible());
  }
  b.elements.get('screen-view').classList.remove('hidden');b.poll();assert(!b.visible());b.elements.get('screen-view').classList.add('hidden');
  b.state.activity.mode='refine';b.poll();assert(b.calls.includes('refine'));assert(b.visible());
  b.context.FXJGameVFX.enable(false);assert(!b.visible());b.context.FXJGameVFX.enable(true);assert(b.visible());
  assert.equal(b.elements.get('fxj-game-front').style.pointerEvents,'none');
});
test('VFX host detects actual breakthrough realm result',()=>{
  const b=boot(),button=b.elements.get('break-btn');
  // Queue the captured event callback until after the real game handler has changed realm.
  const timers=[];b.context.setTimeout=fn=>timers.push(fn);
  button.handlers.click();b.state.player.realm++;timers.shift()();assert.deepEqual(JSON.parse(JSON.stringify(b.calls.at(-1))),['burst',true]);
});

test('VFX host copies no canvases while hidden, paused, or producing, and resumes only when active',()=>{
  const b=boot(),fx=b.context.FXJGameVFX;
  b.poll();
  assert(fx.status.copies>0,'The running cultivation baseline should copy VFX layers');
  for(const change of [
    s=>s.activity.type='production',
    s=>s.clock.paused=true,
    s=>s.simulation.pending={id:'needDecision'},
    s=>s.lifeControl.ended=true
  ]){
    const original=JSON.parse(JSON.stringify(b.state));
    change(b.state);
    const before=fx.status.copies;
    b.poll();
    assert.equal(fx.status.copies,before,'Hidden mode unexpectedly copied canvases');
    assert.equal(fx.status.rendering,false);
    b.state=original;
    b.poll();
    assert(fx.status.copies>before,'Cultivation did not resume copying');
  }
  b.elements.get('screen-view').classList.remove('hidden');
  const pageCount=fx.status.copies;b.poll();assert.equal(fx.status.copies,pageCount);
  b.elements.get('screen-view').classList.add('hidden');
  b.poll();assert(fx.status.copies>pageCount);
  fx.enable(false);
  const disabled=fx.status.copies;b.poll();assert.equal(fx.status.copies,disabled);
  fx.enable(true);b.poll();assert(fx.status.copies>disabled);
  b.state.activity.type='production';b.poll();
  const beforeBurst=fx.status.copies;fx.playBreakthrough(true);
  assert.equal(fx.status.rendering,true,'Breakthrough must resume the suspended renderer immediately');
  b.poll();assert(fx.status.copies>beforeBurst);
});
