<script setup lang="ts">
import { computed, onBeforeUnmount, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { attentionCount, ciFailCount, store, toast, updatesCount } from './store'
import { cycleTheme, prefs } from './composables/usePrefs'
import { useMedia } from './composables/useMedia'
import { narrow } from './router'
import { haptic } from './lib/haptics'
import AppIcon from './components/AppIcon.vue'
import AppToast from './components/AppToast.vue'
import HostPanel from './components/HostPanel.vue'

const route = useRoute(), router = useRouter()

// phone: four tabs at the bottom, the last one opens the page that lists the rest; wide: everything in the rail on the left, with the host box under it once the rail is wide enough
const VIEWS = [
  { to: 'bench', label: 'Containers', icon: 'bench', tab: true },
  { to: 'actions', label: 'CI', icon: 'ci', tab: true },
  { to: 'usage', label: 'Usage', icon: 'usage', tab: false },
  { to: 'activity', label: 'Activity', icon: 'activity', tab: false },
  { to: 'telegram', label: 'Telegram', icon: 'send', tab: false },
  { to: 'settings', label: 'Settings', icon: 'sliders', tab: false },
  { to: 'deploy', label: 'Deploy', icon: 'plus', tab: true },
  { to: 'more', label: 'More', icon: 'menu', tab: true },
] as const
const wide = useMedia('(min-width:760px)'), full = useMedia('(min-width:1100px)')
const shown = computed(() => VIEWS.filter(v => (wide.value ? v.to !== 'more' : v.tab)))
const isCurrent = (v: (typeof VIEWS)[number]) => route.name === v.to || (v.to === 'more' && !VIEWS.some(x => x.tab && x.to === route.name))

// coming back to the containers reopens the one that was open
let lastBench = '/bench'
watch(() => route.fullPath, () => { if (route.name === 'bench') lastBench = route.fullPath })
function go(to: string) {
  if (to === route.name) return
  haptic()
  router.push(to === 'bench' ? lastBench : '/' + to)
}

// Containers counts the ones that need attention, CI the dev containers whose CI fails, Settings (inside More on a phone) the newer dashboard or bot images waiting to be installed
const badge = (to: string) => (to === 'bench' ? attentionCount.value : to === 'actions' ? ciFailCount.value : to === 'settings' || to === 'more' ? updatesCount.value : 0)
const badgeLabel = (to: string) => (to === 'bench' ? `${attentionCount.value} need attention` : to === 'actions' ? `${ciFailCount.value} failing` : `${updatesCount.value} update${updatesCount.value > 1 ? 's' : ''} to install`)

const themeIcon = computed(() => ({ system: 'auto', light: 'sun', dark: 'moon' } as const)[prefs.theme])
function switchTheme() { haptic(); toast(`Theme: ${cycleTheme()}`) }

// session gone (sign out or a 401): back to the sign-in plate; signed in on the plate: into the app
watch(() => store.session, s => {
  if (!s && route.name !== 'sign-in') router.replace('/sign-in')
  else if (s && route.name === 'sign-in') router.replace('/bench')
})

// Esc goes back from the detail on phone
function onKey(e: KeyboardEvent) {
  if (e.key !== 'Escape') return
  if (route.name === 'bench' && route.params.id && narrow() && !document.querySelector('dialog[open]')) router.push('/bench')
}
document.addEventListener('keydown', onKey)
onBeforeUnmount(() => document.removeEventListener('keydown', onKey))
</script>

<template>
  <div v-if="store.session && route.name !== 'sign-in'" class="shell" :class="{ pushed: route.name === 'bench' && route.params.id }">
    <header class="top">
      <div class="brand"><span class="key" aria-hidden="true"></span><span class="word">DockBench</span></div>
      <button type="button" class="ibtn" :aria-label="`Theme: ${prefs.theme}. Switch theme`" :title="`Theme: ${prefs.theme}`" @click="switchTheme"><AppIcon :name="themeIcon" /></button>
    </header>
    <nav class="nav" aria-label="Sections">
      <button v-for="v in shown" :key="v.to" type="button" :class="'n-' + v.to" :aria-current="isCurrent(v) ? 'page' : undefined" @click="go(v.to)">
        <AppIcon :name="v.icon" /><span class="nav-l">{{ v.label }}</span>
        <span v-if="badge(v.to)" class="badge" :class="{ warn: v.to === 'settings' || v.to === 'more' }" :aria-label="badgeLabel(v.to)">{{ badge(v.to) }}</span>
      </button>
    </nav>
    <HostPanel v-if="full" />
    <main><RouterView /></main>
  </div>
  <RouterView v-else-if="route.name === 'sign-in'" />
  <AppToast />
</template>
