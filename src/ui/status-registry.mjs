// Status widgets are data providers; only the editor shell owns DOM layout/rendering.
// Modules never directly mutate global toolbars or start independent render loops.
const slots=new Set(['top','side','bottom','export']);
export function createStatusRegistry(){
  const entries=new Map();
  return Object.freeze({
    register({id,label,slot='bottom',priority=0,read}={}){
      if(typeof id!=='string'||!/^([a-z][a-z0-9-]*)(\.[a-z][a-z0-9-]*)+$/.test(id))throw Error('invalid status id');
      if(entries.has(id))throw Error('duplicate status id: '+id);
      if(typeof label!=='string'||!label.trim()||!slots.has(slot))throw Error('invalid status label/slot');
      if(!Number.isInteger(priority)||priority<-100||priority>100)throw Error('status priority out of range');
      if(typeof read!=='function')throw Error('status read() required');
      const info=Object.freeze({id,label,slot,priority,read});
      entries.set(id,info);return info;
    },
    remove(id){return entries.delete(id);},
    snapshot(context={}){
      const rows=[];
      for(const info of entries.values()){
        const state=info.read(context);
        if(state===null||state===undefined)continue;
        if(typeof state!=='string'&&typeof state!=='number')throw Error('status read() must return text, number or null: '+info.id);
        rows.push(Object.freeze({id:info.id,label:info.label,slot:info.slot,priority:info.priority,value:String(state)}));
      }
      return rows.sort((a,b)=>a.slot.localeCompare(b.slot)||b.priority-a.priority||a.id.localeCompare(b.id));
    },
    count(){return entries.size;}
  });
}
