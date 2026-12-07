import { settingsHref, settingsSections } from "@/components/settings/sections"
import { redirect } from "next/navigation"

export default function SettingsPage() {
  redirect(settingsHref(settingsSections[0].slug))
}
