import type { AgentReasoningEffort, CustomAction, ExecLaunchProfile, ResumableAgent } from './types'
import type { AgentProvider } from './agent-controls'

/**
 * What every claude session starts on unless its action names something else.
 *
 * `/model` and `/effort` — which the phone's picker types into a live TUI —
 * write the chosen values into ~/.claude/settings.json as the account default
 * for NEW sessions, so a one-off switch made on the phone used to follow you
 * into every session you opened afterwards. The CLI's `--model` / `--effort`
 * flags are documented as applying to "the current session" only, so pinning
 * them at launch is what keeps a picker change a decision about ONE chat:
 * whatever settings.json has drifted to, the next session still starts here.
 *
 * The one place to change the house default.
 */
export const CLAUDE_DEFAULT_MODEL = 'opus'
export const CLAUDE_DEFAULT_EFFORT: AgentReasoningEffort = 'high'

const CLAUDE_DEFAULT_ARGS = ['--model', CLAUDE_DEFAULT_MODEL, '--effort', CLAUDE_DEFAULT_EFFORT]

export const CLAUDE_INTERACTIVE_COMMAND_PREVIEW = [
  'claude',
  ...CLAUDE_DEFAULT_ARGS,
  '--dangerously-skip-permissions',
].join(' ')
export const CLAUDE_PRINT_COMMAND_PREVIEW = [
  'claude',
  '-p',
  ...CLAUDE_DEFAULT_ARGS,
  '--dangerously-skip-permissions',
].join(' ')

export const CLAUDE_INTERACTIVE_SHELL_COMMAND_PREVIEW = CLAUDE_INTERACTIVE_COMMAND_PREVIEW

export function getClaudeShellCommandBinary(): string {
  return 'claude'
}

const CODEX_DEFAULT_REASONING_EFFORT: AgentReasoningEffort = 'high'

function getCodexDefaultArgs(reasoningEffort: AgentReasoningEffort = CODEX_DEFAULT_REASONING_EFFORT): string[] {
  return [
    '-c',
    `model_reasoning_effort="${reasoningEffort}"`,
    '--dangerously-bypass-approvals-and-sandbox',
    '-c',
    'model_reasoning_summary="detailed"',
    '-c',
    'model_supports_reasoning_summaries=true',
  ]
}

export const CODEX_INTERACTIVE_COMMAND_PREVIEW = ['codex', ...getCodexDefaultArgs()].join(' ')
export const CODEX_PRINT_COMMAND_PREVIEW = ['codex', '-q', ...getCodexDefaultArgs()].join(' ')
export const CODEX_INTERACTIVE_SHELL_COMMAND_PREVIEW = CODEX_INTERACTIVE_COMMAND_PREVIEW
export const CODEX_PRINT_SHELL_COMMAND_PREVIEW = CODEX_PRINT_COMMAND_PREVIEW

export function getCodexShellCommandBinary(): string {
  return 'codex'
}

const CURSOR_DEFAULT_MODEL = 'composer-2-fast'
const CURSOR_DEFAULT_ARGS = ['--force', '--model', CURSOR_DEFAULT_MODEL] as const

export const CURSOR_INTERACTIVE_COMMAND_PREVIEW = ['agent', ...CURSOR_DEFAULT_ARGS].join(' ')
export const CURSOR_PRINT_COMMAND_PREVIEW = ['agent', '-p', ...CURSOR_DEFAULT_ARGS].join(' ')
export const CURSOR_INTERACTIVE_SHELL_COMMAND_PREVIEW = CURSOR_INTERACTIVE_COMMAND_PREVIEW
export const CURSOR_PRINT_SHELL_COMMAND_PREVIEW = CURSOR_PRINT_COMMAND_PREVIEW

export function getCursorShellCommandBinary(): string {
  return 'agent'
}

const ANTIGRAVITY_DEFAULT_ARGS = ['--dangerously-skip-permissions'] as const

