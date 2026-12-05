import { generatePrompt } from "@/ai/prompts/helpers"
import { getDefaultModel } from "@/ai/providers"
import { ChapterSummaryStatus } from "@/lib/db-types"
import { getBook } from "@/lib/audiobookshelf"
import { getTranscriptByRange } from "@/lib/transcript"
import { db } from "@/lib/prisma"
import { NextRequest, NextResponse } from "next/server"

async function generateChapterSummary(
  bookId: string,
  chapterId: number,
  model: string,
  chapterStart: number,
  chapterEnd: number
) {
  try {
    await db.orm.ChapterSummary.where({ bookId, chapterId }).updateAndCount({
      status: ChapterSummaryStatus.Running,
      model,
    })

    const transcripts = await getTranscriptByRange({ bookId, startTime: chapterStart, endTime: chapterEnd })
    const transcript = transcripts.map(t => t.text).join(" ")

    const summary = await generatePrompt({ slug: "chapter-summary", params: { transcript } })

    await db.orm.ChapterSummary.where({ bookId, chapterId }).updateAndCount({
      status: ChapterSummaryStatus.Completed,
      summary,
      model,
    })
  } catch {
    await db.orm.ChapterSummary.where({ bookId, chapterId }).updateAndCount({ status: ChapterSummaryStatus.Failed })
  }
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const { model } = await getDefaultModel()

    const book = await getBook(id)

    // delete existing chapter summaries
    const chapterIds = book.chapters.map(chapter => chapter.id)
    if (chapterIds.length > 0) {
      await db.orm.ChapterSummary.where({ bookId: book.id })
        .where(s => s.chapterId.in(chapterIds))
        .deleteAndCount()

      // add new chapter summaries
      await db.orm.ChapterSummary.createAndCount(
        book.chapters.map(chapter => ({
          bookId: book.id,
          chapterId: chapter.id,
          model,
          summary: "",
          status: ChapterSummaryStatus.Pending,
        }))
      )
    }

    // Generate summaries in the background
    book.chapters.forEach(chapter => {
      generateChapterSummary(book.id, chapter.id, model, chapter.start, chapter.end)
    })

    return NextResponse.json({ message: "Chapters summary generation queued successfully" })
  } catch (error) {
    console.error("Generate chapters summary API error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
