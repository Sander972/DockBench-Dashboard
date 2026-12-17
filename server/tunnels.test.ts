import { expect, spyOn, test } from 'bun:test'
import { deleteTunnel, listTunnels, parseTunnels, tunnelName } from './tunnels'

const body = { value: [{ regionName: 'WestEurope', clusterId: 'euw', value: [
  { clusterId: 'euw', tunnelId: 'a-b-1', labels: ['canzoniere', 'vscode-server-launcher'], status: { hostConnectionCount: 0, lastHostConnectionTime: '2026-12-10T14:48:23Z' } },
  { clusterId: 'euw', tunnelId: 'c-d-2', labels: ['bimmerbuddy'], status: { hostConnectionCount: 1 } },
  { clusterId: 'euw', labels: ['no-id'] },
] }] }

test('parseTunnels reads the service shape and skips malformed entries', () => {
  expect(parseTunnels(body)).toEqual([
    { cluster: 'euw', id: 'a-b-1', name: 'canzoniere', online: false, lastSeen: '2026-12-10T14:48:23Z' },
    { cluster: 'euw', id: 'c-d-2', name: 'bimmerbuddy', online: true, lastSeen: null },
  ])
  expect(parseTunnels({ value: [] })).toEqual([])
  expect(parseTunnels({ value: [{ value: 'x' }] })).toEqual([])
  // an answer of another shape must not read as an empty account: the count would show 0 and remove would leave the tunnel without a warning
  for (const bad of [{}, null, 'x', { value: 'x' }]) expect(() => parseTunnels(bad)).toThrow('unexpected answer')
})

test('a tunnel without labels is named by its id', () => {
  expect(parseTunnels({ value: [{ value: [{ clusterId: 'euw', tunnelId: 'x-1' }] }] })[0].name).toBe('x-1')
})

test('listTunnels sends the token the way the tunnel service expects', async () => {
  const spy = spyOn(globalThis, 'fetch').mockResolvedValue(Response.json(body))
  try {
    expect(await listTunnels('t0k')).toHaveLength(2)
    const [url, init] = spy.mock.calls[0] as [string, RequestInit]
    expect(url).toBe('https://global.rel.tunnels.api.visualstudio.com/tunnels?global=true&includePorts=false&api-version=2023-09-27-preview')
    expect((init.headers as Record<string, string>).Authorization).toBe('github t0k')
  } finally {
    spy.mockRestore()
  }
})

test('deleteTunnel calls the tunnel cluster and treats 404 as done', async () => {
  const spy = spyOn(globalThis, 'fetch').mockResolvedValueOnce(new Response(null, { status: 204 })).mockResolvedValueOnce(new Response('gone', { status: 404 }))
  try {
    await deleteTunnel('t0k', 'euw', 'a-b-1')
    const [url, init] = spy.mock.calls[0] as [string, RequestInit]
    expect(url).toBe('https://euw.rel.tunnels.api.visualstudio.com/tunnels/a-b-1?api-version=2023-09-27-preview')
    expect(init.method).toBe('DELETE')
    await deleteTunnel('t0k', 'euw', 'a-b-1')
  } finally {
    spy.mockRestore()
  }
})

test('deleteTunnel refuses a cluster or id that would change the URL, before any fetch', async () => {
  const spy = spyOn(globalThis, 'fetch')
  try {
    for (const [c, i] of [['euw/../x', 'a'], ['EUW', 'a'], ['euw', 'a..b'], ['euw', ''], ['evil.com#', 'a']]) {
      await expect(deleteTunnel('t0k', c, i)).rejects.toMatchObject({ status: 400 })
    }
    expect(spy).not.toHaveBeenCalled()
  } finally {
    spy.mockRestore()
  }
})

test('a failing answer never carries the token', async () => {
  const spy = spyOn(globalThis, 'fetch').mockResolvedValue(new Response('boom', { status: 500 }))
  try {
    const e = await listTunnels('t0k').catch((x: Error) => x)
    expect((e as Error).message).toContain('500')
    expect((e as Error).message).not.toContain('t0k')
  } finally {
    spy.mockRestore()
  }
})

test('tunnelName is the project cut to 20 characters', () => {
  expect(tunnelName('dockbench-m700-reverse-engineering')).toBe('m700-reverse-enginee')
  expect(tunnelName('dockbench-canzoniere')).toBe('canzoniere')
})

test('tunnelLimited flags running containers without a connected tunnel only while the account is full without their tunnel', async () => {
  const { tunnelLimited } = await import('./tunnels')
  const t = (name: string) => ({ cluster: 'euw', id: name, name, online: true, lastSeen: null })
  const full = Array.from({ length: 10 }, (_, i) => t(`n${i}`))
  const rows = [
    { name: 'dockbench-new', running: true, tunnel: 'waiting_for_login' },
    { name: 'dockbench-n1', running: true, tunnel: 'down' },
    { name: 'dockbench-ok', running: true, tunnel: 'connected' },
    { name: 'dockbench-off', running: false, tunnel: null },
    { name: 'dockbench-odd', running: true, tunnel: 'unknown' },
  ]
  expect([...tunnelLimited(rows, full)].sort()).toEqual(['dockbench-new', 'dockbench-odd'])
  expect(tunnelLimited(rows, full.slice(1)).size).toBe(0)
  expect(tunnelLimited(rows, null).size).toBe(0)
})

test('a 200 answer that is not the tunnel list rejects instead of listing nothing', async () => {
  const spy = spyOn(globalThis, 'fetch').mockResolvedValue(new Response('<html>sign in</html>', { status: 200 }))
  try {
    await expect(listTunnels('t0k')).rejects.toThrow('unexpected answer')
  } finally {
    spy.mockRestore()
  }
})
