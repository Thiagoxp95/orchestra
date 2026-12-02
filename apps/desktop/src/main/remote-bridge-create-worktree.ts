// Pure normalizer for the web→desktop `createWorktree` command payload. Kept in
// its own module (free of Electron imports) so it is unit-testable, mirroring
// the other remote-bridge helpers (sanitize/batcher/settle).

import { parseAgentLaunchChoiceOrDefault, type AgentLaunchChoice } from '../shared/action-utils'
import type { SessionOrigin } from '../shared/types'

export type SpinUpAgent = 'terminal' | 'claude' | 'codex' | 'cursor' | 'antigravity'

const SPIN_UP_AGENTS: SpinUpAgent[] = ['terminal', 'claude', 'codex', 'cursor', 'antigravity']

export interface CreateWorktreePayload extends AgentLaunchChoice {
  workspaceId: string
  branch: string
  selectedActionIds: string[]
  spinUp: SpinUpAgent | null
  /** 'mcp' when an agent asked through Orchestra's MCP server; anything else is the user. */
  origin: SessionOrigin
}

export function normalizeCreateWorktreePayload(payload: unknown): CreateWorktreePayload {
  const p = (payload ?? {}) as Record<string, unknown>
  const spinUpRaw = p.spinUp
  const spinUp = SPIN_UP_AGENTS.includes(spinUpRaw as SpinUpAgent) ? (spinUpRaw as SpinUpAgent) : null
  return {
    workspaceId: String(p.workspaceId ?? ''),
    branch: String(p.branch ?? ''),
    selectedActionIds: Array.isArray(p.selectedActionIds) ? p.selectedActionIds.map((x) => String(x)) : [],
    spinUp,
    origin: p.origin === 'mcp' ? 'mcp' : 'user',
    ...parseAgentLaunchChoiceOrDefault(spinUp, p),
  }
}
