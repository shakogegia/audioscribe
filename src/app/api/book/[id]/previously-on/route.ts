import { generatePrompt } from "@/ai/prompts/helpers"
import { getBook } from "@/lib/audiobookshelf"
import { db } from "@/lib/prisma"
import { NextRequest, NextResponse } from "next/server"

interface PreviouslyOnRequestBody {
  currentTime: number // in seconds
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id: bookId } = await params
    const body: PreviouslyOnRequestBody = await request.json()

    const { currentTime } = body

    const book = await getBook(bookId)

    if (!book) {
      return NextResponse.json({ error: "Book not found" }, { status: 404 })
    }

    // Get last 10 minutes of transcript (600 seconds = 600,000 milliseconds)
    // Integer ms: the column is an Int and Prisma 8 rejects fractions.
    const currentTimeMs = Math.round(currentTime * 1000)
    const tenMinutesAgoMs = currentTimeMs - 10 * 60 * 1000

    const segments = await db.orm.TranscriptSegment.where({ bookId })
      .where(s => s.startTime.gte(tenMinutesAgoMs))
      .where(s => s.startTime.lte(currentTimeMs))
      .orderBy(s => s.startTime.asc())
      .all()

    // Combine the transcript text
    const transcriptText = segments.map(segment => segment.text).join(" ")

    if (!transcriptText.trim()) {
      return NextResponse.json({ error: "No transcript available for the last 10 minutes" }, { status: 404 })
    }

    // Generate AI summary
    const summary = await generatePrompt({
      slug: "ios-previously-on",
      params: {
        transcript: transcriptText,
        context: { bookTitle: book.title },
      },
    })

    return NextResponse.json({
      summary,
      metadata: {
        bookTitle: book.title,
        timeRange: {
          start: tenMinutesAgoMs / 1000,
          end: currentTimeMs / 1000,
        },
        transcriptLength: transcriptText.length,
        segmentCount: segments.length,
      },
    })
  } catch (error) {
    console.error("Previously On generation error:", error)

    // Provide helpful error messages based on error type
    if (error instanceof Error) {
      if (error.message.includes("API key")) {
        return NextResponse.json({ error: "AI provider API key not configured or invalid" }, { status: 401 })
      }

      if (error.message.includes("quota") || error.message.includes("limit")) {
        return NextResponse.json({ error: "AI provider quota exceeded. Please try again later." }, { status: 429 })
      }

      if (error.message.includes("network") || error.message.includes("timeout")) {
        return NextResponse.json(
          { error: "Unable to reach AI provider. Please check your connection." },
          { status: 503 }
        )
      }
    }

    return NextResponse.json({ error: "Failed to generate Previously On summary" }, { status: 500 })
  }
}
