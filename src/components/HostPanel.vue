<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { hostUse, store, watchUsage } from '../store'
import { prefs, toggleOpen } from '../composables/usePrefs'
import { now } from '../composables/useNow'
import { ago, dur, gib, toGiB, useCls } from '../lib/format'
import { hostSeries, span, WINDOW_LABEL } from '../lib/usage'
import AppIcon from './AppIcon.vue'
import Led from './Led.vue'
import Meter from './Meter.vue'
import Sparkline from './Sparkline.vue'

// the graphs read the collector's history, loaded while this panel is mounted
onBeforeUnmount(watchUsage())
const series = computed(() => (store.usage.data ? hostSeries(store.usage.data) : null))
const sp = computed(() => (store.usage.data ? span(store.usage.data) : { from: 0, to: 0 }))
// graph readout: the hovered point, or the newest one, with the point's own time
const hover = ref<{ cpu: number | null; mem: number | null }>({ cpu: null, mem: null })
function read(m: 'cpu' | 'mem') {
  const a = series.value![m], i = hover.value[m] ?? a.length - 1, p = a[i]
  if (!p) return ''
  const when = i < a.length - 1 ? ago(p.t, now.value) : 'now'
  return m === 'cpu' ? `${p.v.toFixed(1)}% · ${when}` : `${gib(toGiB(p.v))} of ${gib(toGiB(h.value!.memTotal))} GiB · ${when}`
}
// no collector: the CPU and RAM meters have nothing to show
const noCollector = computed(() => store.host?.collector === false)

const h = computed(() => store.host)
// the live feed delivers every 2 s whatever the poll setting
const every = computed(() => (store.live === 'on' ? 'live' : `every ${prefs.poll}s`))
const pollText = computed(() => store.dockerDown ? (store.lastGoodAt ? `last good poll ${ago(store.lastGoodAt, now.value)}` : 'no good poll yet') : store.lastPollAt ? `polled ${dur((now.value - store.lastPollAt) / 1000)} ago · ${every.value}` : every.value)

const open = computed(() => prefs.open.includes('host'))
const figs = computed(() => {
  const u = hostUse.value, x = h.value
  return [
    { l: 'CPU', p: noCollector.value ? null : u?.cpu ?? null, full: x ? `${x.ncpu} cores` : '' },
    { l: 'RAM', p: noCollector.value ? null : u?.mem ?? null, full: x && !noCollector.value ? `${toGiB(x.memUsed).toFixed(1)} of ${toGiB(x.memTotal).toFixed(1)} GiB` : '' },
    { l: 'Disk', p: u?.disk ?? null, full: x ? `${toGiB(x.diskUsed).toFixed(0)} of ${toGiB(x.diskTotal).toFixed(0)} GiB` : '' },
  ]
})

const STATES = [['running', 'running'], ['restarting', 'restarting'], ['paused', 'paused'], ['created', 'created'], ['dead', 'dead'], ['exited', 'stopped']] as const
// zero buckets are left out, except stopped
const census = computed(() => STATES.map(([s, l]) => [l, store.containers.filter(c => c.state === s).length] as const).filter(([l, n]) => n || l === 'stopped'))
</script>

<template>
  <section class="box host" :class="{ open }" aria-label="Host">
    <h2 class="box-h">
      <button type="button" :aria-expanded="open" @click="toggleOpen('host')">
        <span class="host-n"><b>{{ h?.name ?? 'Host' }}</b><Led :key="store.lastGoodAt" :sev="store.dockerDown ? 'bad' : store.lastPollAt ? 'ok' : 'off'" :class="{ flash: store.lastGoodAt > 0 }" /><span class="host-p">{{ store.dockerDown ? 'not answering' : every }}</span></span>
        <AppIcon name="down" />
        <span class="figs"><span v-for="f in figs" :key="f.l" class="fig"><span class="fig-l">{{ f.l }}</span><span class="num" :class="f.p != null && useCls(f.p)">{{ f.p != null ? f.p.toFixed(0) + '%' : '·' }}</span><Meter :pct="f.p ?? 0" :off="f.p == null" /></span></span>
      </button>
    </h2>
    <p v-if="h && !store.dockerDown && noCollector" class="fine collector-down"><Led sev="warn" /> Collector unreachable: no CPU and RAM figures.</p>
    <div v-if="open" class="box-b">
      <dl class="facts">
        <template v-for="f in figs" :key="f.l"><dt>{{ f.l }}</dt><dd class="num">{{ f.full || '·' }}</dd></template>
        <template v-if="h"><dt>Docker</dt><dd class="num">{{ h.dockerVersion }}</dd></template>
        <dt>Containers</dt><dd>{{ store.loading ? '·' : census.map(([l, n]) => `${n} ${l}`).join(', ') }}</dd>
        <dt>Data</dt><dd>{{ pollText }}</dd>
      </dl>
      <template v-if="h && !store.dockerDown && series?.cpu.length">
        <div class="ch">
          <div class="ch-top"><span>CPU, {{ WINDOW_LABEL[store.usage.data!.window].toLowerCase() }}</span><span class="ch-foot num">{{ read('cpu') }}</span></div>
          <Sparkline :points="series.cpu" :from="sp.from" :to="sp.to" :step="store.usage.data!.stepMs" :max="100" @hover="i => (hover.cpu = i)" />
        </div>
        <div class="ch">
          <div class="ch-top"><span>RAM</span><span class="ch-foot num">{{ read('mem') }}</span></div>
          <Sparkline :points="series.mem" :from="sp.from" :to="sp.to" :step="store.usage.data!.stepMs" :max="h.memTotal" @hover="i => (hover.mem = i)" />
        </div>
      </template>
    </div>
  </section>
</template>
