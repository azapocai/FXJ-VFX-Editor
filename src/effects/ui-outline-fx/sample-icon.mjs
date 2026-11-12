// Self-contained placeholder for FXJ's breakthrough button; not approved game art.
export function createBreakthroughSample(documentRef){
  const canvas=documentRef.createElement('canvas');canvas.width=256;canvas.height=256;
  const ctx=canvas.getContext('2d');
  const cx=128,cy=128;
  const vertices=[];
  for(let i=0;i<12;i++){
    const a=i*2*Math.PI/12-Math.PI/2,r=i%3===0?108:100;
    vertices.push([cx+Math.cos(a)*r,cy+Math.sin(a)*r]);
  }
  ctx.beginPath();ctx.moveTo(...vertices[0]);
  for(const v of vertices.slice(1))ctx.lineTo(...v);
  ctx.closePath();
  const bg=ctx.createRadialGradient(cx,cy-15,10,cx,cy,130);
  bg.addColorStop(0,'#385e65');bg.addColorStop(.53,'#172d3a');bg.addColorStop(1,'#0b1826');
  ctx.fillStyle=bg;ctx.fill();
  ctx.strokeStyle='#8d6a30';ctx.lineWidth=7;ctx.lineJoin='round';ctx.stroke();
  ctx.save();ctx.translate(cx,cy);
  ctx.strokeStyle='rgba(240,195,95,.6)';ctx.lineWidth=2.3;
  ctx.beginPath();ctx.arc(0,0,85,0,2*Math.PI);ctx.stroke();
  ctx.beginPath();ctx.arc(0,0,72,.14,Math.PI*1.85);ctx.stroke();
  ctx.rotate(Math.PI/4);ctx.strokeRect(-39,-39,78,78);ctx.restore();
  ctx.fillStyle='#e7c778';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.font='bold 57px serif';ctx.fillText('突破',128,139);
  ctx.font='13px sans-serif';ctx.fillStyle='rgba(255,220,150,.8)';ctx.fillText('BREAKTHROUGH',128,185);
  return canvas;
}
