import { load } from "@/lib/config"
import axios from "axios"

type ModelsResponse = { data: { id: string }[] }

// /v1/models also lists image and video models, which can't chat.
const NON_TEXT_MODEL = /imagine|image|video|vision-only|tts|stt/

export async function getModels() {
  const config = await load()
  try {
    const response = await axios.get<ModelsResponse>("https://api.x.ai/v1/models", {
      headers: { Authorization: `Bearer ${config.aiProviders.xai.apiKey}` },
    })

    return response.data.data
      .filter(model => model.id.startsWith("grok-") && !NON_TEXT_MODEL.test(model.id))
      .map(model => ({ name: model.id, value: model.id }))
      .sort((a, b) => b.name.localeCompare(a.name, undefined, { numeric: true }))
  } catch (error) {
    // A bad or missing key shouldn't break the model list for the other providers.
    console.error("Failed to list xAI models:", axios.isAxiosError(error) ? error.response?.status : error)
    return []
  }
}
