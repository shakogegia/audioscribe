#!/usr/bin/env node
// Drive AudioScribe like a user with Playwright and record evidence.
// Usage: NODE_PATH="$(npm root -g)" node drive.cjs RUN_DIR journey [journey...]
// Journeys run in order in one browser context (the login session carries over).
const fs = require("fs")
const path = require("path")
const { chromium } = require("playwright")

const runDir = process.argv[2]
const journeys = process.argv.slice(3)
if (!runDir || journeys.length === 0) {
  console.error("usage: drive.cjs RUN_DIR journey [journey...]")
  process.exit(2)
}

// run.env is written with printf %q, so let bash parse it.
const env = Object.fromEntries(
  require("child_process")
    .execFileSync("bash", ["-c", 'set -a; source "$1"; env -0', "_", path.join(runDir, "run.env")])
    .toString()
    .split("\0")
    .filter(Boolean)
    .map(kv => [kv.slice(0, kv.indexOf("=")), kv.slice(kv.indexOf("=") + 1)]),
)
const evidence = path.join(runDir, "evidence")
fs.mkdirSync(evidence, { recursive: true })
const logFile = path.join(evidence, "journeys.jsonl")
const log = entry => fs.appendFileSync(logFile, JSON.stringify({ at: new Date().toISOString(), ...entry }) + "\n")

function expect(cond, message) {
  if (!cond) throw new Error(`assertion failed: ${message}`)
  log({ assert: message, ok: true })
}

// Poll a node-side condition (files, DB rows) until it returns truthy.
async function until(fn, what, timeoutMs = 10000) {
  const deadline = Date.now() + timeoutMs
  for (;;) {
    try {
      const v = fn()
      if (v) return v
    } catch {}
    if (Date.now() > deadline) throw new Error(`timed out waiting for: ${what}`)
    await new Promise(r => setTimeout(r, 200))
  }
}

async function shot(page, name) {
  const file = path.join(evidence, `${name}.png`)
  await page.screenshot({ path: file, fullPage: true })
  log({ screenshot: file, url: page.url() })
}

async function absGet(p) {
  const res = await fetch(env.ABS_URL + p, { headers: { Authorization: `Bearer ${env.ABS_API_KEY}` } })
  if (!res.ok) throw new Error(`ABS ${p} -> ${res.status}`)
  return res.json()
}

