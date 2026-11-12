import {assertProfile,type FxjProfile,type RibbonRoute} from '../model/legacy-profile';

export type RouteEditKey='width'|'intensity'|'echo';
type Apply=(profile:FxjProfile)=>FxjProfile;
const bounds:Record<RouteEditKey,readonly [number,number,number]>={
  width:[2,110,.5],intensity:[0,3,.05],echo:[0,2,.05]
};
const allowed=new Set(Object.keys(bounds));
function fail(message:string):never{throw new Error('[M1 edit] '+message);}
function stable(x:unknown):string{
  if(Array.isArray(x))return '['+x.map(stable).join(',')+']';
  if(x!==null&&typeof x==='object'){
    return '{'+Object.entries(x).sort(([a],[b])=>a.localeCompare(b))
      .map(([k,v])=>JSON.stringify(k)+':'+stable(v)).join(',')+'}';
  }
  return JSON.stringify(x);
}
export function profilesEqual(a:FxjProfile,b:FxjProfile){return stable(a)===stable(b);}
export function createRouteCandidate(source:FxjProfile,index:number,key:RouteEditKey,value:number):FxjProfile{
  assertProfile(source);
  if(!Number.isInteger(index)||index<0||index>=16)fail('invalid route index');
  if(!allowed.has(key))fail('unsupported route field');
  const [min,max,step]=bounds[key];
  if(typeof value!=='number'||!Number.isFinite(value)||value<min||value>max)
    fail('invalid '+key+' value');
  // Native sliders use these increments. Honor values present in a loaded profile
  // when editing a different field; only validate the NEW input.
  const scaled=Math.round((value-min)/step)*step+min;
  const rounded=Number(scaled.toFixed(6));
  if(Math.abs(rounded-value)>1e-5)fail('value is not aligned with slider step');
  const next=structuredClone(source);
  next.routes[index][key]=rounded;
  return next;
}
export interface EditSnapshot{undo:number;redo:number;dirty:boolean;blocked:boolean;}
export class ProfileEditHistory{
  private currentProfile:FxjProfile;
  private readonly baseline:FxjProfile;
  private readonly past:FxjProfile[]=[];
  private readonly future:FxjProfile[]=[];
  private blocked=false;
  constructor(initial:FxjProfile,private readonly apply:Apply){
    assertProfile(initial);
    this.currentProfile=structuredClone(initial);
    this.baseline=structuredClone(initial);
  }
  read():FxjProfile{return structuredClone(this.currentProfile);}
  state():EditSnapshot{return {
    undo:this.past.length,redo:this.future.length,
    dirty:!profilesEqual(this.currentProfile,this.baseline),blocked:this.blocked
  };}
  edit(index:number,key:RouteEditKey,value:number):boolean {
    this.check();
    const next=createRouteCandidate(this.currentProfile,index,key,value);
    if(profilesEqual(next,this.currentProfile))return false;
    const previous=structuredClone(this.currentProfile);
    this.transition(next);
    this.past.push(previous);
    if(this.past.length>60)this.past.shift();
    this.future.length=0;
    return true;
  }
  undo():boolean{
    this.check();if(!this.past.length)return false;
    const next=this.past[this.past.length-1];
    const previous=this.currentProfile;
    this.transition(next);
    this.past.pop();this.future.push(structuredClone(previous));
    return true;
  }
  redo():boolean{
    this.check();if(!this.future.length)return false;
    const next=this.future[this.future.length-1];
    const previous=this.currentProfile;
    this.transition(next);
    this.future.pop();this.past.push(structuredClone(previous));
    return true;
  }
  reset():boolean{
    this.check();if(!this.state().dirty)return false;
    const prior=this.currentProfile;
    this.transition(this.baseline);
    this.past.push(structuredClone(prior));this.future.length=0;
    return true;
  }
  private transition(candidate:FxjProfile){
    this.check();
    const old=structuredClone(this.currentProfile);
    try{
      const result=this.apply(structuredClone(candidate));
      assertProfile(result);
      if(!profilesEqual(candidate,result))fail('v3 round-trip mismatch: edit rejected');
      this.currentProfile=structuredClone(result);
    }catch(err){
      try{
        const rolledBack=this.apply(old);
        if(!profilesEqual(rolledBack,old))throw Error('rollback did not restore full profile');
        this.currentProfile=old;
      }catch(recoveryError){
        this.blocked=true;
        throw Error('FATAL: isolated preview rollback failed; editor locked. '+String(recoveryError));
      }
      throw err;
    }
  }
  private check(){if(this.blocked)fail('editor is locked after rollback failure');}
}
