// Deterministic tapered flame tongues attached to an Alpha contour.
// Canvas2D only: no DOM, CSS, random state, game state or GPU dependency.
const TAU=Math.PI*2;
function clamp(value,min,max){return Math.max(min,Math.min(max,value));}
function rgba(hex,alpha){
  const r=parseInt(hex.slice(1,3),16),g=parseInt(hex.slice(3,5),16),b=parseInt(hex.slice(5,7),16);
  return `rgba(${r},${g},${b},${clamp(alpha,0,1)})`;
}
function hash(n){
  let x=n|0;
  x=Math.imul(x^x>>>16,0x45d9f3b);
  x=Math.imul(x^x>>>16,0x45d9f3b);
  return (x>>>0)/4294967296;
}
function fract(value){return ((value%1)+1)%1;}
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
function flameDirection(outward,attachment){
  // Screen-up is dominant; the contour normal keeps side flames hugging the silhouette.
  const normalMix=.28+attachment*.43;
  return normalize(outward.x*normalMix,outward.y*normalMix-.9);
}
function flamePath(ctx,root,tangent,normal,direction,height,halfWidth,sway,normalShift){
  const tip={
    x:root.x+direction.x*height+tangent.x*sway+normal.x*normalShift,
    y:root.y+direction.y*height+tangent.y*sway+normal.y*normalShift
  };
  const left={x:root.x-tangent.x*halfWidth,y:root.y-tangent.y*halfWidth};
  const right={x:root.x+tangent.x*halfWidth,y:root.y+tangent.y*halfWidth};
  const bend=sway*.46;
  const leftC1={
    x:left.x+direction.x*height*.38+tangent.x*bend*.24,
    y:left.y+direction.y*height*.38+tangent.y*bend*.24
  };
  const leftC2={
    x:tip.x-direction.x*height*.27-tangent.x*halfWidth*.42,
    y:tip.y-direction.y*height*.27-tangent.y*halfWidth*.42
  };
  const rightC1={
    x:tip.x-direction.x*height*.22+tangent.x*halfWidth*.4,
    y:tip.y-direction.y*height*.22+tangent.y*halfWidth*.4
  };
  const rightC2={
    x:right.x+direction.x*height*.4-tangent.x*bend*.2,
    y:right.y+direction.y*height*.4-tangent.y*bend*.2
  };
  ctx.beginPath();
  ctx.moveTo(left.x,left.y);
  ctx.bezierCurveTo(leftC1.x,leftC1.y,leftC2.x,leftC2.y,tip.x,tip.y);
  ctx.bezierCurveTo(rightC1.x,rightC1.y,rightC2.x,rightC2.y,right.x,right.y);
  ctx.closePath();
  return tip;
}
function fillTongue(ctx,root,tangent,normal,direction,height,halfWidth,sway,normalShift,alpha,inner,glow){
  const tip=flamePath(ctx,root,tangent,normal,direction,height,halfWidth,sway,normalShift);
  const gradient=ctx.createLinearGradient(root.x,root.y,tip.x,tip.y);
  if(inner){
    gradient.addColorStop(0,rgba('#fffde8',alpha*.98));
    gradient.addColorStop(.28,rgba('#fff0a6',alpha*.92));
    gradient.addColorStop(.72,rgba('#ffbd4d',alpha*.62));
    gradient.addColorStop(1,rgba('#ff782c',0));
  }else{
    gradient.addColorStop(0,rgba('#fff0b1',alpha*.9));
    gradient.addColorStop(.2,rgba('#ffc34f',alpha*.88));
    gradient.addColorStop(.62,rgba('#f66a2c',alpha*.68));
    gradient.addColorStop(1,rgba('#d72d20',0));
  }
  ctx.fillStyle=gradient;
  ctx.shadowColor=inner?'#fff0a6':'#ff762d';
  ctx.shadowBlur=glow;
  ctx.fill();
  return tip;
}
function drawTongue(ctx,root,tangent,normal,direction,height,halfWidth,sway,normalShift,alpha,glow){
  fillTongue(ctx,root,tangent,normal,direction,height,halfWidth,sway,normalShift,alpha,false,glow);
  fillTongue(ctx,root,tangent,normal,direction,height*.64,halfWidth*.48,sway*.42,normalShift*.35,alpha*.92,true,glow*.48);
  // A compact hot root makes the flame visibly grow out of the contour rather than float beside it.
  const radius=Math.max(1.2,halfWidth*1.9);
  const rootGlow=ctx.createRadialGradient(root.x,root.y,0,root.x,root.y,radius);
  rootGlow.addColorStop(0,rgba('#fff3bd',alpha*.68));
  rootGlow.addColorStop(.42,rgba('#ffb33e',alpha*.48));
  rootGlow.addColorStop(1,rgba('#ff6a28',0));
  ctx.fillStyle=rootGlow;
  ctx.shadowBlur=0;
  ctx.beginPath();
  ctx.ellipse(root.x,root.y,halfWidth*1.55,Math.max(1,halfWidth*.82),0,0,TAU);
  ctx.fill();
}
function drawSparks(ctx,arcs,ox,oy,params,phase,orientation,verticalBounds){
  const count=Math.max(0,Math.floor(params.particleCount??38));
  if(!count)return;
  const speed=clamp(params.speed??2,.1,8);
  const height=Math.max(1,params.flameHeight??32);
  const attachment=clamp((params.flameAttachment??82)/100,0,1);
  ctx.save();
  ctx.globalCompositeOperation='lighter';
  ctx.lineCap='round';
  for(let i=0;i<count;i++){
    const seed=hash(i*917+77);
    const u=fract(seed+phase*speed);
    const envelope=Math.pow(Math.max(0,Math.sin(Math.PI*u)),.65);
    const fraction=hash(i*1999+113);
    const p=arcs.at(fraction);
    const yNorm=clamp((p.y-verticalBounds.minY)/(verticalBounds.maxY-verticalBounds.minY),0,1);
    const intensity=.18+.82*Math.pow(1-yNorm,1.45);
    if(seed>intensity+.08)continue;
    const normal=normalize(orientation*p.ty,-orientation*p.tx);
    const direction=flameDirection(normal,attachment);
    const drift=(hash(i*37+91)-.5)*height*.22*u+Math.sin(i*1.9+u*TAU)*height*.035;
    const travel=height*(.12+.88*u)*(.38+.62*intensity);
    const x=ox+p.x+direction.x*travel+p.tx*drift;
    const y=oy+p.y+direction.y*travel+p.ty*drift;
    const size=(.7+hash(i*43+19)*1.6)*(.45+envelope*.55);
    ctx.beginPath();
    ctx.moveTo(x-direction.x*size*2.4,y-direction.y*size*2.4);
    ctx.lineTo(x,y);
    ctx.lineWidth=.55+size*.42;
    ctx.strokeStyle=rgba('#ffd77a',envelope*intensity*(.42+.42*attachment));
    ctx.shadowColor='#ffb84a';
    ctx.shadowBlur=2.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x,y,size*.58,0,TAU);
    ctx.fillStyle=rgba('#fff2c2',envelope*intensity*.9);
    ctx.shadowBlur=3;
    ctx.fill();
  }
  ctx.restore();
}
export function renderUiFlames(ctx,arcs,ox,oy,params,phase){
  if(!ctx||!arcs||typeof arcs.at!=='function')throw Error('Invalid flame renderer context');
  if(!Number.isFinite(phase))throw Error('Flame phase must be finite');
  const count=Math.floor(clamp(params.flameCount??22,1,96));
  const baseHeight=clamp(params.flameHeight??32,1,160);
  const baseWidth=clamp(params.flameWidth??12,1,80);
  const curl=clamp((params.flameCurl??52)/100,0,1);
  const attachment=clamp((params.flameAttachment??82)/100,0,1);
  const speed=clamp(params.speed??2,.1,8);
  const orientation=contourArea(arcs.points)>=0?1:-1;
  const verticalBounds=boundsOf(arcs.points);
  const candidateCount=Math.max(count,Math.ceil(count*2.2));
  ctx.save();
  ctx.globalCompositeOperation='lighter';
  for(let i=0;i<candidateCount;i++){
    const seed=hash(i*811+131);
    const jitter=(hash(i*1297+53)-.5)*.42;
    const fraction=fract((i+.5+jitter)/candidateCount);
    const rootSample=arcs.at(fraction);
    const yNorm=clamp((rootSample.y-verticalBounds.minY)/(verticalBounds.maxY-verticalBounds.minY),0,1);
    // Rejection sampling allocates more tongues to the upper contour; sides support it and
    // the lower contour remains deliberately sparse and subdued.
    const presence=.12+.88*Math.pow(1-yNorm,1.65);
    if(hash(i*1877+29)>presence)continue;
    const intensity=.18+.82*Math.pow(1-yNorm,1.45);
    const normal=normalize(orientation*rootSample.ty,-orientation*rootSample.tx);
    const tangent={x:rootSample.tx,y:rootSample.ty};
    const direction=flameDirection(normal,attachment);
    const height=baseHeight*(.42+.58*intensity)*(.72+seed*.52);
    const halfWidth=baseWidth*(.33+seed*.19)*(.68+.32*intensity);
    const angle=phase*TAU*speed+seed*TAU;
    const wave=Math.sin(angle)*.7+Math.sin(angle*1.7+seed*4.2)*.3;
    const sway=wave*height*.3*curl;
    const normalShift=Math.cos(angle*.83+seed*2.1)*height*.055*curl;
    const alpha=(.24+.76*intensity)*(.76+.24*attachment);
    drawTongue(ctx,{x:ox+rootSample.x,y:oy+rootSample.y},tangent,normal,direction,
      height,halfWidth,sway,normalShift,alpha,Math.max(0,(params.glow??18)*.22));
  }
  ctx.restore();
  drawSparks(ctx,arcs,ox,oy,params,phase,orientation,verticalBounds);
}
