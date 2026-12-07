import { getModels as getGeminiModels } from "@/ai/managers/gemini"
import { getModels as getOllamaModels } from "@/ai/managers/ollama"
import { getModels as getXaiModels } from "@/ai/managers/xai"
import { load } from "@/lib/config"
import { getGrokStatus } from "@/lib/grok-cli"
import { GROK_ACCOUNT_PREFIX } from "@/ai/types/ai"
import { NextResponse } from "next/server"

export async function GET() {
  const config = await load()

  const result = [
    ...(config.aiProviders.google.enabled ? [{ provider: "Google", models: await getGeminiModels() }] : []),
    ...(config.aiProviders.grokAccount.enabled ? [{ provider: "Grok (account)", models: await getGrokAccountModels() }] : []),
    ...(config.aiProviders.xai.enabled ? [{ provider: "Grok", models: await getXaiModels() }] : []),
    ...(config.aiProviders.ollama.enabled ? [{ provider: "Ollama", models: await getOllamaModels() }] : []),
  ]

  return NextResponse.json(result.filter(group => group.models.length > 0))
}

async function getGrokAccountModels() {
  const status = await getGrokStatus()
  if (!status.installed || !status.signedIn) return []
  return status.models.map(model => ({ name: model.name, value: `${GROK_ACCOUNT_PREFIX}${model.value}` }))
}
