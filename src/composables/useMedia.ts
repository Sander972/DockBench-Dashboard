import { onBeforeUnmount, ref } from 'vue'

// a media query as a ref
export function useMedia(q: string) {
  const mq = matchMedia(q), on = ref(mq.matches)
  const set = () => { on.value = mq.matches }
  mq.addEventListener('change', set)
  onBeforeUnmount(() => mq.removeEventListener('change', set))
  return on
}
