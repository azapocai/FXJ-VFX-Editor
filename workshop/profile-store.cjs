'use strict';
// FXJ-001 only. Preserve the published v3 contract; keep local drafts and backups out of Git.
const fs = require('node:fs');
const path = require('node:path');
const {randomBytes,createHash} = require('node:crypto');
const DRAFT = 'draft.local.json';
const PUBLISHED = 'published-config.json';
const BACKUPS = 'local-backups';
const MAX_BYTES = 650_000;
// The editor's v3 restoreConfig checks the identity and order of all 16 slots.
const ROUTE_NAMES = [
  'rear-breath','front-return','bridging-wisp','left-intake','right-intake',
  'left-palm-intake','right-palm-intake','aux-upper-left','aux-upper-right',
  'aux-front-soft','aux-front-high','aux-bridge-west','aux-bridge-east',
  'aux-intake-left','aux-intake-right','aux-intake-palm'
];
const MATERIAL = {
  mistStrength:[0,2.5],silkStrength:[0,2.5],fiberStrength:[0,3],
  highlightStrength:[0,3],edgeSoftness:[.2,3.5],highlightLength:[.2,2.5],
  highlightRate:[0,3],brushStrength:[0,2],vaporCurl:[0,2],
  pearlSheen:[0,2],microDust:[0,2]
};
const PARTICLES = {
  particleSize:[.2,3],particleBrightness:[0,3],
  intakeParticleBoost:[0,3],particleAcceleration:[.2,2]
};
const ABSORB = {pull:[0,2.5],coreGain:[0,3]};
const TRACK = {spawnTime:[0,9],travelTime:[.4,8],trailLength:[.08,.95],headBrightness:[.05,3]};
function object(v){return v!==null && typeof v==='object' && !Array.isArray(v);}
function number(v,lo,hi){return typeof v==='number' && Number.isFinite(v) && v>=lo && v<=hi;}
function fields(v,spec,where){
  if(!object(v))throw Error(where+' 数据无效。');
  for(const [key,[lo,hi]] of Object.entries(spec)){
    if(!number(v[key],lo,hi))throw Error(where+' 参数 '+key+' 无效。');
  }
}
function validate(config) {
  if(!object(config))throw Error('配置必须为 JSON 对象。');
  if(config.schema!=='FXJ_VFX_CONFIG' || config.version!==3 || !Array.isArray(config.routes) || config.routes.length!==16)
    throw Error('只接受包含 16 条流束的 FXJ_VFX_CONFIG v3。');
  if(!object(config.settings))throw Error('缺少 settings。');
  if(!object(config.motion) || !['idle','showcase'].includes(config.motion.mode) || typeof config.motion.loop!=='boolean')
    throw Error('motion 无效。');
  const m=config.motion;
  if(!number(m.duration,3,60)||typeof m.burstEnabled!=='boolean'||
      !number(m.burstPeak,.5,.94)||!number(m.burstPower,0,4)||
      !Number.isInteger(m.burstStreams)||!number(m.burstStreams,0,16))
    throw Error('突破演示参数无效。');
  if(!object(config.tracks))throw Error('tracks 无效。');
  if(!object(config.stage) || config.stage.width!==750 || config.stage.height!==1334)
    throw Error('舞台必须为 750×1334。');
  let fieldCount=0;
  function walk(v,depth){
    if(++fieldCount>30_000 || depth>16)throw Error('配置字段超出安全限制。');
    if(v===null || typeof v==='string' || typeof v==='boolean')return;
    if(typeof v==='number'){if(!Number.isFinite(v)||Math.abs(v)>1e8)throw Error('配置包含非法数值。');return;}
    if(typeof v!=='object')throw Error('配置包含不允许的数据类型。');
    for(const [key,value] of Object.entries(v)){
      if(['__proto__','prototype','constructor'].includes(key))throw Error('配置包含危险字段。');
      if(key.length>120)throw Error('配置字段名称过长。');
      walk(value,depth+1);
    }
  }
  walk(config,0);
  for(const [i,r] of config.routes.entries()){
    if(!object(r) || r.name!==ROUTE_NAMES[i] || !['orbit','intake'].includes(r.kind) ||
       !['main','secondary','intake'].includes(r.group) || typeof r.enabled!=='boolean')
      throw Error('第 '+(i+1)+' 条流束名称、顺序或类型无效。');
    if(!Array.isArray(r.knots)||r.knots.length<4||r.knots.length>24||
       !r.knots.every(k=>Array.isArray(k)&&k.length===2&&number(k[0],0,750)&&number(k[1],0,1334)))
      throw Error('第 '+(i+1)+' 条流束控制点无效。');
    if(!Array.isArray(r.depth)||r.depth.length!==r.knots.length||!r.depth.every(z=>number(z,-1,1)))
      throw Error('第 '+(i+1)+' 条流束深度无效。');
    if(!Array.isArray(r.hue)||r.hue.length!==3||!r.hue.every(x=>number(x,0,1)))
      throw Error('第 '+(i+1)+' 条颜色无效。');
    if(!number(r.width,2,110)||!number(r.intensity,0,3)||!number(r.echo,0,2)||
       !number(r.seed,0,1000))
      throw Error('第 '+(i+1)+' 条流束基础参数无效。');
    if(!object(r.visual))throw Error('第 '+(i+1)+' 条逐流束材质无效。');
    fields(r.visual.material,MATERIAL,'第 '+(i+1)+' 条材质');
    fields(r.visual.particles,PARTICLES,'第 '+(i+1)+' 条粒子');
    fields(r.visual.absorb,ABSORB,'第 '+(i+1)+' 条吸纳');
    if(config.tracks[r.name]!==undefined)fields(config.tracks[r.name],TRACK,'轨道 '+r.name);
  }
  // A mismatched cached count would be silently normalized by the editor on reload.
  const enabled=config.routes.filter(r=>r.enabled).length;
  if(config.settings.streamCount!==undefined && config.settings.streamCount!==enabled)
    throw Error('settings.streamCount 与实际启用流束数量不一致。');
  const encoded=JSON.stringify(config);
  if(Buffer.byteLength(encoded)>MAX_BYTES)throw Error('配置超过 650KB。');
  return JSON.parse(encoded);
}
function read(dir,name) {
  const filename=path.join(dir,name);
  try {const content=fs.readFileSync(filename,'utf8');return validate(JSON.parse(content));}
  catch(err){if(err.code==='ENOENT')return null;throw new Error(filename+' 无法读取：'+err.message);}
}
// Byte-for-byte, non-destructive snapshots. Both draft and published are captured
// before a publish replaces either file; no attempt is made to migrate local data.
function backupLocalProfiles(dir){
  const existing=[DRAFT,PUBLISHED].filter(name=>fs.existsSync(path.join(dir,name)));
  if(!existing.length)return null;
  const archive=path.join(dir,BACKUPS);
  fs.mkdirSync(archive,{recursive:true});
  const id=new Date().toISOString().replace(/[:.]/g,'-')+'-'+randomBytes(6).toString('hex');
  const entries=[];
  for(const name of existing){
    const source=path.join(dir,name),dest=path.join(archive,id+'-'+name);
    const bytes=fs.readFileSync(source);
    fs.writeFileSync(dest,bytes,{flag:'wx',mode:0o600});
    entries.push({name,archive:path.basename(dest),bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')});
  }
  const manifest=path.join(archive,id+'-manifest.json');
  fs.writeFileSync(manifest,JSON.stringify({createdAt:new Date().toISOString(),entries},null,2)+'\n',{flag:'wx',mode:0o600});
  return {manifest,entries};
}
function write(dir,name,config) {
  if(name!==DRAFT && name!==PUBLISHED)throw Error('目标配置文件不允许写入。');
  const checked=validate(config);
  const data=JSON.stringify(checked,null,2)+'\n';
  const target=path.join(dir,name);
  // Never destroy the previously approved local version on explicit publish.
  if(name===PUBLISHED)backupLocalProfiles(dir);
  const tmp=target+'.'+randomBytes(6).toString('hex')+'.tmp';
  fs.writeFileSync(tmp,data,{flag:'wx',mode:0o600});
  try {fs.renameSync(tmp,target)} catch(err){try{fs.unlinkSync(tmp)}catch(_){}throw err;}
  return {file:target,active:checked.routes.filter(x=>x.enabled).length,bytes:Buffer.byteLength(data)};
}
module.exports={DRAFT,PUBLISHED,BACKUPS,MAX_BYTES,ROUTE_NAMES,read,write,validate,backupLocalProfiles};
