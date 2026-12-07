import {
  BookOpenCheckIcon,
  CircleDashedIcon,
  HomeIcon,
  MoonIcon,
  StarIcon,
  SunIcon,
} from "lucide-react"

import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command"
import { useTheme } from "next-themes"
import { usePathname, useRouter } from "next/navigation"
import { Fragment, useEffect, useState } from "react"
import { settingsGroups, settingsHref } from "@/components/settings/sections"

export function CommandPalette() {
  const [_, setQuery] = useState<string>("")
  const [open, setOpen] = useState(false)
  const router = useRouter()
  const pathname = usePathname()
  const { systemTheme, setTheme } = useTheme()

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        setOpen(open => !open)
      }
    }
    document.addEventListener("keydown", down)
    return () => document.removeEventListener("keydown", down)
  }, [])

  function navigateTo(path: string) {
    // Inside the settings dialog, switch sections in place so closing it still returns to the page underneath.
    if (pathname.startsWith("/settings") && path.startsWith("/settings")) router.replace(path)
    else router.push(path)
    setOpen(false)
  }

  function updateTheme(theme: string) {
    setTheme(theme)
    setOpen(false)
  }

  return (
    <CommandDialog className="rounded-lg border shadow-md md:min-w-[450px]" open={open} onOpenChange={setOpen}>
      <Command>
        <CommandInput placeholder="Type a command or search..." onValueChange={setQuery} />
        <CommandList>
          <CommandEmpty>No results found.</CommandEmpty>
          <CommandGroup heading="Pages">
            <CommandItem onSelect={() => navigateTo("/home")}>
              <HomeIcon />
              <span>Home</span>
            </CommandItem>
            <CommandItem onSelect={() => navigateTo("/favorites")}>
              <StarIcon />
              <span>Favorites</span>
            </CommandItem>
            <CommandItem onSelect={() => navigateTo("/processed")}>
              <BookOpenCheckIcon />
              <span>Ready</span>
            </CommandItem>
            {/* processing */}
            <CommandItem onSelect={() => navigateTo("/processing")}>
              <CircleDashedIcon />
              <span>Processing</span>
            </CommandItem>
          </CommandGroup>
          <CommandSeparator />
          <CommandGroup heading="Appearance">
            <CommandItem onSelect={() => updateTheme("dark")}>
              <MoonIcon />
              <span>Dark theme</span>
            </CommandItem>
            <CommandItem onSelect={() => updateTheme("light")}>
              <SunIcon />
              <span>Light theme</span>
            </CommandItem>
            <CommandItem onSelect={() => updateTheme("system")}>
              {systemTheme === "dark" ? <MoonIcon /> : <SunIcon />}
              <span>System theme</span>
            </CommandItem>
          </CommandGroup>
          <CommandSeparator />
          {settingsGroups.map((group, index) => (
            <Fragment key={group.label}>
              {index > 0 && <CommandSeparator />}
              <CommandGroup heading={group.label}>
                {group.sections.map(section => (
                  <CommandItem key={section.slug} onSelect={() => navigateTo(settingsHref(section.slug))}>
                    <section.icon />
                    <span>{section.label}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            </Fragment>
          ))}
        </CommandList>
      </Command>
    </CommandDialog>
  )
}
