<script setup lang="ts">
import {computed,onMounted,onUnmounted,reactive,ref} from 'vue';
import {createEffectRegistry} from '../../src/core/effect-registry.mjs';
import {buildParameterPanels} from '../../src/ui/parameter-panel-model.mjs';
import {uiEdgeDefinition} from '../../src/effects/ui-outline-fx/definition.mjs';
import {extractAlphaContours} from '../../src/effects/ui-outline-fx/contours.mjs';
import {createUiEdgeRenderer,LOOP_SECONDS} from '../../src/effects/ui-outline-fx/renderer.mjs';
import {createBreakthroughSample} from '../../src/effects/ui-outline-fx/sample-icon.mjs';
import {bakeUiEdgeSequence,canvasToPng} from '../../src/export/ui-edge-sequence.mjs';
import {loadPngMask} from './ui-edge/mask-loader';

type EffectMode='glow'|'flow'|'fire';
type Params={mode:EffectMode;color:string;width:number;glow:number;speed:number;'particle-count':number;'flame-count':number;'flame-height':number;'flame-width':number;'flame-curl':number;'flame-attachment':number;'flame-flow':number;threshold:number;};
type ConfigField={id:string;label:string;control:string;value:string|number|boolean;min?:number;max?:number;step?:number;options?:string[]};
const registry=createEffectRegistry();
const definition=registry.register(uiEdgeDefinition);
const params=reactive({...registry.createParameters('ui.edge-fx')} as Params);
const panels=computed(()=>buildParameterPanels(definition,params).groups as {id:string;label:string;fields:ConfigField[]}[]);
const iconCanvas=ref<HTMLCanvasElement|null>(null);
const fxCanvas=ref<HTMLCanvasElement|null>(null);
const fileInput=ref<HTMLInputElement|null>(null);
const playing=ref(true),exporting=ref(false),showIcon=ref(true),showPath=ref(false);
const time=ref(0),assetName=ref('FXJ 突破按钮 · 演示造型'),sourceKind=ref('generated-sample');
const info=ref('轮廓准备中…'),error=ref('');
const contourCount=ref(0),perimeter=ref(0),pixels=ref(0),renderMs=ref(0);
const modeLabels:Record<EffectMode,string>={glow:'轮廓辉光',flow:'沿边流光',fire:'边缘灵焰'};
let source:HTMLCanvasElement|null=null;
let renderer:ReturnType<typeof createUiEdgeRenderer>|null=null;
let raf=0,lastClock=0;
const sampleExtent=256,offset=128;
const currentMode=computed(()=>modeLabels[params.mode]);
function rendererValues(){
  return {...params,
    particleCount:params['particle-count'],
    flameCount:params['flame-count'],
    flameHeight:params['flame-height'],
    flameWidth:params['flame-width'],
    flameCurl:params['flame-curl'],
    flameAttachment:params['flame-attachment'],
    flameFlow:params['flame-flow']
  };
}
function relabel(msg:string){error.value='';info.value=msg;}
function drawIcon(){
  if(!iconCanvas.value||!source)return;
  const ctx=iconCanvas.value.getContext('2d')!;
  ctx.clearRect(0,0,512,512);
  if(showIcon.value)ctx.drawImage(source,offset,offset);
  if(showPath.value&&renderer){
    ctx.save();ctx.strokeStyle='rgba(95,235,223,.85)';ctx.lineWidth=1;
    ctx.setLineDash([3,5]);
    const n=220;ctx.beginPath();
    for(let i=0;i<=n;i++){
      const p=renderer.sample(i/n);
      if(i===0)ctx.moveTo(p.x,p.y);else ctx.lineTo(p.x,p.y);
    }
    ctx.stroke();ctx.restore();
  }
}
function draw(t:number){
  if(!renderer||!fxCanvas.value)return;
  const start=performance.now();
  renderer.renderAt(fxCanvas.value,t,rendererValues());
  renderMs.value=Math.round((performance.now()-start)*100)/100;
  drawIcon();
}
function rebuild(){
  if(!source)return;
  try{
    const ctx=source.getContext('2d',{willReadFrequently:true});
    if(!ctx)throw Error('无法读取图标 Alpha 通道');
    const res=extractAlphaContours(ctx.getImageData(0,0,sampleExtent,sampleExtent),params.threshold);
    renderer=createUiEdgeRenderer(res.primary,{offsetX:offset,offsetY:offset});
    pixels.value=res.visiblePixels;contourCount.value=res.contours.length;
    perimeter.value=Math.round(renderer.perimeter);
    draw(time.value);
    relabel('已提取 Alpha 主轮廓与二维遮罩；WebGL2 仅在图标外部生成程序化灵焰，Canvas2D 负责贴边底流与火星。');
  }catch(e){renderer=null;error.value=String(e);info.value='轮廓无法使用';}
}
function initSample(){
  source=createBreakthroughSample(document);
  assetName.value='FXJ 突破按钮 · 演示造型';sourceKind.value='generated-sample';
  rebuild();
}
function openImage(){fileInput.value?.click();}
async function onImage(event:Event){
  const input=event.target as HTMLInputElement;
  const file=input.files?.[0];if(!file)return;
  try{
    const next=await loadPngMask(file,document);
    const previous=source;source=next;
    assetName.value=file.name;sourceKind.value='local-png';
    rebuild();
    if(!renderer){source=previous;rebuild();throw Error('轮廓提取失败；已恢复此前图标');}
  }catch(e){error.value=String(e);}
  input.value='';
}
function setParam(id:string,value:unknown){
  if(exporting.value)return;
  const next={...params,[id]:value};
  try{
    const normalized=registry.createParameters('ui.edge-fx',next) as Params;
    Object.assign(params,normalized);
    if(id==='threshold')rebuild();
    else draw(time.value);
  }catch(e){error.value=String(e);}
}
function inputField(field:ConfigField,event:Event){
  const element=event.target as HTMLInputElement|HTMLSelectElement;
  setParam(field.id,field.control==='number'?Number(element.value):element.value);
}
function selectMode(mode:EffectMode){
  setParam('mode',mode);
}
function tick(ts:number){
  if(!lastClock)lastClock=ts;
  if(playing.value&&!exporting.value&&renderer){
    const dt=Math.min(.07,Math.max(0,(ts-lastClock)/1000));
    time.value=(time.value+dt)%LOOP_SECONDS;
    draw(time.value);
  }
  lastClock=ts;raf=requestAnimationFrame(tick);
}
function seek(event:Event){time.value=Number((event.target as HTMLInputElement).value);draw(time.value);}
function toggle(){playing.value=!playing.value;lastClock=0;}
function download(blob:Blob,name:string){
  const url=URL.createObjectURL(blob);
  const a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}