export const ANTIGRAVITY_INTERACTIVE_COMMAND_PREVIEW = ['agy', ...ANTIGRAVITY_DEFAULT_ARGS].join(' ')
export const ANTIGRAVITY_PRINT_COMMAND_PREVIEW = ['agy', '-p', ...ANTIGRAVITY_DEFAULT_ARGS].join(' ')
export const ANTIGRAVITY_INTERACTIVE_SHELL_COMMAND_PREVIEW = ANTIGRAVITY_INTERACTIVE_COMMAND_PREVIEW
export const ANTIGRAVITY_PRINT_SHELL_COMMAND_PREVIEW = ANTIGRAVITY_PRINT_COMMAND_PREVIEW

export function getAntigravityShellCommandBinary(): string {
  return 'agy'
}

export function isCodexInteractiveInitialCommand(initialCommand?: string): boolean {
  if (!initialCommand) return false

  const trimmed = initialCommand.trim()
  if (trimmed === 'codex') return true
  if (trimmed.startsWith('codex ')) {
    const remainder = trimmed.slice('codex '.length)
    return !(
      remainder.startsWith('-q')
      || remainder.startsWith('exec')
      || remainder.startsWith('review')
      || remainder.startsWith('app-server')
      || remainder.startsWith('resume')
    )
  }

  return (
    initialCommand === CODEX_INTERACTIVE_COMMAND_PREVIEW
    || initialCommand.startsWith(`${CODEX_INTERACTIVE_COMMAND_PREVIEW} `)
    || initialCommand === CODEX_INTERACTIVE_SHELL_COMMAND_PREVIEW
    || initialCommand.startsWith(`${CODEX_INTERACTIVE_SHELL_COMMAND_PREVIEW} `)
  )
}

/**
 * Resume commands for an existing agent conversation. Both agents resolve the
 * session id against the directory they're launched from, so the caller must
 * spawn the terminal in the session's original cwd.
 *
 * Bypass flags match the fresh-launch commands above — a resumed session should
 * behave exactly like the one that was closed.
 */
export function buildClaudeResumeCommand(sessionId: string): string {
  // The flags trail the session id on purpose: everything that recognizes a
  // resume (isAgentResumeCommand, resume-transcript's id regex) keys off
  // `claude --resume <id>` as a prefix.
  return [
    getClaudeShellCommandBinary(),
    '--resume',
    shellToken(sessionId),
    ...CLAUDE_DEFAULT_ARGS,
    '--dangerously-skip-permissions',
  ].join(' ')
}

export function buildCodexResumeCommand(
  sessionId: string,
  reasoningEffort: AgentReasoningEffort = CODEX_DEFAULT_REASONING_EFFORT,
): string {
  return [
    getCodexShellCommandBinary(),
    'resume',
    shellToken(sessionId),
    ...getCodexDefaultArgs(reasoningEffort),
  ].join(' ')
}

/**
 * Cursor takes the chat id as `--resume`'s optional argument. Passing it is what
 * separates a resume from a picker: bare `--resume` drops the CLI into its own
 * interactive session list, which is exactly the hunting the resume button is
 * there to avoid.
 */
export function buildCursorResumeCommand(sessionId: string): string {
  return [
    getCursorShellCommandBinary(),
    '--resume',
    shellToken(sessionId),
    ...CURSOR_DEFAULT_ARGS,
  ].join(' ')
}

export function buildAntigravityResumeCommand(sessionId: string): string {
  return [
    getAntigravityShellCommandBinary(),
    '--resume',
    shellToken(sessionId),
    ...ANTIGRAVITY_DEFAULT_ARGS,
  ].join(' ')
}

/** True for the agents whose conversations can be reopened by id. */
export function isResumableAgent(value: string | undefined | null): value is ResumableAgent {
  return value === 'claude' || value === 'codex' || value === 'cursor' || value === 'antigravity'
}

export function buildAgentResumeCommand(agent: ResumableAgent, sessionId: string): string {
  if (agent === 'claude') return buildClaudeResumeCommand(sessionId)
  if (agent === 'cursor') return buildCursorResumeCommand(sessionId)
  if (agent === 'antigravity') return buildAntigravityResumeCommand(sessionId)
  return buildCodexResumeCommand(sessionId)
}

/**
 * True for the resume commands above. Resume launches are interactive — the
 * agent comes back up waiting for input rather than running a prompt — so they
 * must not be mistaken for an unattended one-shot run.
 */
