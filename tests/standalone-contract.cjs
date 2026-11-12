'use strict';
// HTTP smoke for the standalone fixture. This is not a WebGL visual or FXJ gameplay test.
const assert=require('node:assert/strict');
const http=require('node:http');
const path=require('node:path');
const fs=require('node:fs');
const vm=require('node:vm');
const {server}=require('../workshop/dev-server.cjs');
const dir=path.resolve(__dirname,'..');
for(const name of ['workshop/renderer-v2.2.1.html','workshop/vfx-bake-export.js','integrations/html/preview-fixture.html']){
 assert(fs.existsSync(path.join(dir,name)),'Missing '+name);
}
function get(endpoint,port){
 return new Promise((resolve,reject)=>{
  const req=http.get({hostname:'127.0.0.1',port,path:endpoint,headers:{Host:'127.0.0.1:'+(process.env.FXJ_VFX_PORT||8787)}},res=>{
   const parts=[];res.on('data',b=>parts.push(b));res.on('end',()=>resolve({status:res.statusCode,body:Buffer.concat(parts).toString('utf8')}));
  });req.on('error',reject);
 });
}
(async()=>{
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
 try{
  const port=server.address().port;
  const editor=await get('/editor',port);
  assert.equal(editor.status,200,'Editor route');
  assert(editor.body.includes('renderer')||editor.body.includes('__FXJ_VFX_EDITOR'),'Editor HTML missing runtime');
  assert(editor.body.includes('/vfx/vfx-bake-export.js'),'Bake exporter not loaded in editor');
  const game=await get('/game',port);
  assert.equal(game.status,200,'Standalone preview route');
  assert(game.body.includes('NOT FXJ GAME'),'Game preview is not clearly marked as fixture');
  assert(game.body.includes('data-fxj-module="game-vfx-runtime.js"'),'Game preview did not receive VFX host');
  const perf=await get('/perf',port);
  assert.equal(perf.status,200,'Performance route');
  const exporter=await get('/vfx/vfx-bake-export.js',port);
  assert.equal(exporter.status,200,'Exporter JS route');
  const accept=await get('/acceptance',port);
  assert.equal(accept.status,200,'Acceptance dashboard route');
  assert(accept.body.includes('/acceptance/editor'),'Acceptance dashboard must load isolated iframe');
  const isolated=await get('/acceptance/editor',port);
  assert.equal(isolated.status,200,'Read-only editor route');
  assert(isolated.body.includes('/vfx/vfx-bake-export.js'),'Read-only editor must expose bake UI');
  assert(!isolated.body.includes('<script src="/vfx/editor-publish.js"></script>'),'Read-only editor MUST NOT load autosave/publish script');
  const visual=await get('/acceptance/visual-acceptance.js',port);
  assert.equal(visual.status,200,'Browser acceptance logic route');
  assert(visual.body.includes("api.restore(snapshot)"),'Visual acceptance must restore editor state');
  assert(visual.body.includes("rendererInfo(doc)"),'Visual acceptance must report actual WebGL2 renderer');
  assert(!visual.body.includes("fetch('/api/publish'")&&!visual.body.includes("fetch('/api/draft'"),'Visual acceptance must not write profiles');
  new vm.Script(visual.body,{filename:'visual-acceptance.js'});
  const m1=await get('/m1',port);
  assert([200,503].includes(m1.status),'M1 route unavailable');
  if(m1.status===200){
    assert(m1.body.includes('FXJ VFX'),'M1 build HTML missing');
    const asset=m1.body.match(/src="(\/m1\/assets\/[A-Za-z0-9_.-]+\.js)"/);
    assert(asset,'M1 compiled JS unavailable');
    assert.equal((await get(asset[1],port)).status,200,'M1 static JS route');
    assert.equal((await get('/m1/assets/../../workshop/profile-store.cjs',port)).status,404,'Prevent M1 asset traversal');
  }
  const uiLab=await get('/ui-lab',port);
  assert([200,503].includes(uiLab.status),'UI edge laboratory route unavailable');
  if(uiLab.status===200){
    assert(uiLab.body.includes('UI 轮廓特效实验室'),'UI lab HTML missing');
    const compiled=uiLab.body.match(/src="(\/m1\/assets\/[A-Za-z0-9_.-]+\.js)"/);
    assert(compiled,'UI lab compiled JS missing');
    assert.equal((await get(compiled[1],port)).status,200,'UI lab JS must be served as module');
    assert(!uiLab.body.includes('editor-publish.js'),'UI lab must never inject legacy autosave');
  }
  assert.equal((await get('/m1/assets/no-such-file.js',port)).status,404,'Unknown asset must 404');
  console.log('PASS standalone HTTP: /editor, /game, /acceptance, optional built /m1 and /ui-lab');
 }finally{await new Promise((resolve,reject)=>server.close(e=>e?reject(e):resolve()));}
})().catch(e=>{console.error(e);process.exitCode=1;});