async function png(){
  if(!renderer||!fxCanvas.value||exporting.value)return;
  exporting.value=true;
  try{
    renderer.renderAt(fxCanvas.value,time.value,rendererValues());
    download(await canvasToPng(fxCanvas.value),'FXJ_UI_EDGE_FX_transparent.png');
    relabel('仅导出透明 UI VFX 图层，不包含按钮底图。');
  }catch(e){error.value=String(e);}finally{exporting.value=false;draw(time.value);}
}
async function bake(){
  if(!renderer||!fxCanvas.value||exporting.value)return;
  exporting.value=true;playing.value=false;
  try{
    const output=await bakeUiEdgeSequence({renderer,documentRef:document,
      params:rendererValues(),
      sourceKind:sourceKind.value,sourceName:assetName.value,frameCount:24});
    download(output.zip,'FXJ_UI_EDGE_FX_'+params.mode+'_24frames.zip');
    relabel('已生成 24 帧透明 PNG ZIP，0s/3s 端点逐像素相同；小游戏与 Cocos 导入仍待验证。');
  }catch(e){error.value=String(e);}finally{exporting.value=false;draw(time.value);}
}
onMounted(()=>{initSample();raf=requestAnimationFrame(tick);});
onUnmounted(()=>cancelAnimationFrame(raf));
</script>

