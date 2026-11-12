/* FXJ-001 local workshop. Automatic draft, explicit publish; cannot run from offline file://. */
(()=>{
 'use strict';
 const editor=window.__FXJ_VFX_EDITOR;
 const group=document.getElementById('exportConfigBtn')?.parentElement;
 if(!group||!editor){console.warn('[FXJ VFX] Editor API unavailable');return;}
 const publish=document.createElement('button'),open=document.createElement('button');
 publish.type=open.type='button';publish.id='fxjPublishToGame';publish.textContent='发布到《符仙纪》游戏';
 open.textContent='在游戏中预览';
 publish.style.cssText='background:#155575;border:1px solid #8ddafa;color:white;font-weight:bold;';
 group.prepend(open);group.prepend(publish);
 const status=document.createElement('div');status.setAttribute('role','status');status.style.cssText='padding:8px 3px;font:12px/1.5 sans-serif;color:#a8ddea;';
 status.textContent='连接本地配置仓库…';group.after(status);
 let savedHash='',booting=true,saving=false,queued=false,working=false,lastPublishedHash='';
 const getConfig=()=>editor.getConfig();
 const digest=()=>JSON.stringify(getConfig());
 function info(s,bad=false){status.textContent=s;status.style.color=bad?'#ffaeab':'#a8ddea';}
 async function api(url,config){
   const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json','X-FXJ-Local-Publish':'1'},body:JSON.stringify({config})});
   const v=await r.json();if(!r.ok||!v.ok)throw Error(v.error||'发布失败');return v;
 }
 async function saveDraft(){
   if(booting||saving||working){queued=true;return;}
   const hash=digest();if(hash===savedHash)return;
   saving=true;
   try{await api('/api/draft',getConfig());savedHash=hash;info(hash===lastPublishedHash?'已发布到游戏':'草稿已自动保存 · 游戏仍保持上一次发布的版本');}
   catch(e){info('草稿保存失败：'+e.message,true);}finally{saving=false;if(queued){queued=false;setTimeout(saveDraft,1000);}}
 }
 async function publishNow(){
   if(working)return;
   working=true;publish.disabled=true;info('正在发布当前 16 条流束配置…');
   // Serialize writes: a pending draft autosave must not land after publication.
   while(saving)await new Promise(resolve=>setTimeout(resolve,40));
   try{
     const config=getConfig(),hash=JSON.stringify(config);
     const r=await api('/api/publish',config);
     savedHash=lastPublishedHash=hash;
     info('已发布到游戏（启用 '+r.enabled+'/16 条）。刷新游戏预览页即可查看。');
   }catch(e){info('发布失败：'+e.message,true);}finally{working=false;publish.disabled=false;}
 }
 publish.addEventListener('click',publishNow);
 open.addEventListener('click',()=>window.open('/game?fxjVfxDebug=1','fxj-game'));
 async function boot(){
   try{
     const r=await fetch('/api/profile',{cache:'no-store'});
     if(!r.ok)throw Error('无法连接本地配置服务');
     const data=await r.json();
     if(data.published)lastPublishedHash=JSON.stringify(data.published);
     if(data.draft||data.published){const profile=data.draft||data.published;editor.loadConfig(profile);savedHash=digest();}
     info(data.draft?'已恢复本地草稿（尚未必是游戏发布版）':data.published?'已读取游戏已发布配置':'新配置，编辑时自动保存草稿；点击“发布到游戏”才更新游戏');
   }catch(e){info('连接失败：请通过 START_VFX_WORKSHOP.cmd 启动工作台。'+e.message,true);}
   finally{booting=false;}
 }
 boot();
 setInterval(saveDraft,1800);
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')saveDraft();});
})();
