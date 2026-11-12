#!/usr/bin/env node
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const endpoint=process.env.CHROME_DEBUG_URL||'http://127.0.0.1:9222';
const previewUrl=process.env.M1_URL||'http://127.0.0.1:8787/m1';
let target,ws,id=0;
const tasks=new Map(),exceptions=[],writes=[];
const pause=ms=>new Promise(done=>setTimeout(done,ms));
async function command(method,params={}){
 const n=++id;
 return new Promise((resolve,reject)=>{tasks.set(n,{resolve,reject});ws.send(JSON.stringify({id:n,method,params}));});
}
async function evalCode(code){
 const r=await command('Runtime.evaluate',{expression:code,returnByValue:true,awaitPromise:true,userGesture:true});
 if(r.exceptionDetails)throw Error(r.exceptionDetails.text);
 return r.result?.value;
}
async function snapshot(){
 return evalCode("(()=>{const f=document.querySelector('iframe.legacy');const c=f.contentWindow.__FXJ_VFX_EDITOR.getConfig();return {config:JSON.stringify(c),width:c.routes[0].width,messages:[...document.querySelectorAll('[role=alert]')].map(x=>x.textContent),buttons:[...document.querySelectorAll('button')].map(x=>x.textContent.trim()),footer:document.querySelector('footer')?.textContent||'',sliders:[...document.querySelectorAll('aside input[type=range]')].map(x=>({value:x.value,disabled:x.disabled}))}})()");
}
async function clickByText(needle){
 return evalCode("(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes("+JSON.stringify(needle)+"));if(!b)throw Error('Missing button');b.click();return true})()");
}
async function main(){
 const r=await fetch(endpoint+'/json/new?about:blank',{method:'PUT'});target=await r.json();
 ws=new WebSocket(target.webSocketDebuggerUrl);
 await new Promise((resolve,reject)=>{ws.addEventListener('open',resolve,{once:true});ws.addEventListener('error',reject,{once:true})});
 ws.addEventListener('message',e=>{
  const msg=JSON.parse(e.data);
  if(msg.id){const task=tasks.get(msg.id);if(!task)return;tasks.delete(msg.id);
   msg.error?task.reject(Error(msg.error.message)):task.resolve(msg.result||{});}
  else if(msg.method==='Runtime.exceptionThrown')exceptions.push(msg.params?.exceptionDetails?.text||'JS exception');
  else if(msg.method==='Network.requestWillBeSent'&&msg.params?.request?.method==='POST')writes.push(msg.params.request.url);
 });
 await command('Page.enable');await command('Runtime.enable');await command('Network.enable');
 await command('Page.navigate',{url:previewUrl});
 let baseline;
 for(let i=0;i<130;i++){
  await pause(160);
  try{const s=await snapshot();if(s.sliders.length>=3&&!s.sliders[0].disabled){baseline=s;break}}catch(e){}
 }
 if(!baseline)throw Error('M1 editor did not initialize');
 const oldWidth=baseline.width,newWidth=oldWidth<100?oldWidth+0.5:oldWidth-0.5;
 await evalCode("(()=>{const x=document.querySelector('aside input[type=range]');x.value="+newWidth+";x.dispatchEvent(new Event('change',{bubbles:true}));return true})()");
 await pause(650);const changed=await snapshot();
 await clickByText('撤销 (');await pause(500);const undone=await snapshot();
 await clickByText('重做 (');await pause(500);const redone=await snapshot();
 await clickByText('恢复载入版本');await pause(500);const reset=await snapshot();
 const checks={
  changed:changed.width===newWidth,
  differentFromBaseline:changed.config!==baseline.config,
  undoExact:undone.config===baseline.config,
  redoExact:redone.config===changed.config,
  resetExact:reset.config===baseline.config,
  noUiError:[changed,undone,redone,reset].every(x=>x.messages.length===0),
  noBrowserException:exceptions.length===0,
  noApiWrites:writes.length===0,
  noPublishButton:!baseline.buttons.some(x=>x.includes('发布到游戏')) && baseline.buttons.some(x=>x.includes('下载未发布候选'))
 };
 const report={checks,values:{baseline:oldWidth,changed:changed.width,undone:undone.width,redone:redone.width,reset:reset.width},errors:{browser:exceptions,writes,ui:[changed.messages,undone.messages,redone.messages,reset.messages]},date:new Date().toISOString()};
 fs.writeFileSync(process.env.M1_SMOKE_REPORT||path.join(process.cwd(),'m1-01b-browser-report.json'),JSON.stringify(report,null,2)+'\n');
 console.log(JSON.stringify(report,null,2));
 if(!Object.values(checks).every(Boolean))process.exitCode=2;
}
main().catch(e=>{console.error(String(e.stack||e));process.exitCode=1}).finally(async()=>{try{ws?.close()}catch(e){};try{if(target?.id)await fetch(endpoint+'/json/close/'+target.id)}catch(e){}});
