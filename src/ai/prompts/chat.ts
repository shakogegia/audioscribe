import { createPrompt } from "@/ai/helpers/prompt"
import type { ChatContext } from "@/lib/chat-context"
import { formatTimestamp } from "@/lib/chat-context-types"

export interface ChatPromptContext {
  title: string
  authors: string[]
  currentTime: number
  duration: number
  context: ChatContext
}

/**
 * Create system prompt for audiobook chat functionality
 */
export async function createAudiobookChatPrompt({
  title,
  authors,
  currentTime,
  duration,
  context,
}: ChatPromptContext): Promise<string> {
  const { info } = context
  return createPrompt("audiobook-chat", {
    title,
    authors,
    currentTimeFormatted: formatTimestamp(currentTime),
    durationFormatted: formatTimestamp(duration),
    progress: duration ? Math.round((currentTime / duration) * 100) : 0,
    currentChapter: context.chapter,
    windowStart: formatTimestamp(info.window.start),
    windowEnd: formatTimestamp(info.window.end),
    windowIsCustom: info.window.custom,
    windowReachesAhead: info.window.end > currentTime + 1,
    recentTranscript: context.transcript,
    summaries: context.summaries,
    passages: context.passages,
  })
}
