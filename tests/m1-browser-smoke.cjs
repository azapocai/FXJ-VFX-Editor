#!/usr/bin/env node
// M1-01B Chrome smoke: selection/time sampling must remain non-mutating even with editable Inspector.
'use strict';
const fs=require('node:fs');
const endpoint=process.env.CHROME_DEBUG_URL||'http://127.0.0.1:9222';
const targetUrl=process.env.M1_URL||'http://127.0.0.1:8787/m1';
const deadline=Date.now()+60000;
let ws,target,id=0;
const pending=new Map(),errors=[];
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function call(method,params={}){return new Promise((resolve,reject)=>{const n=++id;pending.set(n,{resolve,reject});ws.send(JSON.stringify({id:n,method,params}));});}
async function evalJS(expr){const out=await call('Runtime.evaluate',{expression:expr,returnByValue:true,awaitPromise:true,userGesture:true});if(out.exceptionDetails)throw Error(out.exceptionDetails.text);return out.result?.value;}
async function main(){
 const res=await fetch(endpoint+'/json/new?about:blank',{method:'PUT'});
 if(!res.ok)throw Error('Chrome target failed: '+res.status);
 target=await res.json();ws=new WebSocket(target.webSocketDebuggerUrl);
 await new Promise((resolve,reject)=>{ws.addEventListener('open',resolve,{once:true});ws.addEventListener('error',reject,{once:true});});
 ws.addEventListener('message',event=>{
  const m=JSON.parse(event.data);
  if(m.id){const p=pending.get(m.id);if(!p)return;pending.delete(m.id);m.error?p.reject(Error(m.error.message)):p.resolve(m.result||{});}
  else if(m.method==='Runtime.exceptionThrown')errors.push(m.params?.exceptionDetails?.text||'Unknown JS exception');
 });
 await call('Page.enable');await call('Runtime.enable');await call('Page.navigate',{url:targetUrl});
 let state={};
 for(let i=0;i<170&&Date.now()<deadline;i++){
  await sleep(150);
  state=await evalJS("(()=>{const d=document;return {loaded:d.readyState==='complete',heading:d.querySelector('.inspector h2')?.textContent||'',count:d.querySelectorAll('#m1route option').length,renderer:d.querySelector('footer')?.textContent||'',frame:!!d.querySelector('iframe.legacy')?.contentWindow?.__FXJ_VFX_EDITOR,enabled:d.querySelectorAll('.control input[type=range]:not(:disabled)').length,notice:d.querySelector('aside p[role=status]')?.textContent||''}})()");
  if(state.loaded&&state.frame&&state.count===16&&state.enabled===3)break;
 }
 const checks={
  vueAppLoaded:!!state.loaded&&state.heading.includes('Inspector'),
  realRoutes:state.count===16,
  editableWhitelistOnly:state.enabled===3,
  isolatedRenderer:!!state.frame,
  noAutoSaveScript:await evalJS("!document.querySelector('iframe.legacy').contentDocument.querySelector('script[src=\"/vfx/editor-publish.js\"]')")
 };
 if(!checks.vueAppLoaded||!checks.realRoutes)throw Error('M1 did not initialize '+JSON.stringify(state));
 const before=await evalJS("(()=>{const iframe=document.querySelector('iframe.legacy');const editor=iframe.contentWindow.__FXJ_VFX_EDITOR;return {config:JSON.stringify(editor.getConfig()),undo:editor.history().undo,route:document.getElementById('m1route').value,preview:document.querySelector('.statusbar').textContent}})()");
 const changed=await evalJS("(()=>{const sel=document.getElementById('m1route');sel.value='2';sel.dispatchEvent(new Event('change',{bubbles:true}));const slider=document.querySelector('.timeline input');slider.value='1.6';slider.dispatchEvent(new Event('input',{bubbles:true}));return true})()");
 await sleep(350);
 const after=await evalJS("(()=>{const iframe=document.querySelector('iframe.legacy');const editor=iframe.contentWindow.__FXJ_VFX_EDITOR;return {config:JSON.stringify(editor.getConfig()),undo:editor.history().undo,route:document.getElementById('m1route').value,preview:document.querySelector('.statusbar').textContent,backend:document.querySelector('footer').textContent}})()");
 checks.routeSwitch=changed&&after.route==='2';
 checks.timelineSeek=after.preview.includes('1.60s');
 checks.noConfigMutation=before.config===after.config;
 checks.noUndoHistoryMutation=before.undo===after.undo;
 checks.noJsExceptions=errors.length===0;
 const report={schema:'FXJ_M1_01B_READ_SELECTION_CHROME_SMOKE',at:new Date().toISOString(),url:targetUrl,source:'M1 candidate',checks,before:{undo:before.undo,route:before.route},after:{undo:after.undo,route:after.route,preview:after.preview},errors,legacyBackend:state.renderer};
 const file='/workspace/vfx-m0-validation-snapshot/m1-browser-smoke-report.json';
 fs.writeFileSync(file,JSON.stringify(report,null,2)+'\n');
 console.log(JSON.stringify({checks,errors,report:file,backend:state.renderer},null,2));
 if(!Object.values(checks).every(Boolean))process.exitCode=2;
}
main().catch(e=>{console.error('FAILED: '+String(e.stack||e));process.exitCode=1;}).finally(async()=>{try{ws?.close()}catch(_){}try{if(target?.id)await fetch(endpoint+'/json/close/'+target.id)}catch(_){}});
