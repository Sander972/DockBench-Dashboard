<script setup lang="ts">
import { computed } from 'vue'
import type { DevContainer } from '../types'
import { store } from '../store'
import { prefs } from '../composables/usePrefs'
import { now } from '../composables/useNow'
import { ago, gitParts, short, toGiB, useCls } from '../lib/format'
import { cpuPct, diskBytes, diskPct, memPct, verdict } from '../lib/verdict'
import { copyText } from '../lib/copy'
import AppIcon from './AppIcon.vue'
import Led from './Led.vue'

// One container in the list: the name with its CPU, RAM and disk in fixed columns, and under it the state when it is not plain running, the git line and whatever is off. Compact view drops the second line and shows percentages.
const props = defineProps<{ c: DevContainer; sel?: boolean }>()
defineEmits<{ select: [] }>()

const v = computed(() => verdict(props.c))
const rest = computed(() => props.c.name.replace(/^dockbench-/, ''))
// CPU and RAM come from the collector: without it, or stopped, they are unknown, not 0
const usage = computed(() => props.c.state === 'running' && store.host?.collector !== false)
const figs = computed(() => {
  const c = props.c, pct = (p: number) => p.toFixed(0) + '%'
  return [
    { l: 'CPU', t: usage.value ? pct(cpuPct(c)) : '·', cls: usage.value ? useCls(cpuPct(c)) : '' },
    { l: 'RAM', t: !usage.value ? '·' : prefs.compact ? pct(memPct(c)) : short(toGiB(c.memUsed)), cls: usage.value ? useCls(memPct(c)) : '' },
    { l: 'disk', t: prefs.compact ? pct(diskPct(c)) : short(toGiB(diskBytes(c))), cls: useCls(diskPct(c)) },
  ]
})
const ci = computed(() => store.ci[props.c.name])
// the state word, unless the box the row sits in already says it
const word = computed(() => (v.value.word === 'Running' || v.value.word === 'Stopped' ? '' : v.value.word))
// what fixes it, right in the list
const code = computed(() => (props.c.pending ? null : props.c.deviceCode && ['Login needed', 'Tunnel login'].includes(v.value.word) ? props.c.deviceCode.code : null))
const limit = computed(() => v.value.word === 'Tunnel limit')
</script>

<template>
  <li class="row" :class="{ sel, stale: store.dockerDown }">
    <button type="button" class="hit" :data-id="c.id" :aria-current="sel ? 'true' : undefined" @click="$emit('select')">
      <Led :sev="v.sev" :blink="v.blink" />
      <span class="name" :title="c.name">{{ rest }}</span>
      <span class="cols"><span v-for="f in figs" :key="f.l" class="num" :class="f.cls"><span class="sr">{{ f.l }} </span>{{ f.t }}</span></span>
      <span v-if="!prefs.compact || word" class="meta">
        <span v-if="word" class="state" :class="'s-' + v.sev">{{ word }}</span>
        <template v-if="!prefs.compact">
        <span v-if="ci && (ci.state === 'running' || ci.state === 'failure')" class="state" :class="ci.state === 'running' ? 's-warn' : 's-bad'">CI {{ ci.state === 'running' ? 'running' : 'failing' }}</span>
        <span v-if="c.status?.claude_installed !== false && c.status?.claude_logged_in === false && c.state === 'running'" class="state s-warn">Claude signed out</span>
        <span v-if="c.imageUpdate" class="state s-warn">Update</span>
        <span class="meta-t">
        <template v-if="c.state === 'exited'">stopped {{ c.finishedAt ? ago(c.finishedAt, now) : '' }}, exit <span class="num">{{ c.exitCode }}</span></template>
        <template v-else-if="c.state === 'restarting'">{{ c.lastError ? 'the repository will not clone' : 'restarting' }}, <span class="num">{{ c.restartCount }}</span> restarts</template>
        <template v-else-if="c.statusError === 'starting'">{{ c.deviceCode ? `${c.deviceCode.kind === 'gh' ? 'GitHub CLI' : 'VS Code tunnel'} waits for this code` : 'setting up' }}</template>
        <template v-else-if="c.statusError === 'dead'">/status silent {{ c.statusFetchedAt ? ago(c.statusFetchedAt, now) : '' }}</template>
        <template v-else-if="c.status"><template v-for="(p, i) in gitParts(c.status)" :key="i">{{ i ? ', ' : '' }}<span v-if="p.num" class="num">{{ p.text }}</span><template v-else>{{ p.text }}</template></template></template>
        <template v-else>{{ c.state }}</template>
        </span>
        </template>
      </span>
    </button>
    <div v-if="code" class="fix"><span class="fix-c num">{{ code }}</span><a class="btn pri" href="https://github.com/login/device" target="_blank" rel="noopener noreferrer" title="Copies the code, then opens the page on GitHub that asks for it" @click="copyText(code, 'Code copied')"><AppIcon name="copy" /> Open GitHub</a></div>
    <div v-else-if="limit" class="fix"><span class="fine">All 10 tunnels are in use.</span><RouterLink class="btn" to="/settings#tunnels">Free a tunnel</RouterLink></div>
  </li>
</template>
