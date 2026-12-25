import { reactive, watch } from 'vue'
import type { Prefs } from '../types'
import { onAccent } from '../lib/format'

const KEY = 'dockbench.prefs'
const DEFAULTS: Prefs = { theme: 'dark', accent: '#f0c22b', poll: 5, compact: false, notify: false, open: ['need', 'run', 'u-host', 'u-cont', 'u-table'] }

function load(): Partial<Prefs> { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {} } catch { return {} } }

export const prefs = reactive<Prefs>({ ...DEFAULTS, ...load() })

export function applyPrefs() {
  const r = document.documentElement
  if (prefs.theme === 'system') r.removeAttribute('data-theme')
  else r.setAttribute('data-theme', prefs.theme)
  r.style.setProperty('--accent', prefs.accent)
  r.style.setProperty('--on-accent', onAccent(prefs.accent))
  // the browser and phone status bar take the color of the page ground
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', getComputedStyle(r).backgroundColor)
}

matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyPrefs)

watch(prefs, () => {
  applyPrefs()
  try { localStorage.setItem(KEY, JSON.stringify(prefs)) } catch { /* storage blocked */ }
}, { deep: true })
applyPrefs()

export function cycleTheme() {
  prefs.theme = ({ system: 'light', light: 'dark', dark: 'system' } as const)[prefs.theme]
  return prefs.theme
}

export const toggleOpen = (k: string) => { prefs.open = prefs.open.includes(k) ? prefs.open.filter(x => x !== k) : [...prefs.open, k] }

export const usePrefs = () => prefs
