<script setup lang="ts">
import { computed } from 'vue'
import { hostUse, signOut, store, updatesCount } from '../store'
import { now } from '../composables/useNow'
import { ago } from '../lib/format'
import AppIcon from '../components/AppIcon.vue'

// phone: the sections that are not in the tab bar, each with its current figure
const links = computed(() => {
  const u = hostUse.value, e = store.activity[0]
  return [
    { to: '/usage', icon: 'usage', label: 'Usage', v: u?.cpu != null && u.mem != null ? `CPU ${u.cpu.toFixed(0)}%, RAM ${u.mem.toFixed(0)}%` : '' },
    { to: '/activity', icon: 'activity', label: 'Activity', v: e ? `${e.what} ${ago(e.at, now.value)}` : '' },
    { to: '/telegram', icon: 'send', label: 'Telegram', v: '' },
    { to: '/settings', icon: 'sliders', label: 'Settings', v: updatesCount.value ? `${updatesCount.value} update${updatesCount.value > 1 ? 's' : ''} ready` : '', warn: updatesCount.value > 0 },
  ] as const
})
</script>

<template>
  <div class="page">
    <div class="page-h"><h1>More</h1></div>
    <ul class="box links">
      <li v-for="l in links" :key="l.to"><RouterLink :to="l.to"><AppIcon :name="l.icon" /><b>{{ l.label }}</b><span class="links-v" :class="{ 's-warn': 'warn' in l && l.warn }">{{ l.v }}</span><AppIcon name="next" /></RouterLink></li>
    </ul>
    <button type="button" class="btn full" @click="signOut">Sign out {{ store.session?.user }}</button>
  </div>
</template>
