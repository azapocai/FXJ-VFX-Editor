'use strict';
// Local-only Node server: allows the FX editor to publish parameters without exposing arbitrary file writes.
// No dependencies, no internet, no CORS. Use Ctrl+C to stop.
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {DRAFT,PUBLISHED,MAX_BYTES,read,write}=require('./profile-store.cjs');
const {compose}=require('./bundle.cjs');
const dir=__dirname,gameDir=path.dirname(dir);
const port=Number(process.env.FXJ_VFX_PORT||8787);
if(!Number.isInteger(port)||port<1024||port>65535)throw Error('FXJ_VFX_PORT must be between 1024 and 65535');
const origin='http://127.0.0.1:'+port;
function reply(res,status,body,type='application/json; charset=utf-8'){
  res.writeHead(status,{'Content-Type':type,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Frame-Options':'SAMEORIGIN','Referrer-Policy':'no-referrer'});
  res.end(type.startsWith('application/json')?JSON.stringify(body):body);
}
function fail(res,status,msg){reply(res,status,{ok:false,error:msg});}
function loadPage(filename){return fs.readFileSync(path.join(dir,filename),'utf8');}
function sendPage(res,body){reply(res,200,body,'text/html; charset=utf-8');}
function authorized(req){
  const h=req.headers.host;
  if(h!=='127.0.0.1:'+port && h!=='localhost:'+port) return false;
  const requestOrigin=req.headers.origin;
  if(requestOrigin && requestOrigin!==origin && requestOrigin!=='http://localhost:'+port) return false;
  if(req.method==='POST')return Boolean(requestOrigin)&&req.headers['x-fxj-local-publish']==='1'&&String(req.headers['content-type']||'').startsWith('application/json')&&req.headers['sec-fetch-site']!=='cross-site';
  return true;
}
async function receive(req){
  let len=0,parts=[];
  for await(const block of req){len+=block.length;if(len>MAX_BYTES+4_096)throw Error('提交内容超过 650KB。');parts.push(block);}
  let obj;try{obj=JSON.parse(Buffer.concat(parts).toString('utf8'));}catch(_){throw Error('提交的 JSON 无效。');}
  if(!obj || typeof obj!=='object' || !obj.config)throw Error('缺少 config。');
  return obj.config;
}
function status(){
  function stat(name){try{const info=fs.statSync(path.join(dir,name));const v=read(dir,name);return {present:true,updatedAt:info.mtime.toISOString(),enabled:v.routes.filter(x=>x.enabled).length};}catch(e){if(e.code==='ENOENT')return {present:false};throw e;}}
  return {ok:true,draft:stat(DRAFT),published:stat(PUBLISHED)};
}
const server=http.createServer(async(req,res)=>{
  try{
    if(!authorized(req))return fail(res,403,'仅允许在本机工作台页面操作。');
    const url=new URL(req.url,origin);
    if(req.method==='GET' && (url.pathname==='/'||url.pathname==='/editor')){
      let html=loadPage('renderer-v2.2.1.html');
      html=html.replace(/<\/body>/i,'<script src="/vfx/editor-publish.js"></script>\n<script src="/vfx/vfx-bake-export.js"></script>\n</body>');
      return sendPage(res,html);
    }
    if(req.method==='GET' && (url.pathname==='/m1'||url.pathname==='/m1/')){
      const entry=path.join(gameDir,'dist','m1','index.html');
      if(!fs.existsSync(entry))return reply(res,503,{ok:false,error:'M1 not built: run npm --prefix m1 ci && npm run build:m1'});
      return sendPage(res,fs.readFileSync(entry,'utf8'));
    }
    if(req.method==='GET' && (url.pathname==='/ui-lab'||url.pathname==='/ui-lab/')){
      const entry=path.join(gameDir,'dist','m1','ui-lab.html');
      if(!fs.existsSync(entry))return reply(res,503,{ok:false,error:'UI VFX lab not built: run npm run build:m1'});
      return sendPage(res,fs.readFileSync(entry,'utf8'));
    }
    if(req.method==='GET' && /^\/m1\/assets\/[A-Za-z0-9_.-]+\.(?:js|css)$/.test(url.pathname)){
      const name=url.pathname.slice('/m1/assets/'.length);
      const filename=path.join(gameDir,'dist','m1','assets',name);
      if(!fs.existsSync(filename))return fail(res,404,'M1 asset not found');
      return reply(res,200,fs.readFileSync(filename,'utf8'),name.endsWith('.js')?'application/javascript; charset=utf-8':'text/css; charset=utf-8');
    }
    if(req.method==='GET' && url.pathname==='/acceptance'){
      // Dedicated non-mutating WebGL acceptance page. Not part of the game runtime.
      return sendPage(res,fs.readFileSync(path.join(gameDir,'tests','visual-acceptance.html'),'utf8'));
    }
    if(req.method==='GET' && url.pathname==='/acceptance/visual-acceptance.js'){
      return reply(res,200,fs.readFileSync(path.join(gameDir,'tests','visual-acceptance.js'),'utf8'),'application/javascript; charset=utf-8');
    }
    if(req.method==='GET' && url.pathname==='/acceptance/editor'){
      // Importantly do NOT load editor-publish.js: the normal editor autosaves every 1.8s.
      // The isolated iframe only samples the current profile and must never persist changes.
      const raw=loadPage('renderer-v2.2.1.html');
      const html=raw.replace(/<\/body>/i,'<script src="/vfx/vfx-bake-export.js"></script>\n</body>');
      return sendPage(res,html);
    }
    if(req.method==='GET' && url.pathname==='/game'){
      // Standalone editor owns a clearly labeled test fixture, never a copy of FXJ gameplay.
      // For a real FXJ HTML smoke test, explicitly set FXJ_GAME_HTML to its absolute path.
      const sourceFile=process.env.FXJ_GAME_HTML?path.resolve(process.env.FXJ_GAME_HTML):path.join(gameDir,'integrations','html','preview-fixture.html');
      const src=fs.readFileSync(sourceFile,'utf8');
      const html=compose(src,dir);return sendPage(res,html);
    }
    if(req.method==='GET' && url.pathname==='/perf')return sendPage(res,loadPage('perf.html'));
    if(req.method==='GET' && url.pathname==='/vfx/editor-publish.js')return reply(res,200,loadPage('editor-publish.js'),'application/javascript; charset=utf-8');
    if(req.method==='GET' && url.pathname==='/vfx/vfx-bake-export.js')return reply(res,200,loadPage('vfx-bake-export.js'),'application/javascript; charset=utf-8');
    if(req.method==='GET' && url.pathname==='/api/profile')return reply(res,200,{...status(),draft:read(dir,DRAFT),published:read(dir,PUBLISHED)});
    if(req.method==='GET' && url.pathname==='/api/status')return reply(res,200,status());
    if(req.method==='POST' && (url.pathname==='/api/draft'||url.pathname==='/api/publish')){
      const data=await receive(req);
      const name=url.pathname==='/api/draft'?DRAFT:PUBLISHED;
      const result=write(dir,name,data);
      if(name===PUBLISHED)write(dir,DRAFT,data);
      return reply(res,200,{ok:true,kind:name===PUBLISHED?'published':'draft',enabled:result.active,bytes:result.bytes});
    }
    return fail(res,404,'页面或接口不存在。');
  }catch(err){console.error('[FXJ VFX]',err.message);return fail(res,400,err.message||'未知错误');}
});
if(require.main===module)server.listen(port,'127.0.0.1',()=>{
  console.log('FXJ-001 VFX 本地工作台：'+origin+'/editor');
  console.log('游戏预览：'+origin+'/game'+(process.env.FXJ_GAME_HTML?'（外部 FXJ_HTML）':'（独立测试夹具，不是真实 FXJ 游戏）'));
  console.log('性能采样：'+origin+'/perf');
  console.log('仅本机访问；Ctrl+C 停止。发布后刷新游戏即可看到最新配置。');
});
module.exports={server,authorized,receive,status};
