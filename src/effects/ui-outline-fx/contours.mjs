// Alpha-boundary geometry. No DOM, UI framework, game state or GPU dependency.
function point(x,y){return {x,y};}
function key(p){return p.x+','+p.y;}
function area(points){let sum=0;for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length];sum+=a.x*b.y-b.x*a.y;}return sum/2;}
function simplify(points){
  // Ignore collinear boundary points, preserving turns and contour orientation.
  return points.filter((p,i)=>{
    const a=points[(i+points.length-1)%points.length],b=points[(i+1)%points.length];
    return (p.x-a.x)*(b.y-p.y)!==(p.y-a.y)*(b.x-p.x);
  });
}
function chaikin(points){
  const smoothed=[];
  for(let i=0;i<points.length;i++){
    const a=points[i],b=points[(i+1)%points.length];
    smoothed.push(point(.75*a.x+.25*b.x,.75*a.y+.25*b.y));
    smoothed.push(point(.25*a.x+.75*b.x,.25*a.y+.75*b.y));
  }
  return smoothed;
}
export function extractAlphaContours(imageData,threshold=96){
  const {width:w,height:h,data}=imageData;
  if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w*h>4_194_304)throw Error('Invalid alpha image dimensions');
  if(!Number.isInteger(threshold)||threshold<1||threshold>255)throw Error('Invalid alpha threshold');
  if(!data||data.length!==w*h*4)throw Error('RGBA data length mismatch');
  const filled=new Uint8Array(w*h);
  let opaque=0;
  for(let i=0;i<w*h;i++){if(data[i*4+3]>=threshold){filled[i]=1;opaque++;}}
  if(!opaque)throw Error('No visible pixels found. Use a transparent PNG with an opaque icon.');
  if(opaque===w*h)throw Error('Full canvas is opaque. Provide an icon with transparent outside pixels.');
  const yes=(x,y)=>x>=0&&y>=0&&x<w&&y<h&&filled[y*w+x]===1;
  const edges=new Map(),ends=new Set();
  function add(ax,ay,bx,by){
    const a=point(ax,ay),b=point(bx,by),k=key(a);
    if(!edges.has(k))edges.set(k,[]);
    edges.get(k).push({a,b,used:false});ends.add(key(b));
  }
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    if(!yes(x,y))continue;
    if(!yes(x,y-1))add(x,y,x+1,y);
    if(!yes(x+1,y))add(x+1,y,x+1,y+1);
    if(!yes(x,y+1))add(x+1,y+1,x,y+1);
    if(!yes(x-1,y))add(x,y+1,x,y);
  }
  const loops=[];
  for(const outgoing of edges.values())for(const start of outgoing){
    if(start.used)continue;
    const loop=[],first=key(start.a);
    let edge=start,closed=false;
    for(let i=0;i<w*h*4+4;i++){
      if(edge.used)break;
      edge.used=true;loop.push(edge.a);
      const cursor=key(edge.b);
      if(cursor===first){closed=true;break;}
      const options=edges.get(cursor)||[];
      edge=options.find(candidate=>!candidate.used);
      if(!edge)break;
    }
    if(closed&&loop.length>=4){
      const clean=simplify(loop);
      if(clean.length>=3&&Math.abs(area(clean))>=16)loops.push({points:chaikin(chaikin(clean)),signedArea:area(clean)});
    }
  }
  if(!loops.length)throw Error('No closed icon contour detected');
  loops.sort((a,b)=>Math.abs(b.signedArea)-Math.abs(a.signedArea));
  return {contours:loops,primary:loops[0].points,visiblePixels:opaque,threshold};
}
export function createArcSampler(points){
  if(!Array.isArray(points)||points.length<3)throw Error('A closed contour needs >=3 points');
  const cumulative=new Float64Array(points.length+1);
  for(let i=0;i<points.length;i++){
    const a=points[i],b=points[(i+1)%points.length];
    cumulative[i+1]=cumulative[i]+Math.hypot(b.x-a.x,b.y-a.y);
  }
  const length=cumulative[points.length];
  if(length<2)throw Error('Contour is degenerate');
  function at(fraction){
    const distance=((fraction%1)+1)%1*length;
    let low=0,high=points.length-1;
    while(low<high){const mid=Math.floor((low+high)/2);if(cumulative[mid+1]<distance)low=mid+1;else high=mid;}
    const i=low,a=points[i],b=points[(i+1)%points.length];
    const span=cumulative[i+1]-cumulative[i]||1,u=(distance-cumulative[i])/span;
    return {x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u,tx:(b.x-a.x)/span,ty:(b.y-a.y)/span};
  }
  return {length,at,points};
}
