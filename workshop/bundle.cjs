'use strict';
// Reproducible HTML-in-one-file composition. The exact VFX renderer is kept separate from game logic.
const fs=require('node:fs'),path=require('node:path');
const {read,PUBLISHED}=require('./profile-store.cjs');
function embedJs(renderer){return JSON.stringify(renderer).replace(/</g,'\\u003c');}
function compose(html,dir,profile) {
  const renderer=fs.readFileSync(path.join(dir,'renderer-v2.2.1.html'),'utf8');
  let runtime=fs.readFileSync(path.join(dir,'game-vfx-runtime.js'),'utf8');
  if(!runtime.includes('__FXJ_INLINE_RENDERER_MARKUP__'))throw Error('VFX renderer injection marker not found');
  runtime=runtime.replace('__FXJ_INLINE_RENDERER_MARKUP__',embedJs(renderer));
  // Idempotent even if index.html already contains an earlier VFX script from a prior build.
  html=html.replace(/\s*<style\s+data-fxj-vfx\b[^>]*>[\s\S]*?<\/style>/gi,'');
  html=html.replace(/\s*<script\s+data-fxj-vfx-preset\b[^>]*>[\s\S]*?<\/script>/gi,'');
  html=html.replace(/\s*<script\s+data-fxj-module="game-vfx-runtime\.js"[^>]*>[\s\S]*?<\/script>/gi,'');
  const preset=profile===undefined?read(dir,PUBLISHED):profile;
  const presetScript=preset?'<script data-fxj-vfx-preset>window.FXJ_VFX_PRESET='+embedJs(preset)+';</script>\n':'';
  const inject='\n<style data-fxj-vfx>\n#stage.fxj-vfx-playing .particle.blue{visibility:hidden}\n</style>\n'+presetScript+'<script data-fxj-module="game-vfx-runtime.js">\n'+runtime.replace(/<\/script/gi,'<\\/script')+'\n</script>\n';
  if(!/<\/body>/i.test(html))throw Error('Game HTML lacks </body>');
  return html.replace(/<\/body>/i,inject+'</body>');
}
module.exports={compose,embedJs};
