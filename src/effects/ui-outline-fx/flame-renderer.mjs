// P2: WebGL2 noise-field fire, clipped by the full 2D Alpha mask and anchored to the upper contour.
// Canvas2D remains responsible for the soft base flow and embers; the shader
// generates the continuous, animated flame body and is baked to PNG frames.
import {createFlameShader,renderFlameShader} from './flame-shader.mjs';
const TAU=Math.PI*2;
function clamp(value,min,max){return Math.max(min,Math.min(max,value));}
function rgba(hex,alpha){
  const r=parseInt(hex.slice(1,3),16),g=parseInt(hex.slice(3,5),16),b=parseInt(hex.slice(5,7),16);
  return `rgba(${r},${g},${b},${clamp(alpha,0,1)})`;
}
function normalize(x,y){
  const length=Math.hypot(x,y)||1;
  return {x:x/length,y:y/length};
}
function contourArea(points){
  let sum=0;
  for(let i=0;i<points.length;i++){
    const a=points[i],b=points[(i+1)%points.length];
    sum+=a.x*b.y-b.x*a.y;
  }
  return sum/2;
}
function boundsOf(points){
  let minY=Infinity,maxY=-Infinity;
  for(const p of points){minY=Math.min(minY,p.y);maxY=Math.max(maxY,p.y);}
  return {minY,maxY:Math.max(minY+1,maxY)};
}
function mixSample(a,b,t){
  const tangent=normalize(a.tx+(b.tx-a.tx)*t,a.ty+(b.ty-a.ty)*t);
  const normal=normalize(a.nx+(b.nx-a.nx)*t,a.ny+(b.ny-a.ny)*t);
  return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,tx:tangent.x,ty:tangent.y,nx:normal.x,ny:normal.y};
}
function segmentLength(samples){
  let length=0;
  for(let i=1;i<samples.length;i++)length+=Math.hypot(samples[i].x-samples[i-1].x,samples[i].y-samples[i-1].y);
  return length;
}
function buildUpperPath(arcs){
  const orientation=contourArea(arcs.points)>=0?1:-1;
  const bounds=boundsOf(arcs.points);
  const sampleCount=Math.max(256,Math.min(768,arcs.points.length*2));
  const samples=[];
  for(let i=0;i<sampleCount;i++){
    const fraction=i/sampleCount,p=arcs.at(fraction);
    const previous=arcs.at(((fraction-2.5/sampleCount)%1+1)%1);
    const following=arcs.at((fraction+2.5/sampleCount)%1);
    const tangent=normalize(following.x-previous.x,following.y-previous.y);
    const normal=normalize(orientation*tangent.y,-orientation*tangent.x);
    const yNorm=clamp((p.y-bounds.minY)/(bounds.maxY-bounds.minY),0,1);
    samples.push({...p,tx:tangent.x,ty:tangent.y,nx:normal.x,ny:normal.y,eligible:yNorm<.7&&normal.y<-.14});
  }
  const starts=[];
  for(let i=0;i<sampleCount;i++){
    if(samples[i].eligible&&!samples[(i+sampleCount-1)%sampleCount].eligible)starts.push(i);
  }
  const segments=[],visited=new Uint8Array(sampleCount);
  for(const start of starts){
    const run=[];let index=start;
    while(samples[index].eligible&&!visited[index]){
      visited[index]=1;run.push(samples[index]);index=(index+1)%sampleCount;
    }
    if(run.length>=4){
      const length=segmentLength(run);
      if(length>4)segments.push({samples:run,length});
    }
  }
  if(!segments.length){
    const fallback=samples.filter(sample=>sample.y<(bounds.minY+bounds.maxY)*.5);
    if(fallback.length>=4)segments.push({samples:fallback,length:segmentLength(fallback)});
  }
  segments.sort((a,b)=>b.length-a.length);
  let totalLength=0;
  for(const segment of segments){segment.startDistance=totalLength;totalLength+=segment.length;}
  if(!segments.length||totalLength<4)throw Error('No upward-facing contour available for the flame');
  function at(fraction){
    let distance=clamp(fraction,0,1)*totalLength;
    for(const segment of segments){
      if(distance<=segment.length){
        const list=segment.samples;
        for(let i=1;i<list.length;i++){
          const span=Math.hypot(list[i].x-list[i-1].x,list[i].y-list[i-1].y);
          if(distance<=span||i===list.length-1)return mixSample(list[i-1],list[i],span?clamp(distance/span,0,1):0);
          distance-=span;
        }
        return list[list.length-1];
      }
      distance-=segment.length;
    }
    const last=segments[segments.length-1].samples;
    return last[last.length-1];
  }
  return {segments,totalLength,at,points:arcs.points};
}
function drawContinuousFlow(ctx,upper,ox,oy,params,phase){
  const flow=clamp((params.flameFlow??78)/100,0,1);
  if(flow<=.001)return;
  const width=clamp(params.flameWidth??16,4,40);
  ctx.save();ctx.globalCompositeOperation='lighter';ctx.lineCap='round';ctx.lineJoin='round';
  for(const segment of upper.segments){
    const samples=segment.samples,first=samples[0],last=samples[samples.length-1];
    const gradient=ctx.createLinearGradient(ox+first.x,oy+first.y,ox+last.x,oy+last.y);
    gradient.addColorStop(0,rgba('#ffad45',.28*flow));
    gradient.addColorStop(.24,rgba('#ffe3a0',.64*flow));
    gradient.addColorStop(.52,rgba('#fff4c9',.72*flow));
    gradient.addColorStop(.82,rgba('#ffd16d',.58*flow));
    gradient.addColorStop(1,rgba('#ffad45',.24*flow));
    ctx.beginPath();ctx.moveTo(ox+first.x,oy+first.y);
    for(let i=1;i<samples.length;i++)ctx.lineTo(ox+samples[i].x,oy+samples[i].y);
    ctx.strokeStyle=rgba('#ffae46',.12*flow);ctx.lineWidth=width*1.25;
    ctx.shadowColor='#ffae46';ctx.shadowBlur=12;ctx.stroke();
    ctx.beginPath();ctx.moveTo(ox+first.x,oy+first.y);
    for(let i=1;i<samples.length;i++)ctx.lineTo(ox+samples[i].x,oy+samples[i].y);
    ctx.strokeStyle=gradient;ctx.lineWidth=width*.56;
    ctx.shadowColor='#ffca69';ctx.shadowBlur=5;ctx.stroke();
    ctx.beginPath();ctx.moveTo(ox+first.x,oy+first.y);
    for(let i=1;i<samples.length;i++)ctx.lineTo(ox+samples[i].x,oy+samples[i].y);
    ctx.strokeStyle=rgba('#fff6d8',.38*flow);ctx.lineWidth=Math.max(1,width*.1);
    ctx.shadowColor='#fff1b7';ctx.shadowBlur=2.5;ctx.stroke();
  }
  ctx.restore();
}
function flameDirection(sample,attachment){
  const outward=.62+attachment*.3;
  return normalize(sample.nx*outward,sample.ny*outward-.42);
}
function drawSparks(ctx,upper,ox,oy,params,phase){
  const count=Math.max(0,Math.floor(params.particleCount??14));
  if(!count)return;
  const speed=clamp(params.speed??2,1,4);
  const height=Math.max(1,params.flameHeight??38);
  const width=Math.max(1,params.flameWidth??16);
  const attachment=clamp((params.flameAttachment??82)/100,0,1);
  ctx.save();ctx.globalCompositeOperation='lighter';ctx.lineCap='round';
  for(let i=0;i<count;i++){
    const seed=((i*917+77)%997)/997,u=((seed+phase*speed)%1+1)%1;
    const envelope=Math.pow(Math.max(0,Math.sin(Math.PI*u)),.8);
    const sample=upper.at(((i*1999+113)%997)/997);
    const direction=flameDirection(sample,attachment);
    const drift=((((i*37+91)%997)/997)-.5)*height*.24*u;
    const travel=height*(.08+.62*u);
    const x=ox+sample.x+sample.nx*width*.3+direction.x*travel+sample.tx*drift;
    const y=oy+sample.y+sample.ny*width*.3+direction.y*travel+sample.ty*drift;
    const size=(.65+((i*43+19)%997)/997*1.25)*(.55+envelope*.45);
    ctx.beginPath();ctx.moveTo(x-direction.x*size*2.1,y-direction.y*size*2.1);ctx.lineTo(x,y);
    ctx.lineWidth=.55+size*.38;ctx.strokeStyle=rgba('#ffe19a',envelope*(.3+.34*attachment));
    ctx.shadowColor='#ffcf72';ctx.shadowBlur=2.2;ctx.stroke();
    ctx.beginPath();ctx.arc(x,y,size*.52,0,TAU);
    ctx.fillStyle=rgba('#fff5d1',envelope*.8);ctx.shadowBlur=2.8;ctx.fill();
  }
  ctx.restore();
}
function drawFallbackFlame(ctx,upper,ox,oy,params){
  const width=clamp(params.flameWidth??16,4,40);
  ctx.save();ctx.globalCompositeOperation='lighter';ctx.lineCap='round';
  for(const segment of upper.segments){
    const samples=segment.samples,first=samples[0],last=samples[samples.length-1];
    ctx.beginPath();ctx.moveTo(ox+first.x,oy+first.y);
    for(let i=1;i<samples.length;i++)ctx.lineTo(ox+samples[i].x,oy+samples[i].y);
    ctx.strokeStyle='rgba(255,192,91,.34)';ctx.lineWidth=width*.72;
    ctx.shadowColor='#ffad45';ctx.shadowBlur=10;ctx.stroke();
  }
  ctx.restore();
}
export function renderUiFlames(ctx,targetCanvas,arcs,ox,oy,params,phase,stateHolder){
  if(!ctx||!targetCanvas||!arcs||typeof arcs.at!=='function')throw Error('Invalid flame renderer context');
  if(!Number.isFinite(phase))throw Error('Flame phase must be finite');
  const upper=buildUpperPath(arcs);
  drawContinuousFlow(ctx,upper,ox,oy,params,phase);
  const flow=clamp((params.flameFlow??78)/100,0,1);
  if(flow>.001){
    if(!stateHolder.current){
      try{stateHolder.current=createFlameShader(targetCanvas,upper,ox,oy);}
      catch(error){stateHolder.error=error;stateHolder.current=null;}
      if(!stateHolder.current)stateHolder.unsupported=true;
    }
    if(stateHolder.current){
      renderFlameShader(stateHolder.current,params,phase);
      ctx.drawImage(stateHolder.current.canvas,0,0);
    }else drawFallbackFlame(ctx,upper,ox,oy,params);
  }
  drawSparks(ctx,upper,ox,oy,params,phase);
}
