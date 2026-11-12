/* M0 isolation-only browser acceptance. No publish, autosave, or game mutations. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const frame = $('editorFrame'), canvas = $('capture'), ctx = canvas.getContext('2d',{willReadFrequently:true});
  const run = $('run'), out = $('tests');
  let lastReport = null, lastPng = null;
  const entries = [];
  function add(label,status,detail){
    const row=document.createElement('div');row.className='result';
    const state=document.createElement('strong');state.className=status.toLowerCase();state.textContent=status;
    const text=document.createElement('span');text.textContent=label+' · '+detail;
    row.append(state,text);out.append(row);
    entries.push({label,status,detail});
  }
  function download(blob,name){
    const link=document.createElement('a'),url=URL.createObjectURL(blob);
    link.href=url;link.download=name;document.body.appendChild(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(url),30000);
  }
  function asBlob(c){return new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(Error('PNG encode failed')),'image/png'));}
  async function hash(data){
    if(!crypto?.subtle)return 'unavailable';
    const bytes=new TextEncoder().encode(data);
    const digest=await crypto.subtle.digest('SHA-256',bytes);
    return Array.from(new Uint8Array(digest)).map(x=>x.toString(16).padStart(2,'0')).join('');
  }
  async function getProfile(selection){
    if(selection==='default')return {source:'editor-default',value:null};
    const response=await fetch('/api/profile',{cache:'no-store'});
    if(!response.ok)throw Error('GET /api/profile returned HTTP '+response.status+'; check local profile validity');
    const data=await response.json();
    let key=selection;
    if(!data[key])key=selection==='draft'?'published':'draft';
    return {source:data[key]?key:'editor-default (no saved profile)',value:data[key]||null};
  }
  function composite(doc){
    ctx.clearRect(0,0,canvas.width,canvas.height);
    for(const id of ['fxBehind','fxFront','fxCore']){
      const element=doc.getElementById(id);
      if(!element)throw Error('Missing VFX canvas '+id);
      ctx.drawImage(element,0,0,canvas.width,canvas.height);
    }
    return ctx.getImageData(0,0,canvas.width,canvas.height);
  }
  function stats(pixels){
    let visible=0,opaque=0,alphaSum=0;
    const bytes=pixels.data;
    for(let i=3;i<bytes.length;i+=4){
      const a=bytes[i];if(a>0)visible++;if(a===255)opaque++;alphaSum+=a;
    }
    const n=bytes.length/4;
    return {visible,transparent:n-visible,fullyOpaque:opaque,alphaMean:+(alphaSum/n).toFixed(3),pixelCount:n};
  }
  function difference(a,b){
    const aa=a.data,bb=b.data;
    if(aa.length!==bb.length)throw Error('Pixel buffer size mismatch');
    let count=0,sum=0,max=0;
    for(let i=0;i<aa.length;i+=4){
      let diff=0;
      for(let k=0;k<4;k++){const delta=Math.abs(aa[i+k]-bb[i+k]);diff+=delta;if(delta>max)max=delta;}
      if(diff>0)count++;
      sum+=diff;
    }
    return {changedPixels:count,changedFraction:+(count/(aa.length/4)).toFixed(6),
      meanAbsoluteChannelError:+(sum/aa.length).toFixed(6),maxChannelError:max};
  }
  function rendererInfo(doc){
    const behind=doc.getElementById('fxBehind');
    if(!behind)return {webgl2:false,description:'fxBehind missing'};
    const gl=behind.getContext('webgl2');
    if(!gl)return {webgl2:false,description:'WebGL2 unavailable; Canvas2D fallback'};
    const ext=gl.getExtension('WEBGL_debug_renderer_info');
    const vendor=ext?gl.getParameter(ext.UNMASKED_VENDOR_WEBGL):gl.getParameter(gl.VENDOR);
    const renderer=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER);
    const software=/swiftshader|llvmpipe|softpipe|software|microsoft basic render|mesa offscreen|virtualbox/i.test(renderer+' '+vendor);
    return {webgl2:true,vendor:String(vendor),renderer:String(renderer),version:String(gl.getParameter(gl.VERSION)),software};
  }
  function ready(){
    const win=frame.contentWindow;
    if(!win||!win.__FXJ_VFX_BAKE||!win.__FXJ_VFX_EDITOR)throw Error('Frozen renderer hooks are not available in /acceptance/editor');
    if(!frame.contentDocument.getElementById('fxBakePreviewView'))throw Error('Exporter comparison UI not injected');
    return win;
  }
  async function runAcceptance(){
    if(run.disabled)return;
    run.disabled=true;$('savePng').disabled=true;$('saveReport').disabled=true;
    lastReport=null;lastPng=null;entries.length=0;out.textContent='';
    $('progress').textContent='只读采样运行中…';
    let api=null,snapshot=null,configBefore=null;
    const report={schema:'FXJ_VFX_M0_VISUAL_ACCEPTANCE',version:1,
      generatedAt:new Date().toISOString(),platform:navigator.userAgent,source:'unknown',
      configSha256:null,renderer:null,samples:{},checks:entries,notes:[
        'The browser tests only the isolated new-workshop renderer at fixed times.',
        'No draft/published config is written; no publish endpoint is invoked.',
        'This is not proof of Creator 2.4.11 or target-device rendering.',
        'GPU information may be unavailable or anonymized by browser privacy settings.',
        'Old-vs-new visual equivalence requires manual comparison using matching owner profile.'
      ]};
    try{
      const win=ready();api=win.__FXJ_VFX_BAKE;
      const editor=win.__FXJ_VFX_EDITOR,doc=frame.contentDocument;
      add('隔离编辑器与对比预览面板','PASS','WebGL2 绘制接口及 ⑦ 面板已加载；无发布脚本');
      const profile=await getProfile($('profile').value);
      report.source=profile.source;
      if(profile.value){editor.loadConfig(profile.value);add('配置读取','PASS','读取 '+profile.source+'；未写回磁盘');}
      else add('配置读取','WARN','没有本地已调参数，仅使用旧编辑器默认值；不代表用户母版');
      configBefore=JSON.stringify(editor.getConfig());
      report.configSha256=await hash(configBefore);
      snapshot=api.snapshot();
      report.renderer=rendererInfo(doc);
      if(!report.renderer.webgl2){
        add('WebGL2 硬件渲染','FAIL',report.renderer.description);
      }else if(report.renderer.software){
        add('WebGL2 硬件渲染','WARN','使用软件渲染 '+report.renderer.renderer);
      }else{
        add('WebGL2 渲染','PASS','WebGL2 上下文有效，renderer='+report.renderer.renderer);
      }
      api.configure('showcase',3);
      const first=api.renderAt(.8);
      const sampleA=composite(doc);
      const coverage=stats(sampleA);report.samples.alpha=coverage;
      if(coverage.visible>0&&coverage.transparent>0)
        add('透明合成','PASS',coverage.visible+' / '+coverage.pixelCount+' 像素 alpha > 0，且存在透明像素');
      else add('透明合成','WARN','可见像素 '+coverage.visible+'；请检查有效流束和当前用户配置');
      api.renderAt(.8);
      const repeat=composite(doc),repeatDiff=difference(sampleA,repeat);
      report.samples.repeat=repeatDiff;
      if(repeatDiff.changedPixels===0)add('同一时间点确定性','PASS','相同 0.8 秒重复渲染，采样像素完全相同');
      else add('同一时间点确定性','WARN','重复帧差异 '+repeatDiff.changedPixels+' 像素；需分析 GPU/时钟或背景更新');
      api.renderAt(1.6);
      const moved=composite(doc),movingDiff=difference(sampleA,moved);
      report.samples.motion=movingDiff;
      if(movingDiff.changedFraction>.005)add('动态帧变化','PASS','0.8s → 1.6s 变化像素占比 '+(movingDiff.changedFraction*100).toFixed(2)+'%');
      else add('动态帧变化','WARN','两帧差别偏小；确认流束启用及动画阶段');
      api.renderAt(.8);composite(doc);
      lastPng=await asBlob(canvas);
      add('PNG 截取','PASS','188 × 334 透明合成截图已缓存在浏览器，需人工检查雾丝和 Bloom');
    }catch(e){
      add('自动采样执行','FAIL',String(e?.message||e));
    }finally{
      if(snapshot&&api){
        try{
          api.restore(snapshot);
          const original=JSON.stringify(frame.contentWindow.__FXJ_VFX_EDITOR.getConfig());
          if(original===configBefore)add('原始参数恢复','PASS','快照恢复后 v3 参数逐字一致');
          else add('原始参数恢复','FAIL','快照恢复后配置不同；请勿接受该版本');
        }catch(e){add('原始参数恢复','FAIL',String(e?.message||e));}
      }
      report.summary={pass:entries.filter(x=>x.status==='PASS').length,
        warn:entries.filter(x=>x.status==='WARN').length,
        fail:entries.filter(x=>x.status==='FAIL').length};
      lastReport=report;
      $('details').textContent=JSON.stringify({source:report.source,configSha256:report.configSha256,
        renderer:report.renderer,samples:report.samples,summary:report.summary},null,2);
      $('saveReport').disabled=false;
      $('savePng').disabled=!lastPng;
      $('progress').textContent='完成：'+report.summary.pass+' PASS / '+report.summary.warn+' WARN / '+report.summary.fail+' FAIL。请检查 PNG 与导出器真实 ZIP。';
      run.disabled=false;
    }
  }
  $('run').addEventListener('click',runAcceptance);
  $('saveReport').addEventListener('click',()=>{
    if(lastReport)download(new Blob([JSON.stringify(lastReport,null,2)],{type:'application/json'}),
      'fxj-m0-webgl2-acceptance.json');
  });
  $('savePng').addEventListener('click',()=>{
    if(lastPng)download(lastPng,'fxj-m0-composite-0_8s.png');
  });
  frame.addEventListener('load',()=>{
    try{ready();$('progress').textContent='隔离编辑器加载完成。可以开始只读采样。';}
    catch(e){$('progress').textContent='无法加载：'+e.message;}
  });
})();