import fs from "fs/promises"
import { join } from "path"

export interface AppConfig {
  audiobookshelf: { url: string | null; apiKey: string | null }
  aiProviders: {
    openai: { enabled: boolean; apiKey: string | null }
    google: { enabled: boolean; apiKey: string | null }
    anthropic: { enabled: boolean; apiKey: string | null }
    ollama: { enabled: boolean; baseUrl: string | null }
    xai: { enabled: boolean; apiKey: string | null }
    /** Grok through the account signed in to the Grok CLI. The sign-in itself lives in DATA_DIR/grok. */
    grokAccount: { enabled: boolean }
  }
  embeddingModel: string | null
  pushover: {
    token: string | null
    user: string | null
  }
}

export const defaultConfig: AppConfig = {
  audiobookshelf: { url: null, apiKey: null },
  aiProviders: {
    openai: { enabled: false, apiKey: null },
    google: { enabled: false, apiKey: null },
    anthropic: { enabled: false, apiKey: null },
    ollama: { enabled: false, baseUrl: null },
    xai: { enabled: false, apiKey: null },
    grokAccount: { enabled: false },
  },
  embeddingModel: "sentence-transformers/all-MiniLM-L6-v2",
  pushover: {
    token: null,
    user: null,
  },
}

function getConfigPath() {
  return join(process.env.DATA_DIR || "./data", "config.json")
}

export async function load(): Promise<AppConfig> {
  const configPath = getConfigPath()
  try {
    const configExists = await fs
      .access(configPath)
      .then(() => true)
      .catch(() => false)

    if (!configExists) {
      console.log(`Config file not found at ${configPath} (DATA_DIR=${process.env.DATA_DIR})`)
      return defaultConfig
    }

    const config = await fs.readFile(configPath, "utf8")
    const parsedConfig = JSON.parse(config)
    // Merge providers one level deep so configs saved before a provider existed still get its defaults.
    return {
      ...defaultConfig,
      ...parsedConfig,
      aiProviders: { ...defaultConfig.aiProviders, ...parsedConfig.aiProviders },
    }
  } catch (error) {
    console.error(`Failed to load config from ${configPath}:`, error)
    return defaultConfig
  }
}

export async function save(config: AppConfig) {
  const configPath = getConfigPath()
  try {
    const dataDir = process.env.DATA_DIR || join(process.cwd(), "data")
    await fs.mkdir(dataDir, { recursive: true })

    await fs.writeFile(configPath, JSON.stringify(config, null, 2), "utf8")
  } catch (error) {
    console.error("Failed to save config:", error)
    throw error
  }
}
