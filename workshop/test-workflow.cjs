'use strict';
// Local publish/backup/schema regression; uses only an isolated temporary directory.
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),vm=require('node:vm');
const {validate,write,read,backupLocalProfiles,DRAFT,PUBLISHED,BACKUPS,ROUTE_NAMES}=require('./profile-store.cjs');
const {compose}=require('./bundle.cjs');
const {authorized}=require('./dev-server.cjs');
const working=fs.mkdtempSync(path.join(os.tmpdir(),'fxj-vfx-workflow-'));
const material={mistStrength:1,silkStrength:1,fiberStrength:1,highlightStrength:1,edgeSoftness:1,highlightLength:1,highlightRate:1,brushStrength:1,vaporCurl:1,pearlSheen:1,microDust:1};
const particles={particleSize:1,particleBrightness:1,intakeParticleBoost:1,particleAcceleration:1};
const config={
  schema:'FXJ_VFX_CONFIG',version:3,stage:{width:750,height:1334},
  settings:{brightness:1.55,glow:1,actorLightStrength:.5,streamCount:5},
  motion:{mode:'idle',duration:10,loop:false,burstEnabled:true,burstPeak:.82,burstPower:2.2,burstStreams:12},
  tracks:{},
  routes:ROUTE_NAMES.map((name,i)=>({
    name,kind:i<3?'orbit':'intake',group:i<3?'main':'intake',enabled:i<5,
    knots:[[100,100],[150,130],[200,160],[375,736]],depth:[0,.1,.3,1],
    width:9,intensity:1,seed:i,echo:0,hue:[.3,.7,1],
    visual:{material:{...material},particles:{...particles},absorb:{pull:1,coreGain:1}}
  }))
};
function mutate(fn){const v=JSON.parse(JSON.stringify(config));fn(v);return v;}
try{
 assert.equal(validate(config).routes.length,16);
 assert.throws(()=>validate({...config,routes:config.routes.slice(0,15)}),/16 条/);
 assert.throws(()=>validate(mutate(v=>v.routes[0].name='unexpected')),/名称、顺序/);
 assert.throws(()=>validate(mutate(v=>v.routes[0].knots=v.routes[0].knots.slice(0,2))),/控制点/);
 assert.throws(()=>validate(mutate(v=>v.routes[0].knots[0][0]=950)),/控制点/);
 assert.throws(()=>validate(mutate(v=>v.routes[0].depth[0]=9)),/深度/);
 assert.throws(()=>validate(mutate(v=>delete v.routes[0].visual.material.edgeSoftness)),/edgeSoftness/);
 assert.throws(()=>validate(mutate(v=>v.routes[0].visual.absorb.pull=7)),/pull/);
 assert.throws(()=>validate(mutate(v=>v.routes[0].group='spell')),/类型/);
 assert.throws(()=>validate(mutate(v=>v.settings.streamCount=16)),/streamCount/);
 assert.throws(()=>validate(mutate(v=>v.motion.burstPower=99)),/演示/);
 assert.throws(()=>validate(mutate(v=>v.tracks['rear-breath']={spawnTime:4})),/travelTime/);
 const evil=mutate(()=>{});Object.defineProperty(evil.settings,'__proto__',{value:'attack',enumerable:true});
 assert.throws(()=>validate(evil),/危险字段/);

 // A published profile must never silently erase the previous published bytes or local draft.
 write(working,DRAFT,config);
 const originalDraft=fs.readFileSync(path.join(working,DRAFT));
 write(working,PUBLISHED,config);
 const previousPublished=fs.readFileSync(path.join(working,PUBLISHED));
 assert.equal(read(working,PUBLISHED).routes.filter(r=>r.enabled).length,5);
 const edited=mutate(v=>v.settings.brightness=.91);
 write(working,PUBLISHED,edited);
 assert.equal(read(working,PUBLISHED).settings.brightness,.91);
 const files=fs.readdirSync(path.join(working,BACKUPS));
 assert(files.some(n=>n.endsWith('-manifest.json')),'No backup manifest');
 assert(files.some(n=>n.endsWith('-'+PUBLISHED)),'No previously published backup');
 assert(files.some(n=>n.endsWith('-'+DRAFT)),'No draft backup');
 assert(files.some(n=>n.endsWith('-'+PUBLISHED) && fs.readFileSync(path.join(working,BACKUPS,n)).equals(previousPublished)),'Published bytes were not preserved');
 assert(files.some(n=>n.endsWith('-'+DRAFT) && fs.readFileSync(path.join(working,BACKUPS,n)).equals(originalDraft)),'Draft bytes were not preserved');
 assert(backupLocalProfiles(working)?.entries.length===2,'Manual backup should include both current files');
 assert.throws(()=>write(working,PUBLISHED,mutate(v=>v.routes[0].name='broken')),/名称、顺序/);
 assert.equal(read(working,PUBLISHED).settings.brightness,.91,'Failed publish damaged prior profile');

 const html=compose('<!doctype html><html><body>GAME</body></html>',__dirname,edited);
 assert(html.includes('FXJ_VFX_PRESET')&&html.includes('data-fxj-module="game-vfx-runtime.js"'));
 assert.equal((html.match(/data-fxj-module="game-vfx-runtime.js"/g)||[]).length,1);
 const twice=compose(html,__dirname,edited);
 assert.equal((twice.match(/data-fxj-module="game-vfx-runtime.js"/g)||[]).length,1);
 const runtime=fs.readFileSync(path.join(__dirname,'game-vfx-runtime.js'),'utf8');
 const script=runtime.replace('__FXJ_INLINE_RENDERER_MARKUP__',JSON.stringify(fs.readFileSync(path.join(__dirname,'renderer-v2.2.1.html'),'utf8')).replace(/</g,'\\u003c'));
 new vm.Script(script);
 assert(authorized({method:'GET',headers:{host:'127.0.0.1:8787'}}));
 assert(!authorized({method:'POST',headers:{host:'127.0.0.1:8787'}}));
 assert(authorized({method:'POST',headers:{host:'127.0.0.1:8787',origin:'http://127.0.0.1:8787','x-fxj-local-publish':'1','content-type':'application/json'}}));
 console.log('PASS · v3 editor-compatible profile validation, raw-byte backup/publish rollback safety, bundle idempotency and local POST guards');
}finally{
  for(const name of [DRAFT,PUBLISHED]){
    const p=path.join(working,name);if(fs.existsSync(p))fs.unlinkSync(p);
  }
  const backups=path.join(working,BACKUPS);
  if(fs.existsSync(backups)){
    for(const name of fs.readdirSync(backups))fs.unlinkSync(path.join(backups,name));
    fs.rmdirSync(backups);
  }
  fs.rmdirSync(working);
}
