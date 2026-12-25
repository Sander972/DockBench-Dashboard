<script setup lang="ts">
import { nextTick, onMounted, ref, watch } from 'vue'
import { store } from '../store'

// keep the last text while the toast fades out
const text = ref('')
const el = ref<HTMLElement>()
// a popover, shown again for every message, so it also lies above an open sheet
function raise() {
  if (!el.value?.showPopover) return
  if (el.value.matches(':popover-open')) el.value.hidePopover()
  el.value.showPopover()
}
onMounted(raise)
watch(() => store.toastMsg, m => { if (m) { text.value = m; nextTick(raise) } })
</script>

<template>
  <div ref="el" popover="manual" class="toast" :class="{ show: !!store.toastMsg }" role="status" aria-live="polite">{{ text }}</div>
</template>
