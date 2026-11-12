// Deterministic transparent effect renderer. No DOM, no CSS, no image export.
import {createArcSampler} from './contours.mjs';
export const LOOP_SECONDS=3;
function rgba(hex,alpha){
  const r=parseInt(hex.slice(1,3),16),g=parseInt(hex.slice(3,5),16),b=parseInt(hex.slice(5,7),16);
  return `rgba(${r},${g},${b},${Math.min(1,Math.max(0,alpha))})`;
}
function hash(n){let x=n|0;x=Math.imul(x^x>>>16,0x45d9f3b);x=Math.imul(x^x>>>16,0x45d9f3b);return (x>>>0)/4294967296;}
function trace(ctx,pts,ox,oy){
  ctx.beginPath();ctx.moveTo(ox+pts[0].x,oy+pts[0].y);
  for(let i=1;i<pts.length;i++)ctx.lineTo(ox+pts[i].x,oy+pts[i].y);
  ctx.closePath();
}
function glowContour(ctx,arcs,ox,oy,params,pulse){
  ctx.save();ctx.lineJoin='round';ctx.lineCap='round';
  ctx.shadowColor=params.color;ctx.shadowBlur=params.glow;
  ctx.strokeStyle=rgba(params.color,.12+.34*pulse);
  ctx.lineWidth=params.width+5;
  trace(ctx,arcs.points,ox,oy);ctx.stroke();
  ctx.shadowBlur=params.glow*.45;
  ctx.lineWidth=params.width;
  ctx.strokeStyle=rgba(params.color,.52+.42*pulse);
  trace(ctx,arcs.points,ox,oy);ctx.stroke();
  ctx.shadowBlur=0;ctx.lineWidth=Math.max(.8,params.width*.28);
  ctx.strokeStyle=rgba('#fff4ce',.28+.42*pulse);ctx.stroke();
  ctx.restore();
}
function flowTrails(ctx,arcs,ox,oy,params,phase){
  ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
  const heads=3;
  for(let i=0;i<heads;i++){
    const head=(phase*params.speed+i/heads)%1;
    for(let k=0;k<34;k++){
      const tail=.17*(k/34),a=arcs.at(head-tail),b=arcs.at(head-tail-.008);
      const strength=Math.pow(1-k/34,1.8);
      ctx.beginPath();ctx.moveTo(ox+a.x,oy+a.y);ctx.lineTo(ox+b.x,oy+b.y);
      ctx.lineWidth=params.width*(.6+strength*1.45);
      ctx.strokeStyle=rgba(k%4===0?'#fff8e7':params.color,strength*.8);
      ctx.shadowColor=params.color;ctx.shadowBlur=params.glow*(.2+strength*.35);
      ctx.stroke();
    }
    const pos=arcs.at(head);
    ctx.beginPath();ctx.arc(ox+pos.x,oy+pos.y,params.width*1.25,0,Math.PI*2);
    ctx.fillStyle=rgba('#fff7dc',.88);ctx.shadowColor=params.color;ctx.shadowBlur=params.glow*1.2;ctx.fill();
  }
  ctx.restore();
}
function flames(ctx,arcs,ox,oy,params,phase){
  ctx.save();ctx.globalCompositeOperation='screen';
  for(let i=0;i<params.particleCount;i++){
    const seed=hash(i*917+77),u=(seed+phase*params.speed)%1;
    const p=arcs.at(hash(i*1999+113)),life=1-u;
    const flicker=Math.sin(i*1.9+u*11),drift=(hash(i*37+91)-.5)*12*u+flicker*4;
    const x=ox+p.x+drift,y=oy+p.y-params.flameHeight*u;
    const r=Math.max(.6,(2.2+params.width*.65)*life);
    const grad=ctx.createRadialGradient(x,y,0,x,y,r*3);
    grad.addColorStop(0,rgba('#fff9c9',life*.95));
    grad.addColorStop(.34,rgba(params.color,life*.62));
    grad.addColorStop(1,rgba('#f37731',0));
    ctx.fillStyle=grad;ctx.beginPath();ctx.ellipse(x,y,r*1.5,r*3,0,0,Math.PI*2);ctx.fill();
  }
  ctx.restore();
}
export function createUiEdgeRenderer(points,opts={}){
  const sampler=createArcSampler(points);
  const ox=opts.offsetX??128,oy=opts.offsetY??128;
  const base={mode:'flow',color:'#ffd27c',width:4,glow:18,speed:2,particleCount:38,flameHeight:26};
  return Object.freeze({
    perimeter:sampler.length,
    sample:(fraction)=>{const p=sampler.at(fraction);return {x:p.x+ox,y:p.y+oy};},
    renderAt(canvas,t,values={}){
      if(!Number.isFinite(t))throw Error('time must be finite');
      const ctx=canvas.getContext('2d',{alpha:true});
      if(!ctx)throw Error('Canvas2D unavailable');
      const params={...base,...values};
      if(!['glow','flow','fire'].includes(params.mode))throw Error('Unknown UI effect mode');
      const phase=((t%LOOP_SECONDS)+LOOP_SECONDS)%LOOP_SECONDS/LOOP_SECONDS;
      const pulse=.5+.5*Math.sin(phase*Math.PI*2*params.speed-Math.PI/2);
      ctx.clearRect(0,0,canvas.width,canvas.height);
      glowContour(ctx,sampler,ox,oy,params,pulse);
      if(params.mode==='flow')flowTrails(ctx,sampler,ox,oy,params,phase);
      if(params.mode==='fire')flames(ctx,sampler,ox,oy,params,phase);
      return {phase,perimeter:sampler.length,mode:params.mode,loopSeconds:LOOP_SECONDS};
    }
  });
}
