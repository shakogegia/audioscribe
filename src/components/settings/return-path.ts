"use client"
import { usePathname } from "next/navigation"
import { useEffect } from "react"

// The last page visited outside /settings, so closing the dialog can go back to it.
// Stays null when the app was opened directly on a /settings URL.
let returnPath: string | null = null

export function useTrackReturnPath() {
  const pathname = usePathname()
  useEffect(() => {
    if (!pathname.startsWith("/settings")) returnPath = pathname
  }, [pathname])
}

export function getReturnPath() {
  return returnPath
}
