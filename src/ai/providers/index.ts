import { provider as googleProvider } from "@/ai/providers/google"
import { provider as grokAccountProvider } from "@/ai/providers/grok-account"
import { provider as ollamaProvider } from "@/ai/providers/ollama"
import { provider as xaiProvider } from "@/ai/providers/xai"
import { db } from "@/lib/prisma"
import { LanguageModel } from "ai"
import {
  AiEffort,
  AiModel,
  AiProvider,
  GeminiModel,
  GrokAccountModel,
  GrokModel,
  isAiEffort,
  isGrokAccountModel,
  isGrokModel,
  OllamaModel,
} from "../types/ai"

export function resolveProvider(model: string): AiProvider {
  // Before isGrokModel: "grok-account:…" also starts with "grok-".
  if (isGrokAccountModel(model)) {
    return "grok-account"
  }
  if (isGrokModel(model)) {
    return "xai"
  }
  if (model.startsWith("gemini-") || model.startsWith("gemma-") || model.startsWith("models/")) {
    return "google"
  }
  return "ollama"
}

export async function getDefaultModel(): Promise<{ provider: AiProvider; model: AiModel }> {
  const setting = await db.orm.Setting.first({ key: "ai.model" })
  const model = (setting?.value || "gemini-2.5-flash") as AiModel
  return { provider: resolveProvider(model), model }
}

/** Default reasoning effort. Undefined means the model's own default. */
export async function getDefaultEffort(): Promise<AiEffort | undefined> {
  const setting = await db.orm.Setting.first({ key: "ai.effort" })
  return isAiEffort(setting?.value) ? setting.value : undefined
}

export async function provider(providerName: AiProvider, model: AiModel, effort?: AiEffort): Promise<LanguageModel> {
  switch (providerName.toLowerCase()) {
    case "ollama":
      return ollamaProvider(model as OllamaModel)
    case "google":
      return googleProvider(model as GeminiModel)
    case "xai":
      return xaiProvider(model as GrokModel, effort ?? (await getDefaultEffort()))
    case "grok-account":
      return grokAccountProvider(model as GrokAccountModel, effort ?? (await getDefaultEffort()))
    default:
      throw new Error(`Provider ${providerName} not supported`)
  }
}