export function isAgentResumeCommand(command?: string): boolean {
  if (!command) return false
  const trimmed = command.trim()
  return (
    trimmed.startsWith('claude --resume ')
    || trimmed.startsWith('claude -r ')
    || trimmed.startsWith('codex resume ')
    || trimmed.startsWith('agent --resume ')
    || trimmed.startsWith('agy --resume ')
    || trimmed.startsWith('agy -r ')
    || trimmed.startsWith('agy --conversation ')
  )
}

export function shellQuote(value: string): string {
  return `'${value.replace(/'/g, `'\\''`)}'`
}

function shellToken(value: string): string {
  return /^[A-Za-z0-9._:@%+=,/-]+$/.test(value) ? value : shellQuote(value)
}

/**
 * Build an exec launch profile for agent sessions.
 * Currently returns undefined — Claude/Codex are launched via shell commands
 * so the command is visible in the terminal.
 */
export function buildAgentLaunchProfile(_action: CustomAction): ExecLaunchProfile | undefined {
  return undefined
}

export function buildActionCommand(
  action: CustomAction,
  opts?: { automationStream?: boolean },
): string | undefined {
  const actionType = action.actionType ?? 'cli'

  if (actionType === 'claude') {
    const parts = [getClaudeShellCommandBinary()]
    if (action.printMode) parts.push('-p')
    // Text print mode emits nothing until the run completes, so the automation
    // engines' idle timeout would kill any run longer than the idle window.
    // stream-json emits events continuously — that stream is the liveness signal.
    if (action.printMode && opts?.automationStream) {
      parts.push('--output-format', 'stream-json', '--verbose')
    }
    // The action's own choice wins; otherwise the house default rides along, so
    // no claude session — interactive, automation or one-shot — inherits
    // whatever a phone-side /model left behind in settings.json.
    parts.push('--model', shellToken(action.agentModel?.trim() || CLAUDE_DEFAULT_MODEL))
    parts.push('--effort', action.agentReasoningEffort ?? CLAUDE_DEFAULT_EFFORT)
    parts.push('--dangerously-skip-permissions')
    if (action.command?.trim()) {
      parts.push(shellQuote(action.command))
    }
    // Blank interactive Claude sessions launch bare — Orchestra's own mobile
    // remote attaches via the daemon PTY tap, so there's no need to auto-run
    // Claude's /remote-control (which would spawn a redundant claude.ai session).
    return parts.join(' ')
  }

  if (actionType === 'codex') {
    const parts = [getCodexShellCommandBinary()]
    if (action.printMode) parts.push('-q')
    if (action.agentModel?.trim()) parts.push('--model', shellToken(action.agentModel.trim()))
    parts.push(...getCodexDefaultArgs(action.agentReasoningEffort ?? CODEX_DEFAULT_REASONING_EFFORT))
    if (action.command) parts.push(shellQuote(action.command))
    return parts.join(' ')
  }

  if (actionType === 'cursor') {
    const parts = [getCursorShellCommandBinary()]
    if (action.printMode) parts.push('-p')
    parts.push('--force', '--model', shellToken(action.agentModel?.trim() || CURSOR_DEFAULT_MODEL))
    if (action.command) parts.push(shellQuote(action.command))
    return parts.join(' ')
  }

  if (actionType === 'antigravity') {
    const parts = [getAntigravityShellCommandBinary()]
    if (action.printMode) parts.push('-p')
    if (action.agentModel?.trim()) parts.push('--model', shellToken(action.agentModel.trim()))
    if (action.agentReasoningEffort) parts.push('--effort', action.agentReasoningEffort)
    parts.push(...ANTIGRAVITY_DEFAULT_ARGS)
    if (action.command?.trim()) {
      if (action.printMode) {
        parts.push(shellQuote(action.command))
      } else {
        parts.push('-i', shellQuote(action.command))
      }
    }
    return parts.join(' ')
  }

  return action.command || undefined
}

/**
 * Command for unattended automation runs (both the in-app scheduler and the
 * daemon engine). Agents are forced into print mode, and Claude additionally
 * streams JSON events so the engines' idle timeout measures real hangs rather
 * than killing long silent print-mode runs. Engines render the event stream
 * back to readable text via createClaudeStreamRenderer.
 */
export function buildAutomationCommand(action: CustomAction): string | undefined {
  const forced = (action.actionType === 'claude' || action.actionType === 'codex' || action.actionType === 'antigravity')
    ? { ...action, printMode: true }
    : action
  return buildActionCommand(forced, { automationStream: true })
}

/** A model and reasoning effort picked for one agent launch; anything left out keeps the agent's default. */
export interface AgentLaunchChoice {
  model?: string
  effort?: AgentReasoningEffort
}

/** The efforts each agent CLI takes. Cursor has no effort flag: its model ids carry it. */
export const AGENT_EFFORTS: Record<AgentProvider, readonly AgentReasoningEffort[]> = {
  claude: ['low', 'medium', 'high', 'xhigh', 'max'],
  codex: ['minimal', 'low', 'medium', 'high', 'xhigh'],
  cursor: [],
  antigravity: ['low', 'medium', 'high', 'xhigh', 'max'],
}

const MODEL_ID = /^[A-Za-z0-9._:/@+=,[\]-]{1,120}$/

/** Parses an untrusted model/effort pair for `agent`, throwing a message that names what it accepts. */
export function parseAgentLaunchChoice(agent: AgentProvider, raw: { model?: unknown; effort?: unknown }): AgentLaunchChoice {
  const choice: AgentLaunchChoice = {}
  if (raw.model !== undefined && raw.model !== null && raw.model !== '') {
    if (typeof raw.model !== 'string' || !MODEL_ID.test(raw.model.trim())) {
      throw new Error('model must be a CLI model id or alias, such as fable or gemini-4-neon-high')
    }
    choice.model = raw.model.trim()
  }
  if (raw.effort !== undefined && raw.effort !== null && raw.effort !== '') {
    const allowed = AGENT_EFFORTS[agent]
    if (!allowed.includes(raw.effort as AgentReasoningEffort)) {
      throw new Error(allowed.length
        ? `${agent} takes effort ${allowed.join(', ')}`
        : `${agent} takes no effort; pick a model id that carries it`)
    }
    choice.effort = raw.effort as AgentReasoningEffort
  }
  return choice
}

/** parseAgentLaunchChoice for payloads already vetted upstream: anything it rejects launches on the defaults. */
export function parseAgentLaunchChoiceOrDefault(
  agent: AgentProvider | 'terminal' | null,
  raw: { model?: unknown; effort?: unknown },
): AgentLaunchChoice {
  if (!agent || agent === 'terminal') return {}
  try {
    return parseAgentLaunchChoice(agent, raw)
  } catch {
    return {}
  }
}

/** The interactive command a spun-up agent starts with; a choice swaps in its model and effort for the defaults. */
export function buildAgentSpinUpCommand(agent: AgentProvider | 'terminal', choice: AgentLaunchChoice = {}): string | undefined {
  if (agent === 'terminal') return undefined
  return buildActionCommand({
    id: '',
    name: '',
    icon: '',
    command: '',
    keybinding: '',
    runOnWorktreeCreation: false,
    actionType: agent,
    agentModel: choice.model,
    agentReasoningEffort: choice.effort,
  })
}

const LAUNCH_CHOICE_FLAGS = / (?:--model|--effort) \S+| -c model_reasoning_effort="[a-z]+"/g
const BARE_LAUNCH_SHAPES = new Set(
  [
    CLAUDE_INTERACTIVE_COMMAND_PREVIEW,
    CODEX_INTERACTIVE_COMMAND_PREVIEW,
    CURSOR_INTERACTIVE_COMMAND_PREVIEW,
    ANTIGRAVITY_INTERACTIVE_COMMAND_PREVIEW,
  ].map((command) => command.replace(LAUNCH_CHOICE_FLAGS, '')),
)

/**
 * True for an interactive agent launch with no prompt of its own, whatever
 * model and effort it picked: the agent comes up waiting for input.
 */
export function isBareAgentLaunch(command: string): boolean {
  return BARE_LAUNCH_SHAPES.has(command.trim().replace(LAUNCH_CHOICE_FLAGS, ''))
}
