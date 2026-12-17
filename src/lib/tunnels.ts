import type { TunnelsView } from '../types'

// the Deploy form's note on the account's VS Code tunnels: deploying is never blocked, the 10th slot is kept as a spare
export function deployTunnelNote(v: TunnelsView | null): { sev: 'warn' | 'bad'; text: string } | null {
  const n = v?.tunnels.length ?? 0
  if (!v || n < v.limit - 1) return null
  if (n === v.limit - 1) return { sev: 'warn', text: `This uses your last spare VS Code tunnel (${n} / ${v.limit} in use).` }
  return { sev: 'bad', text: `All ${v.limit} VS Code tunnels are in use: this container will run, but VS Code cannot connect until you free one in Settings.` }
}
