const TAU=Math.PI*2;
const vertexSource=`#version 300 es
precision highp float;
out vec2 vUV;
void main(){
  vec2 p=vec2((gl_VertexID==1)?3.0:-1.0,(gl_VertexID==2)?3.0:-1.0);
  vUV=(p+1.0)*.5;
  gl_Position=vec4(p,0.0,1.0);
}`;
const fragmentSource=`#version 300 es
precision highp float;
in vec2 vUV;
uniform sampler2D uEdgeMap;
uniform sampler2D uAlphaMask;
uniform float uPhase;
uniform float uHeight;
uniform float uCurl;
uniform float uFlow;
uniform float uCount;
uniform float uAttachment;
out vec4 outColor;

float hash(vec2 p){
  return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453123);
}
float noise(vec2 p){
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.0-2.0*f);
  float a=hash(i),b=hash(i+vec2(1.0,0.0));
  float c=hash(i+vec2(0.0,1.0)),d=hash(i+vec2(1.0,1.0));
  return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);
}
float fbm(vec2 p){
  float value=0.0,weight=.5;
  for(int i=0;i<3;i++){
    value+=noise(p)*weight;
    p=p*2.03+vec2(17.1,9.2);
    weight*=.5;
  }
  return value;
}
void main(){
  vec4 edge=texture(uEdgeMap,vec2(vUV.x,.5));
  if(edge.g<.015)discard;
  float flameU=edge.b;
  // The 2D Alpha mask clips the flame to the transparent exterior of the icon.
  // A small antialias threshold avoids the shader painting over the icon itself.
  float iconAlpha=texture(uAlphaMask,vUV).a;
  if(iconAlpha>.08)discard;
  float distanceAbove=vUV.y-edge.r;
  if(distanceAbove<=0.0||distanceAbove>uHeight)discard;

  float v=distanceAbove/max(.0001,uHeight);
  float phase=uPhase*6.28318530718;
  vec2 cycle=vec2(cos(phase),sin(phase));
  float broadNoise=fbm(vec2(flameU*3.2+cycle.x*.16,v*2.4+cycle.y*.13));
  float fineNoise=fbm(vec2(flameU*8.1+cycle.y*.21,v*5.2-cycle.x*.18));
  float edgeNoise=noise(vec2(flameU*46.0+cycle.y*3.2,v*19.0-cycle.x*4.1));
  float turbulence=(fineNoise-.5)*uCurl*.14+(broadNoise-.5)*uCurl*.07+(edgeNoise-.5)*uCurl*.085;

  // Domain warp bends each rising tongue as it travels upward.
  float warpedX=flameU+(broadNoise-.5)*uCurl*.42*v+(fineNoise-.5)*uCurl*.15*v;
  float cell=flameU*uCount;
  float cellId=floor(cell);
  float localCell=fract(cell);
  float cellSeed=hash(vec2(cellId,7.13));
  float center=.5+(cellSeed-.5)*.34+(broadNoise-.5)*uCurl*.18*v;
  float lobeWidth=.26+.12*hash(vec2(cellId,3.71));
  float lobeDistance=(localCell-center)/lobeWidth;
  float mainLobe=exp(-lobeDistance*lobeDistance*1.35);
  float sideLobe=.5+.5*sin(warpedX*6.28318530718*uCount*1.83+phase*.56+(edgeNoise-.5)*uCurl*.72);
  sideLobe=pow(sideLobe,2.15);
  float peakHeight=.28+.52*hash(vec2(cellId,11.3))+.12*broadNoise;
  float crest=.065+peakHeight*.92*mainLobe+.075*sideLobe+(edgeNoise-.5)*uCurl*.14;
  float localV=v+turbulence;
  float flameBody=1.0-smoothstep(crest-.045,crest+.012,localV);
  flameBody*=.84+.16*fineNoise;
  float rootBlend=mix(.62,1.0,uAttachment);
  float rootFade=mix(smoothstep(.0,.12,v),1.0,uAttachment);
  float flicker=.82+.18*broadNoise;
  float alpha=flameBody*rootFade*flicker*edge.g*uFlow*rootBlend;
  if(alpha<.008)discard;

  float heat=clamp(localV/max(.12,crest),0.0,1.0);
  vec3 color=mix(vec3(1.0,.965,.76),vec3(1.0,.69,.27),smoothstep(.08,.43,heat));
  color=mix(color,vec3(1.0,.39,.13),smoothstep(.57,1.0,heat)*.74);
  float hotCore=1.0-smoothstep(.025,.28,heat);
  color=mix(color,vec3(1.0,.995,.87),hotCore*.52);
  float filament=fbm(vec2(flameU*23.0+broadNoise*.8+cycle.x*.15,v*3.8-cycle.y*.4));
  color=mix(color,vec3(1.0,.88,.57),smoothstep(.58,.82,filament)*.2);
  color*=.9+.1*fineNoise;
  outColor=vec4(color,clamp(alpha,0.0,.9));
}`;
function compile(gl,type,source){
  const shader=gl.createShader(type);
  gl.shaderSource(shader,source);gl.compileShader(shader);
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)){
    const message=gl.getShaderInfoLog(shader)||'Unknown shader compile error';
    gl.deleteShader(shader);throw new Error(message);
  }
  return shader;
}
function createProgram(gl){
  const program=gl.createProgram();
  const vs=compile(gl,gl.VERTEX_SHADER,vertexSource);
  const fs=compile(gl,gl.FRAGMENT_SHADER,fragmentSource);
  gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);
  gl.deleteShader(vs);gl.deleteShader(fs);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)){
    const message=gl.getProgramInfoLog(program)||'Unknown shader link error';
    gl.deleteProgram(program);throw new Error(message);
  }
  return program;
}
function smoothstep(a,b,x){
  const t=Math.max(0,Math.min(1,(x-a)/(b-a)));
  return t*t*(3-2*t);
}
function createEdgeMap(upper,ox,oy,width,height){
  const points=upper.segments.flatMap(segment=>segment.samples).sort((a,b)=>a.x-b.x);
  const byX=[];
  for(const p of points){
    const last=byX[byX.length-1];
    if(last&&Math.abs(last.x-p.x)<.8)last.y=Math.min(last.y,p.y);
    else byX.push({x:p.x,y:p.y});
  }
  const minX=byX[0].x,maxX=byX[byX.length-1].x;
  function yAt(x){
    let low=0,high=byX.length-1;
    while(low<high){
      const mid=(low+high)>>1;
      if(byX[mid].x<x)low=mid+1;else high=mid;
    }
    const b=byX[low],a=byX[Math.max(0,low-1)];
    const t=b.x===a.x?0:Math.max(0,Math.min(1,(x-a.x)/(b.x-a.x)));
    return a.y+(b.y-a.y)*t;
  }
  const data=new Uint8Array(width*4);
  for(let x=0;x<width;x++){
    const localX=x+.5-ox;
    if(localX<minX||localX>maxX)continue;
    const u=(localX-minX)/Math.max(1,maxX-minX);
    const sideFade=smoothstep(0,.06,u)*smoothstep(0,.06,1-u);
    const edgeY=1-(yAt(localX)+oy)/height;
    const index=x*4;
    data[index]=Math.round(Math.max(0,Math.min(1,edgeY))*255);
    data[index+1]=Math.round(sideFade*255);
    data[index+2]=Math.round(u*255);
    data[index+3]=255;
  }
  return data;
}
function createAlphaMask(points,ox,oy,width,height){
  const data=new Uint8Array(width*height*4);
  const samples=4;
  for(let y=0;y<height;y++){
    const coverage=new Float32Array(width);
    for(let sample=0;sample<samples;sample++){
      const scanY=y+(sample+.5)/samples-oy;
      const intersections=[];
      for(let i=0;i<points.length;i++){
        const a=points[i],b=points[(i+1)%points.length];
        if((a.y<=scanY&&b.y>scanY)||(b.y<=scanY&&a.y>scanY)){
          const t=(scanY-a.y)/(b.y-a.y);
          intersections.push(a.x+(b.x-a.x)*t+ox);
        }
      }
      intersections.sort((a,b)=>a-b);
      for(let i=0;i+1<intersections.length;i+=2){
        const left=Math.max(0,intersections[i]);
        const right=Math.min(width,intersections[i+1]);
        if(right<=left)continue;
        const first=Math.max(0,Math.floor(left));
        const last=Math.min(width-1,Math.ceil(right)-1);
        for(let x=first;x<=last;x++){
          const overlap=Math.max(0,Math.min(x+1,right)-Math.max(x,left));
          coverage[x]+=overlap/samples;
        }
      }
    }
    const glY=height-1-y;
    for(let x=0;x<width;x++){
      const alpha=Math.round(Math.max(0,Math.min(1,coverage[x]))*255);
      const index=(glY*width+x)*4;
      data[index]=255;data[index+1]=255;data[index+2]=255;data[index+3]=alpha;
    }
  }
  return data;
}
export function createFlameShader(targetCanvas,upper,ox=0,oy=0){
  const ownerDocument=targetCanvas?.ownerDocument;
  if(!ownerDocument?.createElement)return null;
  const canvas=ownerDocument.createElement('canvas');
  const width=targetCanvas.width,height=targetCanvas.height;
  canvas.width=width;canvas.height=height;
  const gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:false,antialias:false,preserveDrawingBuffer:true});
  if(!gl)return null;
  const program=createProgram(gl);
  const vao=gl.createVertexArray();
  gl.bindVertexArray(vao);
  const edgeTexture=gl.createTexture();
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,edgeTexture);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,width,1,0,gl.RGBA,gl.UNSIGNED_BYTE,createEdgeMap(upper,ox,oy,width,height));
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  const alphaTexture=gl.createTexture();
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,alphaTexture);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,width,height,0,gl.RGBA,gl.UNSIGNED_BYTE,createAlphaMask(upper.points,ox,oy,width,height));
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.useProgram(program);
  gl.uniform1i(gl.getUniformLocation(program,'uEdgeMap'),0);
  gl.uniform1i(gl.getUniformLocation(program,'uAlphaMask'),1);
  gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.disable(gl.BLEND);
  gl.clearColor(0,0,0,0);
  return {
    canvas,gl,program,vao,width,height,
    uniforms:{
      phase:gl.getUniformLocation(program,'uPhase'),
      height:gl.getUniformLocation(program,'uHeight'),
      curl:gl.getUniformLocation(program,'uCurl'),
      flow:gl.getUniformLocation(program,'uFlow'),
      count:gl.getUniformLocation(program,'uCount'),
      attachment:gl.getUniformLocation(program,'uAttachment')
    }
  };
}
export function renderFlameShader(state,params,phase){
  if(!state)return false;
  const {gl,program,vao,width,height,uniforms}=state;
  const flameHeight=Math.max(1,Math.min(160,params.flameHeight??38));
  gl.viewport(0,0,width,height);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.useProgram(program);gl.bindVertexArray(vao);
  gl.activeTexture(gl.TEXTURE0);
  gl.uniform1f(uniforms.phase,phase);
  gl.uniform1f(uniforms.height,flameHeight/height);
  gl.uniform1f(uniforms.curl,Math.max(0,Math.min(1,(params.flameCurl??64)/100)));
  gl.uniform1f(uniforms.flow,Math.max(0,Math.min(1,(params.flameFlow??78)/100)));
  gl.uniform1f(uniforms.count,Math.max(3,Math.min(5,params.flameCount??3)));
  gl.uniform1f(uniforms.attachment,Math.max(0,Math.min(1,(params.flameAttachment??82)/100)));
  gl.drawArrays(gl.TRIANGLES,0,3);
  gl.flush();
  return true;
}
