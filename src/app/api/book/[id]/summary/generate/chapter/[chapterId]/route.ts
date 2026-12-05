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

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string; chapterId: string }> }) {
  try {
    const { id, chapterId } = await params
    const { model } = await getDefaultModel()

    const book = await getBook(id)
    const chapter = book.chapters.find(chapter => chapter.id === parseInt(chapterId))

    if (!chapter) {
      return NextResponse.json({ error: "Chapter not found" }, { status: 404 })
    }

    // delete existing chapter summary
    await db.orm.ChapterSummary.where({ bookId: id, chapterId: parseInt(chapterId) }).deleteAndCount()

    // add new chapter summary
    await db.orm.ChapterSummary.create({
      bookId: book.id,
      chapterId: parseInt(chapterId),
      model,
      summary: "",
      status: ChapterSummaryStatus.Pending,
    })

    // Generate summary in the background
    generateChapterSummary(book.id, chapter.id, model, chapter.start, chapter.end)

    return NextResponse.json({ message: "Chapters summary generation queued successfully" })
  } catch (error) {
    console.error("Generate chapters summary API error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
