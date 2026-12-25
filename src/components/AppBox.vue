<script setup lang="ts">
import { computed, useId } from 'vue'
import { prefs, toggleOpen } from '../composables/usePrefs'
import AppIcon from './AppIcon.vue'

// A bordered box that opens and closes from its header. Closed, the header still shows the section's key figures (`sum`), so a page of closed boxes reads at a glance. With `k` the state is remembered in prefs, for every container alike; without it, it lives as long as the page.
const props = withDefaults(defineProps<{ title: string; k?: string; sum?: string; sev?: string; src?: string; level?: 2 | 3 }>(), { level: 3 })
const local = defineModel<boolean>('open', { default: false })
const open = computed(() => (props.k ? prefs.open.includes(props.k) : local.value))
const toggle = () => { if (props.k) toggleOpen(props.k); else local.value = !local.value }
const id = useId()
</script>

<template>
  <section class="box sec" :class="{ open }" :aria-labelledby="id + 't'">
    <component :is="'h' + level" class="box-h">
      <button type="button" :aria-expanded="open" :aria-controls="open ? id : undefined" @click="toggle">
        <span class="box-m"><span :id="id + 't'" class="box-t">{{ title }}</span><span v-if="sum || $slots.sum" class="box-s" :class="sev && 's-' + sev" :title="src"><slot name="sum">{{ sum }}</slot></span></span>
        <slot name="end" />
        <AppIcon name="down" />
      </button>
    </component>
    <div v-if="open" :id="id" class="box-b"><slot /></div>
  </section>
</template>
