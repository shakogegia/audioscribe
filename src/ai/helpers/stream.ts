import { convertToModelMessages, LanguageModel, streamText, type UIMessage } from "ai"
import { createAudiobookChatPrompt, type ChatPromptContext } from "@/ai/prompts/chat"

export async function stream(model: LanguageModel, messages: UIMessage[], bookContext: ChatPromptContext) {
  const systemPrompt = await createAudiobookChatPrompt(bookContext)

  return streamText({
    model: model,
    system: systemPrompt,
    messages: await convertToModelMessages(messages),
  })
}
