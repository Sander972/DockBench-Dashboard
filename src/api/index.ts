import type { ActivityEvent, ApiCall, ClaudeAuth, ConfigDiff, ConfigResult, ContainerAction, ContainerConfig, DeployRequest, DevContainer, DeviceSession, ExecResult, GitKind, GithubRepo, HostUsage, ImageCheck, RepoActions, SelfUpdateResult, Session, SystemStatus, TelegramClaim, TelegramStatus, RemoveResult, TunnelsView, UpdateResult, UsageWindow, Utilization } from '../types'
import { http } from './http'

export { SignedOut } from './errors'

// msg is optional (handoff section 8 has none); the store falls back to gitMsg()
export type GitResult = ExecResult & { msg?: string }
// warning: Portainer created the stack but its answer to the create was lost
export interface DeployResult { id: string; name: string; calls: ApiCall[]; warning?: string }

// handoff section 9
export interface Api {
  getSession(): Promise<Session | null>
  // leaves the page for GitHub
  signInGithub(): void
  // all: every device, not only this one
  signOut(all?: boolean): Promise<void>
  getHost(): Promise<HostUsage>
  getContainers(): Promise<DevContainer[]>
  // the collector's history over a window with its latest snapshot; top false leaves the per-process lists out; fails with 'collector unreachable' when it does not answer
  getUtilization(window: UsageWindow, top: boolean): Promise<Utilization>
  getLogs(id: string): Promise<string[]>
  // update answers UpdateResult, remove RemoveResult, the others {}
  containerAction(id: string, action: ContainerAction): Promise<Partial<UpdateResult> & Partial<RemoveResult>>
  checkImages(): Promise<ImageCheck[]>
  gitExec(id: string, kind: GitKind): Promise<GitResult>
  getRepos(): Promise<GithubRepo[]>
  deploy(req: DeployRequest): Promise<DeployResult>
  getTelegram(): Promise<TelegramStatus>
  deployTelegram(token: string): Promise<{ bot: string; calls: ApiCall[]; warning?: string }>
  claimTelegram(): Promise<TelegramClaim>
  updateTelegram(): Promise<UpdateResult>
  getSystem(): Promise<SystemStatus>
  // deployedOnly: just the repos dev containers were cloned from
  getActions(deployedOnly?: boolean): Promise<RepoActions[]>
  // pulls the dashboard and bot images now
  checkSystem(): Promise<SystemStatus>
  // answers before the server restarts itself; wait for a new bootId on getSystem
  updateDashboard(): Promise<SelfUpdateResult>
  getActivity(): Promise<ActivityEvent[]>
  // '' stops injecting; only later deploys read it
  setClaudeConfig(repo: string): Promise<{ claudeConfigRepo: string }>
  // '' means the image's own; only later deploys and Replace read it
  setVscodeSettings(text: string): Promise<{ vscodeSettings: string }>
  listSessions(): Promise<DeviceSession[]>
  // signs that device out; its next request answers 401
  revokeSession(id: string): Promise<void>
  // lowering maxDevices signs the least recently seen devices out at once, never this one
  setSessionLimits(l: { maxDevices: number; idleDays: number }): Promise<{ maxDevices: number; idleDays: number }>
  // rewrites the stack variables and recreates the container, so the id changes
  applyConfig(id: string, cfg: ContainerConfig): Promise<ConfigResult>
  // the container's VS Code Machine settings, null when it has none
  getVscode(id: string): Promise<{ settings: string | null }>
  // overwrites them with the global ones
  replaceVscode(id: string): Promise<{ settings: string }>
  // starts claude auth login in the container and answers the link it printed; email is filled in on the sign-in page
  startClaudeLogin(id: string, email?: string): Promise<{ url: string }>
  // the code claude.com showed after sign-in; one wrong code ends the attempt
  sendClaudeCode(id: string, code: string): Promise<{ ok: true }>
  // signs Claude Code out in the container (login revoked, credentials file removed), so another account can be signed in, or the same one again
  claudeLogout(id: string): Promise<{ ok: true }>
  // runs Claude Code's own updater in the container; the versions before and after, equal when it already had the latest
  updateClaude(id: string): Promise<{ from: string; to: string }>
  // the account signed in and when its login ends
  getClaudeAuth(id: string): Promise<ClaudeAuth>
  // downloads the Claude config repo again over ~/.claude, answers the short commit it landed on
  pullClaudeConfig(id: string): Promise<{ commit: string }>
  // what ~/.claude changed since that commit
  getClaudeConfigDiff(id: string): Promise<ConfigDiff>
  // the GitHub account's VS Code tunnels; unregister frees one, resetTunnel signs a running container's tunnel out, restarts it and frees its tunnel
  getTunnels(): Promise<TunnelsView>
  unregisterTunnel(cluster: string, id: string): Promise<void>
  resetTunnel(id: string): Promise<{ tunnels: number; warning?: string }>
}

export const api: Api = http
