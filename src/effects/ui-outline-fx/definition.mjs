// A second, independent effect type. Original FXJ Ribbon stays frozen.
export const uiEdgeDefinition=Object.freeze({
  typeId:'ui.edge-fx',label:'UI 边缘特效',schemaVersion:1,adapterKey:'hybrid.canvas2d-webgl2.ui.edge-fx.v1',
  availability:'prototype',
  parameterGroups:[
    {id:'style',label:'样式 / Style',fields:[
      {id:'mode',label:'特效类型',kind:'select',default:'flow',options:['glow','flow','fire']},
      {id:'color',label:'边缘光颜色',kind:'color',default:'#ffd27c'},
      {id:'width',label:'轮廓线宽',kind:'number',min:1,max:14,step:1,default:4},
      {id:'glow',label:'外缘光晕',kind:'number',min:0,max:30,step:1,default:18},
      {id:'speed',label:'循环频率',kind:'number',min:1,max:4,step:1,default:2}
    ]},
    {id:'energy',label:'能量 / Energy',fields:[
      {id:'flame-count',label:'主焰峰数量',kind:'number',min:3,max:5,step:1,default:5,visibleWhen:{field:'mode',equals:'fire'}},
      {id:'flame-height',label:'主火舌高度',kind:'number',min:8,max:80,step:1,default:80,visibleWhen:{field:'mode',equals:'fire'}},
      {id:'flame-width',label:'焰流厚度',kind:'number',min:4,max:28,step:1,default:16,visibleWhen:{field:'mode',equals:'fire'}},
      {id:'flame-curl',label:'卷曲扰动',kind:'number',min:0,max:100,step:1,default:64,visibleWhen:{field:'mode',equals:'fire'}},
      {id:'flame-attachment',label:'边缘附着强度',kind:'number',min:0,max:100,step:1,default:82,visibleWhen:{field:'mode',equals:'fire'}},
      {id:'flame-flow',label:'连续焰流强度',kind:'number',min:0,max:100,step:1,default:78,visibleWhen:{field:'mode',equals:'fire'}},
      {id:'particle-count',label:'灵焰火星数量',kind:'number',min:0,max:60,step:1,default:14,visibleWhen:{field:'mode',equals:'fire'}},
      {id:'threshold',label:'轮廓识别 Alpha',kind:'number',min:16,max:240,step:1,default:96}
    ]}
  ]
});
