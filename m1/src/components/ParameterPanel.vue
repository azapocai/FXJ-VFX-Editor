<script setup lang="ts">
import type {PanelView} from '../model/legacy-profile';
defineProps<{panels:PanelView[]}>();
</script>
<template>
 <section v-for="group in panels" :key="group.id" class="group">
  <h3>{{group.label}}</h3>
  <div v-for="field in group.fields" :key="field.id" class="control">
   <label><span>{{field.label}}</span><strong>{{typeof field.value==='number'?field.value.toFixed(2):field.value}}</strong></label>
   <input v-if="field.control==='number'" type="range" :min="field.min" :max="field.max" :step="field.step" :value="field.value" disabled :aria-label="field.label+'（M1 只读预览）'"/>
   <input v-else :value="String(field.value)" disabled/>
  </div>
 </section>
</template>
<style scoped>.group{margin-top:16px}.group h3{font-size:13px;color:#a5d6f2;font-weight:600;margin:8px 0}.control strong{font-variant-numeric:tabular-nums}</style>
