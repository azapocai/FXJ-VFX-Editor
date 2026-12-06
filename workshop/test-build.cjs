'use strict';
// Non-mutating integration contract. Does not overwrite the canonical game HTML.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const dir=__dirname,root=path.dirname(dir);
const game=fs.readFileSync(path.join(root,'game-app.js'),'utf8');
const builder=fs.readFileSync(path.join(root,'build-demo.cjs'),'utf8');
const host=fs.readFileSync(path.join(dir,'game-vfx-runtime.js'),'utf8');
const renderer=fs.readFileSync(path.join(dir,'renderer-v2.2.1.html'),'utf8');
assert(game.includes('window.FXJDemo=')&&game.includes("$('break-btn')"),'Game state API or breakthrough event missing');
assert(builder.includes("require('./vfx/bundle.cjs').compose"),'VFX shared bundler not called by build-demo.cjs');
const bundle=fs.readFileSync(path.join(dir,'bundle.cjs'),'utf8');
assert(bundle.includes('game-vfx-runtime.js')&&bundle.includes('renderer-v2.2.1.html'),'VFX runtime/renderer not registered in shared bundle');
assert(bundle.includes('published-config.json')===false&&fs.readFileSync(path.join(dir,'profile-store.cjs'),'utf8').includes('published-config.json'),'Published profile store dependency missing');
assert(renderer.includes('__FXJ_VFX_BRIDGE')&&renderer.includes('fxActorLight'),'VFX renderer bridge/masked lighting missing');
assert(host.includes('__FXJ_INLINE_RENDERER_MARKUP__')&&host.includes('window.FXJGameVFX'),'Host injector/API missing');
const inlined=host.replace('__FXJ_INLINE_RENDERER_MARKUP__',JSON.stringify(renderer).replace(/</g,'\\u003c'));
new vm.Script(inlined,{filename:'fxj-game-vfx-inlined.js'});
for(const id of ['fxBehind','fxFront','fxCore','fxActorLight'])assert(inlined.includes(id),'Missing '+id);
console.log('PASS FXJ VFX standalone HTML module & integration contract (static).');
