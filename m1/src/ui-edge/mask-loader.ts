// Local-only PNG decoding. Input pixels never leave the browser.
export async function loadPngMask(file:File,doc:Document):Promise<HTMLCanvasElement>{
  if(file.type!=='image/png'||file.size>5_000_000)throw Error('请上传小于 5MB 的透明 PNG');
  const bitmap=await createImageBitmap(file);
  try{
    if(bitmap.width>4096||bitmap.height>4096||bitmap.width<8||bitmap.height<8)
      throw Error('PNG 尺寸需在 8–4096 像素之间');
    const check=doc.createElement('canvas');check.width=check.height=64;
    const ctx=check.getContext('2d',{willReadFrequently:true});
    if(!ctx)throw Error('PNG Alpha 读取失败');
    ctx.drawImage(bitmap,0,0,64,64);
    const data=ctx.getImageData(0,0,64,64).data;
    let transparent=0;
    for(let i=3;i<data.length;i+=4)if(data[i]<16)transparent++;
    if(transparent<32)throw Error('源 PNG 没有足够透明区域，无法可靠识别图标外轮廓');
    const canvas=doc.createElement('canvas');canvas.width=canvas.height=256;
    const painter=canvas.getContext('2d')!;
    const ratio=Math.min(224/bitmap.width,224/bitmap.height);
    const width=bitmap.width*ratio,height=bitmap.height*ratio;
    painter.drawImage(bitmap,(256-width)/2,(256-height)/2,width,height);
    return canvas;
  }finally{bitmap.close();}
}
