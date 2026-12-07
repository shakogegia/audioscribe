import { TranscriptSegment } from "@/lib/db-types"
import { db } from "@/lib/prisma"

/** Segments of a book that lie fully within [startMs, endMs], in playback order. */
function segmentsBetween(bookId: string, startMs: number, endMs: number) {
  return db.orm.TranscriptSegment.where({ bookId })
    // The columns are integer ms and Prisma 8 rejects fractions (playback positions are fractional seconds).
    .where(s => s.startTime.gte(Math.floor(startMs)))
    .where(s => s.endTime.lte(Math.ceil(endMs)))
    .orderBy(s => s.startTime.asc())
    .all()
}

export async function getTranscriptByOffset({
  bookId,
  time,
  offset,
}: {
  bookId: string
  time: number
  offset: number
}): Promise<TranscriptSegment[]> {
  const timeInMilliseconds = time * 1000
  const offsetInMilliseconds = offset * 1000

  const startTimeInMilliseconds = timeInMilliseconds - offsetInMilliseconds
  const endTimeInMilliseconds = timeInMilliseconds + offsetInMilliseconds

  const segments = await segmentsBetween(bookId, startTimeInMilliseconds, endTimeInMilliseconds)

  return segments
}

export async function getTranscriptRangeByTime({
  bookId,
  time,
  before = 0,
  after = 0,
}: {
  bookId: string
  time: number
  before?: number
  after?: number
}): Promise<TranscriptSegment[]> {
  const timeInMilliseconds = time * 1000
  const beforeOffsetInMilliseconds = before * 1000
  const afterOffsetInMilliseconds = after * 1000

  const startTimeInMilliseconds = timeInMilliseconds - beforeOffsetInMilliseconds
  const endTimeInMilliseconds = timeInMilliseconds + afterOffsetInMilliseconds

  const segments = await segmentsBetween(bookId, startTimeInMilliseconds, endTimeInMilliseconds)

  return segments
}

export async function getTranscriptByRange({
  bookId,
  startTime,
  endTime,
}: {
  bookId: string
  startTime: number // seconds
  endTime: number // seconds
}): Promise<TranscriptSegment[]> {
  const startTimeInMilliseconds = startTime * 1000
  const endTimeInMilliseconds = endTime * 1000

  const segments = await segmentsBetween(bookId, startTimeInMilliseconds, endTimeInMilliseconds)

  return segments
}
