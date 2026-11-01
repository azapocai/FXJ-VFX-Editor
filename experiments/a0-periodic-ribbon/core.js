/* FXJ-VFX-Editor A0 | isolated single-route periodic time-domain experiment.
 * Pure, deterministic geometry and seam math; NOT the production WebGL2 shader.
 * Nothing here writes an editor profile or changes a game runtime.
 */
(function(root,factory){
  'use strict';
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.FXJA0Periodic=api;
})(typeof window==='object'?window:null,function(){
  'use strict';
  const TAU=2*Math.PI, STAGE={width:750,height:1334};
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const fract=v=>v-Math.floor(v);
  const smooth=(a,b,x)=>{const p=clamp((x-a)/(b-a),0,1);return p*p*(3-2*p);};
  function requireRoute(route){
    if(!route||!Array.isArray(route.knots)||route.knots.length<4||
       !route.knots.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)))
      throw Error('A0 requires a valid route with >=4 finite XY knots');
    if(!Array.isArray(route.hue)||route.hue.length!==3)throw Error('Route hue RGB vector required');
    return route;
  }
  function profile(options){
    const cfg={durationSec:4,fps:15,headCycles:1,breathCycles:2,noiseCycles:3,particleCycles:2,...options};
    if(!Number.isInteger(cfg.fps)||cfg.fps<1||cfg.fps>60||
       !Number.isInteger(cfg.durationSec)||cfg.durationSec<2||cfg.durationSec>12||
       ![cfg.headCycles,cfg.breathCycles,cfg.noiseCycles,cfg.particleCycles].every(v=>Number.isInteger(v)&&v>=1&&v<=24))
      throw Error('Invalid periodic profile; require integer harmonic counts');
    if(cfg.durationSec*cfg.fps>240)throw Error('Sample count exceeds 240 frames');
    return cfg;
  }
  function normalizedTime(seconds,cfg){
    if(!Number.isFinite(seconds))throw Error('Time must be finite');
    // Wrap only the experiment time-domain. The original editor's idle is never reset.
    const period=cfg.durationSec;
    return ((seconds%period)+period)%period/period;
  }
  // Catmull-Rom interpolation approximates the control-path shape. It is NOT the
  // existing renderer's tessellation and may differ visually by design.
  function pointAt(route,progress){
    requireRoute(route);
    const n=route.knots.length;
    const v=clamp(progress,0,1)*(n-1),i=Math.min(n-2,Math.floor(v)),t=v-i;
    const a=route.knots[Math.max(0,i-1)],b=route.knots[i],c=route.knots[i+1],d=route.knots[Math.min(n-1,i+2)];
    const cat=(k)=>{
      const a0=2*b[k],a1=-a[k]+c[k],a2=2*a[k]-5*b[k]+4*c[k]-d[k],a3=-a[k]+3*b[k]-3*c[k]+d[k];
      return .5*(a0+a1*t+a2*t*t+a3*t*t*t);
    };
    return {x:cat(0),y:cat(1)};
  }
  function sample(route,seconds,options){
    requireRoute(route);const cfg=profile(options),p=normalizedTime(seconds,cfg);
    const head=fract(p*cfg.headCycles+fract((route.seed||0)*.173+.11));
    // Endpoint fade hides jumps on an OPEN ribbon.
    const headAlpha=smooth(0,.17,head)*smooth(0,.17,1-head);
    const breath=.82+.18*Math.sin(TAU*(p*cfg.breathCycles)+.6);
    const noise=.5+.5*Math.sin(TAU*(p*cfg.noiseCycles)+1.73);
    const pos=pointAt(route,head);
    const wave=(u)=>Math.sin(TAU*cfg.noiseCycles*p+u*8.2+(route.seed||0)*.1);
    const particle=(index)=>{
      const offset=fract(Math.sin((index+1)*17.23+(route.seed||0)*3.71)*43758.5453);
      const u=fract(p*cfg.particleCycles+offset);
      const fade=smooth(0,.12,u)*smooth(0,.12,1-u);
      return {u,fade,point:pointAt(route,u)};
    };
    return {periodSec:cfg.durationSec,phase:p,head,headAlpha,headX:pos.x,headY:pos.y,breath,noise,
      waveAt25:wave(.25),waveAt75:wave(.75),particles:[0,1,2,3,4,5].map(particle)};
  }
  // A periodic preview means all time-dependent motion must use integer
  // harmonics of T; replaying the old renderer at t%T is insufficient.
  function drawPeriodic(ctx,route,seconds,options){
    const cfg=profile(options),width=ctx.canvas.width,height=ctx.canvas.height;
    const kx=width/STAGE.width,ky=height/STAGE.height;
    const p=normalizedTime(seconds,cfg),state=sample(route,seconds,cfg);
    ctx.clearRect(0,0,width,height);
    ctx.save();ctx.scale(kx,ky);
    const points=[],seed=route.seed||0;
    for(let i=0;i<=160;i++){
      const u=i/160,center=pointAt(route,u),before=pointAt(route,Math.max(0,u-.004)),after=pointAt(route,Math.min(1,u+.004));
      const dx=after.x-before.x,dy=after.y-before.y,len=Math.hypot(dx,dy)||1;
      // Continuous time-periodic lateral motion and interior luminance.
      const offset=Math.sin(TAU*cfg.noiseCycles*p+u*8.2+seed*.1)*(4+2*Math.sin(u*8));
      points.push({x:center.x-dy/len*offset,y:center.y+dx/len*offset});
    }
    const path=()=>{ctx.beginPath();points.forEach((z,i)=>i?ctx.lineTo(z.x,z.y):ctx.moveTo(z.x,z.y));};
    const alpha=clamp(state.breath,0,1);
    for(const pass of [
      {width:(route.width||28)*1.8,color:'#2a72d1',alpha:.10,blur:38},
      {width:(route.width||28)*.80,color:'#65c8f7',alpha:.20,blur:24},
      {width:Math.max(2,(route.width||28)*.18),color:'#c4eeff',alpha:.14,blur:9}
    ]){
      ctx.save();path();ctx.lineCap='round';ctx.lineJoin='round';
      ctx.strokeStyle=pass.color;ctx.lineWidth=pass.width;ctx.globalAlpha=pass.alpha*alpha;
      ctx.shadowColor=pass.color;ctx.shadowBlur=pass.blur;ctx.stroke();ctx.restore();
    }
    const head=pointAt(route,state.head);
    ctx.save();const intensity=state.headAlpha*(.55+.45*state.noise);
    ctx.globalAlpha=intensity;
    const halo=ctx.createRadialGradient(head.x,head.y,0,head.x,head.y,42);
    halo.addColorStop(0,'rgba(255,255,255,.95)');halo.addColorStop(.23,'rgba(155,227,255,.6)');
    halo.addColorStop(1,'rgba(66,147,255,0)');
    ctx.fillStyle=halo;ctx.beginPath();ctx.arc(head.x,head.y,42,0,TAU);ctx.fill();ctx.restore();
    for(let i=0;i<22;i++){
      const dot=sampleParticle(route,p,cfg,i),r=dot.point;
      ctx.save();ctx.globalAlpha=.36*dot.fade*(.5+.5*Math.sin(TAU*cfg.breathCycles*p+i));
      ctx.fillStyle=i%4===0?'#ebfaff':'#84cbff';
      ctx.beginPath();ctx.arc(r.x,r.y,i%5===0?2.8:1.5,0,TAU);ctx.fill();ctx.restore();
    }
    ctx.restore();
  }
  function sampleParticle(route,p,cfg,index){
    const seed=route.seed||0;
    const off=fract(Math.sin((index+1)*17.23+seed*3.71)*43758.5453);
    const u=fract(p*cfg.particleCycles+off);
    return {u,fade:smooth(0,.12,u)*smooth(0,.12,1-u),point:pointAt(route,u)};
  }
  function byteToLinear(c){c=c/255;return c<=.04045?c/12.92:Math.pow((c+.055)/1.055,2.4);}
  function linearToByte(c){c=clamp(c,0,1);const v=c<=.0031308?12.92*c:1.055*Math.pow(c,1/2.4)-.055;return Math.round(v*255);}
  function crossfadeLinearPremult(a,b,u){
    if(a.length!==b.length||a.length%4!==0)throw Error('RGBA buffers must have same dimensions');
    if(!Number.isFinite(u)||u<0||u>1)throw Error('Crossfade weight must be in [0,1]');
    if(u===0)return new Uint8ClampedArray(a);if(u===1)return new Uint8ClampedArray(b);
    const w=smooth(0,1,u),out=new Uint8ClampedArray(a.length);
    for(let i=0;i<a.length;i+=4){
      const aa=a[i+3]/255,ba=b[i+3]/255,alpha=(1-w)*aa+w*ba;
      out[i+3]=Math.round(alpha*255);
      for(let c=0;c<3;c++){
        const premult=(1-w)*byteToLinear(a[i+c])*aa+w*byteToLinear(b[i+c])*ba;
        out[i+c]=alpha>1e-8?linearToByte(premult/alpha):0;
      }
    }
    return out;
  }
  function frameDiff(a,b){
    if(a.length!==b.length||a.length%4!==0)throw Error('RGBA buffers must have same dimensions');
    let value=0,alpha=0;
    for(let i=0;i<a.length;i+=4){
      const aa=a[i+3]/255,ba=b[i+3]/255;
      alpha+=Math.abs(aa-ba);
      for(let k=0;k<3;k++)value+=Math.abs(byteToLinear(a[i+k])*aa-byteToLinear(b[i+k])*ba);
    }
    const pixels=a.length/4;
    return {premultLinearMAD:value/(3*pixels),alphaMAD:alpha/pixels};
  }
  function median(values){
    if(!values.length)return null;
    const arr=values.slice().sort((a,b)=>a-b),i=Math.floor(arr.length/2);
    return arr.length%2?arr[i]:(arr[i-1]+arr[i])/2;
  }
  function seamReport(frames,virtualT){
    if(!Array.isArray(frames)||frames.length<3)throw Error('Need >=3 ordered frames');
    const consecutive=[];
    for(let i=1;i<frames.length;i++)consecutive.push(frameDiff(frames[i-1],frames[i]).premultLinearMAD);
    const seam=frameDiff(frames[frames.length-1],frames[0]).premultLinearMAD;
    const closure=frameDiff(frames[0],virtualT);
    const adjacentMedian=median(consecutive),epsilon=1e-8;
    const ratio=adjacentMedian<=epsilon?(seam<=epsilon?1:Infinity):seam/adjacentMedian;
    // Exploratory numeric threshold only. A human visual check is mandatory.
    return {frameCount:frames.length,seamPremultLinearMAD:seam,normalAdjacentMedian:adjacentMedian,
      seamToAdjacentRatio:ratio,virtualClosurePremultLinearMAD:closure.premultLinearMAD,
      virtualClosureAlphaMAD:closure.alphaMAD,
      candidateWithinExploratoryThreshold:ratio<=1.25&&closure.premultLinearMAD<=.0001,
      visuallyVerified:false,seamless:false};
  }
  return {STAGE,profile,normalizedTime,pointAt,sample,drawPeriodic,crossfadeLinearPremult,frameDiff,seamReport};
});
