// ZIP STORED (method 0); browser and Node compatible. PNG files already compressed.
// A generic output primitive; independent from UI VFX and legacy Ribbon exporter.
const encoder=new TextEncoder();
const table=new Uint32Array(256);
for(let i=0;i<256;i++){let c=i;for(let j=0;j<8;j++)c=(c&1)?0xedb88320^(c>>>1):c>>>1;table[i]=c>>>0;}
export function crc32(data){
  let crc=0xffffffff;
  for(const n of data)crc=(crc>>>8)^table[(crc^n)&255];
  return (crc^0xffffffff)>>>0;
}
export function createStoredZip(files){
  if(!Array.isArray(files)||!files.length||files.length>200)throw Error('ZIP entry count out of range');
  const local=[],central=[];
  let offset=0,total=0;
  for(const f of files){
    if(typeof f.name!=='string'||!/^[A-Za-z0-9_.\/-]{1,120}$/.test(f.name)||f.name.startsWith('/')||f.name.includes('..'))throw Error('Unsafe ZIP filename');
    const name=encoder.encode(f.name),bytes=f.data instanceof Uint8Array?f.data:encoder.encode(String(f.data));
    if(bytes.length>8_000_000)throw Error('ZIP entry too large');
    total+=bytes.length;if(total>60_000_000)throw Error('ZIP total too large');
    const checksum=crc32(bytes),length=30+name.length+bytes.length;
    const header=new Uint8Array(30+name.length);
    const view=new DataView(header.buffer);
    view.setUint32(0,0x04034b50,true);view.setUint16(4,20,true);
    view.setUint16(8,0,true);view.setUint16(10,0,true);
    view.setUint32(14,checksum,true);
    view.setUint32(18,bytes.length,true);view.setUint32(22,bytes.length,true);
    view.setUint16(26,name.length,true);header.set(name,30);
    local.push(header,bytes);
    const directory=new Uint8Array(46+name.length),dv=new DataView(directory.buffer);
    dv.setUint32(0,0x02014b50,true);dv.setUint16(4,20,true);dv.setUint16(6,20,true);
    dv.setUint32(16,checksum,true);dv.setUint32(20,bytes.length,true);dv.setUint32(24,bytes.length,true);
    dv.setUint16(28,name.length,true);dv.setUint32(42,offset,true);directory.set(name,46);central.push(directory);
    offset+=length;
  }
  const startCentral=offset;
  for(const b of central)offset+=b.length;
  const end=new Uint8Array(22),v=new DataView(end.buffer);
  v.setUint32(0,0x06054b50,true);v.setUint16(8,files.length,true);v.setUint16(10,files.length,true);
  v.setUint32(12,offset-startCentral,true);v.setUint32(16,startCentral,true);
  return new Blob([...local,...central,end],{type:'application/zip'});
}
