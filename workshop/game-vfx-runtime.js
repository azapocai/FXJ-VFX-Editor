/* FXJ-001 | Game-side visual integration preview. Injected into a copy of the latest self-contained game index.html.
   HTML integration baseline: the approved v2.2.1 shader stays in an isolated iframe;
   four transparent layers are mirrored into the actual game scene (HTML prototype only).
*/
(function(){
  'use strict';
  if(window.FXJGameVFX)return;
  const ENGINE_MARKUP = __FXJ_INLINE_RENDERER_MARKUP__;
  const USER_PROFILE = window.FXJ_VFX_PRESET || null;
  const $=id=>document.getElementById(id);
  const stage=$('stage'), actor=$('spirit-character'), cushion=$('meditation-cushion'), dan=$('dantian-primary');
  if(!stage||!actor||!dan){console.warn('[FXJ-VFX] Game stage, character or dantian not found');return;}
  const layerSpec=[['behind','fxBehind',2],['actorlight','fxActorLight',5],['front','fxFront',6],['core','fxCore',7]];
  const status={ready:false,active:true,rendering:false,mode:'qi',engine:'pending',copies:0,burst:false,error:'',lastSync:0};
  stage.style.position='relative';
  // Game UI lives at z>=8 in v8.0. Keep painter layers below interactive UI.
  if($('bg'))$('bg').style.zIndex='1';
  actor.style.zIndex='4';
  if(cushion)cushion.style.zIndex='3';
  const layers={};
  for(const [kind,id,z] of layerSpec){
    const c=document.createElement('canvas');
    c.id='fxj-game-'+kind;
    c.width=id==='fxActorLight'?375:750;
    c.height=id==='fxActorLight'?667:1334;
    Object.assign(c.style,{position:'absolute',inset:'0',width:'100%',height:'100%',pointerEvents:'none',zIndex:String(z),background:'transparent'});
    c.setAttribute('aria-hidden','true');
    stage.appendChild(c);layers[kind]={canvas:c,ctx:c.getContext('2d',{alpha:true}),source:id};
  }
  const hud=document.createElement('div');
  hud.id='fxj-game-vfx-hud';
  hud.innerHTML='<span id="fxj-vfx-status">灵气接入中…</span><button id="fxj-vfx-toggle" type="button">隐藏特效</button><button id="fxj-vfx-burst" type="button">预览突破</button>';
  Object.assign(hud.style,{position:'fixed',right:'10px',bottom:'12px',zIndex:'9999',display:'flex',alignItems:'center',gap:'6px',padding:'6px 8px',background:'rgba(4,16,27,.87)',border:'1px solid rgba(127,197,238,.45)',borderRadius:'9px',color:'#c5eaff',font:'11px/1.2 system-ui,Microsoft YaHei,sans-serif',boxShadow:'0 5px 24px #0009'});
  for(const btn of hud.querySelectorAll('button'))Object.assign(btn.style,{padding:'5px 7px',borderRadius:'5px',color:'#d5f5ff',background:'#193647',border:'1px solid #4e8197',cursor:'pointer',font:'11px sans-serif'});
  const showDebugUI=new URLSearchParams(location.search).has('fxjVfxDebug') || window.FXJ_VFX_DEBUG===true;
  if(showDebugUI)document.body.appendChild(hud);
  function showMessage(s){const el=hud.querySelector('#fxj-vfx-status');if(el)el.textContent=s;}
  const frame=document.createElement('iframe');
  frame.id='fxj-vfx-render-worker';frame.title='FXJ VFX private renderer';
  // The 1px iframe is inside the viewport to avoid timer throttling; the editor
  // itself is invisible. Canvases are mirrored, never copied into the game's save.
  Object.assign(frame.style,{position:'fixed',top:'0',left:'0',width:'1px',height:'1px',border:'0',opacity:'0',pointerEvents:'none',zIndex:'-1'});
  document.body.appendChild(frame);
  let bridge=null,internal=null,initialized=false,lastCopy=0,lastPoll=0,lastActorSignature='';
  let baseSettings=null;
  const perf={frameDeltas:[],copyMs:[],lastT:0};
  function retain(arr,x){if(Number.isFinite(x)&&x>=0){arr.push(x);if(arr.length>5000)arr.shift();}}
  function percentile(values,q){if(!values.length)return null;const ordered=values.slice().sort((a,b)=>a-b);return +ordered[Math.min(ordered.length-1,Math.floor((ordered.length-1)*q))].toFixed(3);}
  function metricReport(){const f=perf.frameDeltas,c=perf.copyMs;return {frames:f.length,medianFps:f.length?+(1000/percentile(f,.5)).toFixed(1):null,p95FrameMs:percentile(f,.95),p99FrameMs:percentile(f,.99),over33msPercent:f.length?+(f.filter(v=>v>33.33).length*100/f.length).toFixed(1):null,copyP50Ms:percentile(c,.5),copyP95Ms:percentile(c,.95),copies:c.length,renderer:status.engine};}
  const resetPerf=()=>{perf.frameDeltas.length=0;perf.copyMs.length=0;perf.lastT=0;};
  const sourceCanvases={};
  function currentGame(){try{return window.FXJDemo?.getState?.()||null;}catch(_){return null;}}
  function translateCore(){
    const r=stage.getBoundingClientRect(),b=dan.getBoundingClientRect();
    if(!r.width||!r.height)return;
    const px=(b.left+b.width/2-r.left)/r.width*750;
    const py=(b.top+b.height/2-r.top)/r.height*1334;
    bridge?.setCore(px,py);
  }
  function syncActor(){
    if(!bridge||!actor.complete||!actor.naturalWidth)return;
    const sr=stage.getBoundingClientRect(),ar=actor.getBoundingClientRect();
    if(!sr.width||!sr.height)return;
    const u={left:(ar.left-sr.left)/sr.width*100,top:(ar.top-sr.top)/sr.height*100,width:ar.width/sr.width*100,height:ar.height/sr.height*100};
    const src=actor.currentSrc||actor.src;
    if(!src)return;
    const signature=[src.length,u.left,u.top,u.width,u.height].map(x=>typeof x==='number'?x.toFixed(2):x).join('/');
    if(signature===lastActorSignature)return;
    lastActorSignature=signature;
    bridge.setActor(src,u);
  }
  function setLayersVisible(on){for(const obj of Object.values(layers))obj.canvas.style.display=on?'block':'none';stage.classList.toggle('fxj-vfx-playing',on);}
  function activeHome(){
    // Existing game uses hidden modal/screen surfaces; stop painting while they own the view.
    const screen=$('screen-view'),modal=$('demo-modal');
    return (!screen||screen.classList.contains('hidden'))&&(!modal||modal.classList.contains('hidden'));
  }
  function handleStatus(){
    const s=currentGame(), cultivating=s?.activity?.type==='cultivation'&&!s?.clock?.paused&&!s?.simulation?.pending&&!s?.lifeControl?.ended;
    let mode=cultivating?(s?.activity?.mode||'cycle'):'stopped';
    if(!s)mode='qi'; // display-only fallback for games without exposed state
    if(status.burst){
      if(bridge?.getStatus()?.ended){status.burst=false;bridge.setIdle();}
    }else{
      if(bridge && mode!==status.mode){bridge.setMode(mode);status.mode=mode;}
    }
    const visible=status.active && activeHome() && (mode!=='stopped'||status.burst);
    status.rendering=visible;
    setLayersVisible(visible);
    // Benchmark OFF and gameplay pause must suspend the hidden renderer too.
    bridge?.setPausedForBenchmark(!visible);
    showMessage(!status.ready?'灵气接入中…':status.burst?'突破聚能演出':visible?({qi:'纳气',cycle:'周天',refine:'炼化'}[mode]||'灵气')+' · '+status.engine:'灵气已暂停');
  }
  function copyLayers(){
    if(!status.ready)return;
    for(const [kind,obj] of Object.entries(layers)){
      const sc=sourceCanvases[kind];if(!sc)continue;
      obj.ctx.clearRect(0,0,obj.canvas.width,obj.canvas.height);
      try{obj.ctx.drawImage(sc,0,0,obj.canvas.width,obj.canvas.height);}catch(err){status.error=String(err);}
    }
    status.copies++;
  }
  function runFrame(t){
    if(perf.lastT&&t-perf.lastT<300)retain(perf.frameDeltas,t-perf.lastT);
    perf.lastT=t;
    if(status.ready){
      if(t-lastPoll>250){lastPoll=t;translateCore();syncActor();handleStatus();}
      if(status.rendering&&t-lastCopy>50){const a=performance.now();lastCopy=t;copyLayers();retain(perf.copyMs,performance.now()-a);}
    }
    requestAnimationFrame(runFrame);
  }
  function breakPreview(success=true){
    if(!bridge)return false;
    bridge.startBreakthrough(!!success);
    status.burst=true;status.mode='burst';handleStatus();return true;
  }
  hud.querySelector('#fxj-vfx-toggle').onclick=()=>{status.active=!status.active;hud.querySelector('#fxj-vfx-toggle').textContent=status.active?'隐藏特效':'显示特效';handleStatus();};
  hud.querySelector('#fxj-vfx-burst').onclick=()=>breakPreview(true);
  // Capture the pre-dispatch realm, observe the actual result after game logic handled the click.
  const breakBtn=$('break-btn');
  if(breakBtn){
    breakBtn.addEventListener('click',()=>{
      if(breakBtn.disabled)return;
      const realmBefore=currentGame()?.player?.realm;
      setTimeout(()=>{
        const after=currentGame();if(after&&Number.isFinite(realmBefore))breakPreview(after.player.realm>realmBefore);
      },0);
    },true);
  }
  window.FXJGameVFX={status,playBreakthrough:breakPreview,previewBreakthrough:breakPreview,getPerf:metricReport,resetPerf,
    previewStreamCount(n){
      if(!internal||!bridge)return false;
      const profile=internal.getConfig();
      if(baseSettings)Object.assign(profile.settings,baseSettings);
      n=Math.max(0,Math.min(16,Math.floor(Number(n)||0)));
      profile.routes.forEach((r,i)=>{r.enabled=i<n;});
      internal.loadConfig(profile);bridge.refreshBase(baseSettings);status.mode='';handleStatus();return true;
    },
    refresh:()=>{lastActorSignature='';translateCore();syncActor();handleStatus();},
    enable:v=>{status.active=!!v;handleStatus();},
    getConfig:()=>internal?.getConfig?.(),
    loadConfig:profile=>{internal?.loadConfig?.(profile);baseSettings={...profile.settings};bridge?.refreshBase(baseSettings);status.mode='';handleStatus();},
    getState:currentGame};
  frame.addEventListener('load',()=>{
    try{
      const w=frame.contentWindow,d=frame.contentDocument;
      bridge=w.__FXJ_VFX_BRIDGE;internal=w.__FXJ_VFX_EDITOR;
      if(!bridge||!internal)throw new Error('VFX engine initialization failed');
      Object.assign(sourceCanvases,{
        behind:d.getElementById('fxBehind'),actorlight:d.getElementById('fxActorLight'),front:d.getElementById('fxFront'),core:d.getElementById('fxCore')
      });
      if(USER_PROFILE){try{internal.loadConfig(USER_PROFILE);}catch(e){console.warn('[FXJ VFX] JSON configuration rejected:',e);}}
      baseSettings={...internal.getConfig().settings};bridge.refreshBase(baseSettings);bridge.setIdle();translateCore();syncActor();status.ready=true;
      status.engine=sourceCanvases.behind?.getContext('webgl2')?'WebGL2':'Canvas 2D';
      handleStatus();
      console.info('[FXJ VFX] preview layers linked to current game');
    }catch(err){status.error=String(err);showMessage('灵气初始化失败');console.error('[FXJ VFX]',err);}
  });
  frame.srcdoc=ENGINE_MARKUP;
  requestAnimationFrame(runFrame);
})();
