"use server"

import { db } from "@/lib/prisma"
import { ChatQuickQuestion } from "@/lib/db-types"
import { revalidatePath } from "next/cache"

export async function getSuggestions() {
  return await db.orm.ChatQuickQuestion.all()
}

export async function deleteSuggestion(id: string) {
  return await db.orm.ChatQuickQuestion.where({ id }).delete()
}

export async function createSuggestion(question: string) {
  return await db.orm.ChatQuickQuestion.create({ question })
}

export async function updateSuggestion(id: string, question: string) {
  return await db.orm.ChatQuickQuestion.where({ id }).update({ question })
}

export async function updateSuggestions(suggestions: ChatQuickQuestion[]) {
  await db.transaction(async tx => {
    await tx.orm.ChatQuickQuestion.where(q => q.id.isNotNull()).deleteAndCount()
    if (suggestions.length > 0) {
      await tx.orm.ChatQuickQuestion.createAndCount(
        suggestions.map(({ id, question, createdAt, updatedAt }) => ({ id, question, createdAt, updatedAt }))
      )
    }
  })
  await revalidatePath("/authenticated/(navigation)/(config)", "layout")
}
