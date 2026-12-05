import { clearFolder, folders } from "@/lib/folders"
import { db } from "@/lib/prisma"
import { NextResponse } from "next/server"

export async function DELETE() {
  try {
    const directory = await folders.cache()
    const results = await clearFolder(directory)

    // clear all data from the database (child tables first due to foreign keys)
    await db.orm.ChapterSummary.where(r => r.id.isNotNull()).deleteAndCount()
    await db.orm.TranscriptSegment.where(r => r.id.isNotNull()).deleteAndCount()
    await db.orm.BookSetupProgress.where(r => r.id.isNotNull()).deleteAndCount()
    await db.orm.AudioChunk.where(r => r.id.isNotNull()).deleteAndCount()
    await db.orm.Job.where(r => r.id.isNotNull()).deleteAndCount()
    await db.orm.Book.where(r => r.id.isNotNull()).deleteAndCount()

    return NextResponse.json(
      {
        message: "Cache purge completed",
        results,
      },
      { status: 200 }
    )
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
