<script setup lang="ts">
import { onMounted, ref } from 'vue'
import AppIcon from './AppIcon.vue'

// Modal panel: slides up from the bottom on a phone, sits in the middle on a wide screen. Mounted while open; Esc, the backdrop and the close button end it.
defineProps<{ title: string }>()
const emit = defineEmits<{ close: [] }>()
const el = ref<HTMLDialogElement>()
onMounted(() => el.value!.showModal())
defineExpose({ close: () => el.value?.close() })
</script>

<template>
  <dialog ref="el" class="sheet" :aria-label="title" @close="emit('close')" @click.self="el!.close()">
    <div class="sheet-b">
      <div class="sheet-h"><h2>{{ title }}</h2><button type="button" class="ibtn" aria-label="Close" @click="el!.close()"><AppIcon name="close" /></button></div>
      <slot />
    </div>
  </dialog>
</template>
