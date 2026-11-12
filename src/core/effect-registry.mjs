import {validateParameterGroups,createParameterValues} from './parameter-schema.mjs';
// Registrations describe effects. An effect's renderer code belongs to its own adapter module.
const effectIdPattern=/^[a-z][a-z0-9]*(?:[.-][a-z0-9-]+)+$/;
export function createEffectRegistry(){
  const entries=new Map();
  return Object.freeze({
    register(source){
      if(!source||typeof source!=='object'||Array.isArray(source))throw Error('effect must be an object');
      if(typeof source.typeId!=='string'||!effectIdPattern.test(source.typeId))throw Error('invalid effect typeId');
      if(entries.has(source.typeId))throw Error('effect already registered: '+source.typeId);
      if(!Number.isInteger(source.schemaVersion)||source.schemaVersion<1)throw Error('schemaVersion must be positive');
      if(typeof source.label!=='string'||!source.label.trim())throw Error('effect label required');
      if(typeof source.adapterKey!=='string'||!source.adapterKey.trim())throw Error('effect adapterKey required');
      const groups=validateParameterGroups(source.parameterGroups||[]);
      // Avoid app code mutating registered metadata through references.
      for(const group of groups){for(const f of group.fields){if(f.options)Object.freeze(f.options);if(f.visibleWhen)Object.freeze(f.visibleWhen);Object.freeze(f);}
        Object.freeze(group.fields);Object.freeze(group);}
      const definition=Object.freeze({
        typeId:source.typeId,schemaVersion:source.schemaVersion,label:source.label,
        adapterKey:source.adapterKey,parameterGroups:Object.freeze(groups),
        availability:source.availability||'candidate'
      });
      entries.set(source.typeId,definition);
      return definition;
    },
    get(typeId){return entries.get(typeId)||null;},
    list(){return [...entries.values()];},
    createParameters(typeId,overrides={}){
      const definition=entries.get(typeId);
      if(!definition)throw Error('unregistered effect: '+typeId);
      return createParameterValues(definition.parameterGroups,overrides);
    }
  });
}
