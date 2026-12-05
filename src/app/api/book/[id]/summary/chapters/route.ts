import { getBook } from "@/lib/audiobookshelf"
import { db } from "@/lib/prisma"
import { NextRequest, NextResponse } from "next/server"

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params

  const book = await getBook(id)

  const chapterSummaries = await db.orm.ChapterSummary.where({ bookId: book.id }).all()

  return NextResponse.json(chapterSummaries)
}
