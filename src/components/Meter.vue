<script setup lang="ts">
defineProps<{ pct: number; off?: boolean }>()
</script>

<template>
  <!-- the figure stands next to every bar, so the bar itself is decoration -->
  <span class="meter" :class="{ off, w: pct >= 70, c: pct >= 90 }" aria-hidden="true"><i :style="{ width: (off ? 0 : Math.min(100, Math.max(0, pct))) + '%' }"></i></span>
</template>
