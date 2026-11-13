#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path');
const endpoint=process.env.CHROME_DEBUG_URL||'http://127.0.0.1:9222';
const url=process.env.UI_LAB_URL||'http://127.0.0.1:8787/ui-lab';
const targetDir=process.env.UI_LAB_DOWNLOAD_DIR||path.resolve(process.cwd(),'ui-lab-test-output');
let target,ws,id=0;const pending=new Map(),errors=[],posts=[],network=[];
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function cdp(method,params={}){const i=++id;return new Promise((resolve,reject)=>{pending.set(i,{resolve,reject});ws.send(JSON.stringify({id:i,method,params}));});}
async function evaluate(expression){
 const m=await cdp('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true,userGesture:true});
 if(m.exceptionDetails)throw Error('Page: '+m.exceptionDetails.text);
 return m.result?.value;
}
async function main(){
 fs.mkdirSync(targetDir,{recursive:true});
 const response=await fetch(endpoint+'/json/new?about:blank',{method:'PUT'});
 if(!response.ok)throw Error('cannot open Chrome CDP target');
 target=await response.json();
 ws=new WebSocket(target.webSocketDebuggerUrl);
 await new Promise((resolve,reject)=>{ws.addEventListener('open',resolve,{once:true});ws.addEventListener('error',reject,{once:true})});
 ws.addEventListener('message',evt=>{
  const m=JSON.parse(evt.data);
  if(m.id){const t=pending.get(m.id);if(!t)return;pending.delete(m.id);
   m.error?t.reject(Error(m.error.message)):t.resolve(m.result||{});}
  else if(m.method==='Runtime.exceptionThrown')errors.push(m.params?.exceptionDetails?.exception?.description||m.params?.exceptionDetails?.text||'exception');
  else if(m.method==='Network.requestWillBeSent'&&m.params?.request?.method==='POST')posts.push(m.params.request.url);
  else if(m.method==='Network.responseReceived')network.push({url:m.params?.response?.url,status:m.params?.response?.status});
  else if(m.method==='Runtime.consoleAPICalled')errors.push('console '+m.params?.type+' '+m.params?.args?.map(x=>x.value||x.description).join(' | '));
 });
 await cdp('Page.enable');await cdp('Runtime.enable');await cdp('Network.enable');
 await cdp('Page.setDownloadBehavior',{behavior:'allow',downloadPath:targetDir});
 await cdp('Page.navigate',{url});
 let state={};
 for(let i=0;i<100;i++){
  await wait(180);
  state=await evaluate("(()=>({ready:document.readyState,heading:document.querySelector('h1')?.textContent,canvas:!!document.querySelector('.effect-layer'),notices:document.querySelector('.notice')?.textContent||'',options:document.querySelectorAll('.modegrid button').length}))()");
  if(state.heading&&state.options===3&&state.canvas)break;
 }
 if(!state.heading){const diag=await evaluate("(()=>({body:document.body.innerHTML.slice(0,700),resources:performance.getEntriesByType('resource').map(x=>x.name)}))()");throw Error('Vue lab not loaded '+JSON.stringify(state)+' browser errors '+errors.join('|')+' NETWORK '+JSON.stringify(network)+' DIAG '+JSON.stringify(diag));}
 const initial=await evaluate("(()=>{const c=document.querySelector('canvas.effect-layer');const a=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let filled=0,transparent=0;for(let i=3;i<a.length;i+=4){if(a[i])filled++;else transparent++;}const m=document.querySelector('canvas.icon-layer').getContext('2d').getImageData(0,0,512,512);let minX=512,maxX=0,minY=512,maxY=0,maskCount=0;for(let y=0;y<512;y++)for(let x=0;x<512;x++){const n=(y*512+x)*4+3;if(m.data[n]>=96){maskCount++;minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y)}}const occupancy=maskCount/Math.max(1,(maxX-minX+1)*(maxY-minY+1));return {head:document.querySelector('h1').textContent,info:document.querySelector('.notice')?.textContent,mask:document.querySelector('.fxlab-checks').textContent,maskOccupancy:occupancy,maskCount,filled,transparent}})()");
 if(initial.filled<400)throw Error('No alpha FX pixels: '+JSON.stringify(initial));
 if(initial.transparent<1000)throw Error('FX canvas unexpectedly opaque');
 await evaluate("(()=>{if(!window.__flameBezierHooked){const original=CanvasRenderingContext2D.prototype.bezierCurveTo;window.__flameBezierCount=0;CanvasRenderingContext2D.prototype.bezierCurveTo=function(...args){window.__flameBezierCount++;return original.apply(this,args)};window.__flameBezierHooked=true;}return true})()");
 const modes={};
 for(const label of ['轮廓辉光','沿边流光','边缘灵焰']){
  await evaluate("(()=>{const b=[...document.querySelectorAll('.modegrid button')].find(x=>x.textContent.includes("+JSON.stringify(label)+"));b.click();return true})()");
  await wait(400);
  modes[label]=await evaluate("(()=>({active:[...document.querySelectorAll('.modegrid button')].find(x=>x.classList.contains('selected'))?.textContent,notice:document.querySelector('.notice')?.textContent,alpha:document.querySelector('canvas.effect-layer').getContext('2d').getImageData(256,120,1,1).data[3],bezier:window.__flameBezierCount||0}))()");
 }
 const fireShape=await evaluate("(()=>{const source=document.querySelector('canvas.effect-layer');const data=source.getContext('2d').getImageData(0,0,512,512).data;let pixels=0,minX=512,maxX=0,minY=512,maxY=0;for(let y=0;y<512;y++)for(let x=0;x<512;x++){if(data[(y*512+x)*4+3]){pixels++;minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y)}}const scaled={};for(const size of [256,128]){const c=document.createElement('canvas');c.width=c.height=size;const ctx=c.getContext('2d');ctx.drawImage(source,0,0,size,size);const a=ctx.getImageData(0,0,size,size).data;let count=0;for(let i=3;i<a.length;i+=4)if(a[i])count++;scaled[size]=count;}return {pixels,bounds:{minX,maxX,minY,maxY},centerAlpha:data[(256*512+256)*4+3],scaled,bezier:window.__flameBezierCount||0,controls:[...document.querySelectorAll('.paramrow label')].map(x=>x.textContent.replace(/\\s+/g,' ').trim())}})()");
 // Simulate a user-provided PNG with a concave star silhouette. The source never posts to a server.
 const uploaded=await evaluate("(async()=>{const c=document.createElement('canvas');c.width=c.height=180;const ctx=c.getContext('2d');ctx.fillStyle='#d3b566';ctx.beginPath();for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,r=i%2===0?80:40;const x=90+Math.cos(a)*r,y=90+Math.sin(a)*r;if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y)}ctx.closePath();ctx.fill();const blob=await new Promise(resolve=>c.toBlob(resolve,'image/png'));const file=new File([blob],'test-star-icon.png',{type:'image/png'});const dt=new DataTransfer();dt.items.add(file);const input=document.querySelector('input[type=file]');input.files=dt.files;input.dispatchEvent(new Event('change',{bubbles:true}));return {size:file.size}})()");
 await wait(950);
 const uploadState=await evaluate("(()=>({asset:document.querySelector('.tag')?.textContent||'',contour:document.querySelector('.fxlab-checks')?.textContent||'',error:document.querySelector('.notice')?.textContent||''}))()");
 // Pause first to keep an unchanging snapshot while checking endpoint exactness.
 await evaluate("(()=>{const p=[...document.querySelectorAll('.fxlab-playbar button')][0];if(p.textContent.includes('暂停'))p.click();return true})()");
 const loop=await evaluate("(async()=>{const base=document.querySelector('.effect-layer');const c=base.getContext('2d');const slider=document.querySelector('.fxlab-playbar input[type=range]');slider.value='0';slider.dispatchEvent(new Event('input',{bubbles:true}));const a=c.getImageData(0,0,512,512).data.slice();slider.value='3';slider.dispatchEvent(new Event('input',{bubbles:true}));const b=c.getImageData(0,0,512,512).data;let diff=0;for(let i=0;i<a.length;i++)if(a[i]!==b[i])diff++;slider.value='2.99';slider.dispatchEvent(new Event('input',{bubbles:true}));const before=c.getImageData(0,0,512,512).data.slice();slider.value='0.01';slider.dispatchEvent(new Event('input',{bubbles:true}));const after=c.getImageData(0,0,512,512).data;let nearChanged=0,nearDelta=0;for(let i=3;i<before.length;i+=4){const d=Math.abs(before[i]-after[i]);if(d>64)nearChanged++;nearDelta+=d;}return {diff,alphaAt3:b[3],nearChanged,nearDelta:nearDelta/(before.length/4),notice:document.querySelector('.notice').textContent}})()");
 for(const file of fs.readdirSync(targetDir))if(/^FXJ_UI_EDGE_FX_.*_24frames\.zip$/.test(file))fs.unlinkSync(path.join(targetDir,file));
 await evaluate("(()=>{const b=[...document.querySelectorAll('.downloadbar button')].find(x=>x.textContent.includes('24 帧'));b.click();return true})()");
 let exportResult=null;
 for(let i=0;i<280;i++){
  await wait(150);
  exportResult=await evaluate("(()=>({button:document.querySelector('.downloadbar button.primary')?.textContent,notice:document.querySelector('.notice')?.textContent||''}))()");
  const zip=fs.readdirSync(targetDir).find(x=>x.endsWith('24frames.zip'));
  if(zip && !exportResult.button?.includes('烘焙中')){exportResult.zip=zip;exportResult.zipBytes=fs.statSync(path.join(targetDir,zip)).size;break;}
  if(exportResult.notice?.includes('错误')||exportResult.notice?.includes('Error'))break;
 }
 const requiredFireControls=['火舌数量','火焰高度','火舌宽度','卷曲扰动','边缘附着强度','火星数量'];
 const checks={pageLoaded:!!state.heading&&state.options===3, contourNotRectangle:initial.maskOccupancy<.92 && initial.maskOccupancy>.3,pixelsTransparent:initial.filled>400&&initial.transparent>1000,
  allModesActive:Object.entries(modes).every(([key,v])=>v.active.includes(key)),
  flameTongueGeometry:fireShape.bezier>=24&&fireShape.pixels>400,
  fireControlsVisible:requiredFireControls.every(label=>fireShape.controls.some(text=>text.includes(label))),
  fireSurvivesDownscale:fireShape.scaled[256]>20&&fireShape.scaled[128]>5,
  flameConfinedToUi:fireShape.bounds.minX>32&&fireShape.bounds.maxX<480&&fireShape.bounds.minY>32&&fireShape.bounds.maxY<480&&fireShape.centerAlpha<32,
  uploadedPngContour:uploaded.size>200&&uploadState.asset==='test-star-icon.png'&&uploadState.contour.includes('闭合路径')&&!uploadState.error.includes('失败'),
  exactLoopEndpoint:loop.diff===0,
  nearLoopContinuity:loop.nearChanged<14000&&loop.nearDelta<12,
  zipDownloaded:!!exportResult.zip&&exportResult.zipBytes>2000,
  noErrors:errors.length===0,
  noPostRequests:posts.length===0};
 const report={schema:'FXJ_UI_EDGE_P1_FLAME_BROWSER_SMOKE',timestamp:new Date().toISOString(),state,initial,modes,fireShape,uploaded,uploadState,loop,exportResult,checks,errors,posts};
 const reportPath=process.env.UI_LAB_REPORT||path.join(targetDir,'ui-lab-smoke-report.json');
 fs.writeFileSync(reportPath,JSON.stringify(report,null,2)+'\n');
 console.log(JSON.stringify({checks,initial,loop,exportResult,errors,posts,reportPath},null,2));
 if(!Object.values(checks).every(Boolean))process.exitCode=2;
}
main().catch(e=>{console.error('FAILED '+String(e.stack||e));process.exitCode=1}).finally(async()=>{
 try{ws?.close();}catch(e){}
 try{if(target?.id)await fetch(endpoint+'/json/close/'+target.id)}catch(e){}
});
