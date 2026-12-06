import { load } from "@/lib/config"
import { createXai } from "@ai-sdk/xai"
import { LanguageModel, wrapLanguageModel } from "ai"
import { AiEffort, GrokModel } from "../types/ai"

export async function provider(model: GrokModel, effort?: AiEffort): Promise<LanguageModel> {
  const config = await load()
  const xai = createXai({ apiKey: config.aiProviders.xai.apiKey ?? undefined })

  if (!effort) {
    return xai(model)
  }

  // Grok models that don't support reasoning effort ignore it with a warning.
  return wrapLanguageModel({
    model: xai(model),
    middleware: { specificationVersion: "v4", transformParams: async ({ params }) => ({ ...params, reasoning: effort }) },
  })
}
