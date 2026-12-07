import { ChapterSummaryStatus, type TranscriptSegment } from "@/lib/db-types"
import { db } from "@/lib/prisma"
import { getTranscriptByRange } from "@/lib/transcript"
import type { Chapter } from "@/types/audiobookshelf"
import { type ChatContextInfo, type CustomChatContext, formatTimestamp, type TimeRange } from "./chat-context-types"

/** Always look back at least this far, so a question right after a chapter starts still has context. */
const MIN_LOOKBACK = 10 * 60
/** Never send more than this much of the current chapter (about 9k words). */
const MAX_LOOKBACK = 60 * 60
/** A new `[h:mm:ss]` marker starts the transcript at most this often. */
const MARKER_EVERY = 30
/** Earlier transcript is split into passages this long for retrieval. */
const PASSAGE_LENGTH = 90
const MAX_PASSAGES = 4

type BuildChatContextParams = {
  bookId: string
  chapters: Chapter[]
  position: number
  custom?: CustomChatContext | null
  /** Recent user questions, newest last. Earlier passages are ranked against them. */
  questions: string[]
}

export type ChatContext = {
  info: ChatContextInfo
  chapter?: { title: string; index: number }
  transcript: string
  summaries: Array<{ title: string; summary: string }>
  passages: string[]
}

/**
 * The book context for one chat answer. Nothing comes from after the listening position unless the
 * listener picked a custom range that reaches past it, so answers don't spoil what's ahead.
 */
export async function buildChatContext({
  bookId,
  chapters,
  position,
  custom,
  questions,
}: BuildChatContextParams): Promise<ChatContext> {
  const chapterIndex = chapters.findIndex(ch => position >= ch.start && position < ch.end)
  const chapter = chapterIndex >= 0 ? chapters[chapterIndex] : undefined
  const window = custom ? { start: custom.start, end: custom.end } : defaultWindow(position, chapter)

  const segments = await getTranscriptByRange({ bookId, startTime: window.start, endTime: window.end })

  // Everything before the window and before the listening position is safe to summarise and search.
  const earlierEnd = Math.min(window.start, position)
  const [summaries, passages] = await Promise.all([
    earlierSummaries(bookId, chapters, earlierEnd),
    relevantPassages(bookId, earlierEnd, questions),
  ])

  return {
    info: {
      position,
      chapter: chapter?.title,
      window: { ...window, custom: !!custom },
      summaries: summaries.map(s => s.title),
      passages: passages.map(p => ({ start: p.start, end: p.end, preview: p.preview })),
    },
    chapter: chapter ? { title: chapter.title, index: chapterIndex + 1 } : undefined,
    transcript: withMarkers(segments),
    summaries,
    passages: passages.map(p => `[${formatTimestamp(p.start)}] ${p.text}`),
  }
}

/** From the chapter start (or at least MIN_LOOKBACK, at most MAX_LOOKBACK back) up to the listening position. */
function defaultWindow(position: number, chapter?: Chapter): TimeRange {
  const chapterStart = chapter?.start ?? position
  const start = Math.max(0, position - MAX_LOOKBACK, Math.min(chapterStart, position - MIN_LOOKBACK))
  return { start, end: position }
}

/** Joins segments into paragraphs, each led by the `[h:mm:ss]` it starts at, so the model can cite moments. */
function withMarkers(segments: Pick<TranscriptSegment, "text" | "startTime">[]): string {
  const paragraphs: string[] = []
  let markerAt = -Infinity
  for (const segment of segments) {
    const start = segment.startTime / 1000
    const text = segment.text.trim()
    if (start - markerAt >= MARKER_EVERY || paragraphs.length === 0) {
      paragraphs.push(`[${formatTimestamp(start)}] ${text}`)
      markerAt = start
    } else {
      paragraphs[paragraphs.length - 1] += ` ${text}`
    }
  }
  return paragraphs.join("\n")
}

async function earlierSummaries(bookId: string, chapters: Chapter[], before: number) {
  const done = chapters.filter(ch => ch.end <= before)
  if (done.length === 0) return []

  const rows = await db.orm.ChapterSummary.where({ bookId, status: ChapterSummaryStatus.Completed })
    .where(s => s.chapterId.in(done.map(ch => ch.id)))
    .all()
  const byChapter = new Map(rows.filter(r => r.summary.trim()).map(r => [r.chapterId, r.summary.trim()]))

  return done.flatMap(ch => {
    const summary = byChapter.get(ch.id)
    return summary ? [{ title: ch.title, summary }] : []
  })
}

