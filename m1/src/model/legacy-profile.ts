import {buildParameterPanels} from '../../../src/ui/parameter-panel-model.mjs';
import {createEffectRegistry} from '../../../src/core/effect-registry.mjs';

export interface RibbonRoute {
  name:string; kind:string; group:string; enabled:boolean;
  width:number; intensity:number; echo:number; hue:number[];
  visual?:Record<string,unknown>;
}
export interface FxjProfile {
  schema:string;version:number;routes:RibbonRoute[];
  settings:Record<string,unknown>;motion:Record<string,unknown>;
  [key:string]:unknown;
}
export interface FieldView {id:string;label:string;control:string;value:number|string|boolean;min?:number;max?:number;step?:number;}
export interface PanelView {id:string;label:string;fields:FieldView[];}
export function assertProfile(value:unknown):asserts value is FxjProfile {
  if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Profile is not an object');
  const p=value as Partial<FxjProfile>;
  if(p.schema!=='FXJ_VFX_CONFIG'||p.version!==3||!Array.isArray(p.routes)||p.routes.length!==16)throw Error('Expected original 16-route FXJ_VFX_CONFIG v3');
  for(const r of p.routes){
    if(!r||typeof r.name!=='string'||typeof r.enabled!=='boolean'||
       ![r.width,r.intensity,r.echo].every(x=>typeof x==='number'&&Number.isFinite(x)))throw Error('Invalid route profile');
  }
}
export function selectedRoute(p:FxjProfile,index:number):RibbonRoute {
  assertProfile(p);
  if(!Number.isInteger(index)||index<0||index>=16)throw Error('Route index out of range');
  return p.routes[index];
}
export function ribbonPanels(route:RibbonRoute):PanelView[]{
  const field=(id:string,label:string,value:number,min:number,max:number,step:number)=>({id,label,kind:'number',default:value,min,max,step});
  const groups=[{id:'path',label:'轨迹 / 强度',fields:[
    field('width','流束宽度',route.width,2,110,.5),
    field('intensity','亮度',route.intensity,0,3,.05),
    field('echo','伴生薄雾偏移',route.echo,0,2,.05)]}];
  const visual=route.visual||{};
  const materials=[
    ['mistStrength','雾层密度',0,2.5],
    ['silkStrength','丝带强度',0,2.5],
    ['highlightStrength','局部高光',0,3],
  ] as const;
  const f=materials.flatMap(([id,label,min,max])=>{
    const value=visual[id];
    return typeof value==='number'&&Number.isFinite(value)?[field(id,label,value,min,max,.05)]:[];
  });
  if(f.length)groups.push({id:'material',label:'雾丝 / 高光材质',fields:f});
  const registry=createEffectRegistry();
  const definition=registry.register({typeId:'fxj.flow-ribbon',label:'流束',schemaVersion:1,
    adapterKey:'legacy.fxj.ribbon-v2.2.1',parameterGroups:groups});
  const m=buildParameterPanels(definition) as {groups:Array<{id:string;label:string;fields:Array<{id:string;label:string;control:string;value:number;min?:number;max?:number;step?:number}>}>};
  return m.groups.map(g=>({id:g.id,label:g.label,fields:g.fields.map(f=>({
    id:f.id,label:f.label,control:f.control,value:f.value as number, ...(f.min===undefined?{}:{min:f.min,max:f.max,step:f.step})
  }))}));
}