const JOURNEYS = {
  // Unauthenticated visit redirects to /login; bad password is rejected; good password lands on first setup step.
  async login(page) {
    await page.goto(env.APP_URL + "/")
    await page.waitForURL("**/login")
    expect(page.url().endsWith("/login"), "anonymous / redirects to /login")
    await shot(page, "login-01-form")

    await page.getByLabel("Email").fill(env.AUTH_EMAIL)
    await page.getByLabel("Password").fill("wrong-password")
    await page.getByRole("button", { name: "Sign in" }).click()
    await page.getByText("Invalid email or password.").waitFor()
    expect(true, "wrong password shows 'Invalid email or password.'")
    await shot(page, "login-02-rejected")

    // React 19 resets the form after a failed action, so the email has to be typed again.
    expect((await page.getByLabel("Email").inputValue()) === "", "form reset clears email after a failed login")
    await page.getByLabel("Email").fill(env.AUTH_EMAIL)
    await page.getByLabel("Password").fill(env.AUTH_PASSWORD)
    await page.getByRole("button", { name: "Sign in" }).click()
    // Server-action redirects are client navigations: no "load" event fires.
    await page.waitForURL(u => !u.pathname.startsWith("/login"), { waitUntil: "commit" })
    const cookies = await page.context().cookies()
    expect(cookies.some(c => c.name === "session" && c.httpOnly), "httpOnly session cookie set")
    log({ landed: new URL(page.url()).pathname })
    await shot(page, "login-03-landed")
  },

  // Fill the Audiobookshelf form in the UI and check config.json on disk.
  async "setup-abs"(page) {
    await page.goto(env.APP_URL + "/settings/audiobookshelf")
    await page.locator("#url").fill(env.ABS_URL)
    await page.locator("#apiKey").fill(env.ABS_API_KEY)
    await shot(page, "setup-abs-01-filled")
    await page.getByRole("button", { name: "Save" }).click()
    await page.getByText("Configuration saved").waitFor()
    await shot(page, "setup-abs-02-saved")
    const config = JSON.parse(fs.readFileSync(path.join(env.DATA_DIR, "config.json"), "utf8"))
    expect(config.audiobookshelf.url === env.ABS_URL, "config.json audiobookshelf.url written")
    expect(config.audiobookshelf.apiKey === env.ABS_API_KEY, "config.json audiobookshelf.apiKey written")
  },

  // Enable Ollama (the run's fake one), save, pick the default model; check config.json and the Setting row.
  async "setup-llm"(page) {
    await page.goto(env.APP_URL + "/settings/llm")
    const ollamaCard = page.locator("[data-slot=card]").filter({ hasText: "Free and private access to local LLMs" })
    await ollamaCard.getByRole("switch").click()
    await ollamaCard.getByPlaceholder("http://localhost:11434").fill(env.OLLAMA_URL)
    await page.getByRole("button", { name: "Save Configuration" }).click()
    const config = await until(() => {
      const c = JSON.parse(fs.readFileSync(path.join(env.DATA_DIR, "config.json"), "utf8"))
      return c.aiProviders.ollama.enabled && c
    }, "config.json shows Ollama enabled")
    expect(config.aiProviders.ollama.enabled === true, "config.json aiProviders.ollama.enabled")
    expect(config.aiProviders.ollama.baseUrl === env.OLLAMA_URL, "config.json aiProviders.ollama.baseUrl written")

    await page.reload()
    await page.getByRole("combobox").click()
    await page.getByRole("option", { name: "verify-model:latest" }).click()
    await page.getByText("Default model saved").waitFor()
    await shot(page, "setup-llm-01-saved")
    const row = require("child_process")
      .execFileSync("python3", [
        "-c",
        "import sqlite3,sys; r=sqlite3.connect(sys.argv[1]).execute(\"select value from Setting where key='ai.model'\").fetchone(); print(r[0] if r else '')",
        env.DATABASE_URL.replace(/^file:/, ""),
      ])
      .toString()
      .trim()
    expect(row === "verify-model:latest", `Setting ai.model row = '${row}'`)
  },

  // /home lists the ABS library's books (needs setup-abs and setup-llm first).
  async library(page) {
    const { libraries } = await absGet("/api/libraries")
    const lib = libraries[0]
    const items = (await absGet(`/api/libraries/${lib.id}/items?limit=1&sort=addedAt&desc=1`)).results
    expect(items.length > 0, `ABS library '${lib.name}' has at least one item`)
    const title = items[0].media.metadata.title

    await page.goto(`${env.APP_URL}/home?libraryId=${lib.id}`)
    await page.getByText(title, { exact: true }).first().waitFor()
    expect(true, `home lists '${title}' from ABS library '${lib.name}'`)
    await shot(page, "library-01-home")
  },
}

;(async () => {
  const browser = await chromium.launch()
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } })
  await context.tracing.start({ screenshots: true, snapshots: true })
  const page = await context.newPage()
  page.on("console", m => m.type() === "error" && log({ console: m.text() }))
  page.on("pageerror", e => log({ pageerror: e.message }))
  let failed = false
  for (const name of journeys) {
    const fn = JOURNEYS[name]
    if (!fn) {
      console.error(`unknown journey '${name}'; known: ${Object.keys(JOURNEYS).join(", ")}`)
      failed = true
      break
    }
    log({ journey: name, start: true })
    try {
      await fn(page)
      log({ journey: name, ok: true })
      console.log(`PASS ${name}`)
    } catch (e) {
      failed = true
      log({ journey: name, ok: false, error: e.message })
      await shot(page, `${name}-FAILED`).catch(() => {})
      console.log(`FAIL ${name}: ${e.message}`)
      break
    }
  }
  await context.tracing.stop({ path: path.join(evidence, "trace.zip") })
  await browser.close()
  console.log(`evidence: ${evidence}`)
  process.exit(failed ? 1 : 0)
})()
