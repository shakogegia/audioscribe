import { cleanUpSession, spawnGrok } from "@/lib/grok-cli"
import type {
  LanguageModelV4,
  LanguageModelV4CallOptions,
  LanguageModelV4FinishReason,
  LanguageModelV4Prompt,
  LanguageModelV4StreamPart,
  LanguageModelV4Usage,
  SharedV4Warning,
} from "@ai-sdk/provider"
import { LanguageModel } from "ai"
import { randomUUID } from "crypto"
import readline from "readline"
import { AiEffort, GROK_ACCOUNT_PREFIX, GrokAccountModel } from "../types/ai"

/**
 * Grok through the Grok account you sign in with in the official Grok CLI (free or SuperGrok),
 * instead of a pay-per-token API key. Each call runs `grok -p` headless and reads its
 * `streaming-json` output.
 */
export function provider(model: GrokAccountModel, effort?: AiEffort): LanguageModel {
  return new GrokAccountLanguageModel(model.slice(GROK_ACCOUNT_PREFIX.length), effort)
}

const SYSTEM_PROMPT =
  "You are the AI assistant inside AudioScribe, an audiobook companion app. " +
  "You have no tools and no files. Follow the instructions in the user's message and answer in plain text or Markdown."

// `--tools` limits the agent to one tool and `--disallowed-tools` then removes it, so no tool is left.
// (A plain deny list would miss tools the CLI adds in later versions.) search_tool/use_tool are the
// MCP meta-tools, which --tools doesn't cover.
const TOOL_ARGS = ["--tools", "todo_write", "--disallowed-tools", "todo_write,search_tool,use_tool"]

// Each call starts a Grok CLI process. Background work (e.g. summarizing every chapter of a book
// at once) would otherwise spawn dozens in parallel. The free tier rate-limits even two at a time.
const MAX_CONCURRENT = 1

// Waits between attempts when the account is rate-limited ("sending requests too quickly").
const RATE_LIMIT_BACKOFF_MS = [5_000, 15_000, 30_000, 60_000]
let running = 0
const waiting: (() => void)[] = []

async function acquire(): Promise<() => void> {
  if (running >= MAX_CONCURRENT) await new Promise<void>(resolve => waiting.push(resolve))
  else running++
  let released = false
  return () => {
    if (released) return
    released = true
    const next = waiting.shift()
    if (next) next()
    else running--
  }
}

type GrokEvent =
  | { type: "text"; data: string }
  | { type: "thought"; data: string }
  | { type: "end"; stopReason?: string; sessionId?: string; usage?: GrokUsage }
  | { type: "error"; message: string }
  | { type: string }

type GrokUsage = {
  input_tokens?: number
  output_tokens?: number
  cache_read_input_tokens?: number
  cache_creation_input_tokens?: number
  reasoning_tokens?: number
}

class GrokAccountLanguageModel implements LanguageModelV4 {
  readonly specificationVersion = "v4"
  readonly provider = "grok-account"
  readonly supportedUrls = {}

  constructor(
    readonly modelId: string,
    private readonly effort?: AiEffort
  ) {}

  /** Used by background work (summaries, bookmarks), so it waits out rate limits instead of failing. */
  async doGenerate(options: LanguageModelV4CallOptions) {
    for (let attempt = 0; ; attempt++) {
      try {
        return await this.generateOnce(options)
      } catch (error) {
        const wait = RATE_LIMIT_BACKOFF_MS[attempt]
        if (wait === undefined || !isRateLimit(error) || options.abortSignal?.aborted) throw error
        await new Promise(resolve => setTimeout(resolve, wait))
      }
    }
  }

  private async generateOnce(options: LanguageModelV4CallOptions) {
    const { stream } = await this.doStream(options)
    let text = ""
    let reasoning = ""
    let finish: Extract<LanguageModelV4StreamPart, { type: "finish" }> | undefined
    const warnings: SharedV4Warning[] = []

    const reader = stream.getReader()
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      if (value.type === "text-delta") text += value.delta
      else if (value.type === "reasoning-delta") reasoning += value.delta
      else if (value.type === "stream-start") warnings.push(...value.warnings)
      else if (value.type === "finish") finish = value
      else if (value.type === "error") throw value.error
    }

