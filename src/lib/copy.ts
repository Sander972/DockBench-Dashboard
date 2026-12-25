import { toast } from '../store'

export async function copyText(text: string, done: string, failed = 'Could not copy') {
  try {
    await navigator.clipboard.writeText(text)
    toast(done)
    return true
  } catch {
    toast(failed)
    return false
  }
}
