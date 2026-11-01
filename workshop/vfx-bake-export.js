/* FXJ VFX Bake Export v0.1 — local editor-only extension.
 * Deterministic time sampling; transparent spritesheet/sequence with 2.4 atlas plist.
 * Does not mutate/publish gameplay config. No remote network, no dependencies.
 */
(() => {
  'use strict';
  const api = window.__FXJ_VFX_BAKE;
  const editor = window.__FXJ_VFX_EDITOR;
  const existing = document.getElementById('exportConfigBtn');
  if (!api || !editor || !existing) { console.warn('[FXJ BAKE] Renderer/editor hooks unavailable'); return; }
  const container = document.createElement('details');
  container.id = 'fxjBakePanel';
  container.innerHTML = `<summary>⑦ 透明序列帧 / Cocos 2.4 图集导出</summary>
  <p class="intro">按固定时间采样实时特效，单独输出透明灵气图层，不包含人物或背景。游戏已发布配置不会被修改。</p>
  <div class="grid2">
    <label>动画类型<select id="fxBakeMode"><option value="showcase">突破演示</option><option value="idle">持续挂机</option></select></label>
    <label>导出类型<select id="fxBakeOutput"><option value="atlas">Sprite Atlas（PNG + Cocos 2.4 .plist）</option><option value="sequence">透明 PNG 序列帧</option></select></label>
    <label>持续时长（秒）<input type="number" id="fxBakeDuration" min="0.5" max="12" step="0.5" value="3"/></label>
    <label>采样帧率<select id="fxBakeFps"><option value="12">12 FPS</option><option value="15" selected>15 FPS</option><option value="20">20 FPS</option><option value="24">24 FPS</option><option value="30">30 FPS</option></select></label>
    <label>画质比例<select id="fxBakeScale"><option value="0.25">25% · 188×334</option><option value="0.5" selected>50% · 375×667</option><option value="1">100% · 750×1334</option></select></label>
    <label>图集最大边长<select id="fxBakeAtlasSize"><option value="1024">1024px</option><option value="2048" selected>2048px</option></select></label>
  </div>
  <p class="intro">图层（可多选）：</p>
  <div class="editor-buttons" style="flex-wrap:wrap;gap:9px">
    <label><input id="fxBakeBehind" type="checkbox" checked/> 后景</label>
    <label><input id="fxBakeFront" type="checkbox" checked/> 前景</label>
    <label><input id="fxBakeCore" type="checkbox" checked/> 丹田光核</label>
    <label><input id="fxBakeLight" type="checkbox"/> 人物受光（需透明角色）</label>
  </div>
  <label class="smallnote"><input type="checkbox" id="fxBakeAllowFallback"/> 允许 Canvas 2D 降级导出（仅验证格式，不用于正式画质资源）</label>
  <p class="smallnote">图集使用全周期统一裁剪框，避免帧间锚点漂移。突破演示保留当前强度、高潮位置与流束配置；挂机裁取的时间段不保证首尾无缝。</p>
  <div class="editor-buttons"><button type="button" id="fxBakeGo">开始导出 ZIP</button><button type="button" id="fxBakeCancel" disabled>取消</button></div>
  <progress id="fxBakeProgress" value="0" max="100" style="width:100%;margin-top:8px"></progress>
  <p id="fxBakeStatus" class="smallnote" role="status">准备就绪。</p>`;
  existing.closest('details')?.after(container);
  const style=document.createElement('style');
  style.textContent='#fxjBakePanel .grid2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}#fxjBakePanel .grid2 label{display:flex;flex-direction:column;font-size:12px;gap:5px}#fxjBakePanel select,#fxjBakePanel input[type=number]{background:#0c1922;color:#dbedfc;border:1px solid #3c5668;border-radius:6px;padding:8px;width:100%}#fxjBakePanel summary{cursor:pointer}@media(max-width:500px){#fxjBakePanel .grid2{grid-template-columns:1fr}}';
  document.head.appendChild(style);
  const $ = id => document.getElementById(id);
  const status = (message, bad = false) => { $('fxBakeStatus').textContent=message; $('fxBakeStatus').style.color = bad?'#ff9c9c':''; };
  const tickUI = () => new Promise(resolve => requestAnimationFrame(resolve));
  const prefix = name => name.replace(/[^a-zA-Z0-9._-]/g,'_');
  const enc = new TextEncoder();
  const crcTable = (()=>{const t=new Uint32Array(256);for(let i=0;i<256;i++){let n=i;for(let j=0;j<8;j++)n=(n&1)?0xedb88320^(n>>>1):n>>>1;t[i]=n>>>0;}return t;})();
  function crc32(bytes){let c=0xffffffff;for(const b of bytes)c=crcTable[(c^b)&255]^(c>>>8);return (c^0xffffffff)>>>0;}
  function le16(v){return [v&255,(v>>>8)&255];}
  function le32(v){return [v&255,(v>>>8)&255,(v>>>16)&255,(v>>>24)&255];}
  class StoredZip {
    constructor(){this.parts=[];this.central=[];this.offset=0;this.count=0;this.totalBytes=0;}
    async add(name,blob){
      name=prefix(name.split('/').pop())===name?name:name.split('/').map(prefix).join('/');
      const data=blob instanceof Blob?blob:new Blob([blob]);
      const size=data.size;
      if(size>=0xffffffff||this.offset+size>=0xffffffff)throw Error('ZIP 超过 4GB 上限，请调低采样规模');
      const nameBytes=enc.encode(name),bytes=new Uint8Array(await data.arrayBuffer()),sum=crc32(bytes);
      const local=new Uint8Array([0x50,0x4b,3,4,20,0,0,0,0,0,0,0,0,0,...le32(sum),...le32(size),...le32(size),...le16(nameBytes.length),0,0]);
      const central=new Uint8Array([0x50,0x4b,1,2,20,0,20,0,0,0,0,0,0,0,0,0,...le32(sum),...le32(size),...le32(size),...le16(nameBytes.length),0,0,0,0,0,0,0,0,0,0,0,0,...le32(this.offset)]);
      this.parts.push(local,nameBytes,data);this.central.push(central,nameBytes);this.offset+=local.length+nameBytes.length+size;this.totalBytes+=size;this.count++;
    }
    finish(){
      const centralSize=this.central.reduce((a,p)=>a+p.length,0);
      const end=new Uint8Array([0x50,0x4b,5,6,0,0,0,0,...le16(this.count),...le16(this.count),...le32(centralSize),...le32(this.offset),0,0]);
      return new Blob([...this.parts,...this.central,end],{type:'application/zip'});
    }
  }
  const LAYERS=[['behind','fxBehind','fxBakeBehind'],['front','fxFront','fxBakeFront'],['core','fxCore','fxBakeCore'],['actorlight','fxActorLight','fxBakeLight']];
  const escapeXML=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
  function plist(sheet,dimensions,entries){
    const frames=entries.map(f=>`<key>${escapeXML(f.name)}</key><dict><key>frame</key><string>{{${f.x},${f.y}},{${f.w},${f.h}}}</string><key>offset</key><string>{${f.offsetX},${f.offsetY}}</string><key>rotated</key><false/><key>sourceColorRect</key><string>{{${f.sourceX},${f.sourceY}},{${f.w},${f.h}}}</string><key>sourceSize</key><string>{${f.sourceW},${f.sourceH}}</string></dict>`).join('');
    return `<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd"><plist version="1.0"><dict><key>frames</key><dict>${frames}</dict><key>metadata</key><dict><key>format</key><integer>2</integer><key>textureFileName</key><string>${escapeXML(sheet)}</string><key>realTextureFileName</key><string>${escapeXML(sheet)}</string><key>size</key><string>{${dimensions.width},${dimensions.height}}</string></dict></dict></plist>`;
  }
  function bounding(ctx,w,h,threshold=1){
    const rgba=ctx.getImageData(0,0,w,h).data;let x0=w,y0=h,x1=-1,y1=-1;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){const a=rgba[(y*w+x)*4+3];if(a>=threshold){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;}}
    return x1<0?null:{x:x0,y:y0,w:x1-x0+1,h:y1-y0+1};
  }
  function union(a,b){if(!a)return b;if(!b)return a;const x=Math.min(a.x,b.x),y=Math.min(a.y,b.y);return{x,y,w:Math.max(a.x+a.w,b.x+b.w)-x,h:Math.max(a.y+a.h,b.y+b.h)-y};}
  function frameCanvas(canvas){const c=document.createElement('canvas');c.width=canvas.width;c.height=canvas.height;return c;}
  function rectWithPadding(b,w,h,pad=8){if(!b)return{x:0,y:0,w:1,h:1,empty:true};const x=Math.max(0,b.x-pad),y=Math.max(0,b.y-pad);return{x,y,w:Math.min(w,b.x+b.w+pad)-x,h:Math.min(h,b.y+b.h+pad)-y,empty:false};}
  async function png(canvas){return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error('Canvas 无法编码 PNG')),'image/png'));}
  function fileDownload(blob,filename){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);}
  let abort=false,running=false;
  $('fxBakeCancel').onclick=()=>{abort=true;status('正在取消导出…');};
  function checkCancel(){if(abort)throw Error('用户取消导出');}
  async function bake(){
    if(running)return;
    const selected=LAYERS.filter(x=>$(x[2]).checked);
    if(!selected.length){status('至少选一个图层',true);return;}
    const mode=$('fxBakeMode').value,output=$('fxBakeOutput').value;
    const duration=Number($('fxBakeDuration').value),fps=Number($('fxBakeFps').value),scale=Number($('fxBakeScale').value);
    const atlasMax=Number($('fxBakeAtlasSize').value),count=Math.ceil(duration*fps);
    if(!Number.isFinite(duration)||duration<.5||duration>12||!Number.isFinite(fps)||!Number.isFinite(scale)||!Number.isInteger(count)||count<1||count>240||![[.25,.5,1].includes(scale),[12,15,20,24,30].includes(fps),[1024,2048].includes(atlasMax)].every(Boolean)){
      status('参数无效，最多 240 帧，时长 0.5–12 秒',true);return;
    }
    const width=Math.round(750*scale),height=Math.round(1334*scale);
    if(count*width*height*selected.length>240_000_000){status('导出工作量超过 2.4 亿像素，请减少帧数、图层或分辨率，防止浏览器内存过载。',true);return;}
    const source=selected.map(([key,id])=>({key,canvas:$(id)}));
    const sample=document.createElement('canvas');sample.width=width;sample.height=height;const sc=sample.getContext('2d',{willReadFrequently:true});
    const clip=document.createElement('canvas');const zip=new StoredZip(),manifest={schema:'FXJ_VFX_BAKED',version:1,source:'FXJ-001 v2.2.1',mode,fps,duration,frameCount:count,sourceStage:{width:750,height:1334},stage:{width,height},scale,transparent:true,colorspace:'sRGB',seamless:false,layers:{}};
    const restore=api.snapshot();running=true;abort=false;$('fxBakeGo').disabled=true;$('fxBakeCancel').disabled=false;
    try{
      api.configure(mode,duration);
      const renderer=api.renderAt(0);
      if(renderer&&renderer.webgl===false&&!$('fxBakeAllowFallback').checked)throw Error('当前为 Canvas 2D 降级渲染。请在支持 WebGL2 的 Edge/Chrome 中导出，或勾选仅验证。');
      const boxes={};selected.forEach(x=>boxes[x.key]=null);
      for(let i=0;i<count;i++){
        checkCancel();api.renderAt(i/fps);
        for(const entry of source){sc.clearRect(0,0,width,height);sc.drawImage(entry.canvas,0,0,width,height);boxes[entry.key]=union(boxes[entry.key],bounding(sc,width,height));}
        $('fxBakeProgress').value=25*(i+1)/count;
        if(i%2===0){status(`分析透明范围 ${i+1}/${count} 帧`);await tickUI();}
      }
      const crop={};for(const entry of source)crop[entry.key]=rectWithPadding(boxes[entry.key],width,height,8);
      for(const entry of source){
        const rect=crop[entry.key],layer={crop:rect,anchor:{x:rect.x+rect.w/2-width/2,y:height/2-(rect.y+rect.h/2)},frames:[],atlases:[]};
        manifest.layers[entry.key]=layer;
        if(output==='atlas'){
          const pad=2,cellW=rect.w+2*pad,cellH=rect.h+2*pad;
          if(cellW>atlasMax||cellH>atlasMax)throw Error(`${entry.key} 超过 ${atlasMax}px 图集尺寸，请降低画质比例`);
          const cols=Math.floor(atlasMax/cellW),rows=Math.floor(atlasMax/cellH),capacity=cols*rows,pages=Math.ceil(count/capacity);
          if(pages>32)throw Error(`${entry.key} 需要 ${pages} 张图集，请降低帧数或分辨率（单层上限32页）`);
          layer.capacityPerAtlas=capacity;
        }
      }
      for(let layerIndex=0;layerIndex<source.length;layerIndex++){
        const entry=source[layerIndex],rect=crop[entry.key],layer=manifest.layers[entry.key];
        const pad=2,cellW=rect.w+pad*2,cellH=rect.h+pad*2;
        const cols=Math.max(1,Math.floor(atlasMax/cellW));let sheet=null,pageEntries=[],pageNumber=-1,placed=0,usedWidth=0,usedHeight=0;
        async function flushSheet(){
          if(!sheet||!pageEntries.length)return;
          checkCancel();
          const pow2=n=>Math.min(atlasMax,2**Math.ceil(Math.log2(Math.max(1,n))));
          const sw=pow2(usedWidth),sh=pow2(usedHeight),cut=document.createElement('canvas');cut.width=sw;cut.height=sh;
          cut.getContext('2d').drawImage(sheet,0,0);
          const name=`atlas/${entry.key}_${String(pageNumber).padStart(2,'0')}.png`,plistName=name.replace(/\.png$/,'.plist');
          await zip.add(name,await png(cut));await zip.add(plistName,enc.encode(plist(name.split('/').pop(),{width:sw,height:sh},pageEntries)));
          layer.atlases.push({image:name,plist:plistName,width:sw,height:sh,frameCount:pageEntries.length});
          sheet=null;pageEntries=[];placed=0;usedWidth=0;usedHeight=0;
        }
        for(let i=0;i<count;i++){
          checkCancel();api.renderAt(i/fps);
          sc.clearRect(0,0,width,height);sc.drawImage(entry.canvas,0,0,width,height);
          clip.width=rect.w;clip.height=rect.h;clip.getContext('2d').drawImage(sample,rect.x,rect.y,rect.w,rect.h,0,0,rect.w,rect.h);
          const frameName=`fxj_${entry.key}_${String(i).padStart(4,'0')}.png`;
          if(output==='sequence'){
            const filename=`sequence/${entry.key}/${frameName}`;await zip.add(filename,await png(clip));
            layer.frames.push({time:+(i/fps).toFixed(6),name:frameName,file:filename});
          }else{
            const cellsPerSheet=layer.capacityPerAtlas;
            if(!sheet||placed>=cellsPerSheet){await flushSheet();pageNumber++;sheet=document.createElement('canvas');sheet.width=atlasMax;sheet.height=atlasMax;}
            const col=placed%cols,row=Math.floor(placed/cols),x=col*cellW+pad,y=row*cellH+pad;
            sheet.getContext('2d').drawImage(clip,x,y);
            const f={name:frameName,x,y,w:rect.w,h:rect.h,offsetX:Math.round(rect.x+rect.w/2-width/2),offsetY:Math.round(height/2-(rect.y+rect.h/2)),sourceX:rect.x,sourceY:rect.y,sourceW:width,sourceH:height};
            pageEntries.push(f);layer.frames.push({time:+(i/fps).toFixed(6),name:frameName,atlasPage:pageNumber,rect:{x,y,w:rect.w,h:rect.h}});
            placed++;usedWidth=Math.max(usedWidth,x+rect.w+pad);usedHeight=Math.max(usedHeight,y+rect.h+pad);
          }
          $('fxBakeProgress').value=25+75*(layerIndex*count+i+1)/(source.length*count);
          if(i%2===0){status(`导出 ${entry.key} ${i+1}/${count} 帧`);await tickUI();}
        }
        await flushSheet();
      }
      manifest.output=output;
      await zip.add('manifest.json',enc.encode(JSON.stringify(manifest,null,2)));
      await zip.add('README.txt',enc.encode(`FXJ-001 VFX baked animation\nSource stage 750x1334, output stage ${width}x${height}\nFrame samples: t=i/${fps} seconds, i=0..${count-1}\nTransparent PNG only; no character/background.\nCocos Creator 2.4.11 atlas import: drag .plist and matching .png into Assets together.\nFrame rectangles are stable per layer, relative anchor offset is in manifest.json.\nIdle animation is NOT guaranteed seamless; inspect first/last frames before looping.\nIf a glow looks dark: use additive blend for compatible effect layers; check alpha mode.\n`));
      const data=zip.finish(),filename=`FXJ_VFX_${mode}_${fps}fps_${width}x${height}_${output}.zip`;
      fileDownload(data,filename);status(`已导出 ${count} 帧 × ${selected.length} 层；ZIP ${Math.round(data.size/1024)} KB。`);$('fxBakeProgress').value=100;
    }catch(e){status('导出未完成：'+e.message,true);console.error('[FXJ BAKE]',e);}
    finally{try{api.restore(restore);}catch(e){console.error('[FXJ BAKE] restore failed',e);}running=false;$('fxBakeGo').disabled=false;$('fxBakeCancel').disabled=true;}
  }
  $('fxBakeGo').onclick=bake;
  $('fxBakeMode').onchange=()=>{$('fxBakeDuration').value=$('fxBakeMode').value==='showcase'?'3':'4';};
  window.__FXJ_VFX_EXPORTER_TEST={StoredZip,bounding,rectWithPadding,union,plist,bake};
})();