    return {
      content: [
        ...(reasoning ? [{ type: "reasoning" as const, text: reasoning }] : []),
        { type: "text" as const, text },
      ],
      finishReason: finish?.finishReason ?? { unified: "other" as const, raw: undefined },
      usage: finish?.usage ?? toUsage(undefined),
      warnings,
    }
  }

  async doStream(options: LanguageModelV4CallOptions) {
    const { system, prompt } = convertPrompt(options.prompt)
    const effort = this.effort ?? toEffort(options.reasoning)
    // Chosen upfront so the session can be deleted even when the run fails before reporting its id.
    const sessionId = randomUUID()
    const args = [
      "-p",
      "--verbatim",
      "--output-format",
      "streaming-json",
      "--model",
      this.modelId,
      ...(effort ? ["--effort", effort] : []),
      "--system-prompt-override",
      system ? `${SYSTEM_PROMPT}\n\n${system}` : SYSTEM_PROMPT,
      ...TOOL_ARGS,
      "--disable-web-search",
      "--no-subagents",
      "--no-memory",
      "--no-plan",
      "--no-auto-update",
      "--max-turns",
      "1",
      "--session-id",
      sessionId,
    ]

    const warnings: SharedV4Warning[] = []
    for (const setting of ["temperature", "topP", "topK", "maxOutputTokens", "stopSequences", "seed"] as const) {
      if (options[setting] != null) warnings.push({ type: "unsupported", feature: setting })
    }
    if (options.tools?.length) warnings.push({ type: "unsupported", feature: "tools" })

    const release = await acquire()
    const child = spawnGrok(args)
    child.stdin!.end(prompt)

    let stderr = ""
    child.stderr!.on("data", chunk => (stderr = (stderr + chunk).slice(-4000)))
    // Spawn failures (e.g. the CLI isn't installed) arrive here; unhandled they'd crash the server.
    child.on("error", error => (stderr += `\n${error.message}`))

    const abort = () => child.kill("SIGTERM")
    options.abortSignal?.addEventListener("abort", abort, { once: true })

    const stream = new ReadableStream<LanguageModelV4StreamPart>({
      start: async controller => {
        controller.enqueue({ type: "stream-start", warnings })
        controller.enqueue({ type: "response-metadata", modelId: this.modelId, timestamp: new Date() })

        let textOpen = false
        let reasoningOpen = false
        let ended: Extract<GrokEvent, { type: "end" }> | undefined
        let failure: string | undefined

        const closeReasoning = () => {
          if (reasoningOpen) controller.enqueue({ type: "reasoning-end", id: "reasoning" })
          reasoningOpen = false
        }

        try {
          for await (const line of readline.createInterface({ input: child.stdout! })) {
            if (!line.trim()) continue
            let event: GrokEvent
            try {
              event = JSON.parse(line)
            } catch {
              continue
            }

            if (event.type === "thought" && "data" in event) {
              if (!reasoningOpen) controller.enqueue({ type: "reasoning-start", id: "reasoning" })
              reasoningOpen = true
              controller.enqueue({ type: "reasoning-delta", id: "reasoning", delta: event.data })
            } else if (event.type === "text" && "data" in event) {
              closeReasoning()
              if (!textOpen) controller.enqueue({ type: "text-start", id: "text" })
              textOpen = true
              controller.enqueue({ type: "text-delta", id: "text", delta: event.data })
            } else if (event.type === "end") {
              ended = event as Extract<GrokEvent, { type: "end" }>
            } else if (event.type === "error" && "message" in event) {
              failure = event.message
            }
          }

          const exitCode = await new Promise<number | null>(resolve =>
            child.exitCode !== null ? resolve(child.exitCode) : child.once("close", resolve)
          )

          closeReasoning()
          if (textOpen) controller.enqueue({ type: "text-end", id: "text" })

          if (!ended) {
            const message = failure || stderr.trim() || `Grok CLI exited with code ${exitCode}`
            controller.enqueue({ type: "error", error: new Error(explain(message)) })
          } else {
            controller.enqueue({
              type: "finish",
              finishReason: toFinishReason(ended.stopReason),
              usage: toUsage(ended.usage),
            })
          }
        } catch (error) {
          controller.enqueue({ type: "error", error })
        } finally {
          options.abortSignal?.removeEventListener("abort", abort)
          release()
          cleanUpSession(sessionId, running === 0)
          controller.close()
        }
      },
      cancel: () => {
        child.kill("SIGTERM")
        release()
      },
    })

    return { stream, request: { body: { args: args.filter(a => a !== SYSTEM_PROMPT), prompt } } }
  }
}

/** The CLI takes one prompt, so earlier turns are written out as a transcript. */
function convertPrompt(messages: LanguageModelV4Prompt): { system: string; prompt: string } {
  const system = messages
    .filter(m => m.role === "system")
    .map(m => m.content)
    .join("\n\n")

  const turns = messages.filter(m => m.role === "user" || m.role === "assistant")
  const textOf = (m: (typeof turns)[number]) =>
    m.content
      .map(part => (part.type === "text" ? part.text : ""))
      .filter(Boolean)
      .join("\n")

  if (turns.length === 1) return { system, prompt: textOf(turns[0]) }

  const prompt =
    "Conversation so far:\n\n" +
    turns.map(m => `${m.role === "user" ? "User" : "Assistant"}: ${textOf(m)}`).join("\n\n") +
    "\n\nReply as the Assistant to the last User message."
  return { system, prompt }
}

function toEffort(reasoning: LanguageModelV4CallOptions["reasoning"]): string | undefined {
  return reasoning && reasoning !== "provider-default" ? reasoning : undefined
}

function toFinishReason(raw: string | undefined): LanguageModelV4FinishReason {
  switch (raw) {
    case "end_turn":
      return { unified: "stop", raw }
    case "max_tokens":
      return { unified: "length", raw }
    case "refusal":
      return { unified: "content-filter", raw }
    case "cancelled":
      return { unified: "interrupted", raw }
    default:
      return { unified: "other", raw }
  }
}

function toUsage(usage: GrokUsage | undefined): LanguageModelV4Usage {
  const noCache = usage?.input_tokens
  const cacheRead = usage?.cache_read_input_tokens
  const cacheWrite = usage?.cache_creation_input_tokens
  const output = usage?.output_tokens
  const reasoning = usage?.reasoning_tokens
  return {
    inputTokens: {
      total: noCache === undefined ? undefined : noCache + (cacheRead ?? 0) + (cacheWrite ?? 0),
      noCache,
      cacheRead,
      cacheWrite,
    },
    outputTokens: {
      total: output,
      text: output === undefined ? undefined : output - (reasoning ?? 0),
      reasoning,
    },
  }
}

function isRateLimit(error: unknown): boolean {
  return error instanceof Error && /too quickly|resource has been exhausted|rate limit/i.test(error.message)
}

function explain(message: string): string {
  if (/not (signed in|authenticated)/i.test(message)) {
    return "Grok account is not signed in. Sign in on the AI Provider setup page."
  }
  if (/ENOENT/.test(message)) {
    return "Grok CLI is not installed. Install it with: curl -fsSL https://x.ai/cli/install.sh | bash"
  }
  return message
}
