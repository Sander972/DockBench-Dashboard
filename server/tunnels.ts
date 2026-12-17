// The GitHub account's VS Code tunnels, read and deleted through Microsoft's tunnel service with the dashboard's GitHub token. The API is the one the VS Code CLI uses and is not documented for this, so answers are parsed defensively: a malformed entry is skipped, an answer of another shape throws.
import { HttpError } from './http'

// GitHub's TunnelsPerUserPerCluster limit, as the service names it in its refusal
export const TUNNEL_LIMIT = 10
const VERSION = 'api-version=2023-09-27-preview'

export interface Tunnel { cluster: string; id: string; name: string; online: boolean; lastSeen: string | null }

// container_name is dockbench-${PROJECT} and TUNNEL_NAME is ${PROJECT}; the CLI keeps the first 20 characters as the tunnel's first label
export const tunnelName = (containerName: string) => containerName.replace(/^dockbench-/, '').slice(0, 20)

const SAFE = /^[a-z0-9-]{1,64}$/

export function parseTunnels(body: unknown): Tunnel[] {
  const out: Tunnel[] = []
  const regions = (body as { value?: unknown } | null)?.value
  // a whole answer of another shape throws: read as no tunnels, the count would show 0 and remove would silently leave the tunnel
  if (!Array.isArray(regions)) throw new Error('Tunnel service gave an unexpected answer')
  for (const r of regions) {
    const list = (r as { value?: unknown } | null)?.value
    for (const t of Array.isArray(list) ? list : []) {
      const x = t as { clusterId?: unknown; tunnelId?: unknown; labels?: unknown; status?: { hostConnectionCount?: unknown; lastHostConnectionTime?: unknown } }
      if (typeof x?.clusterId !== 'string' || typeof x.tunnelId !== 'string') continue
      const label = Array.isArray(x.labels) && typeof x.labels[0] === 'string' ? x.labels[0] : x.tunnelId
      const seen = x.status?.lastHostConnectionTime
      out.push({ cluster: x.clusterId, id: x.tunnelId, name: label, online: Number(x.status?.hostConnectionCount) > 0, lastSeen: typeof seen === 'string' ? seen : null })
    }
  }
  return out
}

async function call(token: string, url: string, method = 'GET'): Promise<Response> {
  const res = await fetch(url, { method, headers: { Authorization: `github ${token}`, 'User-Agent': 'dockbench-dashboard', Accept: 'application/json' } })
  if (!res.ok && !(method === 'DELETE' && res.status === 404)) throw new Error(`Tunnel service ${method} ${new URL(url).pathname} returned ${res.status}: ${(await res.text()).slice(0, 200)}`)
  return res
}

export async function listTunnels(token: string): Promise<Tunnel[]> {
  const res = await call(token, `https://global.rel.tunnels.api.visualstudio.com/tunnels?global=true&includePorts=false&${VERSION}`)
  return parseTunnels(await res.json().catch(() => null))
}

// 404 counts as done: the tunnel is gone either way
export async function deleteTunnel(token: string, cluster: string, id: string): Promise<void> {
  if (!SAFE.test(cluster) || !SAFE.test(id)) throw new HttpError(400, 'invalid tunnel cluster or id')
  await call(token, `https://${cluster}.rel.tunnels.api.visualstudio.com/tunnels/${id}?${VERSION}`, 'DELETE')
}

// names of the running containers whose /status reports a tunnel that is not connected while the account holds TUNNEL_LIMIT tunnels and none named after them: their code tunnel cannot create one. A container without /status (tunnel null) is never flagged.
export function tunnelLimited(rows: { name: string; running: boolean; tunnel: string | null }[], tunnels: Tunnel[] | null): Set<string> {
  if (!tunnels || tunnels.length < TUNNEL_LIMIT) return new Set()
  const names = new Set(tunnels.map((t) => t.name))
  return new Set(rows.filter((r) => r.running && r.tunnel && r.tunnel !== 'connected' && !names.has(tunnelName(r.name))).map((r) => r.name))
}
