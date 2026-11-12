<script setup lang="ts">
import {computed,onUnmounted,ref,shallowRef} from 'vue';
import {createStatusRegistry} from '../../src/ui/status-registry.mjs';
import {LegacyPreviewSession} from './adapter/legacy-iframe';
import {assertProfile,ribbonPanels,selectedRoute,type FxjProfile} from './model/legacy-profile';
import ParameterPanel from './components/ParameterPanel.vue';
import {ProfileEditHistory,profilesEqual,type RouteEditKey,type EditSnapshot} from './core/profile-edit-history';

const frame=ref<HTMLIFrameElement|null>(null);
const canvas=ref<HTMLCanvasElement|null>(null);
const session=shallowRef<LegacyPreviewSession|null>(null);
const profile=shallowRef<FxjProfile|null>(null);
const index=ref(0),time=ref(0.8);
const backend=ref('等待渲染器'),source=ref('编辑器默认参数'),message=ref('正在连接冻结版 Ribbon…'),busy=ref(false);
const error=ref('');
const edits=shallowRef<ProfileEditHistory|null>(null);
const editState=ref<EditSnapshot>({undo:0,redo:0,dirty:false,blocked:false});
function syncEditState(){editState.value=edits.value?.state()??{undo:0,redo:0,dirty:false,blocked:false};}
const routes=computed(()=>profile.value?.routes||[]);
const active=computed(()=>routes.value.filter(r=>r.enabled).length);
const route=computed(()=>profile.value?selectedRoute(profile.value,index.value):null);
const panels=computed(()=>route.value?ribbonPanels(route.value):[]);
const status=createStatusRegistry() as unknown as {register:(item:{id:string;label:string;slot:string;read:()=>string})=>void;snapshot:()=>Array<{id:string;label:string;value:string}>};
status.register({id:'editor.source',label:'参数来源',slot:'bottom',read:()=>source.value});
status.register({id:'ribbon.enabled',label:'启用流束',slot:'bottom',read:()=>active.value+'/16'});
status.register({id:'renderer.backend',label:'渲染器',slot:'bottom',read:()=>backend.value});
status.register({id:'preview.time',label:'采样时间',slot:'bottom',read:()=>time.value.toFixed(2)+'s'});
status.register({id:'editor.edits',label:'内存编辑',slot:'bottom',read:()=>editState.value.dirty?'未保存候选':'未修改'});
const statuses=computed(()=>status.snapshot());
function updateProfile(){
  if(!session.value)return;
  profile.value=session.value.readProfile();
}
function scrub(){
  if(!session.value||!canvas.value)return;
  try{
    const webgl=session.value.renderAt(time.value,canvas.value);
    backend.value=webgl?'WebGL2':'Canvas 2D 降级';
    message.value='隔离预览已就绪；参数更改只在内存中生效，松开滑块后重新渲染。';
    error.value='';
  }catch(e){error.value=String(e);}
}
function loaded(){
  if(!frame.value||!canvas.value)return;
  try{
    session.value?.dispose();
    session.value=LegacyPreviewSession.connect(frame.value);
    updateProfile();startEditingSession();scrub();
  }catch(e){error.value='无法连接原版渲染器：'+String(e);}
}
function startEditingSession(){
  if(!session.value)return;
  edits.value=new ProfileEditHistory(session.value.readProfile(), candidate=>{
    if(!session.value)throw Error('Legacy preview session unavailable');
    session.value.loadInMemory(candidate);
    return session.value.readProfile();
  });
  syncEditState();
}
function commitEdit(fieldId:string,value:number){
  if(!session.value||!edits.value||busy.value||editState.value.blocked)return;
  if(!['width','intensity','echo'].includes(fieldId)){error.value='该字段尚不支持安全编辑';return;}
  busy.value=true;
  try{
    const changed=edits.value.edit(index.value,fieldId as RouteEditKey,value);
    if(changed){updateProfile();scrub();message.value='参数已在隔离内存中修改。未保存、未发布。';}
    error.value='';
  }catch(e){
    // Sampling normally clears stale errors, so perform it before exposing the
    // transaction error. Never hide an unsuccessful write or failed rollback.
    try{updateProfile();scrub();}catch(refreshError){console.error('[M1] preview after failed edit',refreshError);}
    error.value=String(e);
  }
  finally{syncEditState();busy.value=false;}
}
function moveHistory(direction:'undo'|'redo'|'reset'){
  if(!edits.value||busy.value||editState.value.blocked)return;
  busy.value=true;
  try{
    const moved=direction==='undo'?edits.value.undo():direction==='redo'?edits.value.redo():edits.value.reset();
    if(moved){updateProfile();scrub();message.value='内存'+({undo:'撤销',redo:'重做',reset:'重置'}[direction])+'成功；没有写入磁盘。';}
    error.value='';
  }catch(e){error.value=String(e);updateProfile();}
  finally{syncEditState();busy.value=false;}
}
function saveCandidate(){
  if(!edits.value||editState.value.blocked)return;
  const data=JSON.stringify(edits.value.read(),null,2);
  const url=URL.createObjectURL(new Blob([data],{type:'application/json'}));
  const link=document.createElement('a');link.href=url;link.download='FXJ_VFX_M1_UNPUBLISHED_CANDIDATE.json';
  link.click();setTimeout(()=>URL.revokeObjectURL(url),1500);
  message.value='仅下载本地候选 JSON；没有调用游戏发布 API。';
}
function pickRoute(event:Event){
  if(!session.value)return;
  const next=Number((event.target as HTMLSelectElement).value);
  if(!Number.isInteger(next))return;
  try{session.value.selectRoute(next);index.value=next;updateProfile();scrub();}
  catch(e){error.value=String(e);}
}
async function loadSaved(kind:'draft'|'published'){
  if(!session.value||busy.value)return;
  if(editState.value.dirty&&!window.confirm('未导出的内存候选将丢失。确定切换配置？'))return;
  busy.value=true;
  try{
    const response=await fetch('/api/profile',{cache:'no-store'});
    if(!response.ok)throw Error('本地只读配置接口不可用：HTTP '+response.status);
    const data=await response.json() as {draft?:unknown;published?:unknown};
    const chosen=data[kind];
    if(!chosen)throw Error(kind==='draft'?'当前没有已保存草稿':'当前没有已发布配置');
    assertProfile(chosen);
    const prior=session.value.readProfile();
    try{
      session.value.loadInMemory(chosen);
      if(!profilesEqual(chosen,session.value.readProfile()))throw Error('加载的 v3 参数无法无损往返，拒绝作为编辑基线');
    }catch(e){
      try{
        session.value.loadInMemory(prior);
        if(!profilesEqual(prior,session.value.readProfile()))throw Error('回滚原始 v3 配置失败');
      }catch(rollbackError){
        session.value?.dispose();session.value=null;edits.value=null;syncEditState();
        throw Error('严重错误：恢复旧参数失败，已锁定此工作台。'+String(rollbackError));
      }
      throw e;
    }
    source.value=kind==='draft'?'本地草稿（仅内存）':'已发布配置（仅内存）';
    index.value=0;session.value.selectRoute(0);
    updateProfile();startEditingSession();scrub();
    message.value='已将配置加载到隔离预览；不会修改磁盘或发布状态。';
  }catch(e){error.value=String(e);}
  finally{busy.value=false;}
}
function backToDefault(){
  if(!frame.value)return;
  if(editState.value.dirty&&!window.confirm('未导出的内存候选将丢失。确定恢复默认预览？'))return;
  session.value?.dispose();session.value=null;profile.value=null;edits.value=null;syncEditState();source.value='编辑器默认参数';
  frame.value.src='/acceptance/editor?m1reset='+Date.now().toString(36);
  message.value='正在恢复隔离默认状态…';
}
onUnmounted(()=>session.value?.dispose());
</script>

