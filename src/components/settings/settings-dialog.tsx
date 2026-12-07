"use client"
import { logout } from "@/actions/auth"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { cn } from "@/lib/utils"
import { LogOutIcon } from "lucide-react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useEffect, useRef } from "react"
import { getReturnPath } from "./return-path"
import { settingsGroups, settingsHref, settingsSections, type SettingsSection } from "./sections"

export function SettingsDialog({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const active = settingsSections.find(section => pathname === settingsHref(section.slug))

  function close() {
    // Sections switch with replace, so one step back leaves settings entirely.
    if (getReturnPath()) router.back()
    else router.replace("/home")
  }

  return (
    <Dialog open onOpenChange={open => !open && close()}>
      <DialogContent
        onOpenAutoFocus={event => event.preventDefault()}
        className="flex h-[min(760px,calc(100dvh-2rem))] max-w-[calc(100%-2rem)] gap-0 overflow-hidden p-0 sm:max-w-5xl"
      >
        <aside className="hidden w-60 shrink-0 flex-col border-r bg-muted/40 md:flex">
          <div className="px-5 pt-5 pb-3 text-sm font-semibold">Settings</div>
          <nav className="flex flex-1 flex-col gap-4 overflow-y-auto px-3 pb-3">
            {settingsGroups.map(group => (
              <div key={group.label} className="flex flex-col gap-0.5">
                <div className="px-2 pb-1 text-xs font-medium text-muted-foreground">{group.label}</div>
                {group.sections.map(section => (
                  <SectionLink key={section.slug} section={section} active={section.slug === active?.slug} />
                ))}
              </div>
            ))}
          </nav>
          <form action={logout} className="border-t p-3">
            <button
              type="submit"
              className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
            >
              <LogOutIcon className="size-4" />
              Log out
            </button>
          </form>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <nav className="mr-12 flex shrink-0 gap-1 overflow-x-auto border-b px-3 py-2 md:hidden">
            {settingsSections.map(section => (
              <SectionLink key={section.slug} section={section} active={section.slug === active?.slug} />
            ))}
          </nav>

          <header className="flex shrink-0 flex-col gap-1 px-6 pt-6 pb-3 md:pr-16">
            <DialogTitle className="text-lg font-semibold">{active?.label ?? "Settings"}</DialogTitle>
            <DialogDescription>{active?.description}</DialogDescription>
          </header>

          {/* pt-1: cards draw their border as an outside ring, which the scroll container would clip at the top. */}
          <div className="flex-1 overflow-y-auto px-6 pt-1 pb-6">{children}</div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

function SectionLink({ section, active }: { section: SettingsSection; active: boolean }) {
  const ref = useRef<HTMLAnchorElement>(null)

  // Keeps the active section visible in the horizontally scrolling mobile nav.
  useEffect(() => {
    if (active) ref.current?.scrollIntoView({ block: "nearest", inline: "nearest" })
  }, [active])

  return (
    <Link
      ref={ref}
      href={settingsHref(section.slug)}
      replace
      scroll={false}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex shrink-0 items-center gap-2 rounded-lg px-2 py-1.5 text-sm whitespace-nowrap text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground",
        active && "bg-accent font-medium text-accent-foreground"
      )}
    >
      <section.icon className="size-4" />
      {section.label}
    </Link>
  )
}
