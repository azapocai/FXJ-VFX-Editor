// Pure parameter contracts for future effect plug-ins; never writes FXJ legacy profile v3.
const idPattern=/^[a-z][a-z0-9]*(?:[._-][a-z0-9]+)*$/;
const kinds=new Set(['number','toggle','select','color','text']);
function fail(message){throw new Error('[parameter-schema] '+message);}
export function validateParameterGroups(groups){
  if(!Array.isArray(groups))fail('groups must be an array');
  const groupIds=new Set(),fieldIds=new Set(),normalized=[];
  for(const group of groups){
    if(!group||typeof group!=='object'||Array.isArray(group))fail('group must be an object');
    if(typeof group.id!=='string'||!idPattern.test(group.id)||groupIds.has(group.id))fail('invalid/duplicate group id');
    if(typeof group.label!=='string'||!group.label.trim())fail('group label required');
    if(!Array.isArray(group.fields))fail('group fields must be an array');
    groupIds.add(group.id);
    const fields=[];
    for(const item of group.fields){
      if(!item||typeof item!=='object'||Array.isArray(item))fail('field must be an object');
      const {id,label,kind}=item;
      if(typeof id!=='string'||!idPattern.test(id)||fieldIds.has(id))fail('invalid/duplicate field id');
      if(typeof label!=='string'||!label.trim()||!kinds.has(kind))fail('invalid field label or kind');
      if(!Object.hasOwn(item,'default'))fail('default is required for '+id);
      const field={id,label,kind,default:item.default};
      if(kind==='number'){
        if(![item.min,item.max,item.step,item.default].every(v=>typeof v==='number'&&Number.isFinite(v)))fail('nonfinite number parameter '+id);
        if(item.min>item.max||item.step<=0||item.default<item.min||item.default>item.max)fail('invalid numeric range '+id);
        Object.assign(field,{min:item.min,max:item.max,step:item.step});
      }else if(kind==='toggle'){
        if(typeof item.default!=='boolean')fail('toggle default must be boolean '+id);
      }else if(kind==='select'){
        if(!Array.isArray(item.options)||item.options.length<1)fail('select options required '+id);
        if(item.options.some(v=>typeof v!=='string'||!v))fail('select options must be non-empty strings '+id);
        if(new Set(item.options).size!==item.options.length||!item.options.includes(item.default))fail('invalid select default/options '+id);
        field.options=[...item.options];
      }else if(kind==='color'){
        if(typeof item.default!=='string'||!/^#[0-9a-fA-F]{6}$/.test(item.default))fail('color must use #RRGGBB '+id);
      }else if(kind==='text'){
        if(typeof item.default!=='string'||item.default.length>512)fail('text default invalid '+id);
      }
      if(Object.hasOwn(item,'visibleWhen')){
        const c=item.visibleWhen;
        if(!c||typeof c!=='object'||Array.isArray(c)||typeof c.field!=='string'||!Object.hasOwn(c,'equals'))fail('invalid visibleWhen '+id);
        field.visibleWhen={field:c.field,equals:c.equals};
      }
      fieldIds.add(id);fields.push(field);
    }
    normalized.push({id:group.id,label:group.label,fields});
  }
  for(const group of normalized)for(const field of group.fields){
    if(field.visibleWhen&&!fieldIds.has(field.visibleWhen.field))fail('unknown visibility dependency '+field.id);
    if(field.visibleWhen&&field.visibleWhen.field===field.id)fail('self-visibility dependency '+field.id);
  }
  return normalized;
}
export function validateParameterValue(field,value){
  if(field.kind==='number')return typeof value==='number'&&Number.isFinite(value)&&value>=field.min&&value<=field.max;
  if(field.kind==='toggle')return typeof value==='boolean';
  if(field.kind==='select')return field.options.includes(value);
  if(field.kind==='color')return typeof value==='string'&&/^#[0-9a-fA-F]{6}$/.test(value);
  if(field.kind==='text')return typeof value==='string'&&value.length<=512;
  return false;
}
export function createParameterValues(groups,overrides={}){
  if(!overrides||typeof overrides!=='object'||Array.isArray(overrides))fail('invalid override map');
  const normalized=validateParameterGroups(groups),result={},known=new Set();
  for(const group of normalized)for(const field of group.fields){
    known.add(field.id);
    const value=Object.hasOwn(overrides,field.id)?overrides[field.id]:field.default;
    if(!validateParameterValue(field,value))fail('invalid value '+field.id);
    result[field.id]=value;
  }
  for(const key of Object.keys(overrides))if(!known.has(key))fail('unknown parameter '+key);
  return Object.freeze(result);
}
export function isParameterVisible(field,values){
  const cond=field.visibleWhen;
  return !cond||values[cond.field]===cond.equals;
}