<template>
<div class="fxlab">
 <header class="fxlab-head">
  <div>
   <span class="eyebrow">FXJ VFX EDITOR · SECOND EFFECT FAMILY</span>
   <h1>UI 轮廓特效实验室 <span class="version">P2</span></h1>
   <p>以完整二维 Alpha 遮罩约束火焰边界，沿图标上缘生成动态噪声灵焰；底流与火星独立渲染。第一验证对象：突破按钮。</p>
  </div>
  <div class="links"><a href="/m1" target="_blank" rel="noopener">Ribbon 工作台</a><a href="/editor" target="_blank" rel="noopener">原版编辑器</a></div>
 </header>
 <main class="fxlab-workspace">
  <section class="viewer">
   <div class="viewerbar">
    <div><span class="led"></span> <strong>实时预览</strong><small> · 512 × 512 / 透明叠层</small></div>
    <span class="tag">{{assetName}}</span>
   </div>
   <div class="stage">
    <div class="stage-grid"></div>
    <canvas ref="iconCanvas" width="512" height="512" class="layer icon-layer" aria-label="按钮图标底图"></canvas>
    <canvas ref="fxCanvas" width="512" height="512" class="layer effect-layer" aria-label="独立透明轮廓特效层"></canvas>
    <div class="stage-label">UI EDGE FX / {{currentMode}}</div>
   </div>
   <div class="fxlab-playbar">
    <button :disabled="exporting" @click="toggle">{{playing?'Ⅱ 暂停':'▶ 播放'}}</button>
    <input type="range" min="0" :max="LOOP_SECONDS" step=".01" :value="time" :disabled="exporting" aria-label="UI 特效预览时间轴" @input="seek">
    <strong>{{time.toFixed(2)}}s</strong>
    <span class="muted">3.00s LOOP</span>
   </div>
   <div class="fxlab-checks">
     <label><input type="checkbox" v-model="showIcon" @change="draw(time)">显示按钮底图</label>
     <label><input type="checkbox" v-model="showPath" @change="draw(time)">显示识别的边缘</label>
     <span>识别 {{contourCount}} 条闭合路径 · {{pixels}} 有效像素</span>
   </div>
   <div class="downloadbar">
    <button :disabled="!renderer||exporting" @click="png">导出当前透明 PNG</button>
    <button class="primary" :disabled="!renderer||exporting" @click="bake">{{exporting?'烘焙中…':'导出 24 帧透明 PNG ZIP'}}</button>
   </div>
   <p class="notice" :class="{warning:!!error}" role="status">{{error||info}}</p>
  </section>
  <aside class="fxlab-inspector">
   <h2>特效类型 <small>Effect mode</small></h2>
   <div class="modegrid">
    <button v-for="item in (['glow','flow','fire'] as EffectMode[])" :key="item" :class="{selected:params.mode===item}" :disabled="exporting" @click="selectMode(item)">
     <span>{{{glow:'◉',flow:'✦',fire:'♨'}[item]}}</span>{{modeLabels[item]}}
    </button>
   </div>
   <div class="asset-section">
    <h2>轮廓素材 <small>Alpha mask</small></h2>
    <p>上传透明 PNG，即可按图标的实际外形生成运动边缘，而非固定矩形框。</p>
    <div class="asset-actions">
      <button :disabled="exporting" @click="openImage">选择本地透明 PNG</button>
      <button :disabled="exporting" @click="initSample">恢复示例</button>
      <input ref="fileInput" type="file" accept="image/png" hidden @change="onImage">
    </div>
    <p class="muted">仅在浏览器本地读取，不上传素材。当前实验先选取面积最大的闭合轮廓。</p>
   </div>
   <section v-for="group in panels" :key="group.id" class="param-group">
    <h2>{{group.label}}</h2>
    <template v-for="field in group.fields" :key="field.id">
     <div v-if="field.id!=='mode'" class="paramrow">
      <label :for="'edge-'+field.id">{{field.label}}
       <output>{{field.value}}{{field.id==='width'||field.id==='glow'||field.id==='flame-height'||field.id==='flame-width'?' px':''}}</output>
      </label>
      <div class="paraminput">
       <input v-if="field.control==='number'" :id="'edge-'+field.id" type="range" :min="field.min" :max="field.max" :step="field.step" :value="field.value" :disabled="exporting" @input="inputField(field,$event)">
       <input v-else-if="field.control==='color'" :id="'edge-'+field.id" type="color" :value="String(field.value)" :disabled="exporting" @input="inputField(field,$event)">
       <select v-else-if="field.control==='select'" :id="'edge-'+field.id" :value="field.value" :disabled="exporting" @change="inputField(field,$event)">
        <option v-for="op in field.options" :key="op" :value="op">{{op}}</option>
       </select>
      </div>
     </div>
    </template>
   </section>
  </aside>
 </main>
 <footer class="fxlab-footer">
  <span>类型：ui.edge-fx / v1</span><span>轮廓长度：{{perimeter}} px</span><span>当前 CPU 绘制：{{renderMs.toFixed(2)}}ms</span>
  <span class="right">Browser-first · Cocos 2.4.11 资产出口待单独验证</span>
 </footer>
</div>
</template>
