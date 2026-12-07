"use client"
import { settingsHref, settingsSections } from "@/components/settings/sections"
import { useTrackReturnPath } from "@/components/settings/return-path"
import { CogIcon, CommandIcon, House } from "lucide-react"
import Link from "next/link"
import { Button } from "../ui/button"
import { ThemeSwitcher } from "./theme-switcher"

export function Header() {
  useTrackReturnPath()

  function triggerCommandPalette() {
    // trigger cmnd + k
    const event = new KeyboardEvent("keydown", {
      key: "k",
      metaKey: true,
    })
    document.dispatchEvent(event)
  }

  return (
    <header className="flex justify-between items-center p-4">
      <div />
      <div className="flex items-center gap-2 h-5">
        <Button variant="outline" size="icon" asChild>
          <Link href="/home" aria-label="Home">
            <House className="w-4 h-4" />
          </Link>
        </Button>

        <Button variant="outline" size="icon" onClick={triggerCommandPalette} aria-label="Command palette">
          <CommandIcon className="w-4 h-4" />
        </Button>

        <ThemeSwitcher />

        <Button variant="outline" size="icon" asChild>
          <Link href={settingsHref(settingsSections[0].slug)} aria-label="Settings">
            <CogIcon className="w-4 h-4" />
          </Link>
        </Button>
      </div>
    </header>
  )
}
