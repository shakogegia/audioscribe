// Row types and enum values for the database models, safe to import from client
// components. Only types come from the emitted contract; the enum objects are
// plain constants checked against it.
import type { Scalars } from "@prisma/orm-sqlite/family-contract/types"
import type { Models } from "../../prisma/contract.d"

export type Book = Scalars<Models.Book>
export type TranscriptSegment = Scalars<Models.TranscriptSegment>
export type BookSetupProgress = Scalars<Models.BookSetupProgress>
export type Job = Scalars<Models.Job>
export type AudioChunk = Scalars<Models.AudioChunk>
export type Setting = Scalars<Models.Setting>
export type ChatQuickQuestion = Scalars<Models.ChatQuickQuestion>
export type Prompt = Scalars<Models.Prompt>
export type ChapterSummary = Scalars<Models.ChapterSummary>

type EnumObject<T extends string> = { readonly [K in T]: K }

export const JobType = {
  Download: "Download",
  PrepareAudio: "PrepareAudio",
  Transcribe: "Transcribe",
} as const satisfies EnumObject<Job["type"]>
export type JobType = Job["type"]

export const JobStatus = {
  Pending: "Pending",
  Running: "Running",
  Completed: "Completed",
  Failed: "Failed",
} as const satisfies EnumObject<Job["status"]>
export type JobStatus = Job["status"]

export const ChapterSummaryStatus = {
  Pending: "Pending",
  Running: "Running",
  Completed: "Completed",
  Failed: "Failed",
} as const satisfies EnumObject<ChapterSummary["status"]>
export type ChapterSummaryStatus = ChapterSummary["status"]

/** A book is ready once it is downloaded, its audio is prepared and it is transcribed. */
export function isBookReady(book: Pick<Book, "downloaded" | "audioProcessed" | "transcribed"> | null | undefined) {
  return !!book && book.downloaded && book.audioProcessed && book.transcribed
}