type Passage = TimeRange & { text: string; terms: string[]; lines: string[] }

/** The earlier passages that best match the questions (BM25), in listening order. */
async function relevantPassages(bookId: string, before: number, questions: string[]) {
  const query = [...new Set(questions.flatMap(terms))]
  if (query.length === 0 || before <= 0) return []

  const segments = await getTranscriptByRange({ bookId, startTime: 0, endTime: before })
  const passages = toPassages(segments)
  if (passages.length === 0) return []

  const docFreq = new Map<string, number>()
  for (const passage of passages) {
    for (const term of new Set(passage.terms)) docFreq.set(term, (docFreq.get(term) ?? 0) + 1)
  }
  const avgLength = passages.reduce((sum, p) => sum + p.terms.length, 0) / passages.length

  const k1 = 1.2
  const b = 0.75
  const scored = passages.map(passage => {
    const counts = new Map<string, number>()
    for (const term of passage.terms) counts.set(term, (counts.get(term) ?? 0) + 1)

    let score = 0
    for (const term of query) {
      const tf = counts.get(term)
      if (!tf) continue
      const df = docFreq.get(term) ?? 0
      const idf = Math.log(1 + (passages.length - df + 0.5) / (df + 0.5))
      score += (idf * tf * (k1 + 1)) / (tf + k1 * (1 - b + (b * passage.terms.length) / avgLength))
    }
    return { passage, score }
  })

  return scored
    .filter(s => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, MAX_PASSAGES)
    .map(s => ({ ...s.passage, preview: preview(bestLine(s.passage.lines, query)) }))
    .sort((a, b) => a.start - b.start)
}

function toPassages(segments: Pick<TranscriptSegment, "text" | "startTime" | "endTime">[]): Passage[] {
  const passages: Passage[] = []
  let current: { start: number; end: number; texts: string[] } | null = null

  const flush = () => {
    if (!current) return
    const text = current.texts.join(" ")
    passages.push({ start: current.start, end: current.end, text, terms: terms(text), lines: current.texts })
    current = null
  }

  for (const segment of segments) {
    const start = segment.startTime / 1000
    const end = segment.endTime / 1000
    if (current && start - current.start >= PASSAGE_LENGTH) flush()
    current ??= { start, end, texts: [] }
    current.end = end
    current.texts.push(segment.text.trim())
  }
  flush()
  return passages
}

const STOPWORDS = new Set(
  (
    "a about above after again against all am an and any are as at be because been before being below between both " +
    "but by can could did do does doing down during each few for from further had has have having he her here hers " +
    "herself him himself his how i if in into is it its itself just me more most my myself no nor not now of off on " +
    "once only or other our ours out over own same she should so some such than that the their theirs them then there " +
    "these they this those through to too under until up very was we were what when where which while who whom why " +
    "will with would you your yours yourself book chapter happen happened happens tell explain mean means say said " +
    "says think thing things going really get got also like know"
  ).split(" ")
)

function terms(text: string): string[] {
  return (text.toLowerCase().match(/[\p{L}\p{N}]+(?:'[\p{L}]+)?/gu) ?? [])
    .map(word => word.replace(/'s$/, ""))
    .filter(word => word.length > 2 && !STOPWORDS.has(word))
    .map(stem)
}

/** Light suffix stripping, enough to match "dragons" with "dragon" and "fighting" with "fight". */
function stem(word: string): string {
  if (word.length > 5 && word.endsWith("ing")) return word.slice(0, -3)
  if (word.length > 4 && word.endsWith("ies")) return word.slice(0, -3) + "y"
  if (word.length > 4 && word.endsWith("ed")) return word.slice(0, -2)
  if (word.length > 3 && word.endsWith("s") && !word.endsWith("ss")) return word.slice(0, -1)
  return word
}

/** The line of a passage with the most query terms, to show why it matched. */
function bestLine(lines: string[], query: string[]): string {
  const wanted = new Set(query)
  let best = lines[0] ?? ""
  let bestHits = -1
  for (const line of lines) {
    const hits = terms(line).filter(term => wanted.has(term)).length
    if (hits > bestHits) {
      best = line
      bestHits = hits
    }
  }
  return best
}

function preview(text: string): string {
  return text.length > 160 ? `${text.slice(0, 157).trimEnd()}…` : text
}
