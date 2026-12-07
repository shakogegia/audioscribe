import { spawn, type ChildProcess } from "child_process"
import fs from "fs"
import os from "os"
import path from "path"

/**
 * Helpers for the official Grok CLI (`grok`, a.k.a. Grok Build), which AudioScribe runs
 * headless to use the Grok account you sign in with (free or SuperGrok) instead of an API key.
 *
 * The CLI keeps its sign-in in GROK_HOME. AudioScribe gives it its own folder under DATA_DIR,
 * so the login survives container restarts and never touches a ~/.grok you use yourself.
 */

export function grokHome(): string {
  return path.resolve(process.env.DATA_DIR || "./data", "grok")
}

/** Empty folder the CLI runs in, so the agent has no files to look at. */
export function grokWorkDir(): string {
  return path.join(grokHome(), "workdir")
}

export function grokBinary(): string {
  if (process.env.GROK_BIN) return process.env.GROK_BIN
  const installed = path.join(os.homedir(), ".grok", "bin", "grok")
  return fs.existsSync(installed) ? installed : "grok"
}

export function grokEnv(): NodeJS.ProcessEnv {
  fs.mkdirSync(grokWorkDir(), { recursive: true })
  return {
    ...process.env,
    GROK_HOME: grokHome(),
    // An API key would otherwise be used whenever the account login is missing or expired.
    XAI_API_KEY: undefined,
    NO_COLOR: "1",
  }
}

export function spawnGrok(args: string[]): ChildProcess {
  return spawn(grokBinary(), args, { cwd: grokWorkDir(), env: grokEnv(), stdio: ["pipe", "pipe", "pipe"] })
}

/** Run a short grok command and collect its output. */
export function runGrok(args: string[], timeoutMs = 30_000): Promise<{ code: number | null; stdout: string; stderr: string }> {
  return new Promise((resolve, reject) => {
    const child = spawnGrok(args)
    let stdout = ""
    let stderr = ""
    const timer = setTimeout(() => child.kill("SIGTERM"), timeoutMs)
    child.stdout!.on("data", chunk => (stdout += chunk))
    child.stderr!.on("data", chunk => (stderr += chunk))
    child.stdin!.end()
    child.on("error", error => {
      clearTimeout(timer)
      reject(error)
    })
    child.on("close", code => {
      clearTimeout(timer)
      resolve({ code, stdout, stderr })
    })
  })
}

/**
 * The CLI saves every headless run as a resumable session (~90 KB each, with the full prompt) plus
 * a prompt history. AudioScribe never resumes them, so delete the session after the call, and the
 * history once no other call is running.
 */
export function cleanUpSession(sessionId: string | undefined, idle: boolean) {
  const dir = path.join(grokHome(), "sessions", encodeURIComponent(grokWorkDir()))
  if (sessionId && /^[\w-]+$/.test(sessionId)) {
    fs.rm(path.join(dir, sessionId), { recursive: true, force: true }, () => {})
  }
  if (idle) {
    fs.rm(path.join(dir, "prompt_history.jsonl"), { force: true }, () => {})
  }
}

export type GrokStatus =
  | { installed: false }
  | { installed: true; signedIn: boolean; models: { name: string; value: string; isDefault: boolean }[] }

/** `grok models` prints "You are not authenticated." or a list like "  * grok-4.6 (default)". */
export async function getGrokStatus(): Promise<GrokStatus> {
  let result
  try {
    result = await runGrok(["models"])
  } catch {
    return { installed: false }
  }
  const output = result.stdout + result.stderr
  const models = [...output.matchAll(/^\s*[*-]\s+(\S+)(\s+\(default\))?\s*$/gm)].map(match => ({
    name: match[1],
    value: match[1],
    isDefault: Boolean(match[2]),
  }))
  const signedIn = !/not authenticated/i.test(output) && fs.existsSync(path.join(grokHome(), "auth.json"))
  return { installed: true, signedIn, models }
}

// ---- Device-code sign-in -------------------------------------------------------------------

type LoginState =
  | { status: "idle" }
  | { status: "pending"; url: string; code: string; startedAt: number }
  | { status: "error"; message: string }

const globalForGrok = globalThis as unknown as { grokLogin?: { state: LoginState; child?: ChildProcess } }
const login = (globalForGrok.grokLogin ??= { state: { status: "idle" } })

export function getLoginState(): LoginState {
  return login.state
}

/**
 * Starts `grok login --device-auth` and resolves once the CLI prints the verification URL and code.
 * The process keeps polling in the background until the user approves (or it times out).
 */
export function startLogin(): Promise<LoginState> {
  stopLogin()

  return new Promise(resolve => {
    const child = spawnGrok(["login", "--device-auth"])
    login.child = child
    let output = ""
    let resolved = false

    // Only the newest sign-in may update the shared state; a replaced or cancelled one is ignored.
    const isCurrent = () => login.child === child
    const settle = (state: LoginState) => {
      if (resolved) return
      resolved = true
      clearTimeout(timer)
      if (isCurrent()) login.state = state
      resolve(state)
    }
    const timer = setTimeout(() => {
      settle({ status: "error", message: "Timed out waiting for the Grok CLI to start sign-in" })
      child.kill("SIGTERM")
    }, 20_000)

    const onData = (chunk: Buffer) => {
      output += chunk.toString()
      const url = output.match(/https:\/\/\S+/)?.[0]
      const code = output.match(/user_code=([A-Z0-9-]+)/)?.[1] ?? output.match(/^\s*([A-Z0-9]{4}-[A-Z0-9]{4})\s*$/m)?.[1]
      if (url && code) {
        settle({ status: "pending", url, code, startedAt: Date.now() })
      }
    }
    child.stdout!.on("data", onData)
    child.stderr!.on("data", onData)
    child.stdin!.end()

    child.on("error", error => settle({ status: "error", message: error.message }))
    child.on("close", code => {
      if (!isCurrent()) return
      login.child = undefined
      const message = output.replace(/\x1b\[[0-9;]*m/g, "").trim().split("\n").pop() || `grok login exited with ${code}`
      login.state = code === 0 ? { status: "idle" } : { status: "error", message }
      settle(login.state)
    })
  })
}

function stopLogin() {
  const child = login.child
  login.child = undefined
  login.state = { status: "idle" }
  child?.kill("SIGTERM")
}

export async function logout() {
  stopLogin()
  await runGrok(["logout"])
}
