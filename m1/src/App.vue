<script setup lang="ts">
import {computed,onUnmounted,ref,shallowRef} from 'vue';
import {createStatusRegistry} from '../../src/ui/status-registry.mjs';
import {LegacyPreviewSession} from './adapter/legacy-iframe';
import {assertProfile,ribbonPanels,selectedRoute,type FxjProfile} from './model/legacy-profile';
import ParameterPanel from './components/ParameterPanel.vue';

const frame=ref<HTMLIFrameElement|null>(null);
const canvas=ref<HTMLCanvasElement|null>(null);
const session=shallowRef<LegacyPreviewSession|null>(null);
const profile=shallowRef<FxjProfile|null>(null);
const index=ref(0),time=ref(0.8);
const backend=ref('等待渲染器'),source=ref('编辑器默认参数'),message=ref('正在连接冻结版 Ribbon…'),busy=ref(false);
const error=ref('');
const routes=computed(()=>profile.value?.routes||[]);
const active=computed(()=>routes.value.filter(r=>r.enabled).length);
const route=computed(()=>profile.value?selectedRoute(profile.value,index.value):null);
const panels=computed(()=>route.value?ribbonPanels(route.value):[]);
const status=createStatusRegistry() as unknown as {register:(item:{id:string;label:string;slot:string;read:()=>string})=>void;snapshot:()=>Array<{id:string;label:string;value:string}>};
status.register({id:'editor.source',label:'参数来源',slot:'bottom',read:()=>source.value});
status.register({id:'ribbon.enabled',label:'启用流束',slot:'bottom',read:()=>active.value+'/16'});
status.register({id:'renderer.backend',label:'渲染器',slot:'bottom',read:()=>backend.value});
status.register({id:'preview.time',label:'采样时间',slot:'bottom',read:()=>time.value.toFixed(2)+'s'});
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
    message.value='只读预览已就绪：拖动时间轴查看不同渲染时间点。';
    error.value='';
  }catch(e){error.value=String(e);}
}
function loaded(){
  if(!frame.value||!canvas.value)return;
  try{
    session.value?.dispose();
    session.value=LegacyPreviewSession.connect(frame.value);
    updateProfile();scrub();
  }catch(e){error.value='无法连接原版渲染器：'+String(e);}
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
  busy.value=true;
  try{
    const response=await fetch('/api/profile',{cache:'no-store'});
    if(!response.ok)throw Error('本地只读配置接口不可用：HTTP '+response.status);
    const data=await response.json() as {draft?:unknown;published?:unknown};
    const chosen=data[kind];
    if(!chosen)throw Error(kind==='draft'?'当前没有已保存草稿':'当前没有已发布配置');
    assertProfile(chosen);
    session.value.loadInMemory(chosen);
    source.value=kind==='draft'?'本地草稿（内存只读）':'已发布配置（内存只读）';
    index.value=0;session.value.selectRoute(0);
    updateProfile();scrub();
    message.value='已将配置加载到隔离预览；不会修改磁盘或发布状态。';
  }catch(e){error.value=String(e);}
  finally{busy.value=false;}
}
function backToDefault(){
  if(!frame.value)return;
  session.value?.dispose();session.value=null;profile.value=null;source.value='编辑器默认参数';
  frame.value.src='/acceptance/editor?m1reset='+Date.now().toString(36);
  message.value='正在恢复隔离默认状态…';
}
onUnmounted(()=>session.value?.dispose());
</script>

<template>
 <div class="shell">
  <header class="topbar">
   <div><strong>FXJ VFX <span style="color:#74c7f4">/ M1 实验工作台</span></strong>
    <div class="meta">Vue 3 + TypeScript · 真实 Ribbon v3 参数 · 原版 WebGL2 只读接入</div>
   </div>
   <div class="toolbar"><span class="pill">M1-01A · 只读</span><a href="/editor" target="_blank" rel="noopener">原版完整编辑器</a></div>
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
     <p class="muted">使用冻结的 v3 原始参数，无示例值覆盖；本阶段只展示数值，不保存、不发布。</p>
     <div class="toolbar" style="margin:12px 0">
      <button :disabled="!session||busy" @click="loadSaved('draft')">读取本地草稿</button>
      <button :disabled="!session||busy" @click="loadSaved('published')">读取已发布版</button>
     </div>
     <label style="display:block;margin-bottom:8px" for="m1route">流束（{{active}} / 16 启用）</label>
     <select id="m1route" :value="index" :disabled="!session" style="width:100%" @change="pickRoute">
      <option v-for="(r,i) in routes" :key="r.name" :value="i">{{String(i+1).padStart(2,'0')}} · {{r.name}} {{r.enabled?'●':'○'}}</option>
     </select>
     <p v-if="route" class="muted">类型：{{route.kind}} / {{route.group}} · {{route.enabled?'参与渲染':'未启用'}}</p>
     <ParameterPanel :panels="panels"/>
     <p v-if="error" class="error" role="alert">{{error}}</p>
     <p v-else class="muted" role="status">{{message}}</p>
     <p class="warning" style="padding-top:14px;border-top:1px solid #345166;margin-top:18px">
      这一版不提供编辑/撤销/发布按钮。编辑能力需在 M1-01B 完成 v3 往返、撤销/重做与安全性回归后开放。
     </p>
   </aside>
  </div>
  <footer class="statusbar">
   <span v-for="item in statuses" :key="item.id">{{item.label}}：{{item.value}}</span>
   <span style="margin-left:auto">隔离工作台 · 不写入用户配置</span>
  </footer>
 </div>
</template>
