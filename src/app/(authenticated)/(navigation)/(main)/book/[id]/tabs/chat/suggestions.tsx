import useSWR from "swr"
import { ChatQuickQuestion } from "@/lib/db-types"

export const useSuggestions = (): ChatQuickQuestion[] => {
  const { data: suggestions } = useSWR<ChatQuickQuestion[]>("/api/prompt-suggestions", {
    refreshInterval: 0,
  })
  return suggestions ?? []
}
