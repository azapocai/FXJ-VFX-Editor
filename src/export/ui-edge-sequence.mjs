// UI edge VFX asset export. Never includes source icon pixels or writes game profiles.
import {LOOP_SECONDS} from '../effects/ui-outline-fx/renderer.mjs';
import {createStoredZip} from './zip-store.mjs';
export async function canvasToPng(canvas){
  return new Promise((resolve,reject)=>canvas.toBlob(value=>value?resolve(value):reject(Error('Transparent PNG encoding failed')),'image/png'));
}
export async function bakeUiEdgeSequence({renderer,documentRef,params,sourceKind,sourceName,frameCount=24}){
  if(!renderer||!documentRef||!params)throw Error('Missing UI edge export context');
  if(!Number.isInteger(frameCount)||frameCount<4||frameCount>48)throw Error('Invalid frame count');
  const stage=documentRef.createElement('canvas');stage.width=stage.height=512;
  const files=[];
  for(let i=0;i<frameCount;i++){
    renderer.renderAt(stage,i*LOOP_SECONDS/frameCount,params);
    files.push({name:'frames/fx_'+String(i).padStart(3,'0')+'.png',
      data:new Uint8Array(await (await canvasToPng(stage)).arrayBuffer())});
  }
  const ctx=stage.getContext('2d',{willReadFrequently:true});
  renderer.renderAt(stage,0,params);
  const first=ctx.getImageData(0,0,512,512).data.slice();
  renderer.renderAt(stage,LOOP_SECONDS,params);
  const last=ctx.getImageData(0,0,512,512).data;
  let exact=true;
  for(let i=0;i<first.length;i++)if(first[i]!==last[i]){exact=false;break;}
  if(!exact)throw Error('UI effect loop endpoints are not pixel-identical');
  const manifest={
    schema:'FXJ_UI_EDGE_FX_V1',typeId:'ui.edge-fx',sourceKind,sourceName,assetIncluded:false,
    alphaThreshold:params.threshold,frameCount,frameSize:{width:512,height:512},
    fps:frameCount/LOOP_SECONDS,loopSeconds:LOOP_SECONDS,
    alpha:true,transparent:true,anchor:{x:.5,y:.5},iconPlacement:{x:128,y:128,width:256,height:256},
    layers:['ui-edge-vfx'],frameName:'frames/fx_###.png',
    settings:{...params},loopEndpointExact:exact,seamless:false,loopCandidate:exact,
    note:'Experimental UI edge transparent FX sequence only; image art not included. Cocos 2.4.11 import unverified.'
  };
  const zip=createStoredZip([...files,{name:'manifest.json',data:JSON.stringify(manifest,null,2)}]);
  return {zip,manifest};
}
