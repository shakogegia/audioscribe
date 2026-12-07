import { stream } from "@/ai/helpers/stream"
import { getDefaultModel, resolveProvider, provider } from "@/ai/providers"
import { AiModel, AiProvider, isAiEffort } from "@/ai/types/ai"
import { getBook } from "@/lib/audiobookshelf"
import { buildChatContext } from "@/lib/chat-context"
import type { ChatMessageMetadata, CustomChatContext } from "@/lib/chat-context-types"
import { RetryError, UIMessage } from "ai"

interface ChatRequestBody {
  messages: UIMessage<ChatMessageMetadata>[]
  bookId: string
  model?: string // Optional: override model from settings
  effort?: string // Optional: override reasoning effort from settings
  time?: number // Optional: listening position, defaults to book.currentTime
  custom?: CustomChatContext | null
}

export async function POST(request: Request) {
  try {
    return await chat(request)
  } catch (error) {
    // An empty 500 left the chat with an error alert and no message.
    console.error(error)
    return new Response(errorMessage(error), { status: 500 })
  }
}

async function chat(request: Request) {
  const requestBody = await request.json()
  const { messages, bookId, model: modelOverride, effort, time, custom } = requestBody as ChatRequestBody

  if (!bookId) {
    return new Response(JSON.stringify({ error: "bookId is required" }), { status: 400 })
  }

  let aiProvider: AiProvider
  let aiModel: AiModel
  if (modelOverride) {
    aiProvider = resolveProvider(modelOverride)
    aiModel = modelOverride as AiModel
  } else {
    const defaults = await getDefaultModel()
    aiProvider = defaults.provider
    aiModel = defaults.model
  }

  const book = await getBook(bookId)
  const position = time ?? book.currentTime ?? 0

  const context = await buildChatContext({
    bookId,
    chapters: book.chapters,
    position,
    custom,
    questions: userQuestions(messages),
  })

  const ai = await provider(aiProvider, aiModel, isAiEffort(effort) ? effort : undefined)

  const result = await stream(ai, messages, {
    title: book.title,
    authors: book.authors,
    currentTime: position,
    duration: book.duration,
    context,
  })

  return result.toUIMessageStreamResponse<UIMessage<ChatMessageMetadata>>({
    messageMetadata: ({ part }) => (part.type === "start" ? { context: context.info } : undefined),
    // Without onError the client only gets "An error occurred.", so a failed model call looked like a dead chat.
    onError: errorMessage,
  })
}

function errorMessage(error: unknown): string {
  const cause = RetryError.isInstance(error) ? error.lastError : error
  return cause instanceof Error ? cause.message : String(cause)
}

/** The last two user messages, so a follow-up like "and what did she do then?" still finds its subject. */
function userQuestions(messages: UIMessage[]): string[] {
  return messages
    .filter(message => message.role === "user")
    .slice(-2)
    .map(message =>
      message.parts
        .filter(part => part.type === "text")
        .map(part => part.text)
        .join(" ")
    )
}