<template>
 <div class="shell">
  <header class="topbar">
   <div><strong>FXJ VFX <span style="color:#74c7f4">/ M1 实验工作台</span></strong>
    <div class="meta">Vue 3 + TypeScript · v3 安全事务编辑 · 原版 WebGL2 隔离预览</div>
   </div>
   <div class="toolbar"><span class="pill">M1-01B · 内存事务编辑</span><a href="/editor" target="_blank" rel="noopener">原版完整编辑器</a></div>
  </header>
  <div class="workspace">
   <section class="viewport">
    <div class="toolbar" style="align-self:stretch;justify-content:space-between">
     <span class="muted">750 × 1334 / RGBA 合成预览（behind + front + core）</span>
     <button @click="backToDefault">恢复默认预览</button>
    </div>
    <div class="canvas-wrap">
     <canvas ref="canvas" width="375" height="667" aria-label="真实灵气效果分层透明预览"></canvas>
    </div>
    <div class="timeline">
      <span class="muted">时间轴</span>
      <input v-model.number="time" type="range" min="0" max="10" step="0.1" :disabled="!session" aria-label="预览采样时间轴" @input="scrub">
      <strong style="min-width:52px;font-variant-numeric:tabular-nums">{{time.toFixed(1)}}s</strong>
    </div>
    <p class="muted" style="align-self:stretch">预览只组合原版的后景、前景与丹田层；人物受光需真实角色 PNG，暂不参与此阶段判断。画质仍以原版 /editor 为基准。</p>
    <iframe ref="frame" class="legacy" title="冻结版流束渲染器（隔离，无自动发布）" src="/acceptance/editor" tabindex="-1" aria-hidden="true" @load="loaded"></iframe>
   </section>
   <aside class="inspector">
     <h2>参数检查器 / Inspector</h2>
     <p class="muted">从冻结的 v3 原始参数生成面板。仅开放宽度/亮度/雾丝偏移；修改仅限内存，不自动保存、不发布。</p>
     <div class="toolbar" style="margin:12px 0">
      <button :disabled="!session||busy" @click="loadSaved('draft')">读取本地草稿</button>
      <button :disabled="!session||busy" @click="loadSaved('published')">读取已发布版</button>
     </div>
     <label style="display:block;margin-bottom:8px" for="m1route">流束（{{active}} / 16 启用）</label>
     <select id="m1route" :value="index" :disabled="!session" style="width:100%" @change="pickRoute">
      <option v-for="(r,i) in routes" :key="r.name" :value="i">{{String(i+1).padStart(2,'0')}} · {{r.name}} {{r.enabled?'●':'○'}}</option>
     </select>
     <p v-if="route" class="muted">类型：{{route.kind}} / {{route.group}} · {{route.enabled?'参与渲染':'未启用'}}</p>
     <div class="toolbar" style="margin:12px 0">
      <button :disabled="!session||busy||editState.blocked||editState.undo===0" @click="moveHistory('undo')">撤销 ({{editState.undo}})</button>
      <button :disabled="!session||busy||editState.blocked||editState.redo===0" @click="moveHistory('redo')">重做 ({{editState.redo}})</button>
      <button :disabled="!editState.dirty||busy||editState.blocked" @click="moveHistory('reset')">恢复载入版本</button>
     </div>
     <ParameterPanel :panels="panels" :disabled="!session||busy||editState.blocked" @commit="commitEdit"/>
     <div class="toolbar" style="margin-top:16px">
      <button :disabled="!session||busy||editState.blocked" @click="saveCandidate">↓ 下载未发布候选 JSON</button>
      <span class="muted">{{editState.dirty?'已修改（仅内存）':'未修改'}}</span>
     </div>
     <p v-if="error" class="error" role="alert">{{error}}</p>
     <p v-else class="muted" role="status">{{message}}</p>
     <p class="warning" style="padding-top:14px;border-top:1px solid #345166;margin-top:18px">
      本阶段不会修改磁盘配置，也不会发布到游戏。参数修改采用原版 v3 全配置往返验证，失败时回滚；失败无法回滚将锁定编辑。材质、动画和复杂轨迹字段仍保持只读。
     </p>
   </aside>
  </div>
  <footer class="statusbar">
   <span v-for="item in statuses" :key="item.id">{{item.label}}：{{item.value}}</span>
   <span style="margin-left:auto">隔离工作台 · 不写入用户配置</span>
  </footer>
 </div>
</template>
