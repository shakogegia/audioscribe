import { db } from "@/lib/prisma"
import { NextRequest, NextResponse } from "next/server"
import { type Book, JobStatus, JobType } from "@/lib/db-types"

const STAGE_ORDER: { type: JobType; sequenceOrder: number }[] = [
  { type: JobType.Download, sequenceOrder: 0 },
  { type: JobType.PrepareAudio, sequenceOrder: 1 },
  // Transcribe jobs (sequenceOrder 2) are created dynamically by PrepareAudio
]

type StageFlag = keyof Pick<Book, "downloaded" | "audioProcessed" | "transcribed">

const TYPE_FLAG: Record<JobType, StageFlag> = {
  Download: "downloaded",
  PrepareAudio: "audioProcessed",
  Transcribe: "transcribed",
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id: bookId } = await params
    const body = await request.json()
    const { model: explicitModel, retry } = body as { model?: string; retry?: boolean }

    // Use explicit model or fall back to configured default
    const modelSetting = await db.orm.Setting.first({ key: "transcription.whisperModel" })
    const model = explicitModel || modelSetting?.value || "tiny.en"

    if (!model) {
      return NextResponse.json({ error: "Missing model" }, { status: 400 })
    }

    // Ensure book exists in DB
    const existingBook = await db.orm.Book.first({ id: bookId })
    if (!existingBook) {
      await db.orm.Book.create({ id: bookId, model })
    }

    let stagesToRun = STAGE_ORDER

    if (retry) {
      // Find completed jobs and skip those stages
      const completedJobs = await db.orm.Job.where({ bookId, status: JobStatus.Completed }).select("type").all()
      const completedTypes = new Set(completedJobs.map(j => j.type))

      stagesToRun = STAGE_ORDER.filter(s => !completedTypes.has(s.type))

      // Reset flags for stages we're re-running
      const resetData: Partial<Record<StageFlag, boolean>> = {}
      for (const stage of stagesToRun) {
        resetData[TYPE_FLAG[stage.type]] = false
      }
      await db.orm.Book.where({ id: bookId }).update({ ...resetData, model, setup: false })

      // Delete failed/pending jobs for stages we're re-running
      const stageTypes = stagesToRun.map(s => s.type)
      if (stageTypes.length > 0) {
        await db.orm.Job.where({ bookId })
          .where(j => j.type.in(stageTypes))
          .where(j => j.status.neq(JobStatus.Completed))
          .deleteAndCount()
      }
    } else {
      // Fresh setup — reset everything
      await db.orm.Book.where({ id: bookId }).update({
        downloaded: false,
        audioProcessed: false,
        transcribed: false,
        model,
        setup: false,
      })
      await db.orm.Job.where({ bookId }).deleteAndCount()
      await db.orm.AudioChunk.where({ bookId }).deleteAndCount()
    }

    // Create job rows for each stage
    for (const stage of stagesToRun) {
      await db.orm.Job.create({
        bookId,
        type: stage.type,
        sequenceOrder: stage.sequenceOrder,
        metadata: JSON.stringify({ model }),
      })
    }

    return NextResponse.json({ message: "Book setup jobs created" })
  } catch (error) {
    console.error("Setup book API error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
