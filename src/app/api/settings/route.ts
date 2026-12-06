import { db } from "@/lib/prisma"
import { NextRequest, NextResponse } from "next/server"

const DEFAULTS: Record<string, string> = {
  "ai.model": "gemini-2.5-flash",
  "ai.effort": "", // empty = model default
  "tts.model": "en_US-hfc_female-medium",
  "transcription.chunkDuration": "300",
  "transcription.whisperModel": "tiny.en",
  "transcription.computeType": "auto",
}

export async function GET() {
  try {
    const settings = await db.orm.Setting.all()
    const result: Record<string, string> = { ...DEFAULTS }
    for (const s of settings) {
      result[s.key] = s.value
    }
    return NextResponse.json(result)
  } catch (error) {
    console.error("Settings API error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = (await request.json()) as Record<string, string>

    for (const [key, value] of Object.entries(body)) {
      if (!(key in DEFAULTS)) continue
      await db.orm.Setting.upsert({
        create: { key, value: String(value) },
        update: { value: String(value) },
        conflictOn: { key },
      })
    }

    return NextResponse.json({ message: "Settings updated" })
  } catch (error) {
    console.error("Settings API error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
