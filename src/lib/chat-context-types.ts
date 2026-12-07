// Shared by the chat route (server) and the chat UI (client); keep this file free of server imports.

/** A transcript span, in seconds. */
export type TimeRange = { start: number; end: number }

/** Custom context picked in the chat context dialog: the transcript from `start` to `end`, in seconds. */
export type CustomChatContext = TimeRange & { label?: string }

/** What the chat sent to the model for one answer. Sent back to the client as message metadata. */
export type ChatContextInfo = {
  position: number
  chapter?: string
  /** The transcript around the listening position. */
  window: TimeRange & { custom: boolean }
  /** Earlier chapters whose summaries went in, by title. */
  summaries: string[]
  /** Earlier passages that matched the question. */
  passages: Array<TimeRange & { preview: string }>
}

export type ChatMessageMetadata = { context?: ChatContextInfo }

/** `[1:02:03]` or `[02:03]`, the timestamp form the chat prompt asks the model to cite. */
export const TIMESTAMP_PATTERN = /\[((?:\d{1,2}:)?\d{1,2}:\d{2})\]/g

export function parseTimestamp(text: string): number {
  return text
    .split(":")
    .map(Number)
    .reduce((total, part) => total * 60 + part, 0)
}

/** `h:mm:ss` with the hours left out under an hour, the form the transcript markers use. */
export function formatTimestamp(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  const mmss = `${m.toString().padStart(h ? 2 : 1, "0")}:${s.toString().padStart(2, "0")}`
  return h ? `${h}:${mmss}` : mmss
}
