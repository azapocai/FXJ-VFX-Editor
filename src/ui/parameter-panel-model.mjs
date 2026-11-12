import {createParameterValues,isParameterVisible} from '../core/parameter-schema.mjs';
// Presentation model only. No DOM, CSS, game state, shader code or persistence.
export function buildParameterPanels(definition,overrides={}){
  if(!definition||!Array.isArray(definition.parameterGroups))throw Error('invalid registered definition');
  const values=createParameterValues(definition.parameterGroups,overrides);
  return {
    effectType:definitionType(definition),
    values,
    groups:definition.parameterGroups.map(group=>({
      id:group.id,label:group.label,
      fields:group.fields.filter(field=>isParameterVisible(field,values)).map(field=>({
        id:field.id,label:field.label,control:field.kind,value:values[field.id],
        ...(field.kind==='number'?{min:field.min,max:field.max,step:field.step}:{}),
        ...(field.kind==='select'?{options:field.options}:{}),
      })),
    })),
  };
}
function definitionType(definition){return definition.typeId;}
