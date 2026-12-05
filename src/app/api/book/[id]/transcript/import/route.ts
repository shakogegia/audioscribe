import { getBook } from "@/lib/audiobookshelf"
import { NextRequest, NextResponse } from "next/server"
import { TranscriptSegment } from "@/lib/db-types"
import { db } from "@/lib/prisma"

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params

    const body = await request.json()
    const { data } = body as { data: string }

    const { segments } = JSON.parse(data) as { segments: TranscriptSegment[] }

    const book = await getBook(id)

    const model = segments[0].model

    // Upsert book record
    const existingBook = await db.orm.Book.first({ id: book.id })
    if (!existingBook) {
      await db.orm.Book.create({ id: book.id, model })
    }

    // Reset book status flags
    await db.orm.Book.where({ id: book.id }).update({ audioProcessed: false, transcribed: false, downloaded: false })

    // Create transcript segments
    const transcriptSegments = segments.map(segment => ({
      bookId: book.id,
      model: segment.model,
      fileIno: segment.fileIno,
      text: segment.text,
      startTime: segment.startTime,
      endTime: segment.endTime,
    }))
    await db.transaction(async tx => {
      await tx.orm.TranscriptSegment.where({ bookId: book.id }).deleteAndCount()
      await tx.orm.TranscriptSegment.createAndCount(transcriptSegments)
    })

    // Mark as transcribed
    await db.orm.Book.where({ id: book.id }).update({ transcribed: true, audioProcessed: true })

    return NextResponse.json({ segments })
  } catch (error) {
    console.error("Import transcript API error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
