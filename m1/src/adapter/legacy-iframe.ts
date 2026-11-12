import {assertProfile,type FxjProfile} from '../model/legacy-profile';
interface RendererSnapshot {entry:unknown;time:number;paused:boolean;visible:boolean;}
interface LegacyEditor {
  getConfig():FxjProfile;loadConfig(config:FxjProfile):void;pickRoute(index:number):void;
  history():{undo:number;redo:number};
}
interface BakeApi {
  snapshot():RendererSnapshot;
  renderAt(seconds:number):{webgl:boolean;time:number};
  restore(saved:RendererSnapshot):void;
}
type LegacyWindow=Window&{__FXJ_VFX_EDITOR?:LegacyEditor;__FXJ_VFX_BAKE?:BakeApi;__FXJ_BENCHMARK_SUSPENDED?:boolean;};
export class LegacyPreviewSession {
  private readonly win:LegacyWindow;
  private readonly editor:LegacyEditor;
  private readonly bake:BakeApi;
  private readonly original:RendererSnapshot;
  private closed=false;
  private readonly originalBenchmarkSuspend:boolean|undefined;
  private constructor(win:LegacyWindow,editor:LegacyEditor,bake:BakeApi){
    this.win=win;this.editor=editor;this.bake=bake;this.original=bake.snapshot();
    this.originalBenchmarkSuspend=win.__FXJ_BENCHMARK_SUSPENDED;
    // The preview has its own explicit renderAt(t): avoid a second, competing rAF
    // renderer in this hidden iframe (especially expensive on Canvas2D fallback).
    win.__FXJ_BENCHMARK_SUSPENDED=true;
  }
  static connect(frame:HTMLIFrameElement):LegacyPreviewSession {
    const win=frame.contentWindow as LegacyWindow | null;
    const doc=frame.contentDocument;
    if(!win||!doc||!win.__FXJ_VFX_EDITOR||!win.__FXJ_VFX_BAKE)throw Error('Legacy editor hooks unavailable');
    if(doc.querySelector('script[src="/vfx/editor-publish.js"]'))throw Error('Unsafe editor-publish autosave injection detected');
    if(!doc.querySelector('script[src="/vfx/vfx-bake-export.js"]'))throw Error('Frozen exporter script is missing');
    return new LegacyPreviewSession(win,win.__FXJ_VFX_EDITOR,win.__FXJ_VFX_BAKE);
  }
  readProfile():FxjProfile {
    this.check();const config=this.editor.getConfig();assertProfile(config);
    return structuredClone(config);
  }
  selectRoute(index:number):void {this.check();this.editor.pickRoute(index);}
  // Loading is explicitly user-invoked and only changes a sandboxed in-memory iframe.
  loadInMemory(profile:FxjProfile):void{this.check();assertProfile(profile);this.editor.loadConfig(structuredClone(profile));}
  history(){this.check();return this.editor.history();}
  renderAt(seconds:number,output:HTMLCanvasElement):boolean {
    this.check();if(!Number.isFinite(seconds)||seconds<0||seconds>10)throw Error('Preview time out of range');
    const result=this.bake.renderAt(seconds);
    const ctx=output.getContext('2d');if(!ctx)throw Error('Output canvas unavailable');
    const doc=this.win.document;
    ctx.clearRect(0,0,output.width,output.height);
    for(const id of ['fxBehind','fxFront','fxCore']){
      const source=doc.getElementById(id);
      if(!source||source.tagName!=='CANVAS')throw Error('Missing original VFX layer '+id);
      ctx.drawImage(source as HTMLCanvasElement,0,0,output.width,output.height);
    }
    return result.webgl;
  }
  dispose():void{
    if(this.closed)return;this.closed=true;
    try{this.bake.restore(this.original);}catch(e){console.error('[M1] isolated renderer restore failed',e);}
    this.win.__FXJ_BENCHMARK_SUSPENDED=this.originalBenchmarkSuspend;
  }
  private check(){if(this.closed)throw Error('Preview disposed');}
}
