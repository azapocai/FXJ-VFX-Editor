'use strict';
// HTTP smoke for the standalone fixture. This is not a WebGL visual or FXJ gameplay test.
const assert=require('node:assert/strict');
const http=require('node:http');
const path=require('node:path');
const fs=require('node:fs');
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
  const a0=await get('/a0',port);
  assert.equal(a0.status,200,'A0 periodic experiment route');
  assert(a0.body.includes('FXJ 灵气循环 A0'),'A0 HTML missing scope label');
  const a0Source=await get('/a0/core.js',port);
  assert.equal(a0Source.status,200,'A0 algorithm module route');
  assert(a0Source.body.includes('seamReport'),'A0 algorithm module missing');
  const exporter=await get('/vfx/vfx-bake-export.js',port);
  assert.equal(exporter.status,200,'Exporter JS route');
  console.log('PASS standalone HTTP: /editor, /game fixture, /perf, /a0 and editor-only exporter');
 }finally{await new Promise((resolve,reject)=>server.close(e=>e?reject(e):resolve()));}
})().catch(e=>{console.error(e);process.exitCode=1;});
