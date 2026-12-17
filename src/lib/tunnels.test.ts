import { describe, expect, it } from 'vitest'
import type { TunnelRow, TunnelsView } from '../types'
import { deployTunnelNote } from './tunnels'

const view = (n: number): TunnelsView => ({ limit: 10, tunnels: Array.from({ length: n }, (_, i): TunnelRow => ({ cluster: 'euw', id: `t${i}`, name: `n${i}`, online: true, lastSeen: null, container: null })) })

describe('deployTunnelNote', () => {
  it('says nothing below 9 or without a list', () => {
    expect(deployTunnelNote(view(8))).toBeNull()
    expect(deployTunnelNote(null)).toBeNull()
  })
  it('warns at 9 and at 10 or more', () => {
    expect(deployTunnelNote(view(9))).toEqual({ sev: 'warn', text: 'This uses your last spare VS Code tunnel (9 / 10 in use).' })
    for (const n of [10, 11]) expect(deployTunnelNote(view(n))).toEqual({ sev: 'bad', text: 'All 10 VS Code tunnels are in use: this container will run, but VS Code cannot connect until you free one in Settings.' })
  })
})
