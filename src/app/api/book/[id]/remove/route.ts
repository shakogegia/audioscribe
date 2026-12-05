import { clearFolder, folders } from "@/lib/folders"
import { db } from "@/lib/prisma"
import { NextRequest, NextResponse } from "next/server"

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params

  const folder = await folders.book(id).folder()
  await clearFolder(folder)

  await db.transaction(async tx => {
    await tx.orm.TranscriptSegment.where({ bookId: id }).deleteAndCount()
    await tx.orm.Job.where({ bookId: id }).deleteAndCount()
    await tx.orm.AudioChunk.where({ bookId: id }).deleteAndCount()
    await tx.orm.ChapterSummary.where({ bookId: id }).deleteAndCount()
    await tx.orm.BookSetupProgress.where({ bookId: id }).deleteAndCount()
    await tx.orm.Book.where({ id }).delete()
  })

  return NextResponse.json({ message: "Book removed" })
}
