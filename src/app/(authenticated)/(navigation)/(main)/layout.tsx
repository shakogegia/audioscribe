import { load } from "@/lib/config"
import { db } from "@/lib/prisma"
import { redirect } from "next/navigation"

export const dynamic = "force-dynamic"

type Props = Readonly<{
  children: React.ReactNode
}>

export default async function MainLayout({ children }: Props) {
  const config = await load()

  const isAudiobookshelfConfigured = Object.values(config.audiobookshelf).every(value => value !== null)
  if (!isAudiobookshelfConfigured) {
    return redirect("/settings/audiobookshelf")
  }

  const aiProviders = Object.values(config.aiProviders).filter(provider => provider.enabled)
  if (aiProviders.length === 0) {
    return redirect("/settings/llm")
  }

  const modelSetting = await db.orm.Setting.first({ key: "ai.model" })
  if (!modelSetting) {
    return redirect("/settings/llm")
  }

  return children
}
